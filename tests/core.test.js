const a=require('assert'),T=require('../docs/data.js'),C=require('../docs/core.js'),B=C.bank(T);
a.equal(T.length,8);T.forEach(t=>a.equal(t.q.length,12,t.k));a.equal(B.size,96);
for(const q of B.values()){a(q.w,q.id);
 if(q.t==='pick'){a.equal((q.q.match(/_+/g)||[]).length,1,q.id);a.equal(new Set(q.o).size,q.o.length)}
 else if(q.t==='err'){const e=C.errs(q.q);a(e.words[e.at].includes(e.bad));a.notEqual(e.bad,e.good)}
 else if(q.t==='stress'){const s=C.stress(q.q);a('аеиоуыэюя'.includes(s.word[s.at]),q.id);a(q.c.toLowerCase().includes(s.word),q.id)}
 else a.equal(q.t,'commas')}
let s=C.fresh(),id='tsya-1';
C.grade(s,id,false,100);a.equal(s.items[id].due,101);C.grade(s,id,true,100);a.equal(s.items[id].due,101);a.equal(s.items[id].s,0);
C.grade(s,id,true,101);a.equal(s.items[id].due,104);C.grade(s,id,true,104);a.equal(s.items[id].due,111);
C.grade(s,id,false,111);a.equal(s.items[id].due,112);C.grade(s,id,true,112);C.grade(s,id,true,115);C.grade(s,id,true,122);a.equal(s.items[id].s,3);a.deepEqual(C.due(s,999),[]);
s=C.fresh();a.equal(C.daily(s,T,1).length,12);a.equal(new Set(C.daily(s,T,1).map(i=>i.split('-')[0])).size,8);
C.grade(s,'nn-5',false,1);a(!C.daily(s,T,1).includes('nn-5'));a.equal(C.daily(s,T,2)[0],'nn-5');
for(const i of B.keys())C.grade(s,i,false,1);a.equal(C.daily(s,T,2).length,12);a.equal(C.daily(s,T,1).length,0);
s=C.fresh();C.finish(s,10);C.finish(s,10);a.equal(s.streak,1);C.finish(s,11);a.equal(C.streak(s,12),2);a.equal(C.streak(s,13),0);C.finish(s,13);a.equal(s.streak,1);
for(const r of [null,'','{','[]','5','{"v":1,"items":{"zzz-1":{"n":1,"e":0,"s":3}},"cur":{"ids":["nope"],"i":0,"miss":[]}}'])a.deepEqual(C.load(r,B),C.fresh());
C.grade(s,'nn-1',false,5);a.deepEqual(C.load(JSON.stringify(s),B),s);
a.equal(C.today(new Date(2026,11,31,23,59))+1,C.today(new Date(2027,0,1,0,1)));
const{DAYS,HACKS}=require('../docs/days.js');a.equal(DAYS.length,30);a.equal(HACKS.length,30);
const DB=C.bank(DAYS);a.equal(DB.size,90);for(const q of DB.values()){a(q.w&&q.m&&!/'/.test(q.w+q.m+(q.o||'')),q.id);if(q.t==='pick'){a.equal((q.q.match(/_+/g)||[]).length,1,q.id);a.notEqual(q.o[0],q.o[1])}}
let g=C.fresh();C.grade(g,'nn-1',true,50);C.grade(g,'nn-1',false,50);C.grade(g,'nn-2',false,48);const H=C.history(g,50,4);
a.deepEqual(H.map(x=>[x.d,x.ok,x.bad,x.all]),[[47,0,0,0],[48,0,1,1],[49,0,0,0],[50,1,1,2]]);a.deepEqual(C.load(JSON.stringify(g),B).log,g.log);
a.deepEqual(C.load('{"v":1,"items":{},"log":{"x":[1,1],"5":[-1,0],"6":"a","7":[2,1]}}',B).log,{7:[2,1]});
// Ответы, данные до появления графика, относятся к 24.12.2026 (день создания сайта).
{const D0=C.today(new Date(2026,11,24)),o=C.fresh();for(let i=1;i<=12;i++)C.grade(o,'nn-'+i,i%2===0,D0);
const old=JSON.parse(JSON.stringify(o));delete old.log;let r=C.load(JSON.stringify(old),B);a.deepEqual(r.log,{[D0]:[6,6]},'старые ответы в графике');
for(let i=1;i<=12;i++)C.grade(r,'tsya-'+i,true,D0);a.deepEqual(r.log[D0],[18,6]);
r=C.load(JSON.stringify(r),B);r=C.load(JSON.stringify(r),B);a.deepEqual(r.log,{[D0]:[18,6]},'повторная загрузка не удваивает');
// уже есть 12 записанных и 12 потерянных, как у пользователя
const u=JSON.parse(JSON.stringify(r));u.log={[D0]:[6,6]};a.deepEqual(C.load(JSON.stringify(u),B).log[D0],[18,6]);
C.grade(r,'nn-1',true,D0+1);a.deepEqual(C.load(JSON.stringify(r),B).log,{[D0]:[18,6],[D0+1]:[1,0]});}
{const p=C.fresh();C.open(p,70);C.grade(p,'nn-1',false,70);C.grade(p,'nn-2',true,70);C.finish(p,70);p.cur={ids:['nn-1'],i:0,miss:[],name:'Тест'};
const code=C.pack(p);a(/^GRAM1\.[\w+/=]+$/.test(code));a.deepEqual(C.unpack(code,B),{...p,cur:null});a.deepEqual(C.unpack(' '+code.replace(/(.{20})/g,'$1\n')+'\n',B),{...p,cur:null});
for(const x of['','abc','GRAM1.','GRAM1.%%%',code.slice(0,-20),code.slice(5),'GRAM1.'+btoa('{"v":2,"items":{}}'),'GRAM1.'+btoa('null'),'GRAM1.'+btoa('{"v":1}')])a.equal(C.unpack(x,B),null,x);}
let z=C.fresh();a(C.open(z,50));a.equal(z.day.i,0);a(!C.open(z,50));a(!C.open(z,49));a(C.open(z,51));a.equal(z.day.i,1);C.open(z,60);a.equal(z.day.i,2);
a.deepEqual(C.load(JSON.stringify(z),B),z);a.equal(C.load('{"v":1,"items":{},"day":{"i":-1,"d":"x"}}',B).day,null);
console.log('ok');for(const q of DB.values())console.log(q.id,C.right(q));if(process.argv[2])for(const q of B.values())console.log(q.id,C.right(q));
