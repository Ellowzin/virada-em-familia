// Regras do jogo. Roda só no aparelho principal, que manda o estado para todos os celulares.
(function(root){
const C=typeof module!=="undefined"?require("./content.js"):{CONTENT,GAMES,ORDER,TEAMS};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const rid=()=>Math.random().toString(36).slice(2,10);
const fotoOk=d=>typeof d==="string"&&d.length<40000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d);
const GRACE=1300, OFFLINE=14000, MAXP=40;
const COUNT={rapida:{q:3,mime:1,clock:1},normal:{q:5,mime:2,clock:2},longa:{q:8,mime:3,clock:2}};
class Engine{
 // out(kind,pid,obj): "state" vai para todos, "priv" só para um celular
 constructor(o){this.out=o.out;this.store=o.store;this.speed=o.speed||1;this.solo=!!o.solo;this.boss=o.boss||null;
  this.sid=rid();this.v=0;this.fotos={};this.match=rid();this.players=[];this.phase="lobby";this.mode="solo";this.nTeams=2;this.len="normal";
  this.games=C.ORDER.slice();this.tscore=[0,0,0,0];this.until=0;this.paused=0;this.plan=[];this.gi=0;this.qi=0;this.q=null;this.res=null;this.ans={};this.taps={};this.hits=[];
  if(o.saved)this.restore(o.saved);
  this.timer=setInterval(()=>this.tick(),100);this.beat=setInterval(()=>this.push(),2000)}
 stop(){clearInterval(this.timer);clearInterval(this.beat);clearTimeout(this._p)}
 save(){return{sid:this.sid,v:this.v,players:this.players,mode:this.mode,nTeams:this.nTeams,len:this.len,games:this.games,at:Date.now()}}
 // Ao reabrir a página, a sala volta para a espera com as mesmas pessoas
 restore(s){this.sid=s.sid;this.v=s.v+1000;this.mode=s.mode;this.nTeams=s.nTeams;this.len=s.len;this.games=s.games;
  this.players=s.players.map(p=>({...p,f:null,s:0,seen:0}))}
 on(p){return Date.now()-p.seen<OFFLINE}
 online(){return this.players.filter(p=>this.on(p))}
 get(i){return this.players.find(p=>p.i===i)}
 leader(){if(this.boss)return this.boss;const p=this.online()[0];return p?p.i:null}
 left(){if(!this.until)return null;return Math.max(0,(this.paused?this.pLeft:this.until-Date.now())-(this.phase==="play"?GRACE:0))}
 qid(){return this.match+"."+this.gi+"."+this.qi}
 state(){const g=this.plan[this.gi];return{t:"state",sid:this.sid,v:++this.v,phase:this.phase,mode:this.mode,nTeams:this.nTeams,len:this.len,games:this.games,
  players:this.players.map(p=>({i:p.i,n:p.n,a:p.a,f:p.f||undefined,t:p.t,s:p.s,on:this.on(p)})),ts:this.tscore.slice(0,this.nTeams),leader:this.leader(),
  left:this.left(),paused:!!this.paused,game:g?{k:g.k,i:this.gi,of:this.plan.length}:null,qid:this.qid(),q:this.q,
  done:Object.keys(this.ans),taps:this.phase==="play"&&this.q&&this.q.type==="tap"?this.taps:undefined,hits:this.q&&this.q.type==="mime"?this.hits:undefined,res:this.res,hall:this.phase==="end"||this.phase==="lobby"?this.hall().slice(0,8):undefined}}
 push(){clearTimeout(this._p);this._p=null;this._last=Date.now();this.out("state",null,this.state());if(!this.solo)this.store&&this.store.set("sala",this.save())}
 soon(ms=150){if(!this._p)this._p=setTimeout(()=>this.push(),ms)}
 set(phase,ms){this.phase=phase;this.until=ms?Date.now()+ms/this.speed:0;if(this.paused)this.pLeft=ms;this.push()}
 pause(on){if(on&&!this.paused){this.paused=1;this.pLeft=this.until?this.until-Date.now():0}
  else if(!on&&this.paused){this.paused=0;if(this.until)this.until=Date.now()+this.pLeft}this.push()}
 tick(){const n=this.online().length;if(n!==this._n){this._n=n;this.soon()}
  if(this.paused||!this.until)return;
  if(this.phase==="play"&&this.q&&this.q.type!=="tap"&&this.q.type!=="mime"){const o=this.online();if(o.length&&o.every(p=>p.i in this.ans)&&this.until-Date.now()>600)this.until=Date.now()+600}
  if(Date.now()>=this.until)this.next()}
 // ---- mensagens dos celulares
 recv(m){if(!m||typeof m!=="object"||typeof m.i!=="string"||m.i.length>24)return;let p=this.get(m.i);
  if(p){const was=this.on(p);p.seen=Date.now();if(!was)this.soon()}
  switch(m.t){
  case"hello":{const n=String(m.n||"").trim().slice(0,14)||"Convidado",a=String(m.a||"🎉").slice(0,8);
   if(!p){if(this.players.length>=MAXP)return;p={i:m.i,n,a,t:this.smallTeam(),s:0,seen:Date.now()};this.players.push(p)}
   let nn=n,k=2;while(this.players.some(x=>x!==p&&x.n.toLowerCase()===nn.toLowerCase()))nn=n.slice(0,12)+" "+k++;p.n=nn;p.a=a;this.soon(60);this.sendPriv(p.i);break}
  // Fotos vão em mensagens separadas do estado e ficam só na memória do aparelho principal
  case"foto":if(!p)break;if(m.d==null){p.f=null;delete this.fotos[p.i];this.soon(60)}
   else if(typeof m.f==="string"&&m.f.length<=16&&fotoOk(m.d)&&p.f!==m.f){p.f=m.f;this.fotos[p.i]={f:m.f,d:m.d};this.out("foto",null,{t:"foto",f:m.f,d:m.d});this.soon(60)}break;
  case"pede":{const x=p&&Object.values(this.fotos).find(x=>x.f===m.f);if(x)this.out("priv",p.i,{t:"foto",f:x.f,d:x.d});break}
  case"bye":this.kick(m.i);break;
  case"team":if(p&&this.phase==="lobby"&&Number.isInteger(m.team)&&m.team>=0&&m.team<this.nTeams){p.t=m.team;this.soon(60)}break;
  case"ans":if(p&&this.live(m)&&!(p.i in this.ans)&&(this.q.type==="choice"||this.q.type==="clock")){
    const v=Number(m.v),ms=Number(m.ms);if(!Number.isFinite(v)||!Number.isFinite(ms))break;
    if(this.q.type==="choice"&&!(Number.isInteger(v)&&v>=0&&v<this.q.opts.length))break;
    this.ans[p.i]={v,ms:Math.max(0,ms)};this.soon()}break;
  case"tap":if(p&&this.live(m)&&this.q.type==="tap"){const n=Math.min(200,Math.floor(Number(m.n)||0));if(n>(this.taps[p.i]||0)){this.taps[p.i]=n;this.soon(350)}}break;
  case"mime":if(p&&this.live(m)&&this.q.type==="mime"&&p.i===this.q.actor&&m.w===this.wi){
    if(m.act==="hit"){const who=this.mode==="solo"?this.get(m.who):null;if(this.mode==="solo"&&(!who||who===p))break;this.hits.push({w:this.words[this.wi],who:who?who.i:null})}
    this.wi=(this.wi+1)%this.words.length;this.sendPriv(p.i);this.soon(40)}else if(p)this.sendPriv(p.i);break;
  case"ctl":if(m.i!==this.leader())break;
    if(m.cmd==="start"&&this.phase==="lobby")this.start();
    else if(m.cmd==="next"&&m.q===this.qid()+this.phase&&["reveal","score","intro"].includes(this.phase))this.next();
    else if(m.cmd==="lobby"&&this.phase==="end")this.lobby();break}}
 live(m){return this.phase==="play"&&!!this.q&&!this.paused&&m.q===this.qid()}
 kick(i){delete this.fotos[i];this.players=this.players.filter(p=>p.i!==i);this.push()}
 sendPriv(i){if(this.phase==="play"&&this.q&&this.q.type==="mime"&&this.q.actor===i)this.out("priv",i,{t:"priv",q:this.qid(),w:this.wi,word:this.words[this.wi]})}
 smallTeam(){let b=0,bn=1e9;for(let t=0;t<this.nTeams;t++){const n=this.players.filter(p=>p.t===t).length;if(n<bn){bn=n;b=t}}return b}
 cfg(c){Object.assign(this,c);if(c.nTeams)this.players.forEach(p=>{if(p.t>=this.nTeams){p.t=-1;p.t=this.smallTeam()}});this.push()}
 mixTeams(){shuffle(this.players).forEach((p,k)=>p.t=k%this.nTeams);this.push()}
 // ---- partida
 pick(k,list,n){ // evita repetir perguntas entre partidas
  const key="usadas-"+k;let used=(this.store&&this.store.get(key))||[];const id=x=>Array.isArray(x)?x[0]:x;
  let free=list.filter(x=>!used.includes(id(x)));if(free.length<n){used=[];free=list}
  const r=shuffle(free).slice(0,n);this.store&&this.store.set(key,used.concat(r.map(id)));return r}
 familia(){return((this.store&&this.store.get("familia"))||[])}
 available(){const n=this.online().length;return C.ORDER.filter(k=>this.games.includes(k)&&(k!=="familia"||this.familia().length)&&(k!=="maioria"||n>=3)&&(k!=="mimica"||n>=2))}
 start(){const on=this.online();if(!on.length)return;const L=COUNT[this.len]||COUNT.normal;
  if(this.mode==="teams")for(let t=0;t<this.nTeams;t++)if(!on.some(p=>p.t===t)){on.forEach((p,k)=>p.t=k%this.nTeams);break}
  this.match=rid();this.players.forEach(p=>p.s=0);this.tscore=[0,0,0,0];this.gi=0;this.qi=-1;
  this.plan=this.available().map(k=>{let qs;
   if(k==="quiz"||k==="familia"||k==="emoji")qs=this.pick(k,k==="familia"?this.familia():C.CONTENT[k],L.q).map(x=>this.choice(k,x));
   else if(k==="vf")qs=this.pick(k,C.CONTENT.vf,L.q).map(x=>({type:"choice",text:x[0],opts:["Verdade","Mentira"],ok:x[1]?0:1,why:x[2]}));
   else if(k==="maioria")qs=this.pick(k,C.CONTENT.maioria,Math.min(L.q,5)).map(x=>({type:"vote",text:x}));
   else if(k==="brinde")qs=[{type:"tap"}];
   else if(k==="relogio")qs=shuffle([5,6,7,8,9,10]).slice(0,L.clock).map(s=>({type:"clock",target:s*1000}));
   else{const N=this.mode==="teams"?this.nTeams*Math.max(1,L.mime-1):Math.min(on.length,L.mime);
    const act=[];if(this.mode==="teams"){const by=[...Array(this.nTeams)].map((_,t)=>shuffle(on.filter(p=>p.t===t)));for(let j=0;j<N;j++){const b=by[j%this.nTeams];act.push(b[Math.floor(j/this.nTeams)%b.length].i)}}
    else shuffle(on).slice(0,N).forEach(p=>act.push(p.i));
    qs=act.map(i=>({type:"mime",actor:i}))}
   return{k,qs}});
  if(!this.plan.length)return;
  this.intro()}
 choice(k,x){const opts=shuffle(x.slice(1));return{type:"choice",text:k==="emoji"?"":x[0],emoji:k==="emoji"?x[0]:undefined,opts,ok:opts.indexOf(x[1])}}
 intro(){this.qi=-1;this.q=null;this.res=null;this.ans={};this.set("intro",6500)}
 play(){const g=this.plan[this.gi];const src=g.qs[this.qi];this.ans={};this.taps={};this.hits=[];this.res=null;this.ok=src.ok;this.why=src.why;
  let dur=C.GAMES[g.k].dur;const q={type:src.type,n:this.qi+1,of:g.qs.length};
  if(src.type==="choice"){q.text=src.text;q.emoji=src.emoji;q.opts=src.opts}
  if(src.type==="vote"){const c=this.online();this.cands=c.map(p=>p.i);q.type="choice";q.vote=1;q.text=src.text;q.opts=c.map(p=>p.n);q.ids=c.map(p=>p.i)}
  if(src.type==="clock")q.target=src.target;
  if(src.type==="mime"){let act=this.get(src.actor);
   if(!act||!this.on(act)){const alt=this.online().filter(p=>this.mode!=="teams"||!act||p.t===act.t);act=alt[0]}
   if(!act){this.q=null;return this.set("play",10)} // ninguém disponível: pula a vez
   q.actor=act.i;q.team=act.t;this.words=this.pick("mimica",C.CONTENT.mimica,20);this.wi=0}
  q.dur=dur;this.q=q;this.set("play",dur+GRACE);if(q.type==="mime")this.sendPriv(q.actor)}
 score(){const q=this.q,g={},r={gain:g};if(!q)return{gain:{}};const on=this.players.filter(p=>this.on(p)||p.i in this.ans||p.i in this.taps);on.forEach(p=>g[p.i]=0);
  if(q.type==="choice"){r.picks={};for(const i in this.ans)r.picks[i]=this.ans[i].v;
   if(q.vote){const c=q.opts.map(()=>0);for(const i in this.ans)c[this.ans[i].v]++;const m=Math.max(...c);r.ok=m?c.map((x,k)=>x===m?k:-1).filter(k=>k>=0):[];for(const i in this.ans)if(r.ok.includes(this.ans[i].v))g[i]=500}
   else{r.ok=[this.ok];r.why=this.why;for(const i in this.ans)if(this.ans[i].v===this.ok)g[i]=500+Math.round(500*Math.max(0,1-this.ans[i].ms/q.dur))}}
  if(q.type==="clock"){r.vals={};for(const i in this.ans){const v=this.ans[i].v;r.vals[i]=v;g[i]=Math.max(0,Math.round(1000-Math.abs(v-q.target)/3))}}
  if(q.type==="tap"){r.vals={...this.taps};const m=Math.max(1,...Object.values(this.taps));for(const i in this.taps)g[i]=Math.round(1000*this.taps[i]/m)}
  if(q.type==="mime"){r.hits=this.hits;this.hits.forEach(h=>{if(this.mode==="teams")on.filter(p=>p.t===q.team).forEach(p=>g[p.i]+=250);else{if(!(q.actor in g))g[q.actor]=0;g[q.actor]+=150;if(h.who in g)g[h.who]+=250}})}
  this.players.forEach(p=>p.s+=g[p.i]||0);
  // O time ganha a média de quem jogou, para times de tamanhos diferentes ficarem justos
  if(this.mode==="teams"){r.tgain=[];for(let t=0;t<this.nTeams;t++){const m=on.filter(p=>p.t===t);const a=m.length?Math.round(m.reduce((s,p)=>s+g[p.i],0)/m.length):0;r.tgain.push(a);this.tscore[t]+=a}}
  return r}
 next(){switch(this.phase){
  case"intro":this.qi=0;this.play();break;
  case"play":{this.res=this.score();this.set("reveal",this.q&&this.q.type==="mime"?8000:this.why?8500:7000);break}
  case"reveal":if(this.qi+1<this.plan[this.gi].qs.length){this.qi++;this.play()}else if(this.gi+1<this.plan.length)this.set("score",10000);else this.finish();break;
  case"score":this.gi++;this.intro();break}}
 finish(){const rank=this.players.slice().sort((a,b)=>b.s-a.s);const best=rank[0]?rank[0].s:0;const tb=Math.max(...this.tscore.slice(0,this.nTeams));
  if(!this.solo&&this.store){const h=this.store.get("ranking")||{};rank.forEach(p=>{if(!this.on(p)&&!p.s)return;const k=p.n.toLowerCase();const e=h[k]||{n:p.n,w:0,m:0,p:0,b:0};e.n=p.n;e.a=p.a;e.m++;e.p+=p.s;e.b=Math.max(e.b,p.s);
    if(best>0&&(this.mode==="teams"?this.tscore[p.t]===tb:p.s===best))e.w++;h[k]=e});this.store.set("ranking",h)}
  this.set("end",0)}
 hall(){const h=(this.store&&!this.solo&&this.store.get("ranking"))||{};return Object.values(h).sort((a,b)=>b.p-a.p)}
 lobby(){this.players=this.players.filter(p=>this.on(p));this.players.forEach(p=>p.s=0);this.tscore=[0,0,0,0];this.plan=[];this.q=this.res=null;this.ans={};this.gi=0;this.qi=0;this.set("lobby",0)}
}
root.Engine=Engine;if(typeof module!=="undefined")module.exports=Engine;
})(typeof window!=="undefined"?window:globalThis);
