(()=>{
const $=s=>document.querySelector(s),app=$("#app"),barra=$("#barra"),aviso=$("#aviso"),virada=$("#virada"),pausa=$("#pausa");
const store={get(k){try{return JSON.parse(localStorage.getItem("vf-"+k))}catch(e){return null}},set(k,v){try{localStorage.setItem("vf-"+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem("vf-"+k)}catch(e){}}};
// Cria elementos sem usar HTML em texto, para que nomes digitados nunca virem código
function h(tag,at,...kids){const e=document.createElement(tag);for(const k in at||{}){const v=at[k];if(v==null||v===false)continue;if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(k==="style")e.style.cssText=v;else e.setAttribute(k,v===true?"":v)}
 e.append(...kids.flat(3).filter(x=>x!=null&&x!==false).map(x=>x instanceof Node?x:document.createTextNode(String(x))));return e}
const show=(...k)=>{app.replaceChildren(...k.flat(3).filter(Boolean));app.classList.remove("entra");void app.offsetWidth;app.classList.add("entra")};
const parado=matchMedia("(prefers-reduced-motion:reduce)").matches;
// Número que sobe até o valor final
function sobeNum(el,de,ate,ms,espera=0,pre=""){if(parado||de===ate){el.textContent=pre+num(ate);return}el.textContent=pre+num(de);const t0=performance.now()+espera;(function f(t){if(!el.isConnected&&t>t0+99)return;const k=Math.max(0,Math.min(1,(t-t0)/ms));el.textContent=pre+num(Math.round(de+(ate-de)*(1-Math.pow(1-k,3))));if(k<1)requestAnimationFrame(f)})(performance.now())}
const ABC="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode=()=>[...crypto.getRandomValues(new Uint32Array(8))].map(x=>ABC[x%ABC.length]).join("");
const num=n=>n.toLocaleString("pt-BR"),seg=ms=>(ms/1000).toFixed(2).replace(".",",")+" s";
const link=code=>location.href.split("#")[0]+"#"+code,endereco=()=>location.host.replace(/^www\./,"")+location.pathname;
const COR=["#ef6a50","#f9b826","#58b878","#62aee0"],LET="ABCD";
let pid=store.get("pid");if(!pid){pid="p"+[...crypto.getRandomValues(new Uint32Array(2))].map(x=>x.toString(36)).join("");store.set("pid",pid)}
let me=store.get("eu")||{n:"",a:AVATARS[Math.floor(Math.random()*AVATARS.length)]};

if(me.a&&!AVATARS.includes(me.a))me.a=AVATARS[0];
let desvio=0;const agora=()=>Date.now()+desvio;
// ?virada=180: virada de teste em 180 s. O endereço passa a levar a hora exata, para o QR Code deixar todos na mesma contagem; 30 min depois o teste perde o efeito
const [teste,t0]=(()=>{const u=new URL(location.href),v=+u.searchParams.get("virada");if(!v)return[0,0];const t=v>1e9?v*1000:Date.now()+v*1000,vale=Date.now()-t<18e5;if(vale)u.searchParams.set("virada",Math.round(t/1000));else u.searchParams.delete("virada");history.replaceState(null,"",u);return vale?[1,Math.round(t/1000)*1000]:[0,0]})(),CAP=teste?"lembrancas-teste":"lembrancas";
["capsula","capsula-teste","desejo"].forEach(k=>store.del(k)); // versão anterior, que guardava desejos
const anoLembranca=()=>anoDesejo()-1;
function anoDesejo(){const d=new Date(agora());return d.getFullYear()+(d.getMonth()===0&&d.getDate()<8?0:1)}
let fora=false,pedi=false,engine=null,net=null,S=null,role="home",code=null,key="",lastState=0,deadline=0,frozen=null,overlay=false,mine={},priv=null,loops=[];
// ---- utilidades de sessão
function reset(){if(engine)engine.stop();if(net)net.close();loops.forEach(clearInterval);loops=[];engine=net=S=null;key="";mine={};priv=null;overlay=false;aviso.textContent="";Sound.play(null);Fogos.rate(0);fechaMural();fechaMenu();document.body.className="";["fase","jogo","certo"].forEach(k=>delete document.body.dataset[k]);pausa.hidden=true;fora=pedi=false;if("speechSynthesis"in window)speechSynthesis.cancel();barra.replaceChildren()}
const sessao={get(k){try{return sessionStorage.getItem("vf-"+k)}catch(e){return null}},set(k,v){try{sessionStorage.setItem("vf-"+k,v)}catch(e){}},del(k){try{sessionStorage.removeItem("vf-"+k)}catch(e){}}};
const chave=s=>s.phase+s.qid+(s.rol?s.rol.st:"")+(s.q&&s.q.et||"");
const recente=at=>Date.now()-at<12*36e5;
let refeito=0;addEventListener("online",()=>{if(net){refeito=Date.now();net.refaz()}});
let lock=null;async function awake(){try{lock=await navigator.wakeLock.request("screen")}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&role!=="home"){awake();if(net)net.wake();if(role==="cel")hello()}});
addEventListener("hashchange",()=>{const c=hashCode();if(c&&c!==code)join(c)});
function hashCode(){const c=location.hash.slice(1).toUpperCase().replace(/[^A-Z0-9]/g,"");return c.length===8?c:null}
function send(m){m={...m,i:pid};if(engine)engine.recv(m);else if(net)net.send("h",m)}
// "pedi" fica ligado de quando a pessoa pede para entrar até aparecer na sala
function hello(){if(fora&&!pedi)return;send({t:"hello",n:me.n,a:me.a,k:me.k?1:0,r:pedi?1:undefined})}
const eu=()=>S&&S.players.find(p=>p.i===pid),P=i=>S.players.find(p=>p.i===i)||{n:"?",a:"👤",t:0,s:0};
const cor=p=>S.mode==="teams"?`--t:${TEAMS[p.t].c}`:"";
// Foto (ou figura) da pessoa. Se a foto ainda não chegou, mostra a figura e troca depois
const fotos={};
function av(p){if(p.f&&fotos[p.f])return h("img",{class:"foto",src:fotos[p.f],alt:""});return h("span",{class:"fig","data-espera":p.f},p.a)}
function onFoto(m){if(typeof m.f!=="string"||typeof m.d!=="string"||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.d))return;fotos[m.f]=m.d;pintaFotos();document.querySelectorAll("[data-espera]").forEach(e=>{if(e.dataset.espera===m.f)e.replaceWith(h("img",{class:"foto",src:m.d,alt:""}))})}
let fotoT=0,antT=0,antiga=store.get("antiga")||{};if(antiga.f)fotos[antiga.f]=antiga.d;
function cuidaFotos(){const p=eu(),now=Date.now();if(now-fotoT<1200)return;
 if(p&&(p.f||null)!==(me.f||null)){fotoT=now;send({t:"foto",f:me.f||null,d:me.d||null})}
 if(p&&(p.o||null)!==(antiga.f||null)&&now-antT>5000){antT=fotoT=now;send({t:"antiga",f:antiga.f||null,d:antiga.d||null});return}
 if(S.semtv&&!engine){const f=S.q&&S.q.foto&&!fotos[S.q.foto]?S.q.foto:S.mural&&(mural.el||S.phase==="end")?(S.mural.slice(0,mural.el?99:2).find(x=>!fotos[x.f])||{}).f:null;if(f){fotoT=now;send({t:"pede",f});return}}
 const falta=S.players.filter(p=>p.f&&!fotos[p.f]).slice(0,4);if(falta.length){fotoT=now;falta.forEach(p=>send({t:"pede",f:p.f}))}}
// Recorta em quadrado e reduz no próprio celular. Refazer a imagem também apaga dados como o local da foto
function lerFoto(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const T=128,l=Math.min(im.naturalWidth,im.naturalHeight),c=document.createElement("canvas");c.width=c.height=T;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,T,T);x.imageSmoothingQuality="high";
  x.drawImage(im,(im.naturalWidth-l)/2,(im.naturalHeight-l)*.4,l,l,0,0,T,T);URL.revokeObjectURL(u);let q=.8,d=c.toDataURL("image/jpeg",q);while(d.length>16000&&q>.3)d=c.toDataURL("image/jpeg",q-=.15);l?ok(d):no()};im.onerror=()=>{URL.revokeObjectURL(u);no()};im.src=u})}
// Reduz mantendo o formato, para a foto antiga e para o mural
const novoId=()=>[...crypto.getRandomValues(new Uint32Array(2))].map(x=>x.toString(36)).join("").slice(0,12).padEnd(6,"0");
function reduz(file,T,lim){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const k=Math.min(1,T/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement("canvas");c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);if(!c.width||!c.height)return no();
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality="high";x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);let q=.78,d=c.toDataURL("image/jpeg",q);while(d.length>=lim&&q>.2)d=c.toDataURL("image/jpeg",q-=.12);d.length<lim?ok(d):no()};im.onerror=()=>{URL.revokeObjectURL(u);no()};im.src=u})}
// Foto que começa embaçada e fica nítida: desenha cada vez com mais pontos
const telaFoto=(f,nitida)=>h("canvas",{class:"antiga",width:420,height:420,"data-foto":f,"data-nitida":nitida?1:null,"aria-label":"Foto antiga"});
function pintaFotos(){document.querySelectorAll("[data-foto]").forEach(c=>{const f=c.dataset.foto;if(!fotos[f])return;if(!c._im){const i=c._im=new Image();i.onload=()=>{c.width=i.naturalWidth;c.height=i.naturalHeight;c.style.setProperty("--r",(c.width/c.height).toFixed(3));c._ok=true;pintaFotos()};i.src=fotos[f]}if(!c._ok)return;
  const p=c.dataset.nitida?1:S&&S.q?1-left()/S.q.dur:0,W=c.width,H=c.height,n=p>=1?W:Math.min(W,Math.round(5*Math.pow(2,Math.max(0,p)*5.5)));if(c._n===n)return;c._n=n;const x=c.getContext("2d");x.imageSmoothingEnabled=true;x.imageSmoothingQuality="high";if(n>=W)return x.drawImage(c._im,0,0,W,H);
  const t=document.createElement("canvas");t.width=n;t.height=Math.max(1,Math.round(n*H/W));const y=t.getContext("2d");y.imageSmoothingQuality="high";y.drawImage(c._im,0,0,t.width,t.height);x.drawImage(t,0,0,W,H)})}
const fogo=p=>p.fg?h("span",{class:"fogo",title:p.fg+" acertos seguidos"},arte("fogo"),p.fg):null;
function pessoa(p,at){return h("span",{class:"pessoa"+(p.on?"":" off"),style:cor(p),...at},av(p),h("span",{},p.n,fogo(p)))}
function qr(c){const q=qrcode(0,"M");q.addData(link(c));q.make();const d=h("div",{role:"img","aria-label":"QR Code para entrar na sala"});d.innerHTML=q.createSvgTag({cellSize:4,margin:8,scalable:true}).replace("xMinYMin","xMidYMid");return d}
function ate(){const n=new Date(agora()),y=n.getFullYear()+1,ms=alvo()-n;if(ms<=0)return`Feliz ${y}!`;if(ms>6*864e5)return n.getMonth()===0&&n.getDate()<8?`Feliz ${n.getFullYear()}!`:"";const s=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(s/86400),z=x=>String(x).padStart(2,"0");
 return `Falta${d===1||!d&&s<7200&&s>=3600?"":"m"} ${d?d+(d>1?" dias e ":" dia e "):""}${z(Math.floor(s/3600)%24)}:${z(Math.floor(s/60)%60)}:${z(s%60)} para ${y}`}

// ---- início
const titulo=()=>h("h1",{class:"titulo"},h("span",{class:"t1"},"Virada")," ",h("span",{class:"t2"},"em")," ",h("span",{class:"t3"},"Família"),arte("estouro","rec"));
function home(){reset();store.del("dentro");sessao.del("host");role="home";code=null;mostraReac();history.replaceState(null,"",location.pathname+location.search);const sv=store.get("sala"),sc=store.get("codigo"),ok=sv&&sc&&sc.length===8&&recente(sv.at);Fogos.rate(.5);
 show(h("div",{class:"inicio larga col meio"},titulo(),h("p",{class:"contagem","data-ate":1},ate()),
  h("div",{class:"opcoes"},
  ok&&h("button",{class:"btn claro",onclick:()=>(store.get("semtv")?semTV:tv)(sc,sv)},arte("roda"),`Continuar a sala ${sc}`,h("small",{},sv.jogo?"A partida segue de onde parou, com os pontos":Engine.fimRecente(sv)?"Volta para o resultado da última partida":"Volta com as mesmas pessoas")),
  ok&&(sv.jogo||Engine.fimRecente(sv))&&h("button",{class:"btn claro",onclick:()=>{delete sv.jogo;delete sv.fim;(store.get("semtv")?semTV:tv)(sc,sv)}},arte("trofeu"),"Começar outra partida",h("small",{},`Mesma sala ${sc}, com os pontos zerados`)),
  h("button",{class:"btn",onclick:()=>tv()},arte("tv"),"Abrir na TV ou no computador",h("small",{},"A tela mostra o jogo e cada celular vira um controle")),
  h("button",{class:"btn claro",onclick:()=>semTV()},arte("celular"),"Jogar só com celulares",h("small",{},"Este celular comanda a partida e joga junto")),
  h("button",{class:"btn claro",onclick:digitar},arte("numeros"),"Entrar com o código",h("small",{},"Para quem não conseguiu ler o QR Code")),
  h("button",{class:"btn claro",onclick:sozinho},arte("estrela"),"Jogar sozinho",h("small",{},"Bata o seu próprio recorde"))),
  h("div",{class:"row",style:"justify-content:center"},h("button",{class:"link",onclick:ranking},"Ranking da festa"),h("button",{class:"link",onclick:()=>familia(home)},"Perguntas da família"),h("button",{class:"link",onclick:()=>capsula(home)},"Cápsula do tempo"))));
 bar()}
function digitar(){const i=h("input",{type:"text",id:"cod",maxlength:9,autocomplete:"off",autocapitalize:"characters",placeholder:"Ex.: FEST2027",style:"text-transform:uppercase"}),e=h("p",{role:"alert"});
 show(h("form",{class:"papel col inicio",onsubmit:ev=>{ev.preventDefault();const c=i.value.toUpperCase().replace(/[^A-Z0-9]/g,"");if(c.length!==8){e.textContent="O código tem 8 letras ou números. Ele aparece embaixo do QR Code.";return}location.hash=c;if(code!==c)join(c)}},h("h2",{},"Código da sala"),h("label",{for:"cod"},"Digite os 8 caracteres que aparecem na tela principal"),i,e,h("button",{class:"btn"},"Continuar"),h("button",{type:"button",class:"link",style:"color:inherit",onclick:home},"Voltar")));i.focus()}
function ranking(){const r=Object.values(store.get("ranking")||{}).sort((a,b)=>b.p-a.p);let sure=false;
 show(h("div",{class:"papel col inicio"},h("h2",{},"Ranking da festa"),r.length?h("div",{style:"overflow-x:auto"},tabela(r)):h("p",{},"Ainda não há partidas neste aparelho. O ranking soma os pontos de todas as partidas comandadas daqui."),
  h("button",{class:"btn",onclick:home},"Voltar"),r.length&&h("button",{class:"link",style:"color:inherit",onclick:e=>{if(!sure){sure=true;e.target.textContent="Toque de novo para apagar todos os pontos"}else{store.del("ranking");ranking()}}},"Zerar ranking")))}
function tabela(r){return h("table",{},h("tr",{},["","Nome","Pontos","Vitórias","Partidas"].map((t,k)=>h("th",{class:k>1?"n":""},t))),r.map((p,k)=>h("tr",{},h("td",{},k+1),h("td",{},(p.a||"")+" "+p.n),h("td",{class:"n"},num(p.p)),h("td",{class:"n"},p.w),h("td",{class:"n"},p.m))))}
function familia(back){overlay=true;const list=store.get("familia")||[],ins=[["Pergunta","Ex.: Onde a vovó nasceu?",90],["Resposta certa","",40],["Resposta errada 1","",40],["Resposta errada 2","",40],["Resposta errada 3","",40]].map(([l,p,m],k)=>[h("label",{for:"f"+k},l),h("input",{type:"text",id:"f"+k,maxlength:m,placeholder:p,autocomplete:"off"})]);const er=h("p",{role:"alert"});
 show(h("div",{class:"papel col inicio"},h("h2",{},"Perguntas da família"),h("p",{},"Elas ficam guardadas só neste aparelho. Crie aqui, no mesmo aparelho que vai comandar o jogo."),
  h("form",{class:"col",onsubmit:e=>{e.preventDefault();const v=ins.map(x=>x[1].value.trim());if(v.some(x=>!x)||new Set(v.slice(1).map(x=>x.toLowerCase())).size<4){er.textContent="Preencha tudo, com quatro respostas diferentes.";return}list.push(v);store.set("familia",list);familia(back);$("#f0").focus()}},ins,er,h("button",{class:"btn"},"Salvar pergunta")),
  list.map((q,k)=>h("div",{class:"row"},h("span",{style:"flex:1"},q[0]," ",h("strong",{},q[1])),h("button",{class:"chip",onclick:()=>{list.splice(k,1);store.set("familia",list);familia(back)}},"Apagar"))),
  h("button",{class:"link",style:"color:inherit",onclick:()=>{overlay=false;back()}},"Voltar")))}

// ---- aparelho principal
const MURAL=new URLSearchParams(location.search).get("mural");
function hostNet(){const en=engine;let t;net=new Net(code,"host",pid,m=>engine&&engine.recv(m),n=>{clearTimeout(t);aviso.textContent=n?"":"Sem conexão com a internet. Tentando de novo…";t=setTimeout(()=>{if(engine!==en)return;if(n)en.volta();else en.queda();bar()},n?1200:2500)});net.onopen=()=>engine&&engine.push();
 loops.push(setTimeout(()=>{if(net&&!net.up)aviso.textContent="Conectando à internet…"},2500));
 loops.push(setTimeout(()=>{if(net&&!net.up)aviso.textContent="Não consegui conectar. Confira a internet deste aparelho."},12000))}
