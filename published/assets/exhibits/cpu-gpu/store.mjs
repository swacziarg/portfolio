export const relationships = [
  { id:'customer-order', from:'customers', to:'orders', key:'orders.customer_id', target:'customers.id' },
  { id:'order-item', from:'orders', to:'items', key:'order_items.order_id', target:'orders.id' },
  { id:'product-item', from:'products', to:'items', key:'order_items.product_id', target:'products.id' },
];

export const schema = {
  customers: { attributes: 'Name, email', note: 'One customer can place many orders.' },
  orders: { attributes: 'Customer, date, total', note: 'Each order belongs to a customer and contains order items.' },
  products: { attributes: 'Name, price', note: 'One product can appear in many order items.' },
  items: { attributes: 'Order, product, quantity', note: 'Each item links one order to one product.' },
};

export const query = Object.freeze({ table: 'orders', field: 'total', minimum: 100 });

const samples = [128, 63, 100, 41, 164, 92];
const morePrices = [...samples, 234, 69, 57, 103, 137, 45, 127, 99, 72, 154, 104, 82, 183, 133, 59, 102, 101, 22];
const makeDataset = prices => ({
  size: prices.length,
  units: prices.map((price,i)=>({ id:i,label:'$'+price,rows:1,matching:Number(price>query.minimum) })),
});
export const datasets = { small:makeDataset(samples), large:makeDataset(morePrices) };
