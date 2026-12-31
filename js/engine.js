// Regras do jogo. Roda só no aparelho principal, que manda o estado para todos os celulares.
(function(root){
const C=typeof module!=="undefined"?require("./content.js"):{CONTENT,GAMES,ORDER,TEAMS,REACOES,FESTA,TINTAS,PRENDAS,DUELOS,PERGUNTAS};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const rid=()=>Math.random().toString(36).slice(2,10);
const fotoOk=d=>typeof d==="string"&&d.length<40000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d);
const GRACE=1300, OFFLINE=14000, MAXP=40;
const imagemOk=(d,max)=>typeof d==="string"&&d.length<max&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d);
const idOk=f=>typeof f==="string"&&/^[a-z0-9]{6,16}$/.test(f);
const COUNT={rapida:{q:3,mime:1,clock:1,draw:1,duel:2,foto:4},normal:{q:5,mime:2,clock:2,draw:2,duel:3,foto:6},longa:{q:8,mime:3,clock:2,draw:3,duel:4,foto:10}};
// Quantos jogos entram em cada partida. O resto fica para a próxima, sem repetir
const LIMITE={rapida:5,normal:8,longa:99};
// Compara palpites sem ligar para acento, maiúscula, hífen ou espaço
const limpa=t=>String(t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
function dist(a,b){if(Math.abs(a.length-b.length)>2)return 9;let d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]}
// Palpite escrito na mímica e no Cantarola: basta a parte principal da resposta ("pizza" vale "Fazer pizza")
const SOLTAS=["de","da","do","das","dos","em","no","na","com","um","uma","pra","pro","para","os","as","ao","que","meu"];
const partes=t=>String(t).split(/[\s-]+/).map(limpa).filter(x=>x.length>1&&!SOLTAS.includes(x));
const igual=(a,b)=>a===b||b.length>=6&&dist(a,b)<=1||a.length>=5&&b.length>=5&&a.slice(0,5)===b.slice(0,5);
function acerta(x,w,musica){const a=limpa(x),b=limpa(w);if(!a)return false;if(a===b||b.length>=7&&dist(a,b)<=1)return true;
 let q=partes(w);const p=partes(x);if(!musica&&q.length>1&&/(ar|er|ir)$/.test(q[0]))q=q.slice(1);const n=q.filter(y=>p.some(z=>igual(z,y))).length;return q.length>0&&n>=Math.ceil(q.length*(musica?.6:.5))}