function open(c,saved,semtv){reset();code=c||newCode();store.set("codigo",code);store.set("semtv",semtv);sessao.set("host",code);try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch(e){}Sound.init();awake();
if(!store.get(CAP)||!Object.keys(store.get(CAP)).length)store.set("capsula-ano",anoDesejo());
 engine=new Engine({store,saved,boss:semtv?pid:null,out:(k,i,o)=>{if(k==="state"){if(!engine)return;net&&net.send("a",o);onState(o)}else if(k==="foto"){net&&net.send("a",o);onFoto(o)}else if(k==="imagem"){if(semtv)net&&net.send("a",o);onFoto(o)}else if(k==="mural"){onFoto(o);cofre.poe(o)}else if(k==="traco"){if(semtv)net&&net.send("a",o);onTraco(o)}else if(k==="reage"){if(semtv)net&&net.send("a",o);onReage(o)}else{if(semtv&&i===pid)rota(o);else net&&net.send("p",o,i)}}});
 const en=engine;try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}if(+MURAL)en.tMural=MURAL*1000;cofre.todos().then(l=>{if(engine!==en||!l.length)return;l.forEach(x=>{fotos[x.f]=x.d});en.mural=[...l.filter(x=>!en.mural.some(y=>y.f===x.f)),...en.mural];en.push()})}
function tv(c,saved){open(c,saved,false);engine.capKey=CAP;role="tv";document.body.className="tv";hostNet();engine.push();bar()}
function semTV(c,saved){const vai=()=>{open(c,saved,true);engine.capKey=CAP;role="cel";document.body.className="cel";hostNet();hello();engine.push();loops.push(setInterval(()=>send({t:"ping"}),4000));bar()};saved&&me.n?vai():perfil(vai,"Criar sala")}
function sozinho(){perfil(()=>{reset();role="cel";Sound.init();awake();document.body.className="cel";engine=new Engine({solo:true,boss:pid,store,out:(k,i,o)=>k==="state"?onState(o):rota(o)});engine.games=["quiz","brinde","emoji","relogio","vf","retro"];hello();engine.start();loops.push(setInterval(()=>send({t:"ping"}),4000));bar()},"Começar")}

// ---- celular
// O Chrome do Android mostra só a galeria em campos de imagem. O campo com "capture" abre a câmera direto
const temCam=matchMedia("(pointer:coarse)").matches;
function arquivo(id,f,ex){const i=h("input",{type:"file",accept:"image/*",id,class:"some",tabindex:-1,"aria-hidden":"true",...ex});i.addEventListener("change",()=>{const l=[...i.files];i.value="";if(l.length)f(l)});return i}
function perfil(ok,label,topo){const i=h("input",{type:"text",id:"nome",maxlength:14,value:me.n,autocomplete:"off",placeholder:"Seu nome ou apelido"}),er=h("p",{role:"alert"}),ck=h("input",{type:"checkbox",id:"kid"});ck.checked=!!me.k;ck.addEventListener("change",()=>{me.k=ck.checked});
 const pega=async l=>{try{me.d=await lerFoto(l[0]);me.f=Math.random().toString(36).slice(2,12);fotos[me.f]=me.d;er.textContent="";pinta()}catch(e){er.textContent="Não consegui abrir essa imagem. Tente outra foto."}},file=arquivo("arq",pega),cam=arquivo("arqCam",pega,{capture:"user"}),ver=h("span",{class:"bolinha previa"}),bt=h("button",{type:"button",class:"chip",onclick:()=>file.click()}),avs=h("div",{class:"avs"},AVATARS.map(a=>h("button",{type:"button","data-a":a,"aria-label":"Figura "+a,onclick:()=>{me.a=a;me.f=me.d=null;pinta()}},a)));
 const pinta=()=>{ver.replaceChildren(me.d?h("img",{class:"foto",src:me.d,alt:"Sua foto"}):me.a);bt.replaceChildren(arte("galeria"),me.d?" Trocar foto":" Escolher foto");avs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(!me.d&&b.dataset.a===me.a)))};pinta();
 show(h("form",{class:"papel col inicio",onsubmit:e=>{e.preventDefault();me.n=i.value.trim();if(!me.n){er.textContent="Escreva seu nome para aparecer no ranking.";i.focus();return}store.set("eu",me);i.blur();ok()}},topo,h("h2",{},"Quem é você?"),h("label",{for:"nome"},"Nome"),i,h("div",{class:"row"},ver,h("div",{style:"flex:1"},h("div",{class:"row"},temCam&&h("button",{type:"button",class:"chip",onclick:()=>cam.click()},arte("camera")," Tirar foto"),bt),file,cam,h("p",{style:"font-size:.85rem;margin-top:6px"},"Opcional. Só quem está na sala vê."))),er,h("p",{style:"font-weight:700"},"Ou escolha uma figura"),avs,h("label",{class:"row crianca"},ck,h("span",{},"Sou criança ",h("small",{},"(perguntas mais fáceis)"))),h("button",{class:"btn entrar"},label),h("button",{type:"button",class:"link",style:"color:inherit",onclick:home},"Voltar ao início")))}
// Quem já estava na sala volta direto. "Trocar nome ou foto" abre a tela de perfil
function join(c,troca){reset();role="home";code=c;const d=store.get("dentro");if(!troca&&me.n&&d&&d.c===c&&recente(d.at))return entrar(c);
 perfil(()=>entrar(c,true),"Entrar no jogo",h("p",{style:"font-weight:700"},"Sala "+c))}
function entrar(cc,novo){reset();pedi=!!novo;code=cc;store.set("dentro",{c:cc,at:Date.now()});role="cel";document.body.className="cel";awake();location.hash=cc;
  show(h("div",{class:"col centro meio"},h("div",{class:"emoji tremer"},arte("estouro","rec")),h("h2",{},"Entrando na sala"),h("p",{},"Isso leva alguns segundos.")));
  net=new Net(cc,"player",pid,rota,n=>{if(!n)aviso.textContent="Reconectando…";else hello()});net.onopen=()=>hello();lastState=Date.now();
  loops.push(setInterval(()=>{if(!S||!eu())hello();else send({t:"ping",n:me.n,a:me.a,k:me.k?1:0});const d=Date.now()-lastState;
   if(d>9000&&net&&net.up&&Date.now()-refeito>16000){refeito=Date.now();net.refaz()}
   if(d>9000)aviso.textContent=S?"A tela principal saiu do ar. Espere um instante.":"Ainda não achei a sala. Confira se ela está aberta na tela principal."},4000));bar()}
addEventListener("pagehide",()=>{if(engine&&!engine.solo)store.set("sala",engine.save())});
// Fechar, recarregar ou voltar sem querer no meio da partida: o navegador pergunta antes (o iPhone ignora, e aí a volta é automática)
addEventListener("beforeunload",e=>{if(S&&role!=="home"&&["intro","play","reveal","score","roleta","podio"].includes(S.phase)){e.preventDefault();e.returnValue=""}});

// ---- estado
// O celular também lembra as perguntas que viu na partida, para não repetir quando a pessoa jogar sozinha
function viu(s){const g=s.game&&s.game.k;if(s.phase!=="play"||!s.q||s.q.type!=="choice"||!["quiz","emoji","vf","retro"].includes(g))return;const x=s.q.emoji||s.q.text,l=(store.get("usadas-"+g)||[]).filter(y=>y!==x);l.push(x);store.set("usadas-"+g,l)}
function onState(s){if(S&&s.sid===S.sid&&s.v<=S.v)return;if(fora){if(!s.players.some(p=>p.i===pid)){lastState=Date.now();return}fora=false}if(pedi&&s.players.some(p=>p.i===pid))pedi=false;const old=S;S=s;lastState=Date.now();if(net&&net.up)aviso.textContent="";if(role==="cel")cuidaFotos();
 const k=chave(s);const novo=k!==key;if(novo&&!engine)viu(s);
 if(novo||!old||old.paused!==s.paused||s.left==null||Math.abs(performance.now()+s.left-deadline)>1500&&engine)deadline=performance.now()+(s.left||0);frozen=s.paused?s.left:null;
 if(novo){if(s.phase==="play")mine={q:s.qid};if(s.phase==="play"&&s.q&&s.q.type==="mime"&&priv&&priv.q!==s.qid)priv=null;if(s.phase==="play"&&s.q&&s.q.de){avisa(P(s.q.de).n+" passou a vez para "+(s.q.actor===pid&&role==="cel"?"você!":P(s.q.actor).n));if(s.q.actor===pid&&navigator.vibrate)navigator.vibrate([80,60,80])}}
 if(overlay&&!s.vi&&["intro","play"].includes(s.phase)&&(["desejo","antiga"].includes(overlay)||novo&&s.phase==="intro")){overlay=false;key=""}
 if(old&&old.players.length!==s.players.length){ocioso=Date.now();if(mural.auto&&role==="tv")fechaMural()}if(s.mt)mural.ate=performance.now()+s.mt.l;
 if(!["lobby","end"].includes(s.phase)&&s.vi!=="m")fechaMural();if(novo)fechaMenu();
 mostraReac();const B=document.body,emJogo=s.game&&["intro","play","reveal"].includes(s.phase);B.dataset.fase=s.phase;if(emJogo){B.style.setProperty("--jogo",GAMES[s.game.k].cor);B.dataset.jogo=s.game.k}else delete B.dataset.jogo;if(novo)delete B.dataset.certo;
 const pa=!!s.paused&&!s.vi&&!["lobby","end"].includes(s.phase);pausa.hidden=!pa;B.classList.toggle("pausado",pa);if(overlay)return;
 if(novo){key=k;sons(old);bar();(role==="tv"?telaTV:telaCel)()}else(role==="tv"?patchTV:patchCel)(old)}
const ROTAS={state:o=>onState(o),priv:o=>onPriv(o),foto:o=>onFoto(o),traco:o=>onTraco(o),reage:o=>onReage(o),chute:o=>onChute(o),desejo:o=>onDesejo(o),muralok:o=>muralOk(o),confere:o=>onConfere(o),fora:()=>foiFora()};
// O aparelho principal tirou esta pessoa: ela só volta se quiser
function foiFora(){if(fora||engine||pedi)return;fora=true;overlay=false;store.del("dentro");fechaMural();S=null;key="";mostraReac();["fase","jogo","certo"].forEach(k=>delete document.body.dataset[k]);pausa.hidden=true;document.body.classList.remove("pausado");
 show(h("div",{class:"col centro meio"},h("div",{class:"emoji"},arte("celular","rec")),h("h2",{},"Você saiu da sala"),h("p",{},"A tela principal tirou este celular da sala. Se foi sem querer, é só entrar de novo.")),h("button",{class:"btn",onclick:()=>{store.set("dentro",{c:code,at:Date.now()});pedi=true;hello()}},"Entrar de novo"),h("button",{class:"btn claro",onclick:home},"Voltar ao início"))}
function rota(o){if(Object.prototype.hasOwnProperty.call(ROTAS,o.t))ROTAS[o.t](o)}
function onPriv(p){priv=p;mine.lock=false;if(S&&S.phase==="play"&&!overlay)patchCel()}
// O mural tem trilha própria. Depois dele, a tela do resultado volta com as músicas da sala
const trilha=()=>mural.el?"mural":S.phase==="lobby"||mural.fim===S.qid?"sala":"final";
function outraMusica(){if(!Sound.music){Sound.toggleMusic();bar()}const n=Sound.proxima();if(n)avisa("Tocando agora: "+n)}
function trocaTrilha(){if(!engine||!S||S.vi&&!mural.el||!["lobby","end"].includes(S.phase)&&S.vi!=="m")return;const l=Sound.lista;Sound.play(trilha());if(l!==Sound.lista)bar()}
function sons(old){if(S.vi)return;const s=S,main=!!engine;
 if(main){Sound.play(["lobby","end"].includes(s.phase)?trilha():["intro","score","roleta"].includes(s.phase)?"festa":s.phase==="play"?s.q&&s.q.sing?null:s.q&&["mime","draw"].includes(s.q.type)?"samba":s.game&&s.game.i%2?"misterio":"tensao":null);
  Fogos.rate(s.phase==="end"?1.6:s.phase==="lobby"?.45:s.phase==="score"?.5:0)}
 if(s.phase==="intro"&&main){Sound.fx("carimbo");Sound.fx("intro")}
 if(s.phase==="end"&&(!old||old.phase!=="podio"||role!=="tv"&&!s.semtv))Sound.fx("vitoria");
 if(main)narra(s);
 if(s.phase==="reveal"){const g=s.res.gain[pid];if(role==="tv")Sound.fx("revela");else if(eu()&&s.q&&s.q.type!=="mime"){if(s.res.dono===pid||!(pid in s.res.gain))Sound.fx("revela");else Sound.fx(s.res.bonus&&s.res.bonus[pid]?"bonus":g>0?"certo":"errado");if(navigator.vibrate&&pid in s.res.gain)navigator.vibrate(g>0?[40,40,40]:160)}if(role==="tv"){Fogos.boom(.25);Fogos.boom(.75)}}}
const left=()=>frozen!=null?frozen:Math.max(0,deadline-performance.now());
let ticSeg=0;
(function loop(){requestAnimationFrame(loop);if(!S||role==="home")return;const b=app.querySelector(".tempo");if(b&&S.q){const l=left(),r=Math.min(1,l/S.q.dur);b.style.setProperty("--r",r.toFixed(4));b.classList.toggle("fim",l<5000);const s=Math.ceil(l/1000);if(engine&&S.phase==="play"&&s<=5&&s>0&&s!==ticSeg&&frozen==null)Sound.fx("tic");ticSeg=s}
 pintaFotos();
 const t=app.querySelector("[data-seg]");if(t)t.textContent=Math.ceil(left()/1000);
 const c=app.querySelector("[data-cron]");if(c&&mine.t0){const e=performance.now()-mine.t0;if(e<3000)c.textContent=(e/1000).toFixed(1).replace(".",",");else if(!c.querySelector(".arte"))c.replaceChildren(arte("disfarce"))}})();

// ---- barra de controles
function bar(){const b=[],bt=(i,l,f)=>h("button",{"aria-label":l,title:l,onclick:f},i);
 if(engine&&!["home"].includes(role)){if(S&&!engine.festa&&["intro","play","reveal","score","roleta","podio"].includes(S.phase)){b.push(bt(sinal(engine.paused?"toca":"pausa"),engine.paused?"Continuar":"Pausar",()=>{engine.pause(!engine.paused);if(engine.paused)cala();bar()}));if(!engine.solo)b.push(bt(sinal("avanca"),"Avançar",()=>{if(!engine.paused)engine.next()}))}
  b.push(bt(sinal("musica",!Sound.music),"Ligar ou desligar a música",()=>{Sound.toggleMusic();bar()}));if(Sound.music&&Sound.lista)b.push(bt(sinal("proxima"),"Trocar a música",outraMusica))}
 if(engine&&"speechSynthesis"in window)b.push(bt(sinal("voz",!narrador),narrador?"Desligar o narrador":"Ligar o narrador",()=>{narrador=!narrador;store.set("narrador",narrador?1:0);if(!narrador)cala();else if(!voz())avisa("Este aparelho não tem voz em português.");else fala("Narrador ligado!");bar()}));
 b.push(bt(sinal("som",!Sound.on),"Ligar ou desligar o som",()=>{Sound.toggle();bar()}));
 if(role==="tv"&&document.documentElement.requestFullscreen)b.push(bt(sinal("cheia"),"Tela cheia",()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})));
 if(role!=="home"){let sure=0;b.push(bt(sinal("sai"),"Sair do jogo",e=>{if(!sure){sure=1;e.currentTarget.textContent="Sair?";e.currentTarget.className="certeza";setTimeout(bar,3500);return}if(role==="cel"&&!engine)send({t:"bye"});setTimeout(home,120)}))}
 barra.replaceChildren(...b)}

// ---- peças comuns
const tempo=()=>h("div",{class:"tempo"},h("i"),h("b",{},arte("estouro")),arte("rojao","rojao rec"));
function lista(n=10,mais){const r=S.players.slice().sort((a,b)=>b.s-a.s).slice(0,n);let pos=0,ult=null;return h("ol",{class:"rank"},r.map((p,k)=>{if(p.s!==ult){pos=k+1;ult=p.s}return h("li",{class:p.i===pid&&role==="cel"?"eu":"",style:cor(p),"data-q":p.i},h("span",{class:"num"},pos),h("span",{},av(p)),h("span",{},p.n,fogo(p)),h("span",{class:"mais"},mais&&S.res&&S.res.gain[p.i]?"+"+num(S.res.gain[p.i]):""),h("span",{class:"num"},num(p.s)))}))}
function listaTimes(){return h("ol",{class:"rank"},S.ts.map((s,t)=>({s,t})).sort((a,b)=>b.s-a.s).map((x,k)=>h("li",{style:`--t:${TEAMS[x.t].c}`,"data-q":"t"+x.t},h("span",{class:"num"},k+1),h("span",{},arte(TEAMS[x.t].arte)),h("span",{},TEAMS[x.t].n),h("span",{},""),h("span",{class:"num"},num(x.s)))))}
// Placar: parte da ordem anterior, sobe os números e só então troca as pessoas de lugar
let placar={m:"",s:{}};
function animaPlacar(){const m=S.qid.split(".")[0],ant=placar.m===m?placar.s:{},agoraP={};S.players.forEach(p=>{agoraP[p.i]=p.s});S.ts.forEach((x,t)=>{agoraP["t"+t]=x});if(!overlay)placar={m,s:agoraP};if(parado)return;
 app.querySelectorAll(".rank").forEach(ol=>{const l=[...ol.children],v=e=>ant[e.dataset.q]||0,velha=l.slice().sort((a,b)=>v(b)-v(a)),passo=l[1]?l[1].offsetTop-l[0].offsetTop:0;
  l.forEach((e,k)=>{sobeNum(e.lastChild,v(e),agoraP[e.dataset.q],900,350);const d=(velha.indexOf(e)-k)*passo;if(d&&e.animate)e.animate([{transform:`translateY(${d}px)`},{transform:`translateY(${d}px)`,offset:.55},{transform:"none"}],{duration:2300,easing:"cubic-bezier(.4,0,.2,1)"})})})}
