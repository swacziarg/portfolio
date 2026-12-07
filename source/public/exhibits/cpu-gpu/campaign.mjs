export const basic={type:'filter',cutoff:100};
export const west={type:'filter',west:true,cutoff:100};
export const climbing={type:'join',west:true,cutoff:100};

const cpu={label:'CPU',device:'cpu'};
const gpu={label:'GPU',device:'gpu'};

export const lessons=[
 {title:'Small query', question:'Same query. Who finishes first?', size:'small',query:basic,
  options:[cpu,gpu], action:'Watch both',
  takeaway:'The CPU finishes while the GPU is still checking. The GPU lost time before its workers started.'},
 {title:'More rows',question:'Same query. Who finishes first?',size:'large',query:basic,
  options:[cpu,gpu],action:'Watch both',
  takeaway:'The GPU saves more on checking than it spends on copying and launching.'},
 {title:'Limited memory',question:'What if the input won’t fit?',size:'warehouse',query:basic,
  options:[{...gpu,label:'Half the GPU memory',half:true},{...gpu,label:'All the GPU memory'}],action:'Compare batch sizes',metric:'batches',
  takeaway:'Less GPU memory means more shuttle trips and more launches.'},
 {title:'Send less',question:'Can the CPU make the GPU’s job smaller?',size:'warehouse',query:west,
  options:[{...gpu,label:'Send full rows'},{...gpu,label:'Keep West, send needed fields',early:true,project:true}],action:'Compare what gets sent',metric:'payload',
  takeaway:'The CPU does a little prep. The GPU gets fewer rows and fewer fields.'},
 {title:'Join order',question:'Why filter before joining?',size:'warehouse',query:climbing,
  options:[{...gpu,label:'Join before filtering'},{...gpu,label:'Filter before joining',early:true}],action:'Compare join plans',metric:'join',
  takeaway:'Filter first and fewer order-item pairs reach the join. Both plans count orders, not items.'},
 {title:'Already on GPU',question:'What if the rows are already on the GPU?',size:'warehouse',query:{...west,cutoff:125},
  options:[{...gpu,label:'Starts in CPU memory',early:true,project:true},{...gpu,label:'Starts in GPU memory',early:true,project:true,reuse:true}],action:'Compare with and without reuse',metric:'reuse',
  takeaway:'GPU-native databases can keep frequently used data in GPU memory. Resident rows skip the inbound copy. Rows that aren’t resident still have to get there.'},
];
export const jobs=[
 {id:'lookup',name:'Find order #3',size:'small',query:{type:'lookup',id:3}},
 {id:'sales100',name:'West sales over $100',size:'warehouse',query:west},
 {id:'catalog',name:'West climbing orders over $100',size:'warehouse',query:climbing},
 {id:'scan',name:'Rank orders by total',size:'warehouse',query:{type:'sort'}},
 {id:'sales125',name:'West sales over $125',size:'warehouse',query:{...west,cutoff:125}},
];
