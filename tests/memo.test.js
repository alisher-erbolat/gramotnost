global.TOPICS=require('../docs/data.js');
const n=TOPICS.map(t=>t.q.length);require('vm').runInThisContext(require('fs').readFileSync(__dirname+'/../docs/memo.js','utf8')+';if(Object.values(MEMO).some((a,i)=>a.length!==12))throw 1');
TOPICS.forEach(t=>t.q.forEach((q,i)=>{if(!q.m||q.m.includes("'"))throw t.k+i}));console.log('memo ok',n.join());
