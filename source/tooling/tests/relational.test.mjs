import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateRelationalQuery, relationalQueryIds } from '../../public/exhibits/cpu-gpu/relational.mjs';
import { simulateFactoryCompare } from '../../public/exhibits/cpu-gpu/compare.mjs';
import { customers, items, orders, products } from '../../public/exhibits/cpu-gpu/store.mjs';

test('sales rollup keeps qualifying orders, joins every matching item, and sums units',()=>{
  const actual=evaluateRelationalQuery('rollup');
  const accepted=orders.filter(order=>order.region==='West'&&order.total>100);
  const expected=products.map(product=>{
    let units=0;
    for(const order of accepted)for(const item of items){
      if(item.order_id===order.id&&item.product_id===product.id)units+=item.quantity;
    }
    return product.name+' '+units+' units';
  });
  assert.deepEqual(actual.labels,expected);
  assert.deepEqual(actual.steps.map(({from,to})=>[from,to]),[[60,17],[17,34],[34,4]]);
});

test('projection retains bag multiplicity until the explicit distinct operator',()=>{
  const actual=evaluateRelationalQuery('buyers');
  const names=customers.filter(person=>orders.some(row=>row.customer_id===person.id&&row.total>100&&row.region==='West')).map(person=>person.name);
  assert.deepEqual(actual.labels,names);
  assert.deepEqual(actual.steps.map(({from,to})=>[from,to]),[[60,17],[17,17],[17,4],[4,4]]);
});

test('intersection combines predicates on separate orders, not the same row',()=>{
  const actual=evaluateRelationalQuery('overlap');
  const names=customers.filter(person=>orders.some(row=>row.customer_id===person.id&&row.total>150)&&
    orders.some(row=>row.customer_id===person.id&&row.total<75)).map(person=>person.name);
  assert.deepEqual(actual.labels,names);
  assert.deepEqual(names,['Customer 4']);
  assert.equal(actual.steps[1].to,1);
});

for(const id of relationalQueryIds){
  test('operator indices drive both machine lanes: '+id,()=>{
    const plan=evaluateRelationalQuery(id);
    for(const device of ['cpu','gpu']){
      const states=Array.from({length:48},(_,i)=>simulateFactoryCompare(id,i/4)[device]);
      assert.deepEqual([...new Set(states.filter(x=>x.phase==='work').map(x=>x.operator))],plan.steps.map((_,i)=>i));
      assert.ok(simulateFactoryCompare(id,12)[device].complete>0);
    }
  });
}
