import { customers, items, orders, products } from './store.mjs';

// SQL-style bags between stages. DISTINCT and INTERSECT explicitly reduce to sets.
const relSelect=(rows,test)=>rows.filter(test);
const relProject=(rows,fields)=>rows.map(row=>Object.fromEntries(fields.map(field=>[field,row[field]])));
function relJoin(left,right,leftKey,rightKey,combine){
  const index=new Map();
  for(const row of right){
    const key=row[rightKey];
    if(!index.has(key))index.set(key,[]);
    index.get(key).push(row);
  }
  return left.flatMap(row=>(index.get(row[leftKey])??[]).map(match=>combine(row,match)));
}
const relDistinct=(rows,key)=>[...new Map(rows.map(row=>[row[key],row])).values()];
function relIntersect(left,right,key){
  const rightKeys=new Set(right.map(row=>row[key]));
  return relDistinct(left.filter(row=>rightKeys.has(row[key])),key);
}
function relGroupSum(rows,group,field){
  const sums=new Map();
  for(const row of rows)sums.set(row[group],(sums.get(row[group])??0)+row[field]);
  return [...sums].map(([key,total])=>({[group]:key,total}));
}

const relRow=(name,symbol,detail,from,to,cpu,gpu,sirius)=>({name,symbol,detail,from,to,cpu,gpu,sirius});
const relNames=rows=>relJoin(rows,customers,'customer_id','id',(_,person)=>person.name).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
function relRollup(){
  const selected=relSelect(orders,row=>row.region==='West'&&row.total>100);
  const joinedItems=relJoin(selected,items,'id','order_id',(_,item)=>item);
  const grouped=relGroupSum(joinedItems,'product_id','quantity').sort((a,b)=>a.product_id-b.product_id);
  const labels=relJoin(grouped,products,'product_id','id',(row,product)=>product.name+' '+row.total+' units');
  return {
    title:'What sold in West orders over $100?',
    setup:'West orders → order items → units per product. Both inputs are preloaded.',
    cause:'A selection cuts the orders before the join. The join fans out one order into multiple items; grouping then folds those items into one total per product.',
    steps:[
      relRow('Select','σ','West and Total > $100',orders.length,selected.length,2,1),
      relRow('Join','⋈','Order ID = item order ID',selected.length,joinedItems.length,3,2,'Hash join'),
      relRow('Group + sum','γ','Product ID; sum Quantity',joinedItems.length,grouped.length,3,2,'Hash group + sum'),
    ],
    labels,
  };
}
function relUniqueBuyers(){
  const selected=relSelect(orders,row=>row.region==='West'&&row.total>100);
  const keys=relProject(selected,['customer_id']);
  const unique=relDistinct(keys,'customer_id');
  return {
    title:'Which customers placed a West order over $100?',
    setup:'Keep customer IDs, remove repeats, then look up names. Both inputs are preloaded.',
    cause:'Projection narrows each row without removing repeats in this SQL-style plan. DISTINCT removes the repeated IDs before the name join.',
    steps:[
      relRow('Select','σ','West and Total > $100',orders.length,selected.length,2,1),
      relRow('Project','π','Customer ID only',selected.length,keys.length,1,1),
      relRow('Distinct','δ','One row per customer',keys.length,unique.length,2,1,'Hash deduplicate'),
      relRow('Join','⋈','Look up customer names',unique.length,unique.length,1,1),
    ],
    labels:relNames(unique),
  };
}
function relOverlap(){
  const high=relDistinct(relProject(relSelect(orders,row=>row.total>150),['customer_id']),'customer_id');
  const low=relDistinct(relProject(relSelect(orders,row=>row.total<75),['customer_id']),'customer_id');
  const both=relIntersect(high,low,'customer_id');
  return {
    title:'Who placed an order over $150 and another under $75?',
    setup:'Both inputs are preloaded. Keep customer IDs that appear in both buyer sets.',
    cause:'Intersection matches customer IDs across two sets. It can find a customer with two different orders, which one AND filter on individual orders cannot do. Current upstream Sirius can use a semi join plus deduplication for these integer keys; older builds can fall back to DuckDB.',
    steps:[
      relRow('Two buyer sets','σ / π / δ','IDs: Total > $150 or Total < $75',orders.length,high.length+' + '+low.length,2,1),
      relRow('Intersect','∩','Keep IDs present in both sets',high.length+' + '+low.length,both.length,1,2,'Semi join + dedup'),
      relRow('Join','⋈','Look up customer names',both.length,both.length,1,1),
    ],
    labels:relNames(both),
  };
}
export function evaluateRelationalQuery(id){
  if(id==='rollup')return relRollup();
  if(id==='buyers')return relUniqueBuyers();
  if(id==='overlap')return relOverlap();
  throw new RangeError('Unknown relational query');
}
export const relationalQueryIds=['rollup','buyers','overlap'];