let abreJogos=false;
function ajustes(){const e=engine,nf=S.players.filter(p=>p.o).length,quer=ORDER.filter(k=>e.games.includes(k)&&(k!=="familia"||e.familia().length)),sg=(v,cur,l,f)=>h("button",{"aria-pressed":String(v===cur),onclick:f},l);
 return h("div",{class:"ajustes"},
  h("div",{class:"row"},h("div",{class:"seg"},sg("solo",e.mode,"Cada um por si",()=>e.cfg({mode:"solo"})),sg("teams",e.mode,"Em equipes",()=>e.cfg({mode:"teams"}))),
   e.mode==="teams"&&[h("div",{class:"seg","aria-label":"Quantidade de times"},[2,3,4].map(n=>sg(n,e.nTeams,n+" times",()=>e.cfg({nTeams:n})))),h("button",{class:"chip",onclick:()=>e.mixTeams()},"Sortear times")],
  h("div",{class:"seg","aria-label":"Duração"},sg("rapida",e.len,"Rápida",()=>e.cfg({len:"rapida"})),sg("normal",e.len,"Normal",()=>e.cfg({len:"normal"})),sg("longa",e.len,"Longa",()=>e.cfg({len:"longa"})))),
  abreJogos&&h("div",{class:"row jogos"},ORDER.filter(k=>k!=="familia"||e.familia().length).map(k=>h("button",{class:"chip","aria-pressed":String(e.games.includes(k)),onclick:()=>{const g=e.games.includes(k)?e.games.filter(x=>x!==k):[...e.games,k];if(g.length)e.cfg({games:g})}},arte(GAMES[k].arte)," "+GAMES[k].name))),
  h("div",{class:"row"},h("button",{class:"chip","aria-expanded":String(abreJogos),onclick:()=>{abreJogos=!abreJogos;const lb=app.querySelector(".lobby");if(lb)lb.classList.toggle("jogosabertos",abreJogos);(role==="tv"?patchTV:patchCel)()}},abreJogos?"Fechar a lista de jogos":[arte("alvo"),` Escolher jogos (${quer.length} ligados)`]),
   h("button",{class:"chip","aria-pressed":String(e.roleta),onclick:()=>e.cfg({roleta:!e.roleta})},arte("roda")," Roleta de desafios"),e.roleta&&h("button",{class:"chip","aria-pressed":String(e.shot),onclick:()=>e.cfg({shot:!e.shot})},arte("copo")," Shot na roleta"),
   h("button",{class:"chip",onclick:()=>familia(()=>{key="";e.push()})},arte("casa")," Criar perguntas da família"),h("button",{class:"chip",onclick:ajuda},arte("livro")," O que é cada opção")),
  h("p",{class:"nota"},{rapida:"Partida rápida: sorteia 5 jogos.",normal:"Partida normal: sorteia 8 jogos.",longa:"Partida longa: joga todos."}[e.len],e.games.includes("foto")&&` Quem é na foto? precisa de 3 pessoas e 2 fotos antigas (${nf===1?"1 pronta":nf+" prontas"}).`))}
// ---- abertura de cada jogo
const cena=()=>h("div",{class:"cena","aria-hidden":"true"});
// ---- pódio
const classif=()=>S.mode==="teams"?S.ts.map((x,t)=>({s:x,n:TEAMS[t].n,a:TEAMS[t].arte})).sort((a,b)=>b.s-a.s):S.players.slice().sort((a,b)=>b.s-a.s);
const manchete=r=>r.length>1&&r[0].s===r[1].s?"Deu empate!":r[0].n+" venceu!";
const colunas=(r,oculto)=>h("div",{class:"podio"},[1,0,2].filter(k=>r[k]).map(k=>h("div",{class:"p"+(k+1)+(oculto?" oculto":""),"data-pos":k,"data-lugar":k+1},!k&&arte("coroa","coroa"),h("span",{class:"a"},S.mode==="teams"?arte(r[k].a):av(r[k])),h("strong",{},r[k].n),h("span",{class:"num"},num(r[k].s)))));
function suspense(){const r=classif(),qi=S.qid,ordem=[2,1,0].filter(k=>r[k]),T={3:[2000,4600,7600],2:[2600,6800],1:[3600]}[ordem.length]||[],tit=h("h2",{class:"suspense"},"E o resultado é..."),c=colunas(r,true);
 show(h("div",{class:"col centro",style:"flex:1;min-height:0;width:100%"},tit,c));const vale=()=>S&&S.phase==="podio"&&S.qid===qi;
 ordem.forEach((k,j)=>{const ini=j?T[j-1]+700:200;loops.push(setTimeout(()=>{if(vale()&&engine)Sound.fx("tambor")},Math.max(ini,T[j]-1700)));
  loops.push(setTimeout(()=>{if(!vale())return;c.querySelector(`[data-pos="${k}"]`).classList.remove("oculto");if(engine)Sound.fx("prato");
   if(k){tit.textContent=`${k+1}º lugar: ${r[k].n}`;fala(`Em ${k===2?"terceiro":"segundo"} lugar, ${r[k].n}`)}else{tit.textContent=manchete(r);tit.classList.add("campeao");if(engine)Sound.fx("vitoria");Fogos.confete();Fogos.rate(2);fala(manchete(r))}},T[j]))})}
// ---- roleta de desafios
function roda(){const l=S.rol.l.map(P),n=l.length,c=h("canvas",{class:"roda",width:700,height:700}),x=c.getContext("2d"),F=["#f9b826","#ef6a50","#62aee0","#58b878","#e58aa9","#eda168"],st=2*Math.PI/n;x.translate(350,350);
 l.forEach((p,k)=>{x.save();x.rotate(-Math.PI/2+k*st);x.beginPath();x.moveTo(0,0);x.arc(0,0,340,0,st);x.closePath();x.fillStyle=F[(k===n-1&&n%F.length===1?k+1:k)%F.length];x.fill();x.lineWidth=7;x.lineJoin="round";x.strokeStyle="#241a1c";x.stroke();x.rotate(st/2);x.fillStyle="#241a1c";x.textAlign="right";x.textBaseline="middle";x.font=`400 ${n>9?34:46}px Londrina, sans-serif`;x.fillText(p.n,n>9?262:250,0,170);
  const R=n>9?24:32,X=300,cara=()=>{if(p.f&&fotos[p.f]){const i=new Image();i.onload=()=>{x.save();x.rotate(-Math.PI/2+(k+.5)*st);x.beginPath();x.arc(X,0,R,0,7);x.clip();x.translate(X,0);x.rotate(Math.PI/2);x.drawImage(i,-R,-R,2*R,2*R);x.restore()};i.src=fotos[p.f]}else{x.font=R*1.5+"px sans-serif";x.textAlign="center";x.translate(X,0);x.rotate(Math.PI/2);x.fillText(p.a,0,0)}};cara();x.restore()});
 x.beginPath();x.arc(0,0,46,0,7);x.fillStyle="#241a1c";x.fill();x.beginPath();for(let i=0;i<16;i++){const a=i/16*6.2832,q=i%2?14:34;x.lineTo(Math.cos(a)*q,Math.sin(a)*q)}x.closePath();x.fillStyle="#fff1d3";x.fill();
 const fim=360*6-(S.rol.l.indexOf(S.rol.i)+.5)*360/n,box=h("div",{class:"rodabox"+(S.rol.st==="gira"?" girando":"")},c,h("div",{class:"seta"}));
 if(S.rol.st==="gira"){const qi=S.qid;requestAnimationFrame(()=>requestAnimationFrame(()=>{c.style.transition="transform 4.6s cubic-bezier(.12,.7,.12,1)";c.style.transform=`rotate(${fim}deg)`}));setTimeout(()=>box.classList.remove("girando"),4300);
  if(engine){let k=0;const tq=()=>{if(!S||S.phase!=="roleta"||S.rol.st!=="gira"||S.qid!==qi||k>26)return;Sound.fx("giro");setTimeout(tq,55+Math.pow(++k/26,3)*420)};tq()}}
 else c.style.transform=`rotate(${fim}deg)`;return box}
const DESAFIO={danca:"danca",prenda:"lingua",shot:"copo"};
function textoRoleta(){const R=S.rol,p=P(R.i);return R.st==="gira"?[h("h2",{class:"perg"},"Roleta de desafios"),h("p",{style:"font-size:1.3em"},"Quem será?")]:R.st==="escolhe"?[h("h2",{class:"perg"},av(p)," "+p.n+"!"),R.i===pid?null:h("p",{style:"font-size:1.3em"},"Está escolhendo o desafio no celular:"),h("div",{class:"rolops"},R.ops.map(o=>h("div",{class:"papel"},arte(DESAFIO[o.k]),h("span",{},o.t)))),h("p",{},"Tempo para escolher: ",h("strong",{"data-seg":1})," s")]:R.st==="fim"?[h("div",{class:"emoji"},arte(R.fez?"certo":R.sel?"erro":"dedo","rec")),h("h2",{class:"perg"},R.fez?p.n+" cumpriu o desafio!":R.sel?"Desta vez não rolou":p.n+" passou a vez"),R.fez?h("p",{class:"num",style:"font-size:2.2em;color:var(--ouro)"},"+300"):h("p",{},"Sem pontos nesta roleta.")]:[h("p",{style:"font-size:1.3em"},av(p)," "+p.n+" escolheu"),h("div",{class:"emoji"},arte(DESAFIO[R.sel.k],"rec")),h("h2",{class:"perg"},R.sel.t),h("p",{},R.i===pid?"Cumpriu? Você ganha 300 pontos.":`Cumpriu? ${p.n} confirma no celular e ganha 300 pontos.`)]}
function telaRoleta(){const f=S.rol.st==="faz";show(h("div",{class:"ateli rol"},roda(),h("div",{class:"col"},textoRoleta(),f&&h("div",{class:"row"},h("button",{class:"btn",onclick:()=>engine&&engine.phase==="roleta"&&engine.fimRoleta(true)},"Cumpriu!"),h("button",{class:"link",onclick:()=>engine&&engine.phase==="roleta"&&engine.fimRoleta(false)},"Não rolou")))));if(f||S.rol.fez)Fogos.boom(.7);if(S.rol.fez)Sound.fx("bonus")}
function telaRoletaCel(){const R=S.rol,dono=R.i===pid,manda=(a,k)=>e=>{e.currentTarget.disabled=true;const b=e.currentTarget;send({t:"roleta",a,k});setTimeout(()=>{b.disabled=false},1500)};
 if(R.st==="escolhe"&&dono){if(navigator.vibrate)navigator.vibrate([80,60,80]);return show(topoCel(),h("div",{class:"col meio"},h("h2",{class:"centro"},"A roleta escolheu você!"),h("p",{class:"centro"},"Qual desafio você prefere? Todos valem 300 pontos."),R.ops.map(o=>h("button",{class:"btn claro desafio",onclick:manda("escolhe",o.k)},arte(DESAFIO[o.k]),h("span",{},o.t))),R.ops.some(o=>o.k==="shot")&&h("p",{class:"centro",style:"font-size:.9rem"},"Vai dirigir ou não bebe? Suco e água também valem."),h("button",{class:"link",onclick:manda("passa")},"Passar a vez, sem pontos")))}
 const pode=R.st==="faz"&&(dono||lider());show(topoCel(),h("div",{class:"col centro meio"},S.semtv&&R.st==="gira"&&roda(),textoRoleta()),pode&&h("button",{class:"btn",onclick:manda("fiz")},dono?"Cumpri o desafio!":"Cumpriu!"),pode&&h("button",{class:"link",onclick:manda("passa")},"Não rolou"))}
