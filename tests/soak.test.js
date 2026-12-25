// Случайные действия за много дней; сверяем с независимым подсчётом.
const a=require('assert'),T=require('../docs/data.js'),{DAYS}=require('../docs/days.js'),C=require('../docs/core.js'),A=[...T,...DAYS],B=C.bank(A);
let ops=0;for(let run=0;run<300;run++){let s=C.fresh(),day=C.today(new Date(2026,11,24)),ref={},streak=0,last=null,theme=-1,it={};
 for(let k=0;k<40;k++){if(C.open(s,day))theme++;a.equal(s.day.i,theme);
  const r=Math.random();let ids=r<.6?C.daily(s,T,day):r<.8?DAYS[theme%30].q.map((_,i)=>DAYS[theme%30].k+'-'+(i+1)):T[ops%8].q.map((_,i)=>T[ops%8].k+'-'+(i+1));
  a(ids.length<=12&&new Set(ids).size===ids.length);if(r<.6)for(const id of ids)a(!it[id]||(it[id].s<3&&it[id].due<=day),'не к сроку '+id);
  const stop=Math.random()<.2?Math.floor(ids.length/2):ids.length;
  for(const id of ids.slice(0,stop)){const ok=Math.random()<.7;C.grade(s,id,ok,day);ops++;(ref[day]??=[0,0])[ok?0:1]++;
   const x=it[id];if(!ok)it[id]={s:0,due:day+1};else if(!x)it[id]={s:3};else if(x.s<3&&day>=x.due){x.s++;x.due=day+[1,3,7][x.s]}}
  if(stop===ids.length&&ids.length){C.finish(s,day);if(last!==day){streak=last===day-1?streak+1:1;last=day}}
  s=C.load(JSON.stringify(s),B);a.deepEqual(s.log,ref);a.equal(C.streak(s,day),last!==null&&last>=day-1?streak:0);
  a.equal(A.reduce((n,t)=>n+C.stats(s,t).done,0),Object.values(it).filter(x=>x.s===3).length);
  if(Math.random()<.6)day+=Math.random()<.8?1:4}}
console.log('soak ok, ответов:',ops);
