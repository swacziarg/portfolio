"""Run exhibit SQL on DuckDB using the exact JS fixture. No GPU or timings implied."""
import json
from pathlib import Path
import subprocess

import duckdb

SOURCE = Path(__file__).resolve().parents[2]
fixture = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e", """
import {customers,orders,items,products} from './public/exhibits/cpu-gpu/store.mjs';
import {evaluateRelationalQuery, relationalQueryIds} from './public/exhibits/cpu-gpu/relational.mjs';
console.log(JSON.stringify({customers,orders,items,products,expected:Object.fromEntries(
  relationalQueryIds.map(id=>[id,evaluateRelationalQuery(id).labels]))}));
"""], cwd=SOURCE, text=True))

db = duckdb.connect()
for name, schema in [
    ("orders", "id INTEGER, customer_id INTEGER, total INTEGER, region VARCHAR"),
    ("items", "order_id INTEGER, product_id INTEGER, quantity INTEGER"),
    ("customers", "id INTEGER, name VARCHAR, email VARCHAR"),
    ("products", "id INTEGER, name VARCHAR, category VARCHAR"),
]:
    db.execute(f"CREATE TABLE {name} ({schema})")
    rows = [tuple(row.values()) for row in fixture[name]]
    db.executemany(f"INSERT INTO {name} VALUES ({','.join('?' for _ in rows[0])})", rows)

db.execute("CREATE INDEX orders_id_idx ON orders(id)")
index = db.execute("EXPLAIN ANALYZE SELECT id FROM orders WHERE id = 3").fetchone()[1]
assert "Index Scan" in index, index
assert db.execute("SELECT id FROM orders WHERE id = 3").fetchall() == [(3,)]

queries = {
    "rollup": """
        SELECT p.name || ' ' || SUM(i.quantity) || ' units'
        FROM orders o JOIN items i ON o.id=i.order_id
        JOIN products p ON p.id=i.product_id
        WHERE o.region='West' AND o.total>100
        GROUP BY p.id, p.name ORDER BY p.id
    """,
    "buyers": """
        SELECT c.name FROM
        (SELECT DISTINCT customer_id FROM orders WHERE region='West' AND total>100) buyers
        JOIN customers c ON buyers.customer_id=c.id ORDER BY c.id
    """,
    "overlap": """
        SELECT c.name FROM (
          SELECT customer_id FROM orders WHERE total>150
          INTERSECT
          SELECT customer_id FROM orders WHERE total<75
        ) overlap_ids JOIN customers c ON overlap_ids.customer_id=c.id ORDER BY c.id
    """,
}
for name, sql in queries.items():
    got = [row[0] for row in db.execute(sql).fetchall()]
    assert got == fixture["expected"][name], (name, got, fixture["expected"][name])
    print(f"{name}: {got}")

for size in (18, 24):
    full = db.execute("SELECT COUNT(*) FROM (SELECT * FROM orders WHERE id <= ?) WHERE total > 100", [size]).fetchone()
    trimmed = db.execute("SELECT COUNT(*) FROM (SELECT total FROM orders WHERE id <= ?) WHERE total > 100", [size]).fetchone()
    assert full == trimmed
    assert full == (sum(order["total"] > 100 for order in fixture["orders"][:size]),)
    print(f"scan {size}: {full[0]} matches (same after projection)")

print(f"DuckDB {duckdb.__version__}: CPU index and SQL results verified; no Sirius GPU execution or benchmark performed.")