// ---- narrador: usa a voz do próprio aparelho
let narrador=store.get("narrador")!==0;
function voz(){const v=speechSynthesis.getVoices().filter(v=>/^pt/i.test(v.lang));return v.find(v=>/BR/i.test(v.lang)&&/google|natural|luciana|francisca/i.test(v.name))||v.find(v=>/BR/i.test(v.lang))||v[0]}
if("speechSynthesis"in window)try{speechSynthesis.getVoices()}catch(e){}
function cala(){if("speechSynthesis"in window)speechSynthesis.cancel();Sound.duck(false)}
function fala(t){if(!engine||!narrador||!Sound.on||!("speechSynthesis"in window))return;const v=voz();if(!v)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/[“”"]/g,"").replace(/[^\p{L}\p{N}\p{P}\p{Z}+=]/gu,""));u.voice=v;u.lang=v.lang;u.rate=1.05;u.onstart=()=>Sound.duck(true);u.onend=u.onerror=()=>Sound.duck(false);speechSynthesis.speak(u)}
function narra(s){const g=s.game&&GAMES[s.game.k],q=s.q;if(s.phase==="intro")return fala(`${s.game.x2?"Rodada final, valendo o dobro! ":""}${g.name}. ${g.how}`);
 if(s.phase==="play"&&q&&q.foto)return fala("De quem é esta foto?");
 if(s.phase==="play"&&q&&q.type==="duel")return fala(q.et==="aposta"?`Duelo! ${P(q.par[0]).n} contra ${P(q.par[1]).n}. ${DUELOS[q.d].how}`:"Valendo!");
 if(s.phase==="reveal"&&q&&q.foto)return fala("É "+P(s.res.dono).n+"!");
 if(s.phase==="reveal"&&q&&q.type==="duel")return fala(tituloDuelo(s.res));
 if(s.phase==="play"&&q&&q.sing)return fala(P(q.actor).n+" vai cantarolar");
 if(s.phase==="play"&&q){if(q.type==="choice")return fala((q.text||"Que emoji é esse?")+(q.vote?"":" "+q.opts.map((o,k)=>(q.opts.length>2?LET[k]+": ":"")+o).join(". ")));if(q.type==="clock")return fala(`Pare o relógio em ${q.target/1000} segundos`);if(q.type==="mime")return fala(P(q.actor).n+" faz a mímica");if(q.type==="draw")return fala(P(q.actor).n+" está desenhando");return cala()}
 if(s.phase==="reveal"&&q&&q.type==="choice"&&!q.vote)return fala("Resposta certa: "+s.res.ok.map(k=>q.opts[k]).join(", ")+". "+(s.res.why||""));if(s.phase==="reveal"&&q&&q.type==="draw")return fala("Era "+s.res.word);
 if(s.phase==="roleta"){if(s.rol.st==="gira")return fala("Roleta de desafios!");if(s.rol.st==="escolhe")return fala(P(s.rol.i).n+", escolha o seu desafio no celular");if(s.rol.st==="fim")return fala(P(s.rol.i).n+(s.rol.fez?" cumpriu o desafio!":s.rol.sel?" não cumpriu o desafio":" passou a vez"));return fala(P(s.rol.i).n+" escolheu: "+s.rol.sel.t)}
 if(s.phase!=="podio"&&s.phase!=="end")cala()}
function avisa(t){document.querySelectorAll(".selo").forEach(e=>e.remove());const el=h("div",{class:"selo"},t);document.body.append(el);setTimeout(()=>el.remove(),2800)}
function ajuda(){fechaMenu();menu=h("div",{class:"menu",role:"dialog","aria-label":"O que é cada opção",onclick:e=>{if(e.target===menu)fechaMenu()}},h("div",{class:"papel ajuda"},h("h2",{},"O que é cada opção"),h("dl",{},[
  ["Em equipes","time","As pessoas se dividem em times, e o time com mais pontos vence. Em “Cada um por si”, cada pessoa joga sozinha."],
  ["Rápida, Normal e Longa","cronometro","A rápida tem até 5 jogos, a normal até 8, e a longa joga todos os que estiverem ligados."],
  ["Escolher jogos","alvo","Abre a lista para ligar ou desligar cada jogo. A partida sorteia só entre os ligados."],
  ["Roleta de desafios","roda","A cada dois jogos, sorteia alguém para dançar ou pagar uma prenda. Quem cumpre ganha 300 pontos."],
  ["Shot na roleta","copo","Coloca “virar um shot”, com ou sem álcool, entre os desafios. Quem está marcado como criança nunca recebe essa opção."],
  ["Perguntas da família","casa","Escreva perguntas sobre vocês, com quatro respostas. Elas viram um jogo a mais e ficam guardadas só neste aparelho."]
 ].map(([t,a,d])=>[h("dt",{},arte(a),t),h("dd",{},d)])),h("div",{class:"fixo"},h("button",{class:"btn",onclick:fechaMenu},"Entendi"))));document.body.append(menu);menu.querySelector(".btn").focus({preventScroll:true})}
let menu=null;function fechaMenu(){if(menu){menu.remove();menu=null}}
function menuPessoa(p){fechaMenu();const b=(t,c,f)=>h("button",{class:c,onclick:()=>{fechaMenu();f&&f()}},t);
 menu=h("div",{class:"menu",role:"dialog","aria-label":p.n,onclick:e=>{if(e.target===menu)fechaMenu()}},h("div",{class:"papel col"},h("h2",{},av(p)," "+p.n),h("p",{},p.k?"Marcado como criança: perguntas mais fáceis e nunca recebe o shot.":"Marque se for criança. As perguntas ficam mais fáceis, e o shot nunca aparece."),
  b(p.k?"Não é criança":"É criança","btn",()=>engine.crianca(p.i,!p.k)),p.i!==pid&&b("Tirar da sala","btn claro",()=>engine.kick(p.i,1)),b("Fechar","link")));document.body.append(menu);menu.querySelector("button").focus()}
const vistos=new Set();
function gente(kick){const f=p=>{const e=pessoa(p,kick?{role:"button",tabindex:0,title:"Opções de "+p.n,onclick:()=>menuPessoa(p),onkeydown:e=>{if(e.key==="Enter")menuPessoa(p)}}:{});if(p.k)e.append(h("span",{title:"Criança"},arte("pipa")));if(!vistos.has(p.i)){vistos.add(p.i);e.classList.add("nova")}return e};
 if(!S.players.length)return h("p",{},"Ninguém entrou ainda. Aponte a câmera do celular para o QR Code.");
 return S.mode==="teams"?h("div",{class:"times"},S.ts.map((_,t)=>h("div",{class:"time",style:`--t:${TEAMS[t].c}`},h("h3",{},arte(TEAMS[t].arte)," "+TEAMS[t].n),h("div",{class:"gente"},S.players.filter(p=>p.t===t).map(f))))):h("div",{class:"gente"},S.players.map(f))}
const certas=(q,n)=>q.sing?(n===1?"1 música certa":n+" músicas certas"):n===1?"1 mímica certa":n+" mímicas certas";
// ---- duelo
const bate=b=>{b.classList.remove("bate");void b.offsetWidth;b.classList.add("bate")};
const tituloDuelo=r=>r.venceu.length===2?"Empate!":r.venceu.length?P(r.venceu[0]).n+" venceu o duelo!":"Ninguém terminou a tempo!";
const marca=(q,v)=>v==null?"não terminou":v>=9e4?"queimou a largada":seg(v);
function versus(q,r){const lado=i=>h("div",{class:"lado"+(r?r.venceu.includes(i)?" venceu":" perdeu":""),"data-lado":i},h("span",{class:"cara"},av(P(i))),h("strong",{},P(i).n),h("span",{class:"est"},r?marca(q,r.vals[i]):""));return h("div",{class:"versus"},lado(q.par[0]),arte("espadas","rec"),lado(q.par[1]))}
function apostou(q,r){const l=Object.keys(r.apostas).filter(i=>r.venceu.includes(q.par[r.apostas[i]]));return l.length?h("div",{class:"row",style:"justify-content:center"},h("strong",{},"Apostou certo:"),l.map(i=>pessoa({...P(i),on:1}))):h("p",{},"Ninguém apostou certo.")}
function patchDuelo(){const s=S;if(s.q.et==="vale")s.q.par.forEach(i=>{const e=app.querySelector(`[data-lado="${i}"] .est`);if(e)e.textContent=s.done.includes(i)?"terminou!":"jogando…"})}
function telaDuelo(q){const D=DUELOS[q.d],eu2=q.par.includes(pid),outro=P(q.par.find(i=>i!==pid)),tit=h("p",{class:"perg",style:"margin:0"},arte(D.arte,"rec")," "+D.n);
 if(q.et==="aposta"&&eu2)return show(topoCel(),h("div",{class:"col centro meio"},h("div",{class:"emoji"},arte("espadas","rec")),h("h2",{},"Você contra "+outro.n+"!"),tit,h("p",{style:"font-size:1.15rem"},D.how),h("p",{},"Começa em ",h("strong",{"data-seg":1})," segundos")));
 if(q.et==="aposta")return show(topoCel(),tempo(),h("p",{class:"perg"},"Quem vence este duelo?"),tit,h("p",{class:"centro"},D.how),h("div",{class:"ops"},q.par.map((i,k)=>h("button",{class:"op","data-k":k,style:`--c:${COR[k?3:0]}`,onclick:()=>responder(k)},h("span",{class:"cara"},av(P(i))),h("span",{},P(i).n)))),h("p",{class:"centro","data-msg":1,style:"min-height:1.4em;font-weight:700"}));
 if(!eu2)return show(topoCel(),tempo(),h("div",{class:"col centro meio"},tit,versus(q),h("p",{style:"font-size:1.15rem"},"Valendo! Torça bem alto.")));
 const msg=h("p",{class:"centro","data-msg":1,style:"min-height:1.4em;font-weight:700"}),livre=()=>mine.v==null&&!S.paused&&S.phase==="play"&&left()>0,ini=performance.now();
 if(q.d==="reflexo"){let t0=0;const b=h("button",{class:"farol"},"Espere o verde…");loops.push(setTimeout(()=>{if(mine.v!=null||!b.isConnected)return;b.classList.add("verde");b.textContent="TOQUE!";t0=performance.now()},q.espera));
  b.addEventListener("pointerdown",e=>{e.preventDefault();if(!livre())return;if(!t0){b.textContent="Queimou a largada!";Sound.fx("errado");responder(99999)}else{const v=Math.max(1,Math.round(performance.now()-t0));b.textContent=seg(v);responder(v)}});return show(topoCel(),b,msg)}
 if(q.d==="corrida"){let n=0;const c=h("div",{class:"num centro",style:"font-size:5rem;color:var(--papel)"},"30"),b=h("button",{class:"toque","aria-label":"Tocar"},arte("dedo"));b.addEventListener("contextmenu",e=>e.preventDefault());
  b.addEventListener("pointerdown",e=>{e.preventDefault();if(!livre())return;n++;bate(b);c.textContent=30-n;Sound.fx("bolha");if(n===30){const v=Math.round(performance.now()-ini);c.textContent=seg(v);b.disabled=true;responder(v)}});return show(topoCel(),tempo(),c,b,msg)}
 let n=1;const g=h("div",{class:"nove"},q.n9.map(x=>h("button",{},x)));g.querySelectorAll("button").forEach(b=>b.addEventListener("pointerdown",e=>{e.preventDefault();if(!livre()||+b.textContent<n)return;if(+b.textContent!==n){Sound.fx("errado");b.classList.remove("erro");void b.offsetWidth;b.classList.add("erro");return}
  n++;b.classList.add("feito");Sound.fx("toque");if(n===10){const v=Math.round(performance.now()-ini);msg.textContent=seg(v);responder(v)}}));show(topoCel(),tempo(),h("p",{class:"perg",style:"margin:0"},"Toque do 1 ao 9"),g,msg)}
const podeIr=()=>S.players.some(p=>p.on);
function vez(){const a=P(S.q.actor);return[av(a),` ${a.n} ${S.q.sing?"cantarola":"faz a mímica"} e ${S.mode==="teams"?`só o ${TEAMS[S.q.team].n} pode responder`:"todo mundo pode responder"}`]}

// ---- telas da TV
// Quem já respondeu ganha cor e dá um pulo
const caras=()=>h("div",{class:"caras","data-caras":1});
function telaTV(){const s=S,g=s.game&&GAMES[s.game.k];
 const topo=()=>h("div",{class:"topo"},h("span",{class:"selojogo"},arte(g.arte,"rec"),g.name),s.game.x2&&h("span",{class:"dobro"},"Vale o dobro"),s.q&&s.q.of>1?h("span",{},`${s.q.n} de ${s.q.of}`):null,h("span",{"data-done":1}),h("span",{},"Sala "+code));
 if(s.phase==="lobby")return show(h("div",{class:"lobby"+(abreJogos?" jogosabertos":"")},h("div",{class:"qr"},qr(code),h("h3",{},"Aponte a câmera do celular"),h("div",{class:"codigo"},code),h("p",{},"Ou abra ",endereco()," e digite o código")),
   h("div",{class:"col",style:"min-height:0"},titulo(),h("div",{class:"col rolar",style:"flex:1","data-lobby":1}),h("div",{"data-cfg":1}),h("div",{class:"row"},h("button",{class:"btn vai","data-ir":1,style:"font-size:clamp(1.8rem,5.4vmin,3.6rem)",onclick:()=>engine.start()},"Começar"),h("span",{"data-nota":1}))))),patchTV();
 if(s.phase==="intro")return show(cena(),h("div",{class:"intro col centro meio"},h("div",{class:"icone"},arte(g.arte,"rec")),h("h2",{},g.name),s.game.x2&&h("p",{class:"dobro"},"Rodada final: tudo vale o dobro!"),h("p",{},g.how),h("p",{class:"contagem"},`Jogo ${s.game.i+1} de ${s.game.of}`)));
 if(s.phase==="roleta")return telaRoleta();
 if(s.phase==="podio")return suspense();
 if(s.phase==="play"){const q=s.q;if(!q)return show();
  if(q.foto){show(topo(),h("div",{class:"ateli"},telaFoto(q.foto),h("div",{class:"col"},h("h2",{class:"perg"},"De quem é esta foto?"),h("div",{class:"uma"},ops(q)),caras())),tempo());return patchTV()}
  if(q.type==="duel")show(topo(),h("div",{class:"col centro meio"},versus(q),h("h2",{class:"perg",style:"margin:0 auto"},arte(DUELOS[q.d].arte,"rec")," "+DUELOS[q.d].n),h("p",{style:"font-size:1.3em"},q.et==="aposta"?DUELOS[q.d].how:"Valendo!"),q.et==="aposta"&&s.players.filter(p=>p.on).length>2&&h("p",{class:"dobro"},"Quem vence? Aposte no celular!")),tempo());
  if(q.type==="choice")show(topo(),q.emoji?h("div",{class:"emoji meio"},q.emoji):h("h2",{class:"perg"},q.text),q.kid&&h("p",{class:"centro"},arte("pipa","rec")," As crianças têm uma pergunta só delas no celular."),caras(),tempo(),ops(q));
  if(q.type==="clock")show(topo(),h("div",{class:"col centro meio"},h("h2",{class:"perg"},"Pare o relógio em"),h("div",{class:"num",style:"font-size:36vmin;color:var(--ouro)"},q.target/1000+" s"),h("p",{},"Cada um começa e para no próprio celular. O tempo some depois de 3 segundos.")),caras(),tempo());
  if(q.type==="tap")show(topo(),h("h2",{class:"perg",style:"margin:3vh auto 2vh"},"Toque, toque, toque!"),h("div",{class:"garrafas","data-gar":1}),tempo());
  if(q.type==="mime")show(topo(),h("div",{class:"col centro meio"},h("h2",{class:"perg"},vez()),h("div",{class:"num",style:"font-size:32vmin;color:var(--ouro)","data-seg":1}),h("p",{},"Fale em voz alta ou escreva no celular."),h("div",{class:"gente","data-hits":1}),h("div",{class:"gente chutes","data-chutes":1})),tempo());
  if(q.type==="draw"){show(topo(),h("div",{class:"ateli"},tela(),h("div",{class:"col"},h("h2",{class:"perg"},av(P(q.actor))," "+P(q.actor).n+" está desenhando"),h("div",{class:"dica","data-dica":1}),h("p",{},"Escreva o palpite no celular. Não vale falar!"),h("div",{class:"gente","data-certos":1}),h("div",{class:"gente chutes","data-chutes":1}))),tempo());pintaTudo()}
  return patchTV()}
 if(s.phase==="reveal"){const q=s.q,r=s.res;if(!q)return show();
  if(q.type==="draw"){show(topo(),h("div",{class:"ateli"},tela(),h("div",{class:"col"},h("p",{},"Era"),h("h2",{class:"perg",style:"color:var(--ouro);margin:0;text-align:left"},r.word),r.certos.length?[h("strong",{},"Quem acertou"),h("div",{class:"gente"},r.certos.map(i=>pessoa({...P(i),on:1})))]:h("p",{},r.todos?"Todo mundo passou a vez.":"Ninguém adivinhou desta vez."))));return pintaTudo()}
  if(q.foto)return show(topo(),h("div",{class:"ateli"},telaFoto(q.foto,1),h("div",{class:"col"},h("p",{},"É"),h("h2",{class:"perg",style:"color:var(--ouro)"},av(P(r.dono))," "+P(r.dono).n+"!"),h("div",{class:"uma"},ops(q,r)))));
  if(q.type==="duel")return show(topo(),h("div",{class:"col centro meio"},h("h2",{class:"perg",style:"color:var(--ouro);margin:0 auto"},tituloDuelo(r)),versus(q,r),Object.keys(r.apostas).length>0&&apostou(q,r)));
  // Mesma arrumação da pergunta, para nada pular de lugar quando a resposta aparece
  if(q.type==="choice")show(topo(),q.emoji?h("div",{class:"emoji meio"},q.emoji):h("h2",{class:"perg"},q.text),h("div",{class:"porque centro"},r.why&&h("p",{},r.why),q.kid&&r.kid&&h("p",{class:"kidres"},arte("pipa","rec")," "+(q.kid.text||q.kid.emoji)+" ",h("strong",{},q.kid.opts[r.kid.ok])," ",Object.entries(r.kid.picks).filter(x=>x[1]===r.kid.ok).map(x=>av(P(x[0]))))),h("div",{class:"tempo vazio"}),ops(q,r));
  else if(q.type==="mime")show(topo(),h("div",{class:"col centro meio"},h("h2",{class:"perg"},r.todos?"Todo mundo passou a vez!":r.hits.length?certas(q,r.hits.length):"Essa foi difícil!"),h("div",{class:"gente",style:"justify-content:center"},r.hits.map(x=>h("span",{class:"pessoa texto"},x.w+(x.who?", por "+P(x.who).n:""))))));
  else{const v=Object.entries(r.vals).sort((a,b)=>r.gain[b[0]]-r.gain[a[0]]).slice(0,8);show(topo(),h("h2",{class:"perg",style:"margin:3vh auto"},q.type==="clock"?`Quem chegou mais perto de ${q.target/1000} s`:"Quem tocou mais"),v.length?h("ol",{class:"rank rolar",style:"margin:auto"},v.map(([i,x],k)=>h("li",{style:cor(P(i))},h("span",{class:"num"},k+1),h("span",{},av(P(i))),h("span",{},P(i).n),h("span",{class:"mais"},"+"+num(r.gain[i])),h("span",{class:"num"},q.type==="clock"?seg(x):x+" toques")))):h("p",{class:"meio centro"},"Ninguém jogou desta vez."))}
  return}
 if(s.phase==="score")return show(h("h2",{class:"grandao",style:"margin-bottom:2vh"},"Placar"),h("div",{class:s.mode==="teams"?"rank2 rolar":"rolar"},s.mode==="teams"&&listaTimes(),lista(s.mode==="teams"?6:8))),animaPlacar();
 if(s.phase==="end"){const col=h("div",{class:"col rolar"}),tm=s.mode==="teams",r=classif();
  show(h("div",{class:"rank2",style:"flex:1;min-height:0"},h("div",{class:"col",style:"min-height:0"},h("h2",{class:"grandao"},manchete(r)),h("div",{class:"row"},h("button",{class:"btn",onclick:()=>engine.lobby()},"Jogar de novo"),h("button",{class:"btn claro",onclick:()=>abreMural()},arte("galeria"),"Mural da festa")),contaMural(),colunas(r)),
   col));
  const abas=[["Placar",()=>[tm&&h("h3",{},"Destaques individuais"),lista(tm?6:8)]],s.premios&&s.premios.length&&["Prêmios",()=>premios(s.premios)],["Ranking da festa",()=>h("div",{class:"papel"},tabela(s.hall))]].filter(Boolean);
  let mexeu=false;const ir=k=>col.replaceChildren(h("div",{class:"seg"},abas.map((x,j)=>h("button",{"aria-pressed":String(j===k),onclick:()=>{mexeu=true;ir(j)}},x[0]))),...[abas[k][1]()].flat(3).filter(Boolean));ir(0);
  pintaConta();const fim=s.qid;abas.forEach((_,k)=>{if(k)loops.push(setTimeout(()=>{if(!mexeu&&S&&S.phase==="end"&&S.qid===fim){ir(k);if(k===1){Fogos.boom(.3);Fogos.boom(.7)}}},k*11000))})}}
function ops(q,r){const many=q.opts.length>4;return h("div",{class:"ops"+(many?" muitos":"")},q.opts.map((o,k)=>{const ok=r&&r.ok.includes(k);return h("div",{class:"op"+(r?ok?" sim":" nao":""),style:`--c:${COR[(q.opts.length===2?[2,0]:[0,1,2,3])[k%4]]}`},!q.vote&&q.opts.length>2&&h("b",{},LET[k]),q.ids&&av(P(q.ids[k])),h("span",{},o),ok&&arte("certo","certo rec"),r&&h("span",{class:"votos"},Object.entries(r.picks).filter(x=>x[1]===k).slice(0,12).map(x=>av(P(x[0])))))}))}
const cache={};function se(k,v,el,f){const j=JSON.stringify(v);if(el&&(el._j!==j)){el._j=j;const c=f();el.replaceChildren(...[c].flat(3).filter(Boolean))}}
function patchTV(){const s=S,q=x=>app.querySelector(x);
 if(s.phase==="lobby"){const pl=s.players.map(p=>[p.i,p.n,p.a,p.f,p.t,p.on,p.k]);se("g",[pl,s.mode,s.nTeams,s.desejos,(s.mural||[]).length],q("[data-lobby]"),()=>[h("strong",{},s.players.length===1?"1 pessoa na sala":s.players.length+" pessoas na sala"),gente(true),s.desejos>0&&h("div",{},h("button",{class:"chip",onclick:()=>capsula(volta)},arte(capAberta()?"envelope":"cadeado"),capAberta()?` Abrir a cápsula do tempo (${s.desejos})`:` Cápsula do tempo: ${s.desejos} ${s.desejos===1?"lembrança guardada":"lembranças guardadas"}`)),s.mural&&h("div",{},h("button",{class:"chip",onclick:()=>abreMural()},arte("galeria"),` Abrir o mural da festa (${s.mural.length})`))]);
  se("c",[s.mode,s.nTeams,s.len,s.games,s.roleta,s.shot,abreJogos,s.players.filter(p=>p.o).length],q("[data-cfg]"),ajustes);const b=q("[data-ir]");if(b)b.disabled=!podeIr();const n=q("[data-nota]");if(n)n.textContent=s.players.filter(p=>p.on).length===1?"Com 3 ou mais pessoas, todos os jogos ficam liberados.":s.players.length?"Toque em um nome para marcar criança ou tirar da sala.":"";return}
 if(s.phase==="play"&&s.q){const d=q("[data-done]"),on=s.players.filter(p=>p.on).length;if(d&&s.q.type==="duel"){if(s.q.et==="aposta"&&on>2)d.textContent=`${s.done.length} de ${on-2} apostaram`;patchDuelo()}
  if(["choice","clock"].includes(s.q.type)){const l=s.players.filter(p=>p.on&&p.i!==(s.q.foto&&engine.dono));se("",[l.map(p=>[p.i,p.f]),s.done],q("[data-caras]"),()=>l.length>12?null:l.map(p=>h("span",{class:s.done.includes(p.i)?"foi":""},av(p))))}
  if(d&&(s.q.type==="choice"||s.q.type==="clock"))d.textContent=`${s.done.length} de ${on-(s.q.foto?1:0)} responderam`;
  if(s.q.type==="tap"){const L=s.mode==="teams"?s.ts.map((_,t)=>{const m=s.players.filter(p=>p.t===t&&p.on);return{a:TEAMS[t].arte,n:TEAMS[t].n,v:m.reduce((x,p)=>x+(s.taps[p.i]||0),0)/(m.length||1)}}):s.players.filter(p=>p.on).slice(0,16).map(p=>({p,n:p.n,v:s.taps[p.i]||0}));const box=q("[data-gar]");
   if(box&&box.children.length!==L.length)box.replaceChildren(...L.map(x=>(()=>{const v=vidro();if(L.length>8)v.style.height="19vh";return h("div",{class:"garrafa"},v,x.p?av(x.p):arte(x.a,"rec"),h("span",{},x.n))})()));if(box)L.forEach((x,k)=>{const c=Math.min(1,x.v/80);box.children[k].querySelector("rect").style.transform=`translateY(${212-c*212}px)`;box.children[k].classList.toggle("cheia",c>.85)})}
  if(s.q.type==="draw"){const di=q("[data-dica]");if(di)di.textContent=s.dica||"";
   se("",s.done,q("[data-certos]"),()=>{if(s.done.length)Sound.fx("certo");return s.done.map(i=>h("span",{class:"pessoa texto"},arte("certo"),av(P(i)),h("span",{},P(i).n)))});
   se("",s.chutes,q("[data-chutes]"),listaChutes)}
  if(s.q.type==="mime")se("h",s.hits,q("[data-hits]"),()=>{if(s.hits.length)Sound.fx("certo");return s.hits.map(x=>h("span",{class:"pessoa texto"},arte("certo"),x.w+(x.who?", por "+P(x.who).n:"")))});
  if(s.q.type==="mime")se("",s.chutes,q("[data-chutes]"),listaChutes)}}
const listaChutes=()=>(S.chutes||[]).map(x=>h("span",{class:"chute"},av(P(x.i)),h("span",{},x.x)));

// ---- telas do celular
const topoCel=()=>{const p=eu()||{n:me.n,a:me.a,s:0,t:0};return h("div",{class:"eutopo"},h("span",{class:"bolinha",style:cor(p)},av(p)),h("span",{},p.n,fogo(p),S.mode==="teams"&&h("div",{style:`color:${TEAMS[p.t].c};font-size:.95rem`},TEAMS[p.t].n)),h("span",{class:"num"},num(p.s)))};
const lider=()=>S.leader===pid;
function continuar(){return lider()&&h("button",{class:"btn claro",onclick:e=>{e.target.disabled=true;send({t:"ctl",cmd:"next",q:S.qid+S.phase})}},"Continuar")}
function telaCel(){const s=S,g=s.game&&GAMES[s.game.k];
 if(s.phase==="lobby"){if(engine&&engine.solo)return;show(topoCel(),engine&&h("div",{class:"qr papel"},h("h3",{},"Apontem a câmera aqui"),h("div",{style:"width:min(240px,100%);margin:auto"},qr(code)),h("div",{class:"codigo"},code)),h("div",{class:"col","data-lobby":1}),engine&&h("div",{"data-cfg":1}),h("div",{"data-ir":1}),botoesFotos(),h("div",{"data-perfil":1,class:"centro"}));return patchCel()}
 if(s.phase==="roleta")return telaRoletaCel();
 if(s.phase==="podio")return s.semtv?suspense():show(topoCel(),h("div",{class:"col centro meio"},h("div",{class:"emoji tremer"},arte("tambor","rec")),h("h2",{},"Quem venceu?"),h("p",{style:"font-size:1.15rem"},"Olhe para a tela!")));
 if(s.phase==="intro")return show(cena(),topoCel(),h("div",{class:"col centro meio intro"},s.game.x2&&h("p",{class:"dobro"},"Rodada final: tudo vale o dobro!"),h("div",{class:"icone"},arte(g.arte,"rec")),h("h2",{},g.name),h("p",{},g.how)),continuar());
 if(s.phase==="play"){const q=minhaQ();if(!q)return show(topoCel());
  if(q.type==="choice"){if(q.foto&&q.foto===antiga.f)return show(topoCel(),tempo(),h("div",{class:"col centro meio"},telaFoto(q.foto,1),h("h2",{},"É a sua foto!"),h("p",{style:"font-size:1.15rem"},"Disfarce. Você ganha pontos por cada pessoa que não reconhecer você.")));
   const ls=q.opts.length>4||q.opts.some(o=>o.length>34);show(topoCel(),tempo(),q.foto&&s.semtv&&telaFoto(q.foto),q.foto?h("p",{class:"perg"},s.semtv?"De quem é esta foto?":"De quem é a foto na tela?"):q.emoji?h("div",{class:"emoji",style:"margin:auto 0"},q.emoji):h("p",{class:"perg"},q.text),h("div",{class:"ops"+(ls?" lista":"")+(q.foto&&s.semtv?" compacta":"")},q.opts.map((o,k)=>h("button",{class:"op","data-k":k,style:`--c:${COR[(q.opts.length===2?[2,0]:[0,1,2,3])[k%4]]}`,onclick:()=>responder(k)},!q.vote&&q.opts.length>2&&h("b",{},LET[k]),q.ids&&av(P(q.ids[k])),h("span",{},o)))),h("p",{class:"centro","data-msg":1,style:"min-height:1.4em;font-weight:700"}))}
  if(q.type==="clock"){const b=h("button",{class:"btn",style:"font-size:1.7rem;padding:1.1em"},"Começar"),c=h("div",{class:"num reloginho","data-cron":1},"0,0");
   b.addEventListener("pointerdown",()=>{if(mine.v!=null||S.paused)return;if(!mine.t0){mine.t0=performance.now();b.textContent="Parar";Sound.fx("tic")}else{const v=Math.round(performance.now()-mine.t0);mine.t0=0;c.removeAttribute("data-cron");c.textContent=seg(v);b.disabled=true;b.textContent="Tempo marcado";Sound.fx("bolha");responder(v)}});
   show(topoCel(),tempo(),h("div",{class:"col centro meio"},h("p",{class:"perg"},"Pare o relógio em"),h("div",{class:"num",style:"font-size:4rem;color:var(--ouro)"},q.target/1000+" segundos"),c),b,h("p",{"data-msg":1,class:"centro"}))}
  if(q.type==="tap"){let n=0,sent=0,fim=false;const nn=h("div",{class:"num centro",style:"font-size:5rem;color:var(--papel)"},"0"),b=h("button",{class:"toque","aria-label":"Tocar na garrafa"},arte("garrafa")),qi=s.qid;
   b.addEventListener("pointerdown",e=>{e.preventDefault();if(left()<=0||S.paused||S.phase!=="play")return;n++;bate(b);nn.textContent=n;Sound.fx("bolha")});
   b.addEventListener("contextmenu",e=>e.preventDefault());
   const t=setInterval(()=>{if(n!==sent||left()<=0&&!fim){sent=n;send({t:"tap",q:qi,n});if(left()<=0&&!fim){fim=true;Sound.fx("rolha")}}if(!S||S.qid+S.phase!==qi+"play")clearInterval(t)},380);loops.push(t);
   show(topoCel(),tempo(),nn,b,h("p",{class:"centro"},"Pode usar os dois polegares!"))}
  if(q.type==="duel")telaDuelo(q);
  if(q.type==="mime"){const p=eu();if(q.actor!==pid&&(s.mode!=="teams"||p&&p.t===q.team))telaPalpite(q);else show(topoCel(),tempo(),h("div",{class:"col meio","data-mime":1}),h("div",{class:"gente chutes","data-chutes":1}))}
  if(q.type==="draw"){if(q.actor===pid)telaDesenhista();else telaPalpite(q)}
  return patchCel()}
 if(s.phase==="reveal"){const q=minhaQ(),r=q!==s.q?{...s.res,...s.res.kid,ok:[s.res.kid.ok]}:s.res;if(!q)return show(topoCel());const gn=r.gain[pid]||0,a=r.picks&&r.picks[pid];let e,t,d=[];
  if(r.dono===pid){e=gn?"disfarce":"careta";t=gn?"Você enganou alguém!":"Todo mundo reconheceu você!"}
  else if(q.type==="duel"){const l=q.par.includes(pid),v=r.venceu.includes(pid),ap=r.apostas[pid];e=l?(v?"trofeu":"erro"):gn?"certo":ap!=null?"erro":"espadas";t=l?(v?(r.venceu.length===2?"Empate!":"Você venceu o duelo!"):"Não foi dessa vez"):gn?"Acertou a aposta!":tituloDuelo(r);d=[h("p",{},q.par.map((i,k)=>[k?" · ":"",h("strong",{},P(i).n),": "+marca(q,r.vals[i])])),!l&&ap==null&&h("p",{},"Você não apostou desta vez.")]}
  else if(q.type==="choice"){e=gn?"certo":a==null?"cronometro":"erro";t=gn?(q.vote?"Votou com a maioria!":"Acertou!"):a==null?"O tempo acabou":q.vote?"A maioria discordou":"Não foi dessa vez";
   d=[h("p",{style:"font-size:1.15rem"},q.vote?"Mais votos: ":"Resposta certa: ",h("strong",{},r.ok.map(k=>q.opts[k]).join(", ")||"ninguém votou")),r.why&&h("p",{},r.why)]}
  else if(q.type==="draw"){const at=q.actor===pid;e=gn?"lapis":"careta";t=at?(r.certos.length?(r.certos.length===1?"1 pessoa acertou":r.certos.length+" pessoas acertaram"):r.todos?"Todo mundo passou a vez":"Ninguém adivinhou"):gn?"Acertou!":r.todos?"Todo mundo passou a vez":"Não foi dessa vez";d=[h("p",{style:"font-size:1.15rem"},"Era ",h("strong",{},r.word))]}
  else if(q.type==="mime"){e=q.sing?"microfone":"mascara";t=r.todos?"Todo mundo passou a vez!":r.hits.length?certas(q,r.hits.length):"Essa foi difícil!";d=[r.hits.length?h("p",{},r.hits.map(x=>x.w).join(", ")):null]}
  else if(q.type==="clock"){const v=r.vals[pid];e=gn>700?"alvo":"cronometro";t=v==null?"O tempo acabou":seg(v);d=[h("p",{},`O alvo era ${q.target/1000} segundos.`),melhor(r)]}
  else{e="garrafa";t=(r.vals[pid]||0)+" toques";d=[melhor(r)]}
  const pt=h("div",{class:"num"});if(["choice","duel"].includes(q.type)&&(a!=null||r.vals&&pid in r.vals||r.apostas&&pid in r.apostas))document.body.dataset.certo=gn?1:0;
  show(topoCel(),h("div",{class:"resultado col centro meio"},h("div",{class:"grande"},arte(e,"rec")),h("h2",{},t),d,r.bonus&&r.bonus[pid]&&h("p",{class:"seq"},arte("fogo"),` ${r.bonus[pid]} seguidas! Bônus de ${s.game.x2?400:200} pontos`),gn>0&&pt,s.game.x2&&gn>0&&h("p",{},"Pontos em dobro!")),continuar());return sobeNum(pt,0,gn,700,350,"+")}
 if(s.phase==="score")return show(topoCel(),h("h2",{},"Placar"),s.mode==="teams"&&listaTimes(),lista(s.mode==="teams"?5:10),continuar()),animaPlacar();
 if(s.phase==="end"){const p=eu();if(engine&&engine.solo){const rec=store.get("recorde")||0,novo=p.s>rec;if(novo)store.set("recorde",p.s);
   return show(h("div",{class:"resultado col centro meio"},h("div",{class:"grande"},arte(novo?"trofeu":"estouro","rec")),h("h2",{},novo?"Novo recorde!":"Fim de jogo"),h("div",{class:"num",style:"font-size:3.4rem"},num(p.s)),h("p",{},novo&&!rec?"Agora é só tentar superar.":`Seu recorde ${novo?"era":"é"} ${num(rec)}.`)),h("button",{class:"btn",onclick:()=>{engine.lobby();engine.start()}},"Jogar de novo"),h("button",{class:"btn claro",onclick:home},"Voltar ao início"))}
  const r=s.players.slice().sort((a,b)=>b.s-a.s),pos=p?r.filter(x=>x.s>p.s).length+1:0,tb=Math.max(...s.ts),win=p&&(s.mode==="teams"?s.ts[p.t]===tb:pos===1);if(win)Fogos.rate(1.5);
  return show(topoCel(),h("div",{class:"resultado col centro"},h("div",{class:"grande",style:"font-size:7rem"},arte(win?"trofeu":pos>1&&pos<4?"estrela":"estouro","rec")),h("h2",{},win?(s.mode==="teams"?"Seu time venceu!":"Você venceu!"):p?`Você ficou em ${pos}º lugar`:"Fim de jogo")),contaMural(),botoesFotos(1),meusPremios(),s.mode==="teams"&&listaTimes(),lista(20),s.premios&&s.premios.length>0&&[h("h3",{},"Prêmios da noite"),premios(s.premios)],imagemUI(),s.hall.length>0&&h("div",{class:"papel",style:"overflow-x:auto"},h("h3",{},"Ranking da festa"),tabela(s.hall)),lider()&&h("button",{class:"btn",onclick:()=>send({t:"ctl",cmd:"lobby"})},"Jogar de novo"))}}
function melhor(r){const b=Object.keys(r.vals).sort((a,b)=>r.gain[b]-r.gain[a])[0];return b&&S.players.length>1?h("p",{},"Melhor da rodada: ",h("strong",{},av(P(b))," ",P(b).n)):null}
function responder(v){if(mine.v!=null||S.paused||S.phase!=="play")return;if(S.q.type==="choice"&&left()<=0)return;mine.v=v;mine.ms=Math.max(0,S.q.dur-left());mostraReac();const m={t:"ans",q:S.qid,et:S.q.et,v,ms:mine.ms};if(S.q.type==="choice"||S.q.et==="aposta")Sound.fx("toque");send(m);
 // Reenvia até a tela principal confirmar que recebeu
 const qi=S.qid,et=S.q.et,t=setInterval(()=>{if(!S||S.qid!==qi||!S.q||S.q.et!==et||S.phase!=="play"||S.done.includes(pid))clearInterval(t);else send(m)},900);loops.push(t);patchCel()}
function patchMural(){const b=app.querySelector("[data-mural]"),n=(S.mural||[]).length;se("",[n,S.semtv],b,()=>!n?null:S.semtv?h("button",{class:"chip",onclick:()=>abreMural()},arte("galeria"),` Ver o mural (${n})`):h("p",{class:"contagem"},n===1?"1 foto no mural":n+" fotos no mural"))}
function patchCel(){const s=S,q=x=>app.querySelector(x);if(!s)return;if(s.phase==="play"&&s.q&&s.q.type==="choice"&&mine.v==null&&s.done.includes(pid))mine.v=-1;if(["lobby","end"].includes(s.phase)){confere();patchCaps()}if(s.phase==="end"){patchMural();pintaConta()}
 if(s.phase==="lobby"){const pl=s.players.map(p=>[p.i,p.n,p.a,p.f,p.t,p.on,p.k]),p=eu();se("",[pl,s.mode,s.nTeams,s.desejos],q("[data-lobby]"),()=>[!engine&&h("h2",{},"Você está na sala!"),s.mode==="teams"&&p&&[h("strong",{},"Escolha seu time"),h("div",{class:"row"},s.ts.map((_,t)=>h("button",{class:"chip","aria-pressed":String(p.t===t),onclick:()=>send({t:"team",team:t})},arte(TEAMS[t].arte)," "+TEAMS[t].n)))],h("strong",{},s.players.length===1?"1 pessoa na sala":s.players.length+" pessoas na sala"),gente(!!engine),s.desejos>0&&(engine?h("button",{class:"chip",onclick:()=>capsula(volta)},arte(capAberta()?"envelope":"cadeado"),(capAberta()?" Abrir":"")+` Cápsula do tempo (${s.desejos})`):h("p",{class:"contagem"},arte("cadeado"),` ${s.desejos} ${s.desejos===1?"lembrança guardada":"lembranças guardadas"} na cápsula do tempo`))]);
  if(engine)se("",[s.mode,s.nTeams,s.len,s.games,s.roleta,s.shot,abreJogos,s.players.filter(p=>p.o).length],q("[data-cfg]"),ajustes);
  se("",[lider(),podeIr()],q("[data-ir]"),()=>lider()?h("button",{class:"btn",style:"width:100%",onclick:()=>send({t:"ctl",cmd:"start"})},"Começar"):h("p",{class:"contagem"},"A partida já vai começar. Fique de olho na tela principal."));
  patchMural();se("",1,q("[data-perfil]"),()=>engine?null:h("button",{class:"link",onclick:()=>join(code,1)},"Trocar nome ou foto"));return}
 if(s.phase!=="play"||!s.q)return;
 if(s.q.type==="choice"||s.q.type==="duel"){app.querySelectorAll(".op").forEach(b=>{const k=+b.dataset.k;b.disabled=mine.v!=null;b.classList.toggle("minha",mine.v===k);b.classList.toggle("nao",mine.v!=null&&mine.v!==k)});}
 const m=q("[data-msg]");if(m)m.textContent=s.paused?"Jogo pausado":mine.v==null?"":s.done.includes(pid)?`${s.q.et==="vale"?"Tempo enviado.":s.q.et?"Aposta feita!":"Resposta enviada."}${s.q.type==="duel"?"":` Responderam ${s.done.length} de ${s.players.filter(p=>p.on).length-(s.q.foto?1:0)}.`}`:"Enviando…";
 if(s.q.type==="draw")patchDesenho();
 if(s.q.type==="duel")patchDuelo();
 if(s.q.type==="mime"&&q("[data-form]")){const m2=q("[data-msg2]");if(m2)m2.textContent=mine.eco||"";se("",s.hits,q("[data-hits]"),()=>s.hits.map(x=>h("span",{class:"pessoa texto"},arte("certo"),x.w+(x.who?", por "+P(x.who).n:""))));}
 if(s.q.type==="mime")se("",s.chutes,q("[data-chutes]"),listaChutes);
 if(s.q.type==="mime"){const act=s.q.actor===pid;const box=q("[data-mime]");
  // Pede fora do desenho da tela: no aparelho que comanda a resposta chega na mesma hora
  if(act&&(!priv||priv.q!==s.qid)&&Date.now()-(mine.pediu||0)>900){mine.pediu=Date.now();send({t:"mime",q:s.qid,act:"sync"})}
  if(box)se("",[act,priv&&priv.q===s.qid?priv.w:null,mine.lock,s.hits,s.q.pl],box,()=>{
   if(!act)return h("div",{class:"col centro"},h("div",{class:"emoji"},arte(s.q.sing?"microfone":"mascara","rec")),h("p",{class:"perg"},vez()),h("p",{},"Agora é a vez do outro time. Só assista."),h("div",{class:"gente"},s.hits.map(x=>h("span",{class:"pessoa texto"},arte("certo"),x.w))));
   if(!priv||priv.q!==s.qid)return h("p",{class:"centro"},"Buscando a palavra…")
   const go=(a,who)=>{if(mine.lock)return;mine.lock=true;Sound.fx(a==="hit"?"certo":"toque");send({t:"mime",q:s.qid,w:priv.w,act:a,who});patchCel();const w=priv.w;setTimeout(()=>{if(mine.lock&&priv&&priv.w===w){mine.lock=false;send({t:"mime",q:s.qid,act:"sync"});if(S)patchCel()}},1600)};
   return[h("p",{class:"centro"},s.q.sing?"Cantarole sem cantar a letra:":"Faça a mímica, sem falar nada:"),h("div",{class:"palavra"},priv.word),h("p",{class:"centro"},s.hits.length===1?"1 certa":s.hits.length+" certas"),
    s.mode==="teams"?h("button",{class:"btn",disabled:!!mine.lock,onclick:()=>go("hit")},"Acertaram falando!"):[h("strong",{},"Alguém acertou falando? Toque no nome:"),h("div",{class:"row"},s.players.filter(p=>p.on&&p.i!==pid).map(p=>h("button",{class:"pessoa",disabled:!!mine.lock,onclick:()=>go("hit",p.i)},av(p),h("span",{},p.n))))],
    (!s.q.sing||s.q.pl>0)&&h("button",{class:"btn claro",disabled:!!mine.lock,onclick:()=>go("skip")},s.q.sing?`Pular música (${s.q.pl})`:"Pular palavra"),botaoPassa(s.hits.length?"Terminar minha vez":"Passar a vez")]})}}
// Pede um segundo toque, para ninguém passar a vez sem querer
function botaoPassa(t,cl="link"){let sure=false;const qi=S.qid;return h("button",{class:cl,"data-passa":1,onclick:e=>{const b=e.currentTarget;if(!sure){sure=true;b.textContent="Toque de novo para confirmar";setTimeout(()=>{sure=false;b.textContent=t},3000);return}send({t:"passa",q:qi})}},t)}

// ---- perguntas das crianças
function minhaQ(){const q=S.q,p=eu();return q&&q.kid&&p&&p.k?{...q,...q.kid,kid:null,emoji:q.kid.emoji}:q}

// ---- reações
const reac=$("#reacoes"),flutua=$("#flutua");let ultSom=0;
REACOES.forEach((e,k)=>reac.append(h("button",{"aria-label":"Reagir com "+e,onclick:ev=>{const b=ev.currentTarget;b.classList.remove("pula");void b.offsetWidth;b.classList.add("pula");send({t:"reage",e:k});if(S&&!S.semtv)voa(e,null)}},e)));
function mostraReac(){const s=S,q=s&&s.q,ok=role==="cel"&&s&&eu()&&!(engine&&engine.solo);document.body.classList.toggle("reage",!!ok);
 const ocupado=ok&&s.phase==="play"&&q&&(q.type==="tap"||q.type==="clock"||q.type==="mime"&&q.actor===pid||q.type==="duel"&&q.et==="vale"&&q.par.includes(pid)||q.type==="draw"&&!s.done.includes(pid)||q.type==="choice"&&mine.v==null);reac.hidden=!ok||!!ocupado||!!overlay}
function voa(e,p){if(flutua.children.length>36)flutua.firstChild.remove();const x=role==="tv"&&S&&S.phase==="lobby"?40+Math.random()*50:6+Math.random()*84,el=h("div",{class:"voa",style:`left:${x}%;--d:${(Math.random()*8-4).toFixed(1)}vw`},h("span",{class:"emo"},e),p&&h("span",{class:"quem"},av(p),h("span",{},p.n)));flutua.append(el);setTimeout(()=>el.remove(),3400)}
function onReage(m){const k=m.e-REACOES.length,e=REACOES[m.e]||FESTA[k];if(!S||!e)return;voa(e,P(m.i));if(e==="🎉")Fogos.confete(40);if(e==="🎆"||e==="🍾")Fogos.boom();if(engine&&Date.now()-ultSom>140){ultSom=Date.now();Sound.fx(k<0?"bolha":SOMFESTA[k])}}

// ---- desenho
const borracha=()=>{const s=sinal("sai");s.style.cssText="width:16px;height:16px;color:#241a1c";return s};
let quadro={q:null,s:[],v:new Set()};
const tela=()=>h("canvas",{class:"quadro",width:700,height:700,"data-quadro":1,"aria-label":"Desenho"});
function risca(c,g){const x=c.getContext("2d"),k=c.width/1000;if(g.c===-1){x.clearRect(0,0,c.width,c.height);return}x.strokeStyle=x.fillStyle=TINTAS[g.c];x.lineWidth=(g.c===6?46:g.w?26:11)*k;x.lineCap=x.lineJoin="round";x.beginPath();x.moveTo(g.p[0]*k,g.p[1]*k);if(g.p.length<4)x.lineTo(g.p[0]*k+.1,g.p[1]*k);for(let i=2;i<g.p.length;i+=2)x.lineTo(g.p[i]*k,g.p[i+1]*k);x.stroke()}
function pintaTudo(){const c=$("[data-quadro]");if(c&&S&&quadro.q===S.qid)quadro.s.forEach(g=>risca(c,g))}
function onTraco(m){if(!Array.isArray(m.s))return;if(quadro.q!==m.q)quadro={q:m.q,s:[],v:new Set()};const c=$("[data-quadro]"),dono=role==="cel"&&S&&S.q&&S.q.actor===pid;m.s.forEach(g=>{if(!g||quadro.v.has(g.n)||!Array.isArray(g.p))return;quadro.v.add(g.n);if(g.c===-1)quadro.s=[];else quadro.s.push(g);if(c&&S.qid===m.q&&!dono)risca(c,g)})}
function telaDesenhista(){const qi=S.qid,c=tela();let cor=0,gros=0,n=0,fila=[],pts=null,ult=null;const nb=Date.now()%1e6*100;
 const manda=()=>{const novos=fila.splice(0);if(!novos.length)return;send({t:"traco",q:qi,w:priv&&priv.w,s:[...(ult||[]),...novos]});ult=novos.slice(-2)};
 const fecha=()=>{if(!pts)return;const g={n:nb+ ++n,c:cor,w:gros,p:pts};fila.push(g);pts=pts.slice(-2)};
 const pos=e=>{const b=c.getBoundingClientRect();return[Math.round(Math.max(0,Math.min(1000,(e.clientX-b.left)/b.width*1000))),Math.round(Math.max(0,Math.min(1000,(e.clientY-b.top)/b.height*1000)))]};
 c.addEventListener("pointerdown",e=>{e.preventDefault();if(!priv||priv.q!==qi||S.paused||left()<=0||pts)return;c._id=e.pointerId;try{c.setPointerCapture(e.pointerId)}catch(_){}pts=pos(e);risca(c,{c:cor,w:gros,p:pts});});
 c.addEventListener("pointermove",e=>{if(!pts||e.pointerId!==c._id)return;e.preventDefault();const p=pos(e),k=pts.length;if(Math.abs(p[0]-pts[k-2])+Math.abs(p[1]-pts[k-1])<5)return;risca(c,{c:cor,w:gros,p:[pts[k-2],pts[k-1],...p]});pts.push(...p);if(pts.length>180)fecha()});
 const solta=e=>{if(pts&&e.pointerId===c._id){fecha();pts=null;manda()}};c.addEventListener("pointerup",solta);c.addEventListener("pointercancel",solta);
 const t=setInterval(()=>{if(!S||S.qid!==qi||S.phase!=="play"){clearInterval(t);return}if(pts&&pts.length>2)fecha();manda()},160);loops.push(t);
 const cores=h("div",{class:"tintas"},TINTAS.map((x,k)=>h("button",{"aria-label":k===6?"Borracha":"Cor "+(k+1),style:`--c:${x}`,"aria-pressed":String(k===0),onclick:e=>{cor=k;cores.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)))}},k===6?borracha():"")));
 const gr=h("button",{class:"chip",onclick:()=>{gros=1-gros;gr.textContent=gros?"Traço grosso":"Traço fino"}},"Traço fino"),lp=h("button",{class:"chip",onclick:()=>{risca(c,{c:-1});pts=null;fila.push({n:nb+ ++n,c:-1,w:0,p:[]});manda()}},"Limpar"),tr=h("button",{class:"chip",onclick:()=>{if(priv)send({t:"troca",q:qi,w:priv.w})}},"Pular desenho"),ps=botaoPassa("Passar a vez","chip");tr.dataset.pular=1;mine.limpa=()=>{risca(c,{c:-1});pts=null;fila=[];ult=null};
 show(topoCel(),tempo(),h("div",{class:"palavra","data-palavra":1,style:"font-size:2rem"}),h("p",{class:"centro","data-msg2":1,style:"font-size:.9rem;margin-top:-8px"}),h("div",{class:"row pulos"},tr,ps),c,cores,h("div",{class:"row",style:"justify-content:center"},gr,lp))}
