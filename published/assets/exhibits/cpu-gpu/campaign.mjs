export const basic = { type:'filter', cutoff:100 };
export const west = { type:'filter', west:true, cutoff:100 };
export const climbing = { type:'join', west:true, cutoff:100 };
export const campaign = [
  {title:'Meet the store', size:'small', query:basic, prompt:'How many orders cost more than $100?', next:'Pick a processor'},
  {title:'A little work', size:'small', query:basic, hint:'Drag the highlighted filter to a processor, or tap CPU or GPU. Then press Run query.', next:'Try more orders'},
  {title:'A lot of work', size:'large', query:basic, hint:'Same question, four times as many orders. Run it on both processors.', next:'Find room for more'},
  {title:'Not enough space', size:'warehouse', query:basic, hint:'60 orders won’t all fit on the GPU. Run small batches, then use the full tray.', next:'Send less data'},
  {title:'Work smarter', size:'warehouse', query:west, prompt:'How many West orders cost more than $100?', hint:'Try sending less: keep only West rows, or copy only the fields this query needs.', next:'Join the tables'},
  {title:'Connected data', size:'warehouse', query:climbing, prompt:'How many West orders over $100 include a climbing product?', hint:'Order items link orders to products. Try filtering orders before the join, then compare joining first.', next:'Keep a copy'},
  {title:'Repeated questions', size:'warehouse', query:west, prompt:'How many West orders pass the dashboard’s price cutoff?', hint:'Run the GPU with West rows pinned. Change the cutoff and run again without copying them back.', next:'Take on the mixed workload'},
  {title:'The workload challenge', size:'warehouse', query:west, hint:'Route each job, choose what to keep in GPU memory, and compare whole-workload times.'},
];
export const jobs = [
  { id:'lookup', name:'Find order #3', size:'small', query:{type:'lookup',id:3} },
  { id:'sales100', name:'West sales > $100', size:'warehouse', query:west },
  { id:'catalog', name:'Climbing product analysis', size:'warehouse', query:climbing },
  { id:'scan', name:'Rank orders by total', size:'warehouse', query:{type:'sort'} },
  { id:'sales125', name:'West sales > $125', size:'warehouse', query:{...west,cutoff:125} },
];
