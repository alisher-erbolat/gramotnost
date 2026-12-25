// Поддельный GitHub: проверяем обрывы связи, потерянные ответы сервера и несколько устройств.
const a=require('assert'),T=require('../docs/data.js'),{DAYS}=require('../docs/days.js');global.Core=require('../docs/core.js');const C=Core,Sync=require('../docs/sync.js'),B=C.bank([...T,...DAYS]);
const server=()=>{const s={g:{},n:0,mode:'',hook:null,fetch:async(u,o)=>{const p=new URL(u).pathname,tok=o.headers.Authorization;const R=(st,b)=>({ok:st<300,status:st,headers:{get:()=>null},text:async()=>JSON.stringify(b)});
 if(s.mode==='down')throw Error('net');if(tok!=='Bearer good'&&tok!=='Bearer noscope')return R(401,{});
 if(p==='/gists'&&o.method==='GET')return R(200,Object.values(s.g));
 if(p==='/gists'){if(tok==='Bearer noscope')return R(404,{});const id='g'+(++s.n);s.g[id]={id,created_at:String(s.n),public:JSON.parse(o.body).public,files:JSON.parse(o.body).files};if(s.mode==='lost'){s.mode='';throw Error('lost')}return R(201,s.g[id])}
 const g=s.g[p.split('/')[2]];if(!g)return R(404,{});if(o.method==='PATCH'){if(s.hook)s.hook();Object.assign(g.files,JSON.parse(o.body).files);if(s.mode==='lost'){s.mode='';throw Error('lost')}}return R(200,JSON.parse(JSON.stringify(g)))}};return s};
const dev=srv=>{const mem={},d={st:C.fresh(),last:''};d.store={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v,removeItem:k=>delete mem[k]};
 d.y=Sync({store:d.store,fetch:(u,o)=>srv.fetch(u,o),bank:B,get:()=>d.st,apply:n=>{const c=d.st.cur;Object.assign(d.st,n,{cur:c})},status:s=>d.last=s});return d};
const tot=s=>[Object.values(s.items).reduce((x,i)=>x+i.n,0),Object.values(s.log).reduce((x,l)=>x+l[0]+l[1],0)];
(async()=>{
 let S=server(),x=dev(S),y=dev(S);C.open(x.st,100);for(let i=1;i<=12;i++)C.grade(x.st,'nn-'+i,i%2===0,100);C.finish(x.st,100);
 a.equal(await x.y.connect('bad'),'key');a.equal(x.y.info(),null);a.equal(await x.y.connect('noscope'),'right');a.equal(x.y.info(),null);a.equal(S.n,0);
 a.equal(await x.y.connect('good'),null);a.equal(S.n,1);a.equal(S.g.g1.public,false);a(!JSON.stringify(S.g).includes('good'));
 // то же самое уже перенесли кодом: не задваивается
 y.st=C.unpack(C.pack(x.st),B);await y.y.connect('good');a.deepEqual(tot(y.st),[12,12]);a.equal(S.n,1);
 // пустое новое устройство получает всё
 let z=dev(S);C.open(z.st,101);await z.y.connect('good');a.deepEqual(tot(z.st),[12,12]);a.equal(z.st.streak,1);a.equal(z.st.day.i,1);
 // оба отвечают без связи, потом сводим
 S.mode='down';for(let i=1;i<=3;i++){C.grade(x.st,'tsya-'+i,true,101);C.grade(y.st,'neni-'+i,false,101)}C.grade(x.st,'nn-1',true,101);C.grade(y.st,'nn-1',false,101);
 a.equal(await x.y.now(),'net');S.mode='';await x.y.now();await y.y.now();await x.y.now();a.deepEqual(tot(x.st),[20,20]);a.equal(C.data(x.st),C.data(y.st));a.equal(x.st.items['nn-1'].s,0);
 // запись дошла, ответ потерялся
 C.grade(x.st,'nn-2',true,102);S.mode='lost';a.equal(await x.y.now(),'net');await x.y.now();a.deepEqual(tot(x.st),[21,21]);
 // ответили, пока шла отправка; незаконченное занятие не трогаем
 const cur=x.st.cur={ids:['nn-3'],i:0,miss:[],name:'т'};C.grade(x.st,'nn-3',true,102);S.hook=()=>{S.hook=null;C.grade(x.st,'nn-4',true,102)};await x.y.now();a.equal(x.st.cur,cur);a.deepEqual(tot(x.st),[23,23]);await x.y.now();await y.y.now();a.deepEqual(tot(y.st),[23,23]);
 // сброс доходит до второго устройства и не воскресает
 x.st=Object.assign(C.fresh(),{ep:5});await x.y.now();C.grade(y.st,'nn-5',true,102);await y.y.now();a.deepEqual(tot(y.st),[0,0]);await x.y.now();a.deepEqual(tot(x.st),[0,0]);
 // заметку удалили: создаём снова из местного прогресса
 C.grade(x.st,'nn-1',true,103);delete S.g.g1;await x.y.now();a.equal(S.n,2);a.deepEqual(tot(x.st),[1,1]);
 // испорченную заметку не затираем
 S.g.g2.files['gramotnost-progress.json'].content='{oops';C.grade(x.st,'nn-2',true,103);a.equal(await x.y.now(),'bad');a.equal(S.g.g2.files['gramotnost-progress.json'].content,'{oops');a.deepEqual(tot(x.st),[2,2]);
 // ключ истёк, вставили новый: счёт не сбивается
 {const q=server(),u=dev(q),v=dev(q);await u.y.connect('good');await v.y.connect('good');C.grade(u.st,'nn-1',true,1);await u.y.now();C.grade(v.st,'nn-1',true,1);
 a.equal(await v.y.connect('bad'),'key');a.equal(v.y.info().token,'good');await v.y.connect('good');a(!('prev' in v.y.info()));await u.y.now();a.deepEqual([tot(u.st),tot(v.st)],[[2,2],[2,2]]);}
 x.y.off();a.equal(x.y.info(),null);
 // случайные истории: три устройства, сбои
 for(let run=0;run<150;run++){S=server();const D=[dev(S),dev(S),dev(S)];let n=0,day=200;const ref={};await D[0].y.connect('good');for(const d of D.slice(1))await d.y.connect('good');
  for(let k=0;k<60;k++){const d=D[Math.random()*3|0];C.open(d.st,day);for(let j=Math.random()*4|0;j>0;j--){const ids=[...B.keys()],ok=Math.random()<.7;C.grade(d.st,ids[Math.random()*20|0],ok,day);n++;(ref[day]??=[0,0])[ok?0:1]++}
   if(Math.random()<.6){S.mode=['','','down','lost'][Math.random()*4|0];await d.y.now();S.mode=''}if(Math.random()<.1)day++}
  for(let q=0;q<2;q++)for(const d of D)await d.y.now();
  for(const d of D){a.deepEqual(tot(d.st),[n,n],'прогон '+run);a.deepEqual(d.st.log,ref);a.equal(C.data(d.st),C.data(D[0].st));a.equal(C.data(C.load(C.data(d.st),B)),C.data(d.st))}}
 console.log('sync ok');
})().catch(e=>{console.log('Error',e.message.slice(0,700),e.stack.split('\n').filter(l=>l.includes('sync.test')).slice(0,2).join());process.exit(1)});