function telaPalpite(q){const i=h("input",{type:"text",id:"palpite",maxlength:24,autocomplete:"off",autocapitalize:"off",enterkeyhint:"send",placeholder:"Seu palpite","aria-label":"Seu palpite"}),qi=S.qid;
 show(topoCel(),tempo(),q.type==="mime"?[h("div",{class:"col centro meio"},h("div",{class:"emoji"},arte(q.sing?"microfone":"mascara","rec")),h("p",{class:"perg"},vez()),h("p",{},"Fale em voz alta ou escreva aqui. A resposta escrita conta sozinha."))]:[S.semtv?tela():h("p",{class:"perg"},av(P(q.actor))," "+P(q.actor).n+" está desenhando. Olhe para a tela!"),h("div",{class:"dica centro","data-dica":1})],
  h("form",{class:"row","data-form":1,onsubmit:e=>{e.preventDefault();const x=i.value.trim();if(!x||S.qid!==qi)return;i.value="";mine.eco="Enviado: "+x;patchCel();send({t:"chute",q:qi,x});i.focus()}},h("div",{style:"flex:1;min-width:0"},i),h("button",{class:"btn"},"Enviar")),
  h("p",{class:"centro","data-msg2":1,"aria-live":"polite",style:"font-weight:700;min-height:1.4em"}),q.type==="mime"&&h("div",{class:"gente","data-hits":1}),(S.semtv||q.type==="mime")&&h("div",{class:"gente chutes","data-chutes":1}));pintaTudo()}
