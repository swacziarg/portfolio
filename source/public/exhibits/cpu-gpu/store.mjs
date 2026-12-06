export const relationships = [
  { id:'customer-order', from:'customers', to:'orders', key:'orders.customer_id', target:'customers.id' },
  { id:'order-item', from:'orders', to:'items', key:'order_items.order_id', target:'orders.id' },
  { id:'product-item', from:'products', to:'items', key:'order_items.product_id', target:'products.id' },
];

export const schema = {
  customers: { note: 'One customer can place many orders.' },
  orders: { note: 'Many orders can belong to one customer. One order can contain many order items.' },
  products: { note: 'One product can appear in many order items.' },
  items: { note: 'Each item belongs to one order and points to one product.' },
};

const prices=[128,63,100,41,164,92,234,69,57,103,137,45,127,99,72,154,104,82,183,133,59,102,101,22];
export const customers=Array.from({length:12},(_,i)=>({id:i+1,name:'Customer '+(i+1),email:'customer'+(i+1)+'@example.com'}));
export const products=[{id:1,name:'Rope',category:'climbing'},{id:2,name:'Mug',category:'home'},{id:3,name:'Harness',category:'climbing'},{id:4,name:'Notebook',category:'office'}];
export const orders=Array.from({length:60},(_,i)=>({id:i+1,customer_id:i%12+1,total:prices[i%24],region:i%3===0?'West':'East'}));
export const items=orders.flatMap(order=>[
  {order_id:order.id,product_id:order.id%4+1,quantity:1},
  {order_id:order.id,product_id:(order.id+2)%4+1,quantity:2},
]);
export const datasets={small:orders.slice(0,6),large:orders.slice(0,24),warehouse:orders};
const productsById=new Map(products.map(product=>[product.id,product]));
const itemsByOrder=new Map();
for(const item of items){
  if(!itemsByOrder.has(item.order_id))itemsByOrder.set(item.order_id,[]);
  itemsByOrder.get(item.order_id).push(item);
}
export function joined(rows){
  return rows.flatMap(order=>itemsByOrder.get(order.id).map(item=>({order,item,product:productsById.get(item.product_id)})));
}
export function orderInScope(order,query){
  return query.type!=='lookup' ? (!query.west || order.region==='West') : order.id===query.id;
}
export function matchingIds(rows,query) {
  if(query.type==='sort')return [...rows].sort((a,b)=>b.total-a.total||a.id-b.id).map(row=>row.id);
  if(query.type==='lookup')return rows.filter(row=>row.id===query.id).map(row=>row.id);
  const candidates=rows.filter(row=>orderInScope(row,query)&&row.total>query.cutoff);
  if(query.type!=='join')return candidates.map(row=>row.id);
  return [...new Set(joined(candidates).filter(pair=>pair.product.category==='climbing').map(pair=>pair.order.id))];
}
