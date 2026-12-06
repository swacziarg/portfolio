export const basic={type:'filter',cutoff:100};
export const west={type:'filter',west:true,cutoff:100};
export const climbing={type:'join',west:true,cutoff:100};

const cpu={label:'CPU',device:'cpu'};
const gpu={label:'GPU',device:'gpu'};

export const lessons=[
 {title:'Small query', question:'Why can the CPU finish first?', size:'small',query:basic,
  options:[cpu,gpu], action:'Watch both',
  takeaway:'The CPU checks two groups of three. The GPU checks all six at once, but copying the input and launching the work cost more than it saves.'},
 {title:'More rows',question:'When do more workers pay off?',size:'large',query:basic,
  options:[cpu,gpu],action:'Watch both',
  takeaway:'The GPU’s nine modeled workers finish the filter in fewer groups. Here that saves enough time to cover the copy and launch.'},
 {title:'Limited memory',question:'What if the input won’t fit?',size:'warehouse',query:basic,
  options:[{...gpu,label:'Half the GPU memory',half:true},{...gpu,label:'All the GPU memory'}],action:'Compare batch sizes',metric:'batches',
  takeaway:'Less space means more batches. Each batch adds another copy setup and launch. All the rows still get checked.'},
 {title:'Send less',question:'Can the CPU make the GPU’s job smaller?',size:'warehouse',query:west,
  options:[{...gpu,label:'Send full rows'},{...gpu,label:'Keep West, send needed fields',early:true,project:true}],action:'Compare what gets sent',metric:'payload',
  takeaway:'The CPU narrows the input to West orders and keeps only the ID and total. That costs CPU time but reduces what crosses to the GPU.'},
 {title:'Join order',question:'Why filter before joining?',size:'warehouse',query:climbing,
  options:[{...gpu,label:'Join before filtering'},{...gpu,label:'Filter before joining',early:true}],action:'Compare join plans',metric:'join',
  takeaway:'Both plans count distinct orders, not order items. Filtering orders first means fewer item rows enter the join, without changing which orders match.'},
 {title:'Reuse a copy',question:'What if the rows are already on the GPU?',size:'warehouse',query:{...west,cutoff:125},
  options:[{...gpu,label:'No saved copy',early:true,project:true},{...gpu,label:'Reuse West rows',early:true,project:true,reuse:true}],action:'Compare with and without reuse',metric:'reuse',
  takeaway:'The saved input contains West orders, not the old count. Change the minimum from $100 to $125 and the GPU still checks the rows, but it doesn’t copy them again.'},
];
export const jobs=[
 {id:'lookup',name:'Find order #3',size:'small',query:{type:'lookup',id:3}},
 {id:'sales100',name:'West sales over $100',size:'warehouse',query:west},
 {id:'catalog',name:'West climbing orders over $100',size:'warehouse',query:climbing},
 {id:'scan',name:'Rank orders by total',size:'warehouse',query:{type:'sort'}},
 {id:'sales125',name:'West sales over $125',size:'warehouse',query:{...west,cutoff:125}},
];