function onChute(m){if(m.ok)Sound.fx("certo");mine.eco=m.ok?`“${m.x}” está certo! Já vem a próxima.`:m.perto?`“${m.x}” está quase lá!`:`“${m.x}” não é.`;patchCel()}
function patchDesenho(){const s=S;if(!s||s.phase!=="play"||!s.q||s.q.type!=="draw")return;const q=x=>app.querySelector(x),m=q("[data-msg2]"),d=q("[data-dica]");if(d)d.textContent=s.dica||"";
 if(s.q.actor===pid){const w=q("[data-palavra]");if(!priv||priv.q!==s.qid){if(Date.now()-(mine.pediu||0)>900){mine.pediu=Date.now();send({t:"troca",q:s.qid})}if(w)w.textContent="…"}else if(w){w.textContent=priv.word;if(mine.w!=null&&mine.w!==priv.w&&mine.limpa)mine.limpa();mine.w=priv.w}const tr=q("[data-pular]"),ps=q("[data-passa]");if(tr){tr.textContent=`Pular desenho (${s.q.pl})`;tr.hidden=!s.q.pl||s.done.length>0;ps.hidden=s.done.length>0}if(m)m.textContent=s.done.length?(s.done.length===1?"1 pessoa acertou":s.done.length+" pessoas acertaram"):"Sem letras nem números!";return}
 const ok=s.done.includes(pid),f=q("[data-form]");if(ok&&!mine.certo){mine.certo=true;Sound.fx("certo");if(document.activeElement)document.activeElement.blur();mostraReac()}if(f)f.hidden=ok;if(m)m.textContent=ok?"Acertou! Agora é segredo.":mine.eco||"";
 se("",s.chutes,q("[data-chutes]"),listaChutes)}