const novaConta=()=>({ok:0,ms:0,err:0,tap:0,clk:null,mime:0,draw:0,vot:0,rea:0,seq:0,best:0,due:0});
class Engine{
 // out(kind,pid,obj): "state" vai para todos, "priv" só para um celular
 constructor(o){this.out=o.out;this.store=o.store;this.speed=o.speed||1;this.solo=!!o.solo;this.boss=o.boss||null;
  this.sid=rid();this.v=0;this.fotos={};this.match=rid();this.players=[];this.phase="lobby";this.mode="solo";this.nTeams=2;this.len="normal";
  this.games=C.ORDER.slice();this.tscore=[0,0,0,0];this.until=0;this.paused=0;this.plan=[];this.gi=0;this.qi=0;this.q=null;this.res=null;this.ans={};this.taps={};this.hits=[];this.st={};this.tracos=[];this.chutes=[];this.premios=null;this.roleta=true;this.shot=true;this.rol=null;this.sorteados=[];this.duelados=[];this.antigas={};this.mural=[];this.vezes={};this.vez=0;this.passou=[];this.festa=0;this.prontos=[];this.banidos=new Set();
  if(o.saved)this.restore(o.saved);
  this.timer=setInterval(()=>this.tick(),100);this.beat=setInterval(()=>this.push(),2000)}
 stop(){this.morto=true;clearInterval(this.timer);clearInterval(this.beat);clearTimeout(this._p)}
 save(){return{sid:this.sid,v:this.v,players:this.players,mode:this.mode,nTeams:this.nTeams,len:this.len,games:this.games,gv:3,vezes:this.vezes,roleta:this.roleta,shot:this.shot,at:Date.now(),
  jogo:["intro","play","reveal","score","roleta"].includes(this.phase)?{phase:this.phase,match:this.match,plan:this.plan,gi:this.gi,qi:this.phase==="intro"?(this.ini||0):this.qi,ts:this.tscore,st:this.st,so:this.sorteados}:undefined,
  fim:["podio","end"].includes(this.phase)?{match:this.match,plan:this.plan,gi:this.gi,qi:this.qi,tscore:this.tscore,st:this.st,premios:this.premios}:undefined}}
 // Ao reabrir a página, a sala volta com as mesmas pessoas e, se havia partida, ela segue da próxima pergunta
 restore(s){this.sid=s.sid;this.v=s.v+1000;this.mode=s.mode;this.nTeams=s.nTeams;this.len=s.len;this.roleta=s.roleta!==false;this.shot=s.shot!==false;this.vezes=s.vezes||{};this.games=s.gv===3?s.games:C.ORDER.slice();
  this.players=s.players.map(p=>({...p,f:null,o:null,s:s.jogo||Engine.fimRecente(s)?p.s:0,seen:0}));const j=s.jogo;
  // Recarregou na tela do resultado: ela volta igual, sem somar os pontos no ranking outra vez
  if(!j){if(Engine.fimRecente(s)){Object.assign(this,s.fim);this.set("end",0)}return}
  Object.assign(this,{match:j.match,plan:j.plan,gi:j.gi,tscore:j.ts,st:j.st,sorteados:j.so});let q=j.qi;
  if(j.phase==="reveal")q++;else if(j.phase==="score"||j.phase==="roleta")q=1e9;
  if(q>=this.plan[this.gi].qs.length){q=0;if(++this.gi>=this.plan.length){this.gi--;this.qi=0;return this.finish()}}
  this.espera={n:s.players.filter(p=>s.at-p.seen<OFFLINE).length,ate:Date.now()+30000};this.intro(q)}
 static fimRecente(s){return!!s.fim&&Date.now()-s.at<18e5}
 // O aparelho dormiu (tela bloqueada ou outra aba): o tempo parado não conta para ninguém
 acorda(ms){const a=Date.now();this.players.forEach(p=>{p.seen=Math.min(a,p.seen+ms)});if(this.until&&!this.paused)this.until+=ms;if(this.mt)this.mt.at+=ms}
 // Sem internet no aparelho principal, a partida pausa sozinha e volta quando a conexão voltar
 queda(){if(this.solo||this.paused||this.phase==="lobby"||this.phase==="end")return;this.aus=this.online();this.pause(true);this.auto=1}
 volta(){if(!this.auto)return;this.aus.forEach(p=>{p.seen=Date.now()});this.pause(false)}
 on(p){return Date.now()-p.seen<OFFLINE}
 online(){return this.players.filter(p=>this.on(p))}
 get(i){return this.players.find(p=>p.i===i)}
 leader(){if(this.boss)return this.boss;const p=this.online()[0];return p?p.i:null}
 conta(i){return this.st[i]||(this.st[i]=novaConta())}
 dica(){if(!this.q||this.q.type!=="draw"||!this.words)return;const w=this.words[this.wi],meio=(this.left()||0)<this.q.dur/2;return w.split("").map((c,k)=>c===" "||c==="-"?c:k===0&&meio?c:"_").join("\u2009")}
 left(){if(!this.until)return null;return Math.max(0,(this.paused?this.pLeft:this.until-Date.now())-(this.phase==="play"?GRACE:0))}
 qid(){return this.match+"."+this.gi+"."+this.qi+(this.vez?"."+this.vez:"")}
 state(){const g=this.plan[this.gi];return{t:"state",sid:this.sid,v:++this.v,phase:this.phase,mode:this.mode,nTeams:this.nTeams,len:this.len,games:this.games,
  players:this.players.map(p=>({i:p.i,n:p.n,a:p.a,f:p.f||undefined,o:p.o||undefined,k:p.k?1:undefined,fg:this.conta(p.i).seq>=3?this.conta(p.i).seq:undefined,t:p.t,s:p.s,on:this.on(p)})),ts:this.tscore.slice(0,this.nTeams),leader:this.leader(),
  left:this.left(),paused:!!this.paused,game:g?{k:g.k,i:this.gi,of:this.plan.length,x2:this.dobro()?1:undefined}:null,roleta:this.roleta,shot:this.shot,rol:this.phase==="roleta"?this.rol:undefined,qid:this.qid(),q:this.q,
  done:Object.keys(this.ans),taps:this.phase==="play"&&this.q&&this.q.type==="tap"?this.taps:undefined,hits:this.q&&this.q.type==="mime"?this.hits:undefined,res:this.res,dica:this.phase==="play"?this.dica():undefined,chutes:this.phase==="play"&&this.q&&(this.q.type==="draw"||this.q.type==="mime")?this.chutes.slice(-6):undefined,premios:this.phase==="end"?this.premios:undefined,semtv:this.boss&&!this.solo?1:undefined,vi:this.festa||undefined,vp:this.festa==="v"?this.prontos:undefined,mt:this.mt?{l:this.faltaMural(),p:this.mt.p||undefined}:undefined,desejos:this.solo?undefined:Object.keys(this.capsula()).length,mural:!this.solo&&(this.phase==="end"||this.phase==="lobby"||this.festa==="m")&&this.mural.length?this.mural.map(x=>({f:x.f,n:x.n})):undefined,hall:this.phase==="end"||this.phase==="lobby"?this.hall().slice(0,8):undefined}}
 push(){if(this.morto)return;clearTimeout(this._p);this._p=null;this._last=Date.now();this.out("state",null,this.state());if(!this.solo)this.store&&this.store.set("sala",this.save())}
 soon(ms=150){if(!this._p)this._p=setTimeout(()=>this.push(),ms)}
 set(phase,ms){this.phase=phase;this.until=ms?Date.now()+ms/this.speed:0;if(this.paused)this.pLeft=ms;
  this.mt=phase==="end"&&!this.solo?{l:this.tMural||35000,p:0,at:Date.now()}:null;this.push()}
 // Tempo até o mural abrir no fim da partida. Na virada ele fica parado e continua depois
 faltaMural(){const m=this.mt;return m.p?m.l:Math.max(0,m.l-(Date.now()-m.at))}
 segura(on){const m=this.mt;if(!m||!!m.p===!!on)return;const l=this.faltaMural();m.l=on||!l?l:Math.max(l,8000);m.p=on?1:0;m.at=Date.now();this.push()}
 pause(on){this.auto=0;if(on&&!this.paused){this.paused=1;this.pLeft=this.until?this.until-Date.now():0}
  else if(!on&&this.paused){this.paused=0;if(this.until)this.until=Date.now()+this.pLeft}this.push()}
 tick(){const a=Date.now(),d=a-(this._t||a);this._t=a;if(d>4000)this.acorda(d);
  const n=this.online().length;if(n!==this._n){this._n=n;this.soon()}
  if(this.paused||!this.until)return;
  if(this.phase==="play"&&this.q&&this.q.type!=="tap"&&this.q.type!=="mime"){const o=this.votantes();if(o.length&&o.every(p=>p.i in this.ans)&&this.until-Date.now()>600)this.until=Date.now()+600}
  if(Date.now()>=this.until)this.next()}
 // ---- mensagens dos celulares
 recv(m){if(!m||typeof m!=="object"||typeof m.i!=="string"||m.i.length>24)return;let p=this.get(m.i);
  if(p){const was=this.on(p);p.seen=Date.now();if(!was)this.soon()}
  switch(m.t){
  case"hello":{// Quem foi tirado da sala só volta se pedir
   if(!p&&this.banidos.has(m.i)){if(!m.r){this.out("priv",m.i,{t:"fora"});break}this.banidos.delete(m.i)}
   const n=String(m.n||"").trim().slice(0,14)||"Convidado",a=String(m.a||"🎉").slice(0,8);
   if(!p){if(this.players.length>=MAXP)return;p={i:m.i,n,a,t:this.smallTeam(),s:0,seen:Date.now()};this.players.push(p)}
   let nn=n,k=2;while(this.players.some(x=>x!==p&&x.n.toLowerCase()===nn.toLowerCase()))nn=n.slice(0,12)+" "+k++;p.n=nn;p.a=a;if(!!m.k!==!!p.kd){p.kd=!!m.k;if(p.kd)p.kh=undefined}p.k=p.kh===undefined?!!p.kd:p.kh;this.soon(60);this.sendPriv(p.i);if(this.phase==="play"&&this.q&&this.q.type==="draw"&&this.tracos.length&&this.boss)this.out("priv",p.i,{t:"traco",q:this.qid(),s:this.tracos});break}
  // Fotos vão em mensagens separadas do estado e ficam só na memória do aparelho principal
  case"foto":if(!p)break;if(m.d==null){p.f=null;delete this.fotos[p.i];this.soon(60)}
   else if(typeof m.f==="string"&&m.f.length<=16&&fotoOk(m.d)&&p.f!==m.f){p.f=m.f;this.fotos[p.i]={f:m.f,d:m.d};this.out("foto",null,{t:"foto",f:m.f,d:m.d});this.soon(60)}break;
  // Foto antiga do jogo "Quem é na foto?": fica em segredo aqui até a vez dela
  case"antiga":if(!p)break;if(m.d==null){p.o=null;delete this.antigas[p.i];this.soon(60)}
   else if(idOk(m.f)&&imagemOk(m.d,95000)&&p.o!==m.f){p.o=m.f;this.antigas[p.i]={f:m.f,d:m.d};this.soon(60)}break;
  case"mural":{if(!p||this.solo||!idOk(m.f)||!imagemOk(m.d,150000))break;const tem=this.mural.some(x=>x.f===m.f);
   if(!tem&&!(this.fora||[]).includes(m.f)){if(this.mural.length>=150||this.mural.filter(x=>x.i===p.i).length>=30){this.out("priv",p.i,{t:"muralok",f:m.f,cheio:1});break}
    const x={f:m.f,d:m.d,n:p.n,i:p.i};this.mural.push(x);this.out("mural",null,{t:"mural",...x});this.soon(60)}this.out("priv",p.i,{t:"muralok",f:m.f});break}
  case"pede":{const x=p&&(Object.values(this.fotos).find(x=>x.f===m.f)||this.boss&&(this.q&&this.q.foto===m.f&&Object.values(this.antigas).find(x=>x.f===m.f)||this.mural.find(x=>x.f===m.f)));if(x)this.out("priv",p.i,{t:"foto",f:x.f,d:x.d});break}
  case"bye":this.kick(m.i);break;
  case"team":if(p&&this.phase==="lobby"&&Number.isInteger(m.team)&&m.team>=0&&m.team<this.nTeams){p.t=m.team;this.soon(60)}break;
  case"ans":if(p&&this.live(m)&&!(p.i in this.ans)&&(this.q.type==="choice"||this.q.type==="clock"||this.q.type==="duel")){
    const v=Number(m.v),ms=Number(m.ms);if(!Number.isFinite(v)||!Number.isFinite(ms)||this.q.et!==m.et||p.i===this.dono)break;
    if(this.q.type==="duel"){const luta=this.q.par.includes(p.i);if(this.q.et==="aposta"?luta||v!==0&&v!==1:!luta||v<=0||v>1e5)break}
    if(this.q.type==="choice"&&!(Number.isInteger(v)&&v>=0&&v<(this.q.kid&&p.k?this.q.kid:this.q).opts.length))break;
    this.ans[p.i]={v,ms:Math.max(0,ms)};this.soon()}break;
  case"tap":if(p&&this.live(m)&&this.q.type==="tap"){const n=Math.min(200,Math.floor(Number(m.n)||0));if(n>(this.taps[p.i]||0)){this.taps[p.i]=n;this.soon(350)}}break;
  case"mime":if(p&&this.live(m)&&this.q.type==="mime"&&p.i===this.q.actor&&m.w===this.wi){
    if(m.act==="skip"&&this.q.sing){if(this.q.pl<=0){this.sendPriv(p.i);break}this.q.pl--}
    if(m.act==="hit"){const who=this.mode==="solo"?this.get(m.who):null;if(this.mode==="solo"&&(!who||who===p))break;this.hits.push({w:this.words[this.wi],who:who?who.i:null})}
    this.wi=(this.wi+1)%this.words.length;this.sendPriv(p.i);this.soon(40)}else if(p)this.sendPriv(p.i);break;
  case"traco":if(p&&this.live(m)&&this.q.type==="draw"&&p.i===this.q.actor&&m.w===this.wi&&Array.isArray(m.s)){
    const novos=m.s.slice(0,8).filter(x=>x&&Number.isInteger(x.n)&&!this.tn.has(x.n)&&Number.isInteger(x.c)&&x.c>=-1&&x.c<C.TINTAS.length&&(x.w===0||x.w===1)&&Array.isArray(x.p)&&x.p.length<=400&&x.p.every(v=>Number.isInteger(v)&&v>=-50&&v<=1050)).map(x=>({n:x.n,c:x.c,w:x.w,p:x.p}));
    if(novos.length&&this.tracos.length<1500){novos.forEach(x=>{this.tn.add(x.n);if(x.c===-1)this.tracos=[];this.tracos.push(x)});this.out("traco",null,{t:"traco",q:this.qid(),s:novos})}}break;
  case"troca":if(p&&this.live(m)&&this.q.type==="draw"&&p.i===this.q.actor){if(m.w===this.wi&&this.q.pl>0&&!Object.keys(this.ans).length){this.q.pl--;this.wi=(this.wi+1)%this.words.length;
    if(this.tracos.length){const x={n:-1-this.wi,c:-1,w:0,p:[]};this.tn.add(x.n);this.tracos=[x];this.out("traco",null,{t:"traco",q:this.qid(),s:[x]})}this.soon(40)}this.sendPriv(p.i)}break;
  // Quem desenha, cantarola ou faz mímica pode passar a vez. Se já acertaram alguma, os pontos valem e a vez só termina
  case"passa":if(p&&this.live(m)&&p.i===this.q.actor&&(this.q.type==="draw"&&!Object.keys(this.ans).length||this.q.type==="mime")){if(this.hits.length)this.next();else this.passaVez()}break;
  case"chute":if(p&&this.live(m)&&this.q.type==="mime"&&p.i!==this.q.actor&&(this.mode!=="teams"||p.t===this.q.team)){const x=String(m.x||"").trim().slice(0,30);if(!limpa(x))break;const w=this.words[this.wi];
    if(acerta(x,w,this.q.sing)){this.hits.push({w,who:p.i});this.wi=(this.wi+1)%this.words.length;this.out("priv",p.i,{t:"chute",x,ok:1});this.sendPriv(this.q.actor);this.soon(40)}
    else{const perto=partes(x).some(a=>a.length>3&&partes(w).some(b=>igual(a,b)));this.out("priv",p.i,{t:"chute",perto,x});if(!perto){this.chutes.push({i:p.i,x});this.soon()}}break}
   if(p&&this.live(m)&&this.q.type==="draw"&&p.i!==this.q.actor&&!(p.i in this.ans)){const x=String(m.x||"").trim().slice(0,24),a=limpa(x),b=limpa(this.words[this.wi]);if(!a)break;
    const d=dist(a,b);if(d===0||d===1&&b.length>=7){this.ans[p.i]={v:1,ms:this.q.dur-(this.left()||0)};this.soon(40)}
    else{const perto=d===1||a.length>2&&b.includes(a)||b.length>2&&a.includes(b);this.out("priv",p.i,{t:"chute",perto,x});if(!perto){this.chutes.push({i:p.i,x});this.soon()}}}break;
  case"reage":if(p&&!this.solo&&Number.isInteger(m.e)&&m.e>=0&&m.e<C.REACOES.length+C.FESTA.length&&Date.now()-(p.re||0)>220){p.re=Date.now();if(C.REACOES[m.e])this.conta(p.i).rea++;this.out("reage",null,{t:"reage",i:p.i,e:m.e})}break;
  case"desejo":if(p&&!this.solo&&this.store){// Cada lembrança tem um código próprio. A anônima é guardada sem nome nem ligação com quem escreveu
   const c=this.capsula(),x=String(m.x||"").trim().slice(0,160),id=m.id==null?p.i:m.id;if(id!==p.i&&(!idOk(id)||this.get(id)))break;
   if(x&&!c[id]&&Object.keys(c).length>=250){this.out("priv",p.i,{t:"desejo",id,x,cheio:1});break}
   if(x)c[id]=m.an?{x,an:1}:{n:p.n,a:p.a,x};else delete c[id];this.store.set(this.ckey(),c);this.out("priv",p.i,{t:"desejo",id,x});this.soon(60)}break;
  case"roleta":{const R=this.rol;if(this.phase!=="roleta"||!R||!p||this.paused)break;const dono=p.i===R.i;
   if(R.st==="escolhe"&&dono&&m.a==="escolhe"){const o=R.ops.find(o=>o.k===m.k);if(o&&!(o.k==="shot"&&p.k)){R.st="faz";R.sel=o;this.set("roleta",40000)}}
   else if(R.st==="escolhe"&&dono&&m.a==="passa")this.fimRoleta(false);
   else if(R.st==="faz"&&(dono||p.i===this.leader())&&(m.a==="fiz"||m.a==="passa"))this.fimRoleta(m.a==="fiz");break}
  // O celular pergunta quais lembranças dele já estão guardadas aqui
  case"confere":if(p&&!this.solo&&Array.isArray(m.ids)){const c=this.capsula();this.out("priv",p.i,{t:"confere",falta:m.ids.slice(0,20).filter(id=>typeof id==="string"&&!Object.prototype.hasOwnProperty.call(c,id))})}break;
  case"volta":if(p&&this.festa==="v"&&!this.prontos.includes(p.i)){this.prontos.push(p.i);this.push()}break;
  case"ctl":if(m.i!==this.leader()||this.festa)break;
    if(m.cmd==="start"&&this.phase==="lobby")this.start();
    else if(m.cmd==="next"&&m.q===this.qid()+this.phase&&["reveal","score","intro"].includes(this.phase))this.next();
    else if(m.cmd==="lobby"&&this.phase==="end")this.lobby();break}}
 // Depois da virada: a pergunta interrompida recomeça do zero, com o tempo cheio
 retoma(){this.festa=0;this.prontos=[];if(!this.paused||this.phase==="lobby"||this.phase==="end")return this.pause(false);
  if(this.phase==="play"&&this.q){this.paused=0;this.auto=0;return this.hits.length?this.next():this.intro(this.qi)}
  this.pause(false);if(this.phase==="roleta"&&this.rol.st!=="fim"&&this.rol.st!=="gira")this.set("roleta",this.rol.st==="faz"?40000:25000)}
 encerra(){this.festa=0;this.prontos=[];this.paused=0;this.auto=0;this.finish()}
 passaVez(saiu){const q=this.q,qs=this.plan[this.gi].qs;this.passou.push(q.actor);
  const l=this.online().filter(p=>!this.passou.includes(p.i)&&(this.mode!=="teams"||p.t===q.team)),sem=l.filter(p=>!qs.slice(this.qi+1).some(x=>x.actor===p.i)),n=shuffle(sem.length?sem:l)[0];
  if(!n){this.todos=true;return this.next()}
  qs[this.qi].actor=n.i;this.play(this.vez+1,saiu?null:q.actor)}
 // Quem pode responder agora: fica de fora quem desenha, quem é o dono da foto e, no duelo, quem não está na vez
 votantes(){const q=this.q;return this.online().filter(p=>q.type==="duel"?q.par.includes(p.i)===(q.et==="vale"):p.i!==q.actor&&p.i!==this.dono)}
 // O aparelho principal pode corrigir quem esqueceu de marcar "Sou criança"
 crianca(i,on){const p=this.get(i);if(p){p.kh=on;p.k=on;this.push()}}
 tiraMural(f){this.mural=this.mural.filter(x=>x.f!==f);(this.fora=this.fora||[]).push(f);this.push()}
 dobro(){return!this.solo&&this.plan.length>1&&this.gi===this.plan.length-1}
 // ---- roleta de desafios: gira a cada dois jogos e não repete ninguém até todos passarem
 temRoleta(){return this.roleta&&!this.solo&&this.gi%2===1&&this.online().length>=2}
 girar(){const on=this.online();let livres=on.filter(p=>!this.sorteados.includes(p.i));if(!livres.length){this.sorteados=[];livres=on}
  const p=livres[Math.floor(Math.random()*livres.length)];this.sorteados.push(p.i);const l=shuffle([p,...shuffle(on.filter(x=>x!==p)).slice(0,13)]).map(x=>x.i);
  const prenda=this.pick("prendas",C.PRENDAS,1)[0];const ops=[{k:"danca",e:"💃",t:"Dance por 15 segundos"},{k:"prenda",e:"🎤",t:prenda}];
  // Quem marcou "Sou criança" nunca recebe a opção do shot
  if(this.shot&&!p.k)ops.push({k:"shot",e:"🥃",t:"Vire um shot, com ou sem álcool"});
  this.rol={i:p.i,l,st:"gira",ops};this.set("roleta",6000)}
 fimRoleta(fez){const R=this.rol,p=R&&this.get(R.i);if(!R||R.st==="fim")return;if(fez&&p){p.s+=300;if(this.mode==="teams"){const n=this.online().filter(x=>x.t===p.t).length||1;this.tscore[p.t]+=Math.round(300/n)}}
  R.fez=fez?1:0;R.st="fim";this.set("roleta",4000)}
 ckey(){return this.capKey||"capsula"}
 capsula(){return(this.store&&this.store.get(this.ckey()))||{}}
 live(m){return this.phase==="play"&&!!this.q&&!this.paused&&m.q===this.qid()}
 kick(i,tirado){if(tirado&&i!==this.boss){this.banidos.add(i);this.out("priv",i,{t:"fora"})}const vez=this.phase==="play"&&this.q&&this.q.actor===i,rol=this.phase==="roleta"&&this.rol&&this.rol.i===i&&this.rol.st!=="fim";
  delete this.fotos[i];delete this.antigas[i];this.players=this.players.filter(p=>p.i!==i);
  // Se era a vez de quem saiu, o jogo não fica parado esperando
  if(vez&&!this.paused){if(this.hits.length||Object.keys(this.ans).length)this.next();else this.passaVez(1)}else if(rol&&!this.paused)this.fimRoleta(false);else this.push()}
 sendPriv(i){if(this.phase==="play"&&this.q&&(this.q.type==="mime"||this.q.type==="draw")&&this.q.actor===i)this.out("priv",i,{t:"priv",q:this.qid(),w:this.wi,word:this.words[this.wi]})}
 smallTeam(){let b=0,bn=1e9;for(let t=0;t<this.nTeams;t++){const n=this.players.filter(p=>p.t===t).length;if(n<bn){bn=n;b=t}}return b}
 cfg(c){Object.assign(this,c);if(c.nTeams)this.players.forEach(p=>{if(p.t>=this.nTeams){p.t=-1;p.t=this.smallTeam()}});this.push()}
 mixTeams(){shuffle(this.players).forEach((p,k)=>p.t=k%this.nTeams);this.push()}
 // ---- partida
 // Evita repetir entre partidas. Quando todas já saíram, voltam primeiro as que saíram há mais tempo
 pick(k,list,n){const key="usadas-"+k,id=x=>Array.isArray(x)?x[0]:x,ids=list.map(id);let used=((this.store&&this.store.get(key))||[]).filter((x,j,l)=>ids.includes(x)&&l.lastIndexOf(x)===j);
  let free=list.filter(x=>!used.includes(id(x)));const falta=n-free.length;if(falta>0)free=free.concat(shuffle(used.slice(0,Math.max(falta,Math.floor(list.length/3)))).slice(0,falta).map(x=>list[ids.indexOf(x)]));
  const r=shuffle(free).slice(0,n),novos=r.map(id);this.store&&this.store.set(key,used.filter(x=>!novos.includes(x)).concat(novos));return r}
 familia(){return((this.store&&this.store.get("familia"))||[])}
 available(){const n=this.online().length;return C.ORDER.filter(k=>this.games.includes(k)&&(k!=="familia"||this.familia().length)&&(k!=="maioria"||n>=3)&&(!["mimica","desenho","cantarola","duelo"].includes(k)||n>=2)&&(k!=="foto"||n>=3&&this.comFoto().length>=2))}
 comFoto(){return this.online().filter(p=>this.antigas[p.i])}
 // Perguntas da família e fotos antigas sempre entram. Os outros jogos se revezam entre as partidas
 sorteio(){const l=this.available(),n=this.limite||LIMITE[this.len]||8;if(l.length<=n)return l;const peso=k=>k==="familia"||k==="foto"?-1:this.vezes[k]||0;
  const s=shuffle(l).sort((a,b)=>peso(a)-peso(b)).slice(0,n);s.forEach(k=>{this.vezes[k]=(this.vezes[k]||0)+1});return s}
 // A ordem muda a cada partida, intercalando jogos de pergunta com os de agir
 mistura(l){const q=shuffle(l.filter(k=>C.PERGUNTAS.includes(k))),o=shuffle(l.filter(k=>!C.PERGUNTAS.includes(k))),r=[];while(q.length||o.length)r.push((Math.random()*(q.length+o.length)<q.length?q:o).pop());
  for(let j=1;j<r.length;j++){const p=x=>C.PERGUNTAS.includes(x);if(p(r[j])===p(r[j-1])){const m=r.findIndex((x,i)=>i>j&&p(x)!==p(r[j]));if(m>0)[r[j],r[m]]=[r[m],r[j]]}}return r}
 start(){const on=this.online();if(!on.length||this.festa)return;const L=COUNT[this.len]||COUNT.normal;
  if(this.mode==="teams")for(let t=0;t<this.nTeams;t++)if(!on.some(p=>p.t===t)){on.forEach((p,k)=>p.t=k%this.nTeams);break}
  this.match=rid();this.players.forEach(p=>p.s=0);this.tscore=[0,0,0,0];this.st={};this.premios=null;this.rol=null;this.sorteados=[];this.duelados=[];this.gi=0;this.qi=-1;
  const ks=on.some(p=>p.k),kid=(k,qs)=>{if(!ks)return qs;const b=this.pick("k"+k,C.CONTENT["k"+k],qs.length);qs.forEach((q,j)=>q.kid=k==="vf"?this.vf(b[j]):this.choice(k,b[j]));return qs};
  this.plan=this.mistura(this.sorteio()).map(k=>{let qs;
   if(k==="quiz"||k==="familia"||k==="emoji"||k==="retro")qs=this.pick(k,k==="familia"?this.familia():C.CONTENT[k],L.q).map(x=>this.choice(k,x)),qs=k==="familia"?qs:kid(k,qs);
   else if(k==="vf")qs=kid(k,this.pick(k,C.CONTENT.vf,L.q).map(x=>this.vf(x)));
   else if(k==="maioria")qs=this.pick(k,C.CONTENT.maioria,Math.min(L.q,5)).map(x=>({type:"vote",text:x}));
   else if(k==="brinde")qs=[{type:"tap"}];
   else if(k==="foto")qs=shuffle(this.comFoto()).slice(0,L.foto).map(p=>({type:"foto",dono:p.i}));
   else if(k==="duelo")qs=shuffle(Object.keys(C.DUELOS)).concat("reflexo").slice(0,L.duel).map(d=>({type:"duel",d}));
   else if(k==="relogio")qs=shuffle([5,6,7,8,9,10]).slice(0,L.clock).map(s=>({type:"clock",target:s*1000}));
   else{const N=this.mode==="teams"?this.nTeams*Math.max(1,(k==="desenho"?L.draw:L.mime)-1):Math.min(on.length,k==="desenho"?L.draw+1:L.mime);
    const act=[];if(this.mode==="teams"){const by=[...Array(this.nTeams)].map((_,t)=>shuffle(on.filter(p=>p.t===t)));for(let j=0;j<N;j++){const b=by[j%this.nTeams];act.push(b[Math.floor(j/this.nTeams)%b.length].i)}}
    else shuffle(on).slice(0,N).forEach(p=>act.push(p.i));
    qs=act.map(i=>({type:k==="desenho"?"draw":"mime",actor:i,sing:k==="cantarola"?1:undefined}))}
   return{k,qs}});
  if(!this.plan.length)return;
  this.intro()}
 vf(x){return{type:"choice",text:x[0],opts:["Verdade","Mentira"],ok:x[1]?0:1,why:x[2]}}
 choice(k,x){const opts=shuffle(x.slice(1));return{type:"choice",text:k==="emoji"?"":x[0],emoji:k==="emoji"?x[0]:undefined,opts,ok:opts.indexOf(x[1])}}
 intro(q=0){this.ini=q;this.qi=-1;this.q=null;this.res=null;this.ans={};this.revela(q);this.set("intro",6500)}
 // Manda a próxima foto um pouco antes, para ela já estar no aparelho quando a pergunta abrir
 revela(q){const s=this.plan[this.gi].qs[q],x=s&&s.type==="foto"&&this.antigas[s.dono];if(x)this.out("imagem",null,{t:"foto",f:x.f,d:x.d})}
 play(vez=0,de=null){this.vez=vez;if(!vez)this.passou=[];this.todos=false;const g=this.plan[this.gi];const src=g.qs[this.qi];this.ans={};this.taps={};this.hits=[];this.res=null;this.ok=src.ok;this.why=src.why;this.tracos=[];this.tn=new Set();this.chutes=[];this.kid=null;this.dono=null;
  let dur=C.GAMES[g.k].dur;const q={type:src.type,n:this.qi+1,of:g.qs.length};
  if(src.type==="choice"){q.text=src.text;q.emoji=src.emoji;q.opts=src.opts;
   // Criança recebe uma pergunta só dela no celular. Se só houver crianças, a tela mostra a delas
   const on=this.online();if(src.kid&&on.some(p=>p.k)){const c=src.kid;if(on.every(p=>p.k)){q.text=c.text;q.emoji=c.emoji;q.opts=c.opts;this.ok=c.ok;this.why=c.why}else{q.kid={text:c.text,emoji:c.emoji,opts:c.opts};this.kid=c}}}
  if(src.type==="vote"){const c=this.online();this.cands=c.map(p=>p.i);q.type="choice";q.vote=1;q.text=src.text;q.opts=c.map(p=>p.n);q.ids=c.map(p=>p.i)}
  if(src.type==="foto"){const p=this.get(src.dono),x=this.antigas[src.dono];if(!p||!x||this.online().length<3){this.q=null;return this.set("play",10)}
   const l=shuffle([p,...shuffle(this.online().filter(o=>o!==p)).slice(0,3)]);q.type="choice";q.foto=x.f;q.opts=l.map(o=>o.n);q.ids=l.map(o=>o.i);this.ok=l.indexOf(p);this.dono=p.i}
  if(src.type==="duel"){const par=this.par();if(!par){this.q=null;return this.set("play",10)}q.et="aposta";q.d=src.d;q.par=par;dur=this.online().length>2?9000:5000}
  if(src.type==="clock")q.target=src.target;
  if(src.type==="mime"||src.type==="draw"){let act=this.get(src.actor);
   if(!act||!this.on(act)){const alt=this.online().filter(p=>this.mode!=="teams"||!act||p.t===act.t);act=alt[0]}
   if(!act){this.q=null;return this.set("play",10)} // ninguém disponível: pula a vez
   q.actor=act.i;q.team=act.t;q.sing=src.sing;if(q.sing||src.type==="draw")q.pl=3;if(de)q.de=de;const lw=src.type==="draw"?"desenho":src.sing?(act.k?"kcantarola":"cantarola"):"mimica";this.words=this.pick(lw,C.CONTENT[lw],src.type==="draw"?12:20);this.wi=0}
  q.dur=dur;this.q=q;this.set("play",dur+GRACE);if(q.type==="mime"||q.type==="draw")this.sendPriv(q.actor);
  if(q.type==="draw"){const id=this.qid();setTimeout(()=>{if(this.qid()===id&&this.phase==="play")this.push()},dur/2+300)}}
 // Escolhe dois que ainda não duelaram, de times diferentes quando há times
 par(){const on=this.online();if(on.length<2)return null;let l=on.filter(p=>!this.duelados.includes(p.i));if(l.length<2){this.duelados=[];l=[...l,...shuffle(on.filter(p=>!l.includes(p)))]}else l=shuffle(l);
  const a=l[0],b=this.mode==="teams"&&(l.slice(1).find(p=>p.t!==a.t)||shuffle(on).find(p=>p.t!==a.t))||l[1];this.duelados.push(a.i,b.i);return[a.i,b.i]}
 luta(){this.apostas=this.ans;this.ans={};const dur=C.DUELOS[this.q.d].dur;this.q={...this.q,et:"vale",dur,espera:2200+Math.floor(Math.random()*4300),n9:shuffle([1,2,3,4,5,6,7,8,9])};this.set("play",dur+GRACE)}
 score(){const q=this.q,g={},r={gain:g};if(!q)return{gain:{}};const on=this.players.filter(p=>this.on(p)||p.i in this.ans||p.i in this.taps);on.forEach(p=>g[p.i]=0);
  if(q.type==="choice"){r.picks={};const ki=i=>this.kid&&(this.get(i)||{}).k;for(const i in this.ans)if(!ki(i))r.picks[i]=this.ans[i].v;
   if(q.vote){const c=q.opts.map(()=>0);for(const i in this.ans)c[this.ans[i].v]++;const m=Math.max(...c);for(const i in this.ans)this.conta(q.ids[this.ans[i].v]).vot++;r.ok=m?c.map((x,k)=>x===m?k:-1).filter(k=>k>=0):[];for(const i in this.ans)if(r.ok.includes(this.ans[i].v))g[i]=500}
   else{r.ok=[this.ok];r.why=this.why;if(this.kid){r.kid={ok:this.kid.ok,why:this.kid.why,picks:{}}}
    for(const i in this.ans){const k=ki(i),a=this.ans[i],e=this.conta(i);if(k)r.kid.picks[i]=a.v;if(a.v===(k?this.kid.ok:this.ok)){g[i]=500+Math.round(500*Math.max(0,1-a.ms/q.dur));e.ok++;e.ms+=a.ms;e.best=Math.max(e.best,++e.seq);if(e.seq>=3){g[i]+=200;(r.bonus=r.bonus||{})[i]=e.seq}}else{e.err++;e.seq=0}}
    on.forEach(p=>{if(!(p.i in this.ans)&&p.i!==this.dono)this.conta(p.i).seq=0});
    // O dono da foto ganha pontos por cada pessoa que não o reconheceu
    if(this.dono&&this.get(this.dono)){r.dono=this.dono;const t=Object.keys(this.ans),e=t.filter(i=>this.ans[i].v!==this.ok).length;g[this.dono]=t.length?Math.round(700*e/t.length):0}}}
  if(q.type==="duel"){r.vals={};q.par.forEach(i=>{if(this.ans[i])r.vals[i]=this.ans[i].v});const t=q.par.map(i=>r.vals[i]&&r.vals[i]<9e4?r.vals[i]:Infinity),m=Math.min(...t);r.venceu=m===Infinity?[]:q.par.filter((_,k)=>t[k]===m);
   q.par.forEach((i,k)=>{g[i]=r.venceu.includes(i)?1000:t[k]<Infinity?300:0});r.venceu.forEach(i=>{this.conta(i).due=(this.conta(i).due||0)+1});
   r.apostas={};for(const i in this.apostas){r.apostas[i]=this.apostas[i].v;g[i]=r.venceu.includes(q.par[this.apostas[i].v])?400:0}}
  if(q.type==="draw"){const w=Object.keys(this.ans),n=on.filter(p=>p.i!==q.actor).length;r.word=this.words[this.wi];r.certos=w;r.tracos=undefined;w.forEach(i=>g[i]=500+Math.round(500*Math.max(0,1-this.ans[i].ms/q.dur)));if(w.length){g[q.actor]=Math.round(1000*w.length/Math.max(n,w.length));this.conta(q.actor).draw+=w.length}}
  if(q.type==="clock"){r.vals={};for(const i in this.ans){const v=this.ans[i].v;r.vals[i]=v;const e=this.conta(i),er=Math.abs(v-q.target);e.clk=e.clk==null?er:Math.min(e.clk,er);g[i]=Math.max(0,Math.round(1000-Math.abs(v-q.target)/3))}}
  if(q.type==="tap"){r.vals={...this.taps};const m=Math.max(1,...Object.values(this.taps));for(const i in this.taps){g[i]=Math.round(1000*this.taps[i]/m);this.conta(i).tap=this.taps[i]}}
  if(q.type==="mime"){r.hits=this.hits;this.conta(q.actor).mime+=this.hits.length;this.hits.forEach(h=>{if(this.mode==="teams")on.filter(p=>p.t===q.team).forEach(p=>g[p.i]+=250);else{if(!(q.actor in g))g[q.actor]=0;g[q.actor]+=150;if(h.who)g[h.who]=(g[h.who]||0)+250}})}
  if(this.todos)r.todos=1;
  if(this.dobro())for(const i in g)g[i]*=2;
  this.players.forEach(p=>p.s+=g[p.i]||0);
  // O time ganha a média de quem jogou, para times de tamanhos diferentes ficarem justos
  if(this.mode==="teams"){r.tgain=[];for(let t=0;t<this.nTeams;t++){const m=on.filter(p=>p.t===t);const a=m.length?Math.round(m.reduce((s,p)=>s+g[p.i],0)/m.length):0;r.tgain.push(a);this.tscore[t]+=a}}
  return r}
 next(){switch(this.phase){
  case"intro":if(this.espera){if(this.online().length<this.espera.n&&Date.now()<this.espera.ate)return this.set("intro",1500);this.espera=null}this.qi=this.ini||0;this.play();break;
  case"play":{if(!this.q){this.res={gain:{}};this.phase="reveal";return this.next()}if(this.q.et==="aposta")return this.luta();if(this.plan[this.gi].qs[this.qi+1])this.revela(this.qi+1);this.res=this.score();this.set("reveal",this.q&&["mime","draw"].includes(this.q.type)?8000:this.why?8500:7000);break}
  case"reveal":if(this.qi+1<this.plan[this.gi].qs.length){this.qi++;this.play()}else if(this.gi+1<this.plan.length)this.set("score",10000);else this.finish();break;
  case"score":if(this.temRoleta())this.girar();else{this.gi++;this.intro()}break;
  case"roleta":if(this.rol.st==="gira"){this.rol.st="escolhe";this.set("roleta",25000)}else if(this.rol.st==="fim"){this.rol=null;this.gi++;this.intro()}else this.fimRoleta(false);break;
  case"podio":this.set("end",0);break}}
 finish(){const rank=this.players.slice().sort((a,b)=>b.s-a.s);const best=rank[0]?rank[0].s:0;const tb=Math.max(...this.tscore.slice(0,this.nTeams));
  if(!this.solo&&this.store){const h=this.store.get("ranking")||{};rank.forEach(p=>{if(!this.on(p)&&!p.s)return;const k=p.n.toLowerCase();const e=h[k]||{n:p.n,w:0,m:0,p:0,b:0};e.n=p.n;e.a=p.a;e.m++;e.p+=p.s;e.b=Math.max(e.b,p.s);
    if(best>0&&(this.mode==="teams"?this.tscore[p.t]===tb:p.s===best))e.w++;h[k]=e});this.store.set("ranking",h)}
  if(this.solo)return this.set("end",0);this.premios=this.premiar();this.set("podio",11500)}
 // Cada prêmio vai para quem mais se destacou; a ordem evita dar tudo para a mesma pessoa
 premiar(){const ps=this.players.filter(p=>this.st[p.i]&&(this.on(p)||p.s));const out=[],n={};
  const dar=(e,t,val,txt,menor)=>{const c=ps.map(p=>({p,v:val(this.st[p.i])})).filter(x=>x.v!=null);if(!c.length)return;const m=c.reduce((a,x)=>menor?Math.min(a,x.v):Math.max(a,x.v),menor?1e9:-1e9);const emp=c.filter(x=>x.v===m).sort((a,b)=>(n[a.p.i]||0)-(n[b.p.i]||0));const g=emp[0].p;n[g.i]=(n[g.i]||0)+1;out.push({e,t,i:g.i,n:g.n,a:g.a,d:txt(m)})};
  const v=x=>x||null,pl=(k,a,b)=>k+" "+(k===1?a:b);
  dar("⚡","Raio da noite",s=>s.ok>=2?s.ms/s.ok:null,m=>`acertou em ${(m/1000).toFixed(1).replace(".",",")} s, em média`,true);
  dar("🔥","Em chamas",s=>s.best>=3?s.best:null,m=>`${m} acertos seguidos`);
  dar("🥶","Pé-frio da noite",s=>s.err>=2?s.err:null,m=>`${m} respostas erradas`);
  dar("👆","Dedo nervoso",s=>v(s.tap),m=>pl(m,"toque","toques")+" na garrafa");
  dar("⏱️","Relógio suíço",s=>s.clk!=null&&s.clk<1500?s.clk:null,m=>`errou por ${(m/1000).toFixed(2).replace(".",",")} s`,true);
  dar("🎨","Artista da família",s=>v(s.draw),m=>pl(m,"pessoa adivinhou","pessoas adivinharam")+" o desenho");
  dar("🎭","Estrela da mímica",s=>v(s.mime),m=>pl(m,"mímica certa","mímicas certas"));
  dar("⚔️","Fera do duelo",s=>v(s.due),m=>pl(m,"duelo vencido","duelos vencidos"));
  dar("👀","Na boca do povo",s=>s.vot>=2?s.vot:null,m=>`${m} votos em A Cara de Quem?`);
  dar("🎉","Alma da festa",s=>s.rea>=3?s.rea:null,m=>`${m} reações na tela`);
  return out}
 hall(){const h=(this.store&&!this.solo&&this.store.get("ranking"))||{};return Object.values(h).sort((a,b)=>b.p-a.p)}
 lobby(){this.players=this.players.filter(p=>this.on(p));this.players.forEach(p=>p.s=0);this.tscore=[0,0,0,0];this.plan=[];this.q=this.res=null;this.ans={};this.st={};this.rol=null;this.premios=null;this.gi=0;this.qi=0;this.set("lobby",0)}
}
root.Engine=Engine;if(typeof module!=="undefined")module.exports=Engine;
})(typeof window!=="undefined"?window:globalThis);