// ---- prêmios e imagem para compartilhar
const PREMIO={"Raio da noite":"raio","Em chamas":"fogo","Pé-frio da noite":"meia","Dedo nervoso":"dedo","Relógio suíço":"cronometro","Artista da família":"paleta","Estrela da mímica":"mascara","Fera do duelo":"espadas","Na boca do povo":"boca","Alma da festa":"lingua"};
const premios=l=>h("ol",{class:"premios"},l.map(p=>h("li",{class:p.i===pid&&role==="cel"?"eu":""},arte(PREMIO[p.t]||"estrela"),h("div",{},h("strong",{},p.t),h("div",{class:"dono"},av(P(p.i)),h("span",{},p.n)),h("small",{},p.d)))));
function meusPremios(){const l=(S.premios||[]).filter(p=>p.i===pid);return l.length?h("p",{class:"centro",style:"font-size:1.15rem;font-weight:700"},"Você ganhou: ",l.map((p,k)=>[k?", ":"",arte(PREMIO[p.t]||"estrela","rec")," "+p.t])):null}
async function geraImagem(s){await Promise.all([document.fonts.load("900 80px Londrina"),document.fonts.load("400 80px Londrina"),document.fonts.load("600 40px Signika")]).catch(()=>{});
 const W=1080,H=1480,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d"),PA="#fff1d3",TI="#241a1c",OU="#f9b826",g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#062a33");g.addColorStop(1,"#14595a");x.fillStyle=g;x.fillRect(0,0,W,H);
 // raios de sol de cartaz, saindo do pódio
 x.fillStyle="#fff1d312";for(let i=0;i<22;i++){const a=i/22*6.2832;x.beginPath();x.moveTo(W/2,420);x.lineTo(W/2+Math.cos(a)*1600,420+Math.sin(a)*1600);x.lineTo(W/2+Math.cos(a+.143)*1600,420+Math.sin(a+.143)*1600);x.fill()}
 const imagem=u=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=u});
 const txt=(t,X,Y,f,col,al="left",mx)=>{x.font=f;x.fillStyle=col;x.textAlign=al;let z=t;while(mx&&x.measureText(z).width>mx&&z.length>3)z=z.slice(0,-2)+"…";x.fillText(z,X,Y)},D="px Londrina, sans-serif",B="px Signika, sans-serif";
 const papel=(X,Y,w,q,cor)=>{x.fillStyle=cor;x.beginPath();x.moveTo(X,Y+5);x.lineTo(X+w*.4,Y);x.lineTo(X+w,Y+4);x.lineTo(X+w-4,Y+q-4);x.lineTo(X+w*.6,Y+q);x.lineTo(X+5,Y+q-5);x.fill()};
 txt("Virada em Família",W/2+5,137,"900 128"+D,TI,"center");txt("Virada em Família",W/2,132,"900 128"+D,OU,"center");
 const tm=s.mode==="teams",r=s.players.slice().sort((a,b)=>b.s-a.s),t=tm?s.ts.map((v,k)=>({v,k})).sort((a,b)=>b.v-a.v):[];txt(tm?(t[1]&&t[0].v===t[1].v?"Deu empate!":TEAMS[t[0].k].n+" venceu!"):r[1]&&r[0].s===r[1].s?"Deu empate!":r[0].n+" venceu!",W/2,216,"400 72"+D,PA,"center",980);
 const imgs={};await Promise.all(s.players.map(async p=>{if(p.f&&fotos[p.f])imgs[p.i]=await imagem(fotos[p.f])}));
 const cara=(p,X,Y,R)=>{x.save();x.beginPath();x.arc(X,Y,R,0,7);x.fillStyle=PA;x.fill();if(imgs[p.i]){x.clip();x.drawImage(imgs[p.i],X-R,Y-R,2*R,2*R)}else{x.font=R*1.25+"px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillStyle="#000";x.fillText(p.a,X,Y+R*.08)}x.restore()};
 const coroa=await imagem(arteURI("coroa"));
 [1,0,2].forEach((k,j)=>{const p=r[k];if(!p)return;const X=[205,540,875][j],R=k?70:92,y0=[490,435,525][k===0?1:k===1?0:2];papel(X-155,y0,310,690-y0,["#f9b826","#cfe3e6","#eda168"][k]);cara(p,X,y0-R*.55,R);if(!k&&coroa)x.drawImage(coroa,X-52,y0-R*1.55-88,104,104);txt((k+1)+"º "+p.n,X,y0+R*.45+52,"400 50"+D,TI,"center",280);txt(num(p.s),X,y0+R*.45+(k===2?98:112),"900 "+(k===2?46:56)+D,TI,"center")});
 const pr=(s.premios||[]).slice(0,5);let y=740;if(pr.length){txt("Prêmios da noite",60,y+26,"900 60"+D,PA);y+=48;const ds=await Promise.all(pr.map(p=>imagem(arteURI(PREMIO[p.t]||"estrela"))));pr.forEach((p,k)=>{papel(60,y,960,84,k%2?"#f4dfb2":PA);if(ds[k])x.drawImage(ds[k],76,y+7,70,70);txt(p.t,164,y+56,"400 46"+D,TI,"left",420);const q=s.players.find(z=>z.i===p.i)||p;cara(q,650,y+42,31);txt(p.n,696,y+54,"600 34"+B,TI,"left",300);y+=94})}
 // morros, casinha e chão
 const o=H-110;x.fillStyle="#08302f";x.beginPath();x.moveTo(0,H);x.lineTo(0,o-10);x.quadraticCurveTo(250,o-80,540,o-20);x.quadraticCurveTo(820,o-70,W,o-24);x.lineTo(W,H);x.fill();x.save();x.translate(880,o+8);x.scale(.8,.8);x.beginPath();x.moveTo(-80,0);x.lineTo(-80,-78);x.lineTo(-100,-78);x.lineTo(0,-140);x.lineTo(100,-78);x.lineTo(80,-78);x.lineTo(80,0);x.fill();x.fillStyle="#ffd873";x.fillRect(-58,-66,28,28);x.fillRect(-14,-66,28,60);x.fillRect(32,-66,28,28);x.restore();
 x.fillStyle="#04191d";x.beginPath();x.moveTo(0,H);x.lineTo(0,o+6);x.quadraticCurveTo(300,o-16,600,o+4);x.quadraticCurveTo(860,o+16,W,o-4);x.lineTo(W,H);x.fill();txt(`Feliz ${anoDesejo()}!`,W/2,H-36,"900 76"+D,OU,"center");return new Promise(ok=>c.toBlob(ok,"image/png"))}
function imagemUI(){const box=h("div",{class:"col centro"}),s=S;geraImagem(s).then(b=>{if(!b||!S||S.phase!=="end")return;const f=new File([b],"virada-em-familia.png",{type:"image/png"}),u=URL.createObjectURL(b);const pode=navigator.canShare&&navigator.canShare({files:[f]});
  box.append(h("img",{src:u,alt:"Imagem com o resultado da partida",class:"previaimg"}),pode?h("button",{class:"btn",style:"width:100%",onclick:()=>navigator.share({files:[f]}).catch(()=>{})},"Compartilhar no WhatsApp"):h("a",{class:"btn",href:u,download:"virada-em-familia.png"},"Baixar imagem"))}).catch(()=>{});return box}

// ---- foto antiga, para "Quem é na foto?"
function telaAntiga(){overlay="antiga";mostraReac();let nova=null;const er=h("p",{role:"alert"}),ver=h("div",{class:"centro"}),pega=async l=>{try{nova=await reduz(l[0],560,90000);er.textContent="";pinta()}catch(e){er.textContent="Não consegui abrir essa imagem. Tente outra foto."}},arq=arquivo("arqAntiga",pega),cam=arquivo("arqAntigaCam",pega,{capture:"environment"}),bt=h("button",{type:"button",class:"btn claro",onclick:()=>arq.click()}),ok=h("button",{class:"btn"},"Usar esta foto");
 const pinta=()=>{const d=nova||antiga.d;ver.replaceChildren(d?h("img",{class:"previaantiga",src:d,alt:"Sua foto antiga"}):h("div",{class:"emoji"},arte("retrato")));bt.replaceChildren(arte("galeria"),d?"Trocar foto":"Escolher da galeria");ok.hidden=!nova};pinta();
 const guarda=x=>{antiga=x;store.set("antiga",x);if(x.f)fotos[x.f]=x.d;antT=0;fotoT=0;volta();cuidaFotos()};
 show(h("form",{class:"papel col inicio",onsubmit:e=>{e.preventDefault();if(nova){guarda({f:novoId(),d:nova});avisa("Foto guardada para o jogo")}}},h("h2",{},"Minha foto antiga"),h("p",{},"Escolha uma foto sua de criança ou bem antiga, de preferência sozinho nela. Vale fotografar uma foto de papel. Ela fica em segredo até aparecer no jogo “Quem é na foto?”."),ver,er,arq,cam,bt,temCam&&h("button",{type:"button",class:"btn claro",onclick:()=>cam.click()},arte("camera"),"Fotografar uma foto de papel"),ok,antiga.d&&h("button",{type:"button",class:"link",style:"color:inherit",onclick:()=>guarda({})},"Tirar minha foto do jogo"),h("button",{type:"button",class:"link",style:"color:inherit",onclick:volta},"Voltar")))}
const CONVITE=["Qual foto marcou o seu 2026?","Mande uma foto de que você goste muito: só sua, com um amigo ou com alguém que fez o seu ano ser diferente.","Mande também as fotos tiradas aqui na chácara. Vamos adorar ver todas elas!"];
// Cada opção da sala explica para que serve, com o botão logo abaixo
const cartao=(a,t,...k)=>h("div",{class:"papel convite"},h("h3",{},arte(a),h("span",{},t)),...k);
function botoesFotos(fim){return[cartao("galeria","Mural da festa",h("p",{},h("strong",{},CONVITE[0])),h("p",{},CONVITE[1]),h("p",{},CONVITE[2]),h("p",{class:"como"},`${temCam?"Tire uma foto agora ou escolha da galeria.":"Escolha uma ou mais fotos deste aparelho."} Elas aparecem ${S.semtv?"no mural de todos os celulares":"na tela principal"}, com o seu nome.`),
  h("div",{class:"row fotosmural"},temCam&&h("button",{class:"btn claro",onclick:()=>camMural.click()},arte("camera"),"Tirar foto"),h("button",{class:"btn claro",onclick:()=>arqMural.click()},arte("galeria"),temCam?"Da galeria":"Escolher fotos")),h("div",{"data-mural":1,class:"centro"})),
 !fim&&cartao("retrato","Quem é na foto?",h("p",{},"Mande uma foto sua de criança ou bem antiga. Ela vira um jogo: a foto começa embaçada, vai ficando nítida, e todos tentam descobrir quem é."),h("p",{},"Quem acerta ganha pontos. Você também ganha, por cada pessoa que enganar!"),h("p",{class:"como"},"A foto fica em segredo até aparecer no jogo, que precisa de 3 pessoas e 2 fotos antigas."),antiga.d&&h("p",{},h("strong",{},arte("certo")," Sua foto está pronta para o jogo.")),h("button",{class:"btn claro",onclick:telaAntiga},antiga.d?"Trocar minha foto antiga":"Mandar uma foto antiga minha")),
 cartao("envelope","Cápsula do tempo",h("p",{},`Conte um momento marcante de ${anoLembranca()}, uma história engraçada ou um agradecimento.`),h("p",{},`Fica em segredo até a meia-noite. Depois da virada, a cápsula pode ser aberta ${S.semtv?"no celular que comanda o jogo":"na tela principal"}, e todos leem as lembranças.`),h("p",{class:"como"},`O botão abre uma tela para escrever. Mande até ${MAXL}, cada uma com o seu nome ou anônima. Dá para mudar ou apagar depois.`),h("div",{"data-caps":1}),h("button",{class:"btn claro",onclick:desejo},"Escrever lembranças de "+anoLembranca()))]}

// ---- mural da festa
// As fotos do mural ficam guardadas só no aparelho principal, por uma semana. Assim, as da véspera chegam até a virada
const GUARDA=7*864e5;
const cofre=(()=>{let p=null;const db=()=>p||(p=new Promise((ok,no)=>{const q=indexedDB.open("virada-mural",1);q.onupgradeneeded=()=>q.result.createObjectStore("fotos",{keyPath:"f"});q.onsuccess=()=>ok(q.result);q.onerror=no}));
 const faz=(modo,f)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction("fotos",modo),q=f(t.objectStore("fotos"));t.oncomplete=()=>ok(q.result);t.onerror=no})).catch(()=>null);
 return{poe:x=>faz("readwrite",s=>s.put({f:x.f,d:x.d,n:x.n,i:x.i,at:Date.now()})),tira:f=>faz("readwrite",s=>s.delete(f)),todos:()=>faz("readonly",s=>s.getAll()).then(l=>{const v=(l||[]).filter(x=>Date.now()-x.at<GUARDA);(l||[]).forEach(x=>{if(!v.includes(x))cofre.tira(x.f)});return v.sort((a,b)=>a.at-b.at)})}})();
const mural={el:null,auto:false,t:0,k:0,ate:0,fim:"",volta:false,vazio:false,convite:false,em:0,prox:null,depois:null};let ocioso=Date.now(),filaMural=[],enviando=null;
const mandaFotos=async l=>{for(const f of l.slice(0,10))try{filaMural.push({f:novoId(),d:await reduz(f,900,140000),n:0})}catch(e){avisa("Não consegui abrir uma das fotos.")}mandaMural()},arqMural=arquivo("arqMural",mandaFotos,{multiple:true}),camMural=arquivo("camMural",mandaFotos,{capture:"environment"});document.body.append(arqMural,camMural);
// Manda uma foto por vez e repete até a tela principal confirmar
function mandaMural(){if(enviando)return;const x=filaMural[0];if(!x)return;const vai=()=>{if(!filaMural.length||!S){clearInterval(enviando);enviando=null;return}const x=filaMural[0];if(++x.n>8){filaMural.shift();avisa("Uma foto não chegou. Tente mandar de novo.");return}send({t:"mural",f:x.f,d:x.d})};enviando=setInterval(vai,6000);avisa(filaMural.length>1?`Enviando ${filaMural.length} fotos…`:"Enviando a foto…");vai()}
function muralOk(m){if(!filaMural[0]||filaMural[0].f!==m.f)return;filaMural.shift();clearInterval(enviando);enviando=null;if(m.cheio){filaMural=[];return avisa("O mural já tem muitas fotos suas.")}if(filaMural.length)setTimeout(mandaMural,300);else avisa("Foto no mural!")}
["pointerdown","keydown","pointermove"].forEach(e=>addEventListener(e,()=>{ocioso=Date.now()},{passive:true}));
function fechaMural(){clearInterval(mural.t);if(mural.el)mural.el.remove();mural.el=null;mural.auto=false;ocioso=Date.now();trocaTrilha()}
function abreMural(auto){const tela=role==="tv";if(!S||!S.mural&&!tela)return;fechaMural();mural.depois=null;mural.auto=!!auto;mural.k=-1;if(S.phase==="end")mural.fim=S.qid;let atual=null,sure=false;const foto=h("div",{class:"mfoto"}),ap=h("button",{class:"link",onclick:()=>{if(!sure){sure=true;ap.textContent="Toque de novo para apagar";return}engine.tiraMural(atual);cofre.tira(atual);prox()}},"Apagar esta foto");
 const prox=()=>{sure=false;ap.textContent="Apagar esta foto";const l=S&&S.mural||[];if(!l.length&&!tela)return fechaMural();const pr=l.filter(x=>fotos[x.f]);mural.vazio=!l.length;
  // Na tela principal, o convite abre o mural e volta a cada rodada de fotos
  if(tela&&(!l.length||pr.length&&mural.k+1>=(mural.k<0?0:pr.length))&&!mural.convite){mural.convite=true;mural.k=-1;ap.hidden=true;mural.em=Date.now();foto.replaceChildren(convite());return}
  if(!l.length)return;mural.convite=false;ap.hidden=false;if(!pr.length){cuidaFotos();foto.replaceChildren(h("p",{},"Buscando as fotos…"));return}mural.k=(mural.k+1)%pr.length;const x=pr[mural.k];atual=x.f;foto.replaceChildren(h("figure",{class:"polaroid",style:`--g:${[-2.5,1.5,-1,2.5][mural.k%4]}deg`},h("img",{src:fotos[x.f],alt:"Foto enviada por "+x.n}),h("figcaption",{},x.n)))};
 const convite=()=>h("div",{class:"papel convite tela"},h("div",{class:"emoji"},arte("camera")),h("h2",{},CONVITE[0]),h("p",{},CONVITE[1]),h("p",{},CONVITE[2]),h("ol",{},["Leia o QR Code com a câmera do celular","Toque em “Tirar foto” ou “Da galeria”","Pronto! Ela aparece aqui com o seu nome"].map(x=>h("li",{},x))));
 mural.convite=!!(S.vi&&S.mural);mural.prox=()=>{prox();gira()};const gira=()=>{clearInterval(mural.t);mural.t=setInterval(()=>{if(!mural.convite||Date.now()-mural.em>11000)prox()},6500)};
 mural.el=h("div",{id:"mural"},foto,h("div",{class:"mlado col"},h("h2",{},"Mural da festa"),role==="tv"&&h("div",{class:"qr"},qr(code),h("div",{class:"codigo"},code)),role==="tv"&&h("p",{},"Leia o QR Code e mande a sua foto pelo celular."),h("div",{class:"row"},h("button",{class:"btn",onclick:()=>{const f=mural.depois;mural.depois=null;fechaMural();if(f)f()}},S.vi?"Continuar":S.phase==="lobby"?"Voltar à sala":"Voltar"),h("button",{class:"btn claro",onclick:()=>{prox();gira()}},"Próxima"),engine&&ap,engine&&h("button",{class:"link",onclick:outraMusica},"Trocar a música"))));
 document.body.append(mural.el);prox();gira();trocaTrilha()}
// O mural espera a virada: do último minuto do ano até a festa da meia-noite sair da tela
const pertoVirada=()=>{const d=ZERO-agora();return!!fv.modo||d>0&&d<TRAVA*1000||!!(engine&&engine.festa)||!!(S&&S.vi)};
// Contagem para o mural, na última tela da partida
const contaMural=()=>h("div",{class:"mconta","data-mt":1,role:"status"});
function pintaConta(){const b=app.querySelector("[data-mt]");if(!b||!S.mt)return;const l=Math.ceil(Math.max(0,mural.ate-performance.now())/1000),naTV=role==="cel"&&!S.semtv,ja=mural.fim===S.qid;
 const [a,c]=pertoVirada()?["O mural da festa abre depois da virada","Primeiro, a contagem para o Ano Novo!"]:S.mt.p?["O mural da festa abre daqui a pouco",""]:ja?["",""]:l>0?[`Mural da festa em ${l} s`,!S.mural?"Ainda não há fotos. Mandem a primeira pelo celular!":naTV?"Fique para ver as fotos na tela principal!":"Fiquem para ver as fotos!"]:naTV?["O mural da festa está na tela principal",S.mural?"":"Ainda não há fotos. Mande a primeira!"]:!S.mural?["O mural da festa abre com a primeira foto","Mandem uma pelo celular!"]:["",""];
 b.hidden=!a;se("",[a,c],b,()=>[h("strong",{},arte("galeria")," "+a),c&&h("span",{},c)])}
// Abre sozinho quando a contagem acaba e quando a tela principal fica parada entre as partidas
setInterval(()=>{if(!S||role==="home")return;const fim=S.phase==="end",auto=role==="tv"||S.semtv;if(engine&&fim)engine.segura(pertoVirada()||overlay==="capsula");if(fim)pintaConta();
 if(!["lobby","end"].includes(S.phase)){mural.volta=false;return}
 if(mural.el&&mural.vazio&&S.mural)mural.prox();
 if(!S.mural&&!(fim&&role==="tv")&&!mural.volta||mural.el||overlay||menu||!virada.hidden||pertoVirada())return;
 if(mural.volta){mural.volta=false;return abreMural(true)}
 if(fim&&mural.fim!==S.qid){if(auto&&S.mt&&!S.mt.p&&performance.now()>=mural.ate)abreMural(true);return}
 if(role==="tv"&&S.mural&&Date.now()-ocioso>(+MURAL||40)*1000)abreMural(true)},500);

// ---- cápsula do tempo
function volta(){overlay=false;key="";if(engine)engine.push();else if(S){key=chave(S);telaCel()}mostraReac()}
const capAberta=()=>teste?Date.now()>=t0:new Date(agora()).getFullYear()>=(store.get("capsula-ano")||anoDesejo());
// Lembranças escritas neste celular. A da versão antiga, que era uma só, entra na lista
const MINHAS=teste?"minhas-lembrancas-teste":"minhas-lembrancas";let minhas=store.get(MINHAS)||[];if(!teste){const v=store.get("lembranca");if(v&&!minhas.length)minhas=[{id:pid,x:v,ok:1}];store.del("lembranca");guardaMinhas()}
function guardaMinhas(){store.set(MINHAS,minhas)}
let conferi="",confT=0;
function confere(){if(!S||!eu()||!minhas.length||capAberta()||engine&&engine.solo)return;const k=S.sid;if(conferi===k||Date.now()-confT<4000)return;confT=Date.now();send({t:"confere",ids:minhas.map(m=>m.id)})}
function onConfere(m){if(!S||!Array.isArray(m.falta))return;conferi=S.sid;minhas.forEach(o=>{if(!envios[o.id]||o.ok)o.ok=m.falta.includes(o.id)?0:1;o.fal=o.ok?0:1});guardaMinhas();patchCaps();if(overlay==="desejo"&&pintaMinhas)pintaMinhas()}
const reenvia=()=>minhas.filter(m=>m.fal).forEach(m=>mandaLembranca(m.id,m.x,m.an));
const patchCaps=()=>se("",[minhas.map(m=>[m.id,m.ok,m.fal])],app.querySelector("[data-caps]"),()=>{const f=minhas.filter(m=>m.fal).length,g=minhas.length-f;return[g>0&&h("p",{},h("strong",{},arte("certo"),g===1?" Você já mandou 1 lembrança.":` Você já mandou ${g} lembranças.`)),f>0&&h("p",{},h("strong",{},f===1?"1 lembrança sua não está nesta tela principal.":f+" lembranças suas não estão nesta tela principal.")),f>0&&h("button",{class:"btn",onclick:reenvia},f===1?"Mandar para cá também":"Mandar todas para cá também")]})
const envios={},MAXL=10;
function mandaLembranca(id,x,an){clearInterval(envios[id]);let n=0;const vai=()=>{if(++n>6||!S){clearInterval(envios[id]);aviso.textContent="Não consegui guardar a lembrança. Tente de novo.";return}send({t:"desejo",id,x,an:an?1:0})};envios[id]=setInterval(vai,2000);vai()}
const autor=d=>d.an?"Anônimo":d.a+" "+d.n;
let pintaMinhas=null;
function desejo(){overlay="desejo";mostraReac();let an=0,ed=null;const t=h("textarea",{id:"des",rows:4,maxlength:160,placeholder:"Ex.: O dia em que choveu no churrasco e ninguém foi embora"}),er=h("p",{role:"alert"}),ok=h("button",{class:"btn"}),lista=h("div",{class:"col minhas"}),
  sg=h("div",{class:"seg claro",role:"group","aria-label":"Como a lembrança aparece"},[["Com meu nome",0],["Anônima",1]].map(([l,v])=>h("button",{type:"button","data-v":v,onclick:()=>{an=v;pinta()}},l))),como=h("p",{class:"como"});
 const pinta=()=>{sg.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.v===an)));como.textContent=an?"Ninguém vai saber quem escreveu. Aparece como “Anônimo”.":`Aparece com o seu nome: ${me.n}.`;ok.textContent=ed?"Salvar mudança":"Guardar na cápsula";
  lista.replaceChildren(...(minhas.length?[h("strong",{},`Suas lembranças (${minhas.length} de ${MAXL})`),...minhas.map(m=>h("div",{class:"minha1"},h("p",{},m.x),h("small",{},(m.an?"Anônima":"Com seu nome")+(m.ok?"":m.fal?" · Não está nesta tela principal":" · Enviando…")),h("div",{class:"row"},m.fal?h("button",{type:"button",class:"link",onclick:()=>{m.fal=0;mandaLembranca(m.id,m.x,m.an);pinta()}},"Mandar para cá"):null,h("button",{type:"button",class:"link",onclick:()=>{ed=m;an=m.an?1:0;t.value=m.x;er.textContent="";pinta();t.focus()}},"Mudar"),h("button",{type:"button",class:"link",onclick:()=>{minhas=minhas.filter(o=>o!==m);if(ed===m){ed=null;t.value=""}guardaMinhas();mandaLembranca(m.id,"");pinta()}},"Apagar"))))]:[]))};
 pintaMinhas=pinta;pinta();
 show(h("form",{class:"papel col inicio",onsubmit:e=>{e.preventDefault();const x=t.value.trim();er.textContent="";if(!x){er.textContent="Escreva a lembrança primeiro.";return}if(!ed&&minhas.length>=MAXL){er.textContent=`Você já mandou ${MAXL}. Mude ou apague uma delas.`;return}
   const m=ed||{id:novoId()};if(ed&&m.id===pid&&an){mandaLembranca(pid,"");m.id=novoId()}m.x=x;m.an=an;m.ok=0;m.fal=0;if(!ed)minhas.push(m);ed=null;an=0;t.value="";t.blur();guardaMinhas();pinta();mandaLembranca(m.id,m.x,m.an)}},
  h("h2",{},"Lembranças de "+anoLembranca()),h("label",{for:"des"},"Conte um momento marcante, uma história engraçada ou um agradecimento. Fica em segredo até a meia-noite e depois aparece para todo mundo ler. Você pode mandar mais de uma."),t,sg,como,er,ok,lista,h("button",{type:"button",class:"link",style:"color:inherit",onclick:volta},"Voltar")))}
function onDesejo(m){const id=m.id||pid,o=minhas.find(x=>x.id===id);if(o&&(m.x||"")!==o.x)return;clearInterval(envios[id]);aviso.textContent="";
 if(m.cheio){minhas=minhas.filter(x=>x!==o);avisa("A cápsula está cheia. Esta não coube.")}else{if(o){o.ok=1;o.fal=0}avisa(m.x?"Lembrança guardada":"Lembrança apagada")}
 guardaMinhas();patchCaps();if(overlay==="desejo"&&pintaMinhas)pintaMinhas()}
function capsula(back){overlay="capsula";mostraReac();const l=Object.values(store.get(CAP)||{}).map(d=>[Math.random(),d]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);const segue=back===verFotos,bv=()=>h("button",{class:segue?"btn":"btn claro",onclick:()=>{overlay=false;back()}},segue?"Continuar":"Voltar");
 if(!l.length||!capAberta())return show(h("div",{class:"col centro inicio"},h("div",{class:"emoji"},arte("cadeado","rec")),h("h2",{},"Cápsula do tempo"),h("p",{style:"font-size:1.15em"},l.length?`${l.length===1?"1 lembrança guardada":l.length+" lembranças guardadas"} neste aparelho. A cápsula abre na virada para ${store.get("capsula-ano")||anoDesejo()}.`:"Ainda não há lembranças neste aparelho. Na sala e no fim da partida, cada pessoa escreve as suas no celular."),bv()));
 let k=0,sure=false;const uma=()=>{if(k>=l.length){show(h("div",{class:"papel col inicio"},h("h2",{},"Lembranças de "+((store.get("capsula-ano")||anoDesejo())-1)),l.map(d=>h("p",{},h("strong",{},autor(d)+": "),d.x)),h("button",{class:"btn",onclick:()=>{k=0;uma()}},"Ver de novo"),h("button",{class:"link",style:"color:inherit",onclick:e=>{if(!sure){sure=true;e.target.textContent="Toque de novo para apagar todas as lembranças"}else{store.del(CAP);overlay=false;back()}}},"Apagar as lembranças"),bv()));return}
  const d=l[k];Fogos.boom(.2);Fogos.boom(.8);Sound.fx("entrou");show(h("div",{class:"col centro meio carta"},h("div",{class:"papel"},h("p",{class:"dx"},d.x),h("strong",{},autor(d))),h("button",{class:"btn",onclick:()=>{k++;uma()}},k+1<l.length?`Próxima lembrança (${k+1} de ${l.length})`:"Ver todas juntas"),h("button",{class:"link",onclick:()=>{overlay=false;back()}},"Voltar")))};uma()}

// ---- virada: no último minuto do ano, o jogo trava e todos os aparelhos mostram a contagem
const TRAVA=+new URLSearchParams(location.search).get("trava")||60;
let ZERO=0,ANO=0;
function alvo(){return teste?new Date(t0):new Date(new Date(agora()).getFullYear()+1,0,1)}
function marcaAno(){ZERO=alvo().getTime();ANO=new Date(agora()).getFullYear()+1}
marcaAno();
// Se o relógio do aparelho estiver errado, usa a hora do servidor do site. Assim, a contagem é igual em todos
async function acertaRelogio(){if(teste)return;try{let m=null;for(let i=0;i<3;i++){const a=Date.now(),r=await fetch("index.html?h="+a,{method:"HEAD",cache:"no-store"}),b=Date.now(),d=Date.parse(r.headers.get("date"))+500-(a+b)/2;if(r.ok&&!isNaN(d)&&(!m||b-a<m[0]))m=[b-a,d]}
 if(!m||fv.modo)return;desvio=Math.abs(m[1])>1500?Math.round(m[1]):0;if(Math.abs(ZERO-agora())>18e4)marcaAno()}catch(e){}}
// modo: conta, fim (Feliz Ano Novo), c (cápsula aberta), m (mural aberto) e v (voltar à partida ou sair)
const fv={modo:null,k:"",r:null,host:undefined,conta:false,visto:false,fora:false,sair:false,quer:0,mur:false,fogo:0,todos:0};
const partida=()=>!!S&&!["lobby","end"].includes(S.phase);
function modoVirada(r){if(r>TRAVA)return null;if(r>0)return"conta";
 if(engine)return fv.host===undefined?(r>-40||fv.conta?"fim":null):fv.host;
 const vi=S&&S.vi;if(vi)fv.visto=true;
 if(vi==="m"&&S.semtv)return null;
 if(fv.fora&&!(vi==="v"&&partida()))return null;
 if(vi)return vi===1?"fim":vi;
 return fv.visto||r<=(fv.conta?-180:-40)?null:"fim"}
const SOMFESTA=["rolha","tim","gole","tim","brilho","prato","fogos","bolha"];
const reacFesta=()=>role==="cel"&&S&&eu()&&!(engine&&engine.solo)&&h("div",{class:"festareac",role:"group","aria-label":"Mandar uma reação"},FESTA.map((e,k)=>h("button",{"aria-label":"Mandar "+e,onclick:ev=>{const b=ev.currentTarget;b.classList.remove("pula");void b.offsetWidth;b.classList.add("pula");send({t:"reage",e:REACOES.length+k});if(!S.semtv)voa(e,null);if(!engine)Sound.fx(SOMFESTA[k])}},e)));
const FRASES=["Peguem as taças!","Chamem todo mundo para perto!","Celulares na mão para mandar as reações!","Pensem no melhor momento do ano!","Preparem o abraço!"];
function telaVirada(m,r){const cx=(...k)=>virada.replaceChildren(...k.flat(3).filter(Boolean)),onde=S&&S.semtv?"no celular que comanda o jogo":"na tela principal",B=(t,f,c="btn claro")=>h("button",{class:c,onclick:f},t);
 if(m==="conta")return cx(h("p",{class:"vt"},`Contagem para ${ANO}`),h("div",{class:"num","data-vnum":1},r),h("p",{class:"vf","data-vfrase":1}),reacFesta());
 if(m==="fim"){const sala=engine&&!engine.solo,le=sala&&Object.keys(engine.capsula()).length>0,fo=sala&&engine.mural.length>0;
  return cx(h("h1",{},`Feliz ${ANO}!`),h("p",{class:"vf"},"Abracem todo mundo."+(partida()?" O jogo espera.":"")),reacFesta(),
   engine?r<=-8&&[le?B("Abrir a cápsula do tempo",abreCapsula,"btn"):fo&&B("Ver as fotos do mural",verFotos,"btn"),B("Voltar ao jogo",escolheVolta,le||fo?"btn claro":"btn")]:
   S&&S.vi&&Date.now()-lastState<15000?(partida()?h("p",{},`Já já tem mais ${onde}.`):B("Voltar ao jogo",dispensa)):B(role==="home"?"Fechar":"Voltar ao jogo",dispensa))}
 if(m==="c"||m==="m")return cx(h("div",{class:"emoji"},arte(m==="c"?"envelope":"galeria","rec")),h("h2",{},m==="c"?"A cápsula do tempo está aberta!":"As fotos da festa estão passando!"),h("p",{class:"vf"},`Olhe ${onde}.`),reacFesta(),!partida()&&B("Voltar ao jogo",dispensa));
 // Voltar à partida ou sair
 const on=S.players.filter(p=>p.on),vp=S.vp||[],ja=vp.includes(pid)||!!fv.quer,quem=()=>[h("p",{class:"vf"},`${on.filter(p=>vp.includes(p.i)).length} de ${on.length} ${on.length===1?"pessoa pronta":"pessoas prontas"}`),h("div",{class:"gente"},on.map(p=>{const e=pessoa({...p,on:1});e.append(arte(vp.includes(p.i)?"certo":"cronometro"));return e}))];
 if(fv.sair)return cx(h("div",{class:"papel col centro"},h("h2",{},"Tem certeza?"),h("p",{},engine?"Você vai encerrar, para todo mundo, a partida que já estava em andamento. O placar final aparece com os pontos de agora.":"Você vai sair da partida que já estava em andamento e perder os seus pontos."),B(engine?"Não, continuar a partida":"Não, quero continuar",()=>{fv.sair=false;tique()},"btn"),B(engine?"Sim, encerrar para todos":"Sim, sair da partida",sairDaPartida,"link escuro")));
 cx(h("h2",{},"A partida ainda está em andamento"),h("p",{class:"vf"},"Vamos continuar de onde paramos? Os pontos estão guardados."),
  role==="cel"&&!ja&&B("Voltar à partida",()=>{fv.quer=1;tique()},"btn"),(role==="tv"||ja)&&quem(),
  role==="tv"&&h("p",{},"Cada um escolhe no celular. A partida volta quando todos estiverem prontos."),role==="cel"&&ja&&!engine&&h("p",{},"Pronto! A partida volta quando todos escolherem."),
  engine&&(role==="tv"||ja)&&B("Continuar agora, sem esperar",()=>acabaFesta(()=>engine.retoma()),"btn"),B(engine?"Encerrar a partida":"Sair da partida",()=>{fv.sair=true;tique()},"link"))}
function dispensa(){fv.fora=true;tique()}
function marcaFesta(v){if(engine&&engine.festa!==v){engine.festa=v;engine.prontos=[];engine.push();bar()}}
function abreCapsula(){fv.host=null;marcaFesta("c");tique();capsula(verFotos)}
function verFotos(){overlay=false;fv.host=null;mural.volta=false;marcaFesta("m");tique();if(!S.mural)return escolheVolta();abreMural();mural.depois=escolheVolta;fv.mur=true}
function escolheVolta(){fv.mur=false;if(partida()&&!engine.solo){fv.host="v";fv.quer=0;fv.sair=false;marcaFesta("v");tique()}else acabaFesta(()=>engine.retoma())}
function acabaFesta(f){fv.host=null;fv.sair=false;f();key="";engine.push();tique();bar()}
function sairDaPartida(){if(engine)return acabaFesta(()=>engine.encerra());fv.fora=true;fv.sair=false;send({t:"bye"});virada.replaceChildren();setTimeout(()=>{home();tique()},150)}
const relo=$("#relogio");
function tique(){relo.hidden=role!=="tv"||!ate();if(!relo.hidden){relo.textContent=ate();relo.classList.toggle("perto",ZERO-agora()<36e5&&ZERO>agora())}const d=app.querySelector("[data-ate]");if(d)d.textContent=ate();
 const r=Math.ceil((ZERO-agora())/1000),m=modoVirada(r),ant=fv.modo,main=!!engine;fv.modo=m;
 if(m==="conta"||m==="fim"){if(m==="conta")fv.conta=true;if(mural.el){fechaMural();mural.volta=true}fechaMenu();if(main){marcaFesta(1);if(partida()&&!engine.paused){engine.pause(true);bar()}}}
 if(!main&&S){if(S.vi!=="v"){fv.quer=0;fv.sair=false}else if(fv.quer&&!(S.vp||[]).includes(pid)&&Date.now()-fv.quer>1500){fv.quer=Date.now();send({t:"volta"})}
  if(S.semtv&&S.vi==="m"){if(!fv.mur&&S.mural){fv.mur=true;abreMural(true)}}else if(fv.mur){fv.mur=false;fechaMural()}}
 if(main){if(fv.host!==undefined)fv.fora=true;if(fv.mur&&!mural.el&&engine.festa==="m"){escolheVolta();return}}else if(fv.host==="v")fv.host=null;
 if(main&&m==="v"){if(fv.quer===1){fv.quer=2;send({t:"volta"})}const on=engine.online();if(on.length&&on.every(p=>engine.prontos.includes(p.i))){if(!fv.todos)fv.todos=Date.now();else if(Date.now()-fv.todos>1200){fv.todos=0;acabaFesta(()=>engine.retoma());return}}else fv.todos=0}
 if(m!==ant){virada.hidden=!m;virada.className=m?"v-"+m:"";document.documentElement.classList.toggle("virando",!!m);fv.k="";fv.r=null;
  if(m==="conta"){Fogos.rate(0);cala();if(main){Sound.play("tensao");if(r>12)fala(r>55&&r<=60?`Falta um minuto para ${ANO}!`:`Faltam ${r} segundos!`)}}
  else if(m==="fim"){Fogos.rate(3);Fogos.confete();if(main)Sound.play("final");["prato","fogos"].forEach(Sound.fx);if(navigator.vibrate)navigator.vibrate([200,80,200,80,400]);fala(`Feliz ${ANO}!`)}
  else{Fogos.rate(m||role==="home"?.5:0);if(main&&engine.festa)Sound.play(engine.festa==="v"?"festa":null);if(main&&S)bar();mostraReac()}}
 if(!m)return;
 const k=JSON.stringify([m,role,!!(S&&eu()),partida(),S&&S.vi,Date.now()-lastState<15000,m==="fim"&&main&&r<=-8,fv.sair,m==="v"&&[fv.quer>0,S.vp,S.players.map(p=>[p.i,p.on,p.n])]]);if(k!==fv.k){fv.k=k;telaVirada(m,r);fv.r=null}
 if(m==="conta"&&r!==fv.r){fv.r=r;virada.className="v-conta"+(r<=10?" dez"+r%4:"");const n=h("div",{class:"num"+(r<=10?" dez":""),"data-vnum":1},r);virada.querySelector("[data-vnum]").replaceWith(n);virada.querySelector("[data-vfrase]").textContent=r<=10?"Todo mundo junto!":FRASES[Math.floor((TRAVA-r)/10)%FRASES.length];
  if(r===10)Sound.play(null);if(r<=10){Sound.fx("bip");if(navigator.vibrate)navigator.vibrate(60);if(main)fala(String(r))}else if(main)Sound.fx("tac");if(r===30&&main)fala("Trinta segundos!");if(r===2&&main)Sound.fx("tambor")}
 // Fogos com som no primeiro minuto do ano
 if(m==="fim"){const t=Date.now();if(r>-60&&t>fv.fogo){fv.fogo=t+(main?350:900)+Math.random()*700;Sound.fx("fogos");Fogos.boom()}else if(r<=-60&&fv.r!=="calmo"){fv.r="calmo";Fogos.rate(1);if(main)Sound.play("festa")}}}
setInterval(tique,200);
// ---- céu: pôr do sol no fim da tarde, noite cada vez mais escura até a meia-noite
const CEU=[[0,"03161a","072a30","0f474a","0b3a3c","072a2a","031315"],[5,"072a33","174953","4f5f58","1c4a44","0f3430","06191b"],[7,"0e4d60","17677a","2a7a7c","1f6a4c","17543c","0d3126"],[16.5,"0e4d60","17677a","2a7a7c","1f6a4c","17543c","0d3126"],[18,"35264a","8d3a4a","c25a2c","57303a","3a2130","1f1119"],[19.3,"1b2540","50334f","963f3c","33303f","22222f","11131b"],[20.5,"062a33","0b3c43","14595a","0d4144","08302f","04191d"],[24,"03161a","072a30","0f474a","0b3a3c","072a2a","031315"]];
function ceu(){const hp=new URLSearchParams(location.search).get("hora"),d=new Date(),t=hp?+hp:d.getHours()+d.getMinutes()/60;let k=0;while(k<CEU.length-2&&CEU[k+1][0]<=t)k++;const A=CEU[k],B=CEU[k+1],f=Math.max(0,Math.min(1,(t-A[0])/(B[0]-A[0]))),mix=(a,b)=>"#"+[0,2,4].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-f)+parseInt(b.substr(i,2),16)*f).toString(16).padStart(2,"0")).join("");
 const R=document.documentElement.style;[1,2,3].forEach(i=>{R.setProperty("--ceu"+i,mix(A[i],B[i]));R.setProperty("--m"+i,mix(A[i+3],B[i+3]))});const noite=t<5?1:t<18?0:Math.min(1,(t-18)/3);R.setProperty("--estrelas",noite.toFixed(2));
 const sol=t>=16&&t<19.2;R.setProperty("--astro",sol?"#f9b826":"radial-gradient(circle at 68% 38%,transparent 0 38%,#fff1d3 39%)");R.setProperty("--astroy",sol?18+(t-16)/3.2*66+"vh":Math.max(3,8-(t<5?5:t-19.2)*2)+"vh");R.setProperty("--astroon",sol||t>=19.2||t<5?1:0)}
ceu();setInterval(ceu,60000);
acertaRelogio();setInterval(acertaRelogio,12e5);addEventListener("online",acertaRelogio);

window.__vf={get S(){return S},get engine(){return engine},get net(){return net}};
const c0=hashCode(),h0=sessao.get("host"),s0=store.get("sala");
// Página principal recarregada no meio da festa: a sala volta sozinha
if(!c0&&h0&&s0&&store.get("codigo")===h0&&recente(s0.at))(store.get("semtv")?semTV:tv)(h0,s0);else c0?join(c0):home();
})();
