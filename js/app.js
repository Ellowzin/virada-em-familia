(()=>{
const $=s=>document.querySelector(s),app=$("#app"),barra=$("#barra"),aviso=$("#aviso"),virada=$("#virada");
const store={get(k){try{return JSON.parse(localStorage.getItem("vf-"+k))}catch(e){return null}},set(k,v){try{localStorage.setItem("vf-"+k,JSON.stringify(v))}catch(e){}},del(k){localStorage.removeItem("vf-"+k)}};
// Cria elementos sem usar HTML em texto, para que nomes digitados nunca virem código
function h(tag,at,...kids){const e=document.createElement(tag);for(const k in at||{}){const v=at[k];if(v==null||v===false)continue;if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(k==="style")e.style.cssText=v;else e.setAttribute(k,v===true?"":v)}
 e.append(...kids.flat(3).filter(x=>x!=null&&x!==false).map(x=>x instanceof Node?x:document.createTextNode(String(x))));return e}
const show=(...k)=>{app.replaceChildren(...k.flat(3).filter(Boolean))};
const ABC="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode=()=>[...crypto.getRandomValues(new Uint32Array(8))].map(x=>ABC[x%ABC.length]).join("");
const num=n=>n.toLocaleString("pt-BR"),seg=ms=>(ms/1000).toFixed(2).replace(".",",")+" s";
const link=code=>location.href.split("#")[0]+"#"+code;
const COR=["#ff8a80","#ffc93c","#3ddc97","#5cc8ff"],LET="ABCD";
let pid=store.get("pid");if(!pid){pid="p"+[...crypto.getRandomValues(new Uint32Array(2))].map(x=>x.toString(36)).join("");store.set("pid",pid)}
let me=store.get("eu")||{n:"",a:AVATARS[Math.floor(Math.random()*AVATARS.length)]};

if(me.a&&!AVATARS.includes(me.a))me.a=AVATARS[0];
const teste=new URLSearchParams(location.search).get("virada"),t0=Date.now()+(+teste||0)*1000,CAP=teste?"lembrancas-teste":"lembrancas";
["capsula","capsula-teste","desejo"].forEach(k=>store.del(k)); // versão anterior, que guardava desejos
const anoLembranca=()=>anoDesejo()-1;
function anoDesejo(){const d=new Date();return d.getFullYear()+(d.getMonth()===0&&d.getDate()<8?0:1)}
let engine=null,net=null,S=null,role="home",code=null,key="",lastState=0,deadline=0,frozen=null,overlay=false,mine={},priv=null,loops=[];
// ---- utilidades de sessão
function reset(){if(engine)engine.stop();if(net)net.close();loops.forEach(clearInterval);loops=[];engine=net=S=null;key="";mine={};priv=null;overlay=false;aviso.textContent="";Sound.play(null);Fogos.rate(0);document.body.className="";barra.replaceChildren()}
let lock=null;async function awake(){try{lock=await navigator.wakeLock.request("screen")}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&role!=="home"){awake();if(net)net.wake();if(role==="cel")hello()}});
addEventListener("hashchange",()=>{const c=hashCode();if(c&&c!==code)join(c)});
function hashCode(){const c=location.hash.slice(1).toUpperCase().replace(/[^A-Z0-9]/g,"");return c.length===8?c:null}
function send(m){m={...m,i:pid};if(engine)engine.recv(m);else if(net)net.send("h",m)}
function hello(){send({t:"hello",n:me.n,a:me.a,k:me.k?1:0})}
const eu=()=>S&&S.players.find(p=>p.i===pid),P=i=>S.players.find(p=>p.i===i)||{n:"?",a:"👤",t:0,s:0};
const cor=p=>S.mode==="teams"?`--t:${TEAMS[p.t].c}`:"";
// Foto (ou figura) da pessoa. Se a foto ainda não chegou, mostra a figura e troca depois
const fotos={};
function av(p){if(p.f&&fotos[p.f])return h("img",{class:"foto",src:fotos[p.f],alt:""});return h("span",{class:"fig","data-espera":p.f},p.a)}
function onFoto(m){if(typeof m.f!=="string"||typeof m.d!=="string"||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.d))return;fotos[m.f]=m.d;document.querySelectorAll("[data-espera]").forEach(e=>{if(e.dataset.espera===m.f)e.replaceWith(h("img",{class:"foto",src:m.d,alt:""}))})}
let fotoT=0;function cuidaFotos(){const p=eu(),now=Date.now();if(now-fotoT<1200)return;
 if(p&&(p.f||null)!==(me.f||null)){fotoT=now;send({t:"foto",f:me.f||null,d:me.d||null})}
 const falta=S.players.filter(p=>p.f&&!fotos[p.f]).slice(0,4);if(falta.length){fotoT=now;falta.forEach(p=>send({t:"pede",f:p.f}))}}
// Recorta em quadrado e reduz no próprio celular. Refazer a imagem também apaga dados como o local da foto
function lerFoto(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const T=128,l=Math.min(im.naturalWidth,im.naturalHeight),c=document.createElement("canvas");c.width=c.height=T;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,T,T);x.imageSmoothingQuality="high";
  x.drawImage(im,(im.naturalWidth-l)/2,(im.naturalHeight-l)*.4,l,l,0,0,T,T);URL.revokeObjectURL(u);let q=.8,d=c.toDataURL("image/jpeg",q);while(d.length>16000&&q>.3)d=c.toDataURL("image/jpeg",q-=.15);l?ok(d):no()};im.onerror=()=>{URL.revokeObjectURL(u);no()};im.src=u})}
function pessoa(p,at){return h("span",{class:"pessoa"+(p.on?"":" off"),style:cor(p),...at},av(p),h("span",{},p.n))}
function qr(c){const q=qrcode(0,"M");q.addData(link(c));q.make();const d=h("div",{role:"img","aria-label":"QR Code para entrar na sala"});d.innerHTML=q.createSvgTag({cellSize:4,margin:8,scalable:true}).replace("xMinYMin","xMidYMid");return d}
function ate(){const n=new Date(),y=n.getFullYear()+1,ms=alvo()-n;if(ms>6*864e5)return n.getMonth()===0&&n.getDate()<8?`Feliz ${n.getFullYear()}!`:"";const s=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(s/86400),z=x=>String(x).padStart(2,"0");
 return `Faltam ${d?d+(d>1?" dias e ":" dia e "):""}${z(Math.floor(s/3600)%24)}:${z(Math.floor(s/60)%60)}:${z(s%60)} para ${y}`}

// ---- início
function home(){reset();role="home";code=null;mostraReac();history.replaceState(null,"",location.pathname+location.search);const sv=store.get("sala"),sc=store.get("codigo"),ok=sv&&sc&&sc.length===8&&Date.now()-sv.at<12*36e5;Fogos.rate(.5);
 show(h("div",{class:"inicio larga col meio"},h("h1",{},"Virada em Família"),h("p",{class:"contagem","data-ate":1},ate()),
  h("div",{class:"opcoes"},
  ok&&h("button",{class:"btn claro",onclick:()=>(store.get("semtv")?semTV:tv)(sc,sv)},`Continuar a sala ${sc}`,h("small",{},"Volta com as mesmas pessoas")),
  h("button",{class:"btn",onclick:()=>tv()},"Abrir na TV ou no computador",h("small",{},"A tela mostra o jogo e cada celular vira um controle")),
  h("button",{class:"btn claro",onclick:()=>semTV()},"Jogar só com celulares",h("small",{},"Este celular comanda a partida e joga junto")),
  h("button",{class:"btn claro",onclick:digitar},"Entrar com o código",h("small",{},"Para quem não conseguiu ler o QR Code")),
  h("button",{class:"btn claro",onclick:sozinho},"Jogar sozinho",h("small",{},"Bata o seu próprio recorde"))),
  h("div",{class:"row",style:"justify-content:center"},h("button",{class:"link",onclick:ranking},"Ranking da festa"),h("button",{class:"link",onclick:()=>familia(home)},"Perguntas da família"),h("button",{class:"link",onclick:()=>capsula(home)},"Cápsula do tempo"))));
 bar()}
function digitar(){const i=h("input",{type:"text",id:"cod",maxlength:9,autocomplete:"off",autocapitalize:"characters",placeholder:"Ex.: FEST2027",style:"text-transform:uppercase"}),e=h("p",{role:"alert"});
 show(h("form",{class:"papel col inicio",onsubmit:ev=>{ev.preventDefault();const c=i.value.toUpperCase().replace(/[^A-Z0-9]/g,"");if(c.length!==8){e.textContent="O código tem 8 letras ou números. Ele aparece embaixo do QR Code.";return}location.hash=c;if(code!==c)join(c)}},h("h2",{},"Código da sala"),h("label",{for:"cod"},"Digite os 8 caracteres que aparecem na tela principal"),i,e,h("button",{class:"btn"},"Continuar"),h("button",{type:"button",class:"link",style:"color:inherit",onclick:home},"Voltar")));i.focus()}
function ranking(){const r=Object.values(store.get("ranking")||{}).sort((a,b)=>b.p-a.p);let sure=false;
 show(h("div",{class:"papel col inicio"},h("h2",{},"Ranking da festa"),r.length?h("div",{style:"overflow-x:auto"},tabela(r)):h("p",{},"Ainda não há partidas neste aparelho. O ranking soma os pontos de todas as partidas comandadas daqui."),
  h("button",{class:"btn",onclick:home},"Voltar"),r.length&&h("button",{class:"link",style:"color:inherit",onclick:e=>{if(!sure){sure=true;e.target.textContent="Toque de novo para apagar todos os pontos"}else{store.del("ranking");ranking()}}},"Zerar ranking")))}
function tabela(r){return h("table",{},h("tr",{},["","Nome","Pontos","Vitórias","Partidas"].map((t,k)=>h("th",{class:k>1?"n":""},t))),r.map((p,k)=>h("tr",{},h("td",{},["🥇","🥈","🥉"][k]||k+1),h("td",{},(p.a||"")+" "+p.n),h("td",{class:"n"},num(p.p)),h("td",{class:"n"},p.w),h("td",{class:"n"},p.m))))}
function familia(back){overlay=true;const list=store.get("familia")||[],ins=[["Pergunta","Ex.: Onde a vovó nasceu?",90],["Resposta certa","",40],["Resposta errada 1","",40],["Resposta errada 2","",40],["Resposta errada 3","",40]].map(([l,p,m],k)=>[h("label",{for:"f"+k},l),h("input",{type:"text",id:"f"+k,maxlength:m,placeholder:p,autocomplete:"off"})]);const er=h("p",{role:"alert"});
 show(h("div",{class:"papel col inicio"},h("h2",{},"Perguntas da família"),h("p",{},"Elas ficam guardadas só neste aparelho. Crie aqui, no mesmo aparelho que vai comandar o jogo."),
  h("form",{class:"col",onsubmit:e=>{e.preventDefault();const v=ins.map(x=>x[1].value.trim());if(v.some(x=>!x)||new Set(v.slice(1).map(x=>x.toLowerCase())).size<4){er.textContent="Preencha tudo, com quatro respostas diferentes.";return}list.push(v);store.set("familia",list);familia(back);$("#f0").focus()}},ins,er,h("button",{class:"btn"},"Salvar pergunta")),
  list.map((q,k)=>h("div",{class:"row"},h("span",{style:"flex:1"},q[0]," ",h("strong",{},q[1])),h("button",{class:"chip",onclick:()=>{list.splice(k,1);store.set("familia",list);familia(back)}},"Apagar"))),
  h("button",{class:"link",style:"color:inherit",onclick:()=>{overlay=false;back()}},"Voltar")))}

// ---- aparelho principal
function hostNet(){net=new Net(code,"host",pid,m=>engine&&engine.recv(m),n=>{aviso.textContent=n?"":"Sem conexão com a internet. Tentando de novo…"});net.onopen=()=>engine&&engine.push();
 loops.push(setTimeout(()=>{if(net&&!net.up)aviso.textContent="Não consegui conectar. Confira a internet deste aparelho."},12000))}
function open(c,saved,semtv){reset();code=c||newCode();store.set("codigo",code);store.set("semtv",semtv);Sound.init();awake();
if(!store.get(CAP)||!Object.keys(store.get(CAP)).length)store.set("capsula-ano",anoDesejo());
 engine=new Engine({store,saved,boss:semtv?pid:null,out:(k,i,o)=>{if(k==="state"){net&&net.send("a",o);onState(o)}else if(k==="foto"){net&&net.send("a",o);onFoto(o)}else if(k==="traco"){if(semtv)net&&net.send("a",o);onTraco(o)}else if(k==="reage"){if(semtv)net&&net.send("a",o);onReage(o)}else{if(semtv&&i===pid)rota(o);else net&&net.send("p",o,i)}}})}
function tv(c,saved){open(c,saved,false);engine.capKey=CAP;role="tv";document.body.className="tv";hostNet();engine.push();bar()}
function semTV(c,saved){perfil(()=>{open(c,saved,true);engine.capKey=CAP;role="cel";document.body.className="cel";hostNet();hello();engine.push();loops.push(setInterval(()=>send({t:"ping"}),4000));bar()},"Criar sala")}
function sozinho(){perfil(()=>{reset();role="cel";Sound.init();awake();document.body.className="cel";engine=new Engine({solo:true,boss:pid,store,out:(k,i,o)=>k==="state"?onState(o):rota(o)});engine.games=["quiz","brinde","emoji","relogio","vf"];hello();engine.start();loops.push(setInterval(()=>send({t:"ping"}),4000));bar()},"Começar")}

// ---- celular
function perfil(ok,label,topo){const i=h("input",{type:"text",id:"nome",maxlength:14,value:me.n,autocomplete:"off",placeholder:"Seu nome ou apelido"}),er=h("p",{role:"alert"}),ck=h("input",{type:"checkbox",id:"kid"});ck.checked=!!me.k;ck.addEventListener("change",()=>{me.k=ck.checked});
 const file=h("input",{type:"file",accept:"image/*",id:"arq",class:"some",tabindex:-1,"aria-hidden":"true"}),ver=h("span",{class:"bolinha previa"}),bt=h("button",{type:"button",class:"chip",onclick:()=>file.click()}),avs=h("div",{class:"avs"},AVATARS.map(a=>h("button",{type:"button","data-a":a,"aria-label":"Figura "+a,onclick:()=>{me.a=a;me.f=me.d=null;pinta()}},a)));
 const pinta=()=>{ver.replaceChildren(me.d?h("img",{class:"foto",src:me.d,alt:"Sua foto"}):me.a);bt.textContent=me.d?"📷 Trocar foto":"📷 Colocar foto";avs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(!me.d&&b.dataset.a===me.a)))};pinta();
 file.addEventListener("change",async()=>{const f=file.files[0];file.value="";if(!f)return;try{me.d=await lerFoto(f);me.f=Math.random().toString(36).slice(2,12);fotos[me.f]=me.d;er.textContent="";pinta()}catch(e){er.textContent="Não consegui abrir essa imagem. Tente outra foto."}});
 show(h("form",{class:"papel col inicio",onsubmit:e=>{e.preventDefault();me.n=i.value.trim();if(!me.n){er.textContent="Escreva seu nome para aparecer no ranking.";i.focus();return}store.set("eu",me);i.blur();ok()}},topo,h("h2",{},"Quem é você?"),h("label",{for:"nome"},"Nome"),i,h("div",{class:"row"},ver,h("div",{style:"flex:1"},bt,file,h("p",{style:"font-size:.85rem;margin-top:6px"},"Opcional. Só quem está na sala vê."))),er,h("p",{style:"font-weight:700"},"Ou escolha uma figura"),avs,h("label",{class:"row crianca"},ck,h("span",{},"Sou criança ",h("small",{},"(perguntas mais fáceis)"))),h("button",{class:"btn entrar"},label),h("button",{type:"button",class:"link",style:"color:inherit",onclick:home},"Voltar ao início")))}
function join(c){reset();role="home";code=c;perfil(()=>{const cc=c;reset();code=cc;role="cel";document.body.className="cel";awake();location.hash=cc;
  show(h("div",{class:"col centro meio"},h("div",{class:"emoji"},"🎆"),h("h2",{},"Entrando na sala"),h("p",{},"Isso leva alguns segundos.")));
  net=new Net(cc,"player",pid,rota,n=>{if(!n)aviso.textContent="Reconectando…";else hello()});net.onopen=hello;lastState=Date.now();
  loops.push(setInterval(()=>{if(S&&!eu())hello();else send({t:S?"ping":"hello",n:me.n,a:me.a,k:me.k?1:0});const d=Date.now()-lastState;
   if(d>9000)aviso.textContent=S?"A tela principal saiu do ar. Espere um instante.":"Ainda não achei a sala. Confira se ela está aberta na tela principal."},4000));bar()},"Entrar no jogo",h("p",{style:"font-weight:700"},"Sala "+c))}
addEventListener("pagehide",()=>{if(engine&&!engine.solo)store.set("sala",engine.save())});

// ---- estado
function onState(s){if(S&&s.sid===S.sid&&s.v<=S.v)return;const old=S;S=s;lastState=Date.now();if(net&&net.up)aviso.textContent="";if(role==="cel")cuidaFotos();
 const k=s.phase+s.qid;const novo=k!==key;
 if(novo||!old||old.paused!==s.paused||s.left==null||Math.abs(performance.now()+s.left-deadline)>1500&&engine)deadline=performance.now()+(s.left||0);frozen=s.paused?s.left:null;
 if(novo){if(s.phase==="play")mine={q:s.qid};if(s.phase==="play"&&s.q&&s.q.type==="mime"&&priv&&priv.q!==s.qid)priv=null}
 if(overlay==="desejo"&&["intro","play"].includes(s.phase))overlay=false;
 mostraReac();if(overlay)return;
 if(novo){key=k;sons(old);bar();(role==="tv"?telaTV:telaCel)()}else(role==="tv"?patchTV:patchCel)(old)}
const ROTAS={state:o=>onState(o),priv:o=>onPriv(o),foto:o=>onFoto(o),traco:o=>onTraco(o),reage:o=>onReage(o),chute:o=>onChute(o),desejo:o=>onDesejo(o)};
function rota(o){if(Object.prototype.hasOwnProperty.call(ROTAS,o.t))ROTAS[o.t](o)}
function onPriv(p){priv=p;mine.lock=false;if(S&&S.phase==="play"&&!overlay)patchCel()}
function sons(old){const s=S,main=!!engine;
 if(main){Sound.play(s.phase==="lobby"||s.phase==="intro"||s.phase==="score"?"festa":s.phase==="end"?"final":s.phase==="play"?(s.q&&["mime","draw"].includes(s.q.type)?"festa":"tensao"):null);
  Fogos.rate(s.phase==="end"?1.6:s.phase==="lobby"?.45:s.phase==="score"?.5:0)}
 if(s.phase==="intro")main&&Sound.fx("intro");
 if(s.phase==="end")Sound.fx("vitoria");
 if(s.phase==="reveal"){const g=s.res.gain[pid];if(role==="tv")Sound.fx("revela");else if(eu()&&s.q&&s.q.type!=="mime"){Sound.fx(g>0?"certo":"errado");if(navigator.vibrate)navigator.vibrate(g>0?[40,40,40]:160)}if(role==="tv"){Fogos.boom(.25);Fogos.boom(.75)}}}
const left=()=>frozen!=null?frozen:Math.max(0,deadline-performance.now());
let ticSeg=0;
(function loop(){requestAnimationFrame(loop);if(!S||role==="home")return;const b=app.querySelector(".tempo");if(b&&S.q){const l=left(),r=Math.min(1,l/S.q.dur);b.firstChild.style.transform=`scaleX(${r})`;b.classList.toggle("fim",l<5000);const s=Math.ceil(l/1000);if(engine&&S.phase==="play"&&s<=5&&s>0&&s!==ticSeg&&frozen==null)Sound.fx("tic");ticSeg=s}
 const t=app.querySelector("[data-seg]");if(t)t.textContent=Math.ceil(left()/1000);
 const c=app.querySelector("[data-cron]");if(c&&mine.t0){const e=performance.now()-mine.t0;c.textContent=e<3000?(e/1000).toFixed(1).replace(".",","):"🙈"}})();

// ---- barra de controles
function bar(){const b=[],bt=(i,l,f)=>h("button",{"aria-label":l,title:l,onclick:f},i);
 if(engine&&!["home"].includes(role)){if(S&&["intro","play","reveal","score"].includes(S.phase)){b.push(bt(engine.paused?"▶️":"⏸️",engine.paused?"Continuar":"Pausar",()=>{engine.pause(!engine.paused);bar()}));if(!engine.solo)b.push(bt("⏭️","Avançar",()=>{if(!engine.paused)engine.next()}))}
  b.push(bt(Sound.music?"🎵":"🚫","Ligar ou desligar a música",()=>{Sound.toggleMusic();bar()}))}
 b.push(bt(Sound.on?"🔊":"🔇","Ligar ou desligar o som",()=>{Sound.toggle();bar()}));
 if(role==="tv"&&document.documentElement.requestFullscreen)b.push(bt("⛶","Tela cheia",()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})));
 if(role!=="home"){let sure=0;b.push(bt("✕","Sair do jogo",e=>{if(!sure){sure=1;e.currentTarget.textContent="Sair?";e.currentTarget.style.cssText="width:auto;border-radius:23px;padding:0 14px;font-size:16px;font-weight:700";setTimeout(bar,3500);return}if(role==="cel"&&!engine)send({t:"bye"});setTimeout(home,120)}))}
 barra.replaceChildren(...b)}

// ---- peças comuns
const tempo=()=>h("div",{class:"tempo"},h("i"));
function lista(n=10,mais){const r=S.players.slice().sort((a,b)=>b.s-a.s).slice(0,n);let pos=0,ult=null;return h("ol",{class:"rank"},r.map((p,k)=>{if(p.s!==ult){pos=k+1;ult=p.s}return h("li",{class:p.i===pid&&role==="cel"?"eu":"",style:cor(p)},h("span",{class:"num"},pos),h("span",{},av(p)),h("span",{},p.n),h("span",{class:"mais"},mais&&S.res&&S.res.gain[p.i]?"+"+num(S.res.gain[p.i]):""),h("span",{class:"num"},num(p.s)))}))}
function listaTimes(){return h("ol",{class:"rank"},S.ts.map((s,t)=>({s,t})).sort((a,b)=>b.s-a.s).map((x,k)=>h("li",{style:`--t:${TEAMS[x.t].c}`},h("span",{class:"num"},k+1),h("span",{},TEAMS[x.t].e),h("span",{},TEAMS[x.t].n),h("span",{},""),h("span",{class:"num"},num(x.s)))))}
function ajustes(){const e=engine,sg=(v,cur,l,f)=>h("button",{"aria-pressed":String(v===cur),onclick:f},l);
 return h("div",{class:"ajustes"},
  h("div",{class:"row"},h("div",{class:"seg"},sg("solo",e.mode,"Cada um por si",()=>e.cfg({mode:"solo"})),sg("teams",e.mode,"Em equipes",()=>e.cfg({mode:"teams"}))),
   e.mode==="teams"&&[h("div",{class:"seg","aria-label":"Quantidade de times"},[2,3,4].map(n=>sg(n,e.nTeams,n+" times",()=>e.cfg({nTeams:n})))),h("button",{class:"chip",onclick:()=>e.mixTeams()},"Sortear times")],
  h("div",{class:"seg","aria-label":"Duração"},sg("rapida",e.len,"Rápida",()=>e.cfg({len:"rapida"})),sg("normal",e.len,"Normal",()=>e.cfg({len:"normal"})),sg("longa",e.len,"Longa",()=>e.cfg({len:"longa"})))),
  h("div",{class:"row"},ORDER.filter(k=>k!=="familia"||e.familia().length).map(k=>h("button",{class:"chip","aria-pressed":String(e.games.includes(k)),onclick:()=>{const g=e.games.includes(k)?e.games.filter(x=>x!==k):[...e.games,k];if(g.length)e.cfg({games:g})}},GAMES[k].icon+" "+GAMES[k].name)),
   h("button",{class:"chip",onclick:()=>familia(()=>{key="";e.push()})},"✏️ Criar perguntas da família")))}
function gente(kick){const f=p=>pessoa(p,kick?{role:"button",tabindex:0,title:"Remover "+p.n,onclick:()=>engine.kick(p.i)}:{});
 if(!S.players.length)return h("p",{},"Ninguém entrou ainda. Aponte a câmera do celular para o QR Code.");
 return S.mode==="teams"?h("div",{class:"times"},S.ts.map((_,t)=>h("div",{class:"time",style:`--t:${TEAMS[t].c}`},h("h3",{},TEAMS[t].e+" "+TEAMS[t].n),h("div",{class:"gente"},S.players.filter(p=>p.t===t).map(f))))):h("div",{class:"gente"},S.players.map(f))}
const podeIr=()=>S.players.some(p=>p.on);
function vez(){const a=P(S.q.actor);return[av(a),S.mode==="teams"?` ${a.n} faz a mímica e só o ${TEAMS[S.q.team].n} pode responder`:` ${a.n} faz a mímica e todo mundo pode responder`]}

// ---- telas da TV
function telaTV(){const s=S,g=s.game&&GAMES[s.game.k];
 const topo=()=>h("div",{class:"topo"},h("span",{},`${g.icon} ${g.name}`),s.q&&s.q.of>1?h("span",{},`${s.q.n} de ${s.q.of}`):null,h("span",{"data-done":1}),h("span",{},"Sala "+code));
 if(s.phase==="lobby")return show(h("div",{class:"lobby"},h("div",{class:"qr"},qr(code),h("div",{class:"codigo"},code),h("p",{},"Leia com a câmera do celular, ou abra ",link(code).split("#")[0].replace(/^https?:\/\//,"")," e digite o código")),
   h("div",{class:"col",style:"min-height:0"},h("div",{},h("h1",{},"Virada em Família"),h("p",{class:"contagem","data-ate":1},ate())),h("div",{class:"col rolar",style:"flex:1","data-lobby":1}),h("div",{"data-cfg":1}),h("div",{class:"row"},h("button",{class:"btn","data-ir":1,onclick:()=>engine.start()},"Começar"),h("span",{"data-nota":1}))))),patchTV();
 if(s.phase==="intro")return show(h("div",{class:"intro col centro meio"},h("div",{class:"icone"},g.icon),h("h2",{},g.name),h("p",{},g.how),h("p",{class:"contagem"},`Jogo ${s.game.i+1} de ${s.game.of}`)));
 if(s.phase==="play"){const q=s.q;if(!q)return show();
  if(q.type==="choice")show(topo(),q.emoji?h("div",{class:"emoji meio"},q.emoji):h("h2",{class:"perg"},q.text),q.kid&&h("p",{class:"centro"},"🧒 As crianças têm uma pergunta só delas no celular."),tempo(),ops(q));
  if(q.type==="clock")show(topo(),h("div",{class:"col centro meio"},h("h2",{class:"perg"},"Pare o relógio em"),h("div",{class:"num",style:"font-size:26vmin;color:var(--ouro)"},q.target/1000+" s"),h("p",{},"Cada um começa e para no próprio celular. O tempo some depois de 3 segundos.")),tempo());
  if(q.type==="tap")show(topo(),h("h2",{class:"perg",style:"margin:0 auto 2vh"},"Toque, toque, toque!"),h("div",{class:"garrafas","data-gar":1}),tempo());
  if(q.type==="mime")show(topo(),h("div",{class:"col centro meio"},h("h2",{class:"perg"},vez()),h("div",{class:"num",style:"font-size:24vmin;color:var(--ouro)","data-seg":1}),h("div",{class:"gente","data-hits":1})),tempo());
  if(q.type==="draw"){show(topo(),h("div",{class:"ateli"},tela(),h("div",{class:"col"},h("h2",{class:"perg"},av(P(q.actor))," "+P(q.actor).n+" está desenhando"),h("div",{class:"dica","data-dica":1}),h("p",{},"Escreva o palpite no celular. Não vale falar!"),h("div",{class:"gente","data-certos":1}),h("div",{class:"gente chutes","data-chutes":1}))),tempo());pintaTudo()}
  return patchTV()}
 if(s.phase==="reveal"){const q=s.q,r=s.res;if(!q)return show();
  if(q.type==="draw"){show(topo(),h("div",{class:"ateli"},tela(),h("div",{class:"col"},h("p",{},"Era"),h("h2",{class:"perg",style:"color:var(--ouro);margin:0;text-align:left"},r.word),r.certos.length?[h("strong",{},"Quem acertou"),h("div",{class:"gente"},r.certos.map(i=>pessoa({...P(i),on:1})))]:h("p",{},"Ninguém adivinhou desta vez."))));return pintaTudo()}
  if(q.type==="choice")show(topo(),h("div",{class:"col centro meio"},q.emoji?h("div",{class:"emoji",style:"font-size:12vmin"},q.emoji):h("h2",{class:"perg"},q.text),r.why&&h("p",{style:"font-size:1.3em"},r.why),q.kid&&r.kid&&h("p",{class:"kidres"},"🧒 "+(q.kid.text||q.kid.emoji)+" ",h("strong",{},q.kid.opts[r.kid.ok])," ",Object.entries(r.kid.picks).filter(x=>x[1]===r.kid.ok).map(x=>av(P(x[0]))))),ops(q,r));
  else if(q.type==="mime")show(topo(),h("div",{class:"col centro meio"},h("h2",{class:"perg"},r.hits.length?(r.hits.length===1?"1 mímica certa":r.hits.length+" mímicas certas"):"Essa foi difícil!"),h("div",{class:"gente",style:"justify-content:center"},r.hits.map(x=>h("span",{class:"pessoa"},x.w+(x.who?", por "+P(x.who).n:""))))));
  else{const v=Object.entries(r.vals).sort((a,b)=>r.gain[b[0]]-r.gain[a[0]]).slice(0,8);show(topo(),h("h2",{class:"perg",style:"margin:1vh auto"},q.type==="clock"?`Quem chegou mais perto de ${q.target/1000} s`:"Quem tocou mais"),v.length?h("ol",{class:"rank rolar",style:"margin:auto"},v.map(([i,x],k)=>h("li",{style:cor(P(i))},h("span",{class:"num"},k+1),h("span",{},av(P(i))),h("span",{},P(i).n),h("span",{class:"mais"},"+"+num(r.gain[i])),h("span",{class:"num"},q.type==="clock"?seg(x):x+" toques")))):h("p",{class:"meio centro"},"Ninguém jogou desta vez."))}
  return}
 if(s.phase==="score")return show(h("h2",{style:"font-size:7vmin;color:var(--ouro);margin-bottom:2vh"},"Placar"),h("div",{class:s.mode==="teams"?"rank2 rolar":"rolar"},s.mode==="teams"&&listaTimes(),lista(s.mode==="teams"?6:8)));
 if(s.phase==="end"){const col=h("div",{class:"col rolar"}),tm=s.mode==="teams",r=tm?s.ts.map((x,t)=>({s:x,n:TEAMS[t].n,a:TEAMS[t].e})).sort((a,b)=>b.s-a.s):s.players.slice().sort((a,b)=>b.s-a.s);const pd=[1,0,2].filter(k=>r[k]);
  show(h("div",{class:"rank2",style:"flex:1;min-height:0"},h("div",{class:"col",style:"min-height:0"},h("h2",{style:"font-size:7vmin;color:var(--ouro)"},r.length>1&&r[0].s===r[1].s?"Deu empate!":r[0].n+" venceu!"),h("div",{class:"row"},h("button",{class:"btn",onclick:()=>engine.lobby()},"Jogar de novo")),h("div",{class:"podio"},pd.map(k=>h("div",{class:"p"+(k+1)},h("span",{class:"a"},tm?r[k].a:av(r[k])),h("strong",{},r[k].n),h("span",{class:"num"},num(r[k].s)))))),
   col));
  const abas=[["Placar",()=>[tm&&h("h3",{},"Destaques individuais"),lista(tm?6:8)]],s.premios&&s.premios.length&&["Prêmios",()=>premios(s.premios)],["Ranking da festa",()=>h("div",{class:"papel"},tabela(s.hall))]].filter(Boolean);
  let mexeu=false;const ir=k=>col.replaceChildren(h("div",{class:"seg"},abas.map((x,j)=>h("button",{"aria-pressed":String(j===k),onclick:()=>{mexeu=true;ir(j)}},x[0]))),...[abas[k][1]()].flat(3).filter(Boolean));ir(0);
  const fim=s.qid;loops.push(setTimeout(()=>{if(!mexeu&&abas.length>2&&S&&S.phase==="end"&&S.qid===fim){ir(1);Fogos.boom(.3);Fogos.boom(.7)}},8000))}}
function ops(q,r){const many=q.opts.length>4;return h("div",{class:"ops"+(many?" muitos":"")},q.opts.map((o,k)=>{const ok=r&&r.ok.includes(k);return h("div",{class:"op"+(r?ok?" sim":" nao":""),style:`--c:${COR[(q.opts.length===2?[2,0]:[0,1,2,3])[k%4]]}`},!q.vote&&q.opts.length>2&&h("b",{},LET[k]),q.ids&&av(P(q.ids[k])),h("span",{},o),r&&h("span",{class:"votos"},Object.entries(r.picks).filter(x=>x[1]===k).slice(0,12).map(x=>av(P(x[0])))))}))}
const cache={};function se(k,v,el,f){const j=JSON.stringify(v);if(el&&(el._j!==j)){el._j=j;const c=f();el.replaceChildren(...[c].flat(3).filter(Boolean))}}
function patchTV(){const s=S,q=x=>app.querySelector(x);
 if(s.phase==="lobby"){const pl=s.players.map(p=>[p.i,p.n,p.a,p.f,p.t,p.on]);se("g",[pl,s.mode,s.nTeams,s.desejos],q("[data-lobby]"),()=>[h("strong",{},s.players.length===1?"1 pessoa na sala":s.players.length+" pessoas na sala"),gente(true),s.desejos>0&&h("div",{},h("button",{class:"chip",onclick:()=>capsula(volta)},capAberta()?`💌 Abrir a cápsula do tempo (${s.desejos})`:`🔒 Cápsula do tempo: ${s.desejos} ${s.desejos===1?"lembrança guardada":"lembranças guardadas"}`))]);
  se("c",[s.mode,s.nTeams,s.len,s.games],q("[data-cfg]"),ajustes);const b=q("[data-ir]");if(b)b.disabled=!podeIr();const n=q("[data-nota]");if(n)n.textContent=s.players.filter(p=>p.on).length===1?"Com 3 ou mais pessoas, todos os jogos ficam liberados.":s.players.length?"Toque em um nome para tirar a pessoa da sala.":"";return}
 if(s.phase==="play"&&s.q){const d=q("[data-done]"),on=s.players.filter(p=>p.on).length;if(d&&(s.q.type==="choice"||s.q.type==="clock"))d.textContent=`${s.done.length} de ${on} responderam`;
  if(s.q.type==="tap"){const L=s.mode==="teams"?s.ts.map((_,t)=>{const m=s.players.filter(p=>p.t===t&&p.on);return{a:TEAMS[t].e,n:TEAMS[t].n,v:m.reduce((x,p)=>x+(s.taps[p.i]||0),0)/(m.length||1)}}):s.players.filter(p=>p.on).slice(0,16).map(p=>({p,n:p.n,v:s.taps[p.i]||0}));const box=q("[data-gar]");
   if(box&&box.children.length!==L.length)box.replaceChildren(...L.map(x=>h("div",{class:"garrafa"},h("div",{class:"tubo",style:L.length>8?"height:17vh":""},h("i",{style:"height:0"})),x.p?av(x.p):x.a," ",x.n)));if(box)L.forEach((x,k)=>box.children[k].querySelector("i").style.height=Math.min(100,x.v/80*100)+"%")}
  if(s.q.type==="draw"){const di=q("[data-dica]");if(di)di.textContent=s.dica||"";
   se("",s.done,q("[data-certos]"),()=>{if(s.done.length)Sound.fx("certo");return s.done.map(i=>h("span",{class:"pessoa"},"✅ ",av(P(i)),h("span",{},P(i).n)))});
   se("",s.chutes,q("[data-chutes]"),()=>(s.chutes||[]).map(x=>h("span",{class:"chute"},av(P(x.i)),h("span",{},x.x))))}
  if(s.q.type==="mime")se("h",s.hits,q("[data-hits]"),()=>{if(s.hits.length)Sound.fx("certo");return s.hits.map(x=>h("span",{class:"pessoa"},"✅ "+x.w))})}}

// ---- telas do celular
const topoCel=()=>{const p=eu()||{n:me.n,a:me.a,s:0,t:0};return h("div",{class:"eutopo"},h("span",{class:"bolinha",style:cor(p)},av(p)),h("span",{},p.n,S.mode==="teams"&&h("div",{style:`color:${TEAMS[p.t].c};font-size:.85rem`},TEAMS[p.t].n)),h("span",{class:"num"},num(p.s)))};
const lider=()=>S.leader===pid;
function continuar(){return lider()&&h("button",{class:"btn claro",onclick:e=>{e.target.disabled=true;send({t:"ctl",cmd:"next",q:S.qid+S.phase})}},"Continuar")}
function telaCel(){const s=S,g=s.game&&GAMES[s.game.k];
 if(s.phase==="lobby"){if(engine&&engine.solo)return;show(topoCel(),engine&&h("div",{class:"qr papel"},h("div",{style:"max-width:240px;margin:auto"},qr(code)),h("div",{class:"codigo"},code),h("p",{},"Peça para lerem este QR Code com a câmera")),h("div",{class:"col","data-lobby":1}),engine&&h("div",{"data-cfg":1}),h("div",{"data-ir":1}),h("button",{class:"btn claro",onclick:desejo},"✍️ Minha lembrança de "+anoLembranca()),h("div",{"data-perfil":1,class:"centro"}));return patchCel()}
 if(s.phase==="intro")return show(topoCel(),h("div",{class:"col centro meio"},h("div",{class:"emoji"},g.icon),h("h2",{style:"color:var(--ouro);font-size:2.3rem"},g.name),h("p",{style:"font-size:1.15rem"},g.how)),continuar());
 if(s.phase==="play"){const q=minhaQ();if(!q)return show(topoCel());
  if(q.type==="choice"){const ls=q.opts.length>4||q.opts.some(o=>o.length>34);show(topoCel(),tempo(),q.emoji?h("div",{class:"emoji",style:"margin:auto 0"},q.emoji):h("p",{class:"perg"},q.text),h("div",{class:"ops"+(ls?" lista":"")},q.opts.map((o,k)=>h("button",{class:"op","data-k":k,style:`--c:${COR[(q.opts.length===2?[2,0]:[0,1,2,3])[k%4]]}`,onclick:()=>responder(k)},!q.vote&&q.opts.length>2&&h("b",{},LET[k]),q.ids&&av(P(q.ids[k])),h("span",{},o)))),h("p",{class:"centro","data-msg":1,style:"min-height:1.4em;font-weight:700"}))}
  if(q.type==="clock"){const b=h("button",{class:"btn",style:"font-size:1.7rem;padding:1.1em"},"Começar"),c=h("div",{class:"num reloginho","data-cron":1},"0,0");
   b.addEventListener("pointerdown",()=>{if(mine.v!=null||S.paused)return;if(!mine.t0){mine.t0=performance.now();b.textContent="Parar";Sound.fx("tic")}else{const v=Math.round(performance.now()-mine.t0);mine.t0=0;c.removeAttribute("data-cron");c.textContent=seg(v);b.disabled=true;b.textContent="Tempo marcado";Sound.fx("bolha");responder(v)}});
   show(topoCel(),tempo(),h("div",{class:"col centro meio"},h("p",{class:"perg"},"Pare o relógio em"),h("div",{class:"num",style:"font-size:3.2rem;color:var(--ouro)"},q.target/1000+" segundos"),c),b,h("p",{"data-msg":1,class:"centro"}))}
  if(q.type==="tap"){let n=0,sent=0,fim=false;const nn=h("div",{class:"num centro",style:"font-size:3rem;color:var(--ouro)"},"0"),b=h("button",{class:"toque","aria-label":"Tocar na garrafa"},"🍾"),qi=s.qid;
   b.addEventListener("pointerdown",e=>{e.preventDefault();if(left()<=0||S.paused||S.phase!=="play")return;n++;nn.textContent=n;Sound.fx("bolha")});
   b.addEventListener("contextmenu",e=>e.preventDefault());
   const t=setInterval(()=>{if(n!==sent||left()<=0&&!fim){sent=n;send({t:"tap",q:qi,n});if(left()<=0&&!fim){fim=true;Sound.fx("rolha")}}if(!S||S.qid+S.phase!==qi+"play")clearInterval(t)},380);loops.push(t);
   show(topoCel(),tempo(),nn,b,h("p",{class:"centro"},"Pode usar os dois polegares!"))}
  if(q.type==="mime"){show(topoCel(),tempo(),h("div",{class:"col meio","data-mime":1}))}
  if(q.type==="draw"){if(q.actor===pid)telaDesenhista();else telaPalpite(q)}
  return patchCel()}
 if(s.phase==="reveal"){const q=minhaQ(),r=q!==s.q?{...s.res,...s.res.kid,ok:[s.res.kid.ok]}:s.res;if(!q)return show(topoCel());const gn=r.gain[pid]||0,a=r.picks&&r.picks[pid];let e,t,d=[];
  if(q.type==="choice"){e=gn?"🎉":a==null?"⏰":"😅";t=gn?(q.vote?"Votou com a maioria!":"Acertou!"):a==null?"O tempo acabou":q.vote?"A maioria discordou":"Não foi dessa vez";
   d=[h("p",{style:"font-size:1.15rem"},q.vote?"Mais votos: ":"Resposta certa: ",h("strong",{},r.ok.map(k=>q.opts[k]).join(", ")||"ninguém votou")),r.why&&h("p",{},r.why)]}
  else if(q.type==="draw"){const at=q.actor===pid;e=gn?"🎨":"🤷";t=at?(r.certos.length?(r.certos.length===1?"1 pessoa acertou":r.certos.length+" pessoas acertaram"):"Ninguém adivinhou"):gn?"Acertou!":"Não foi dessa vez";d=[h("p",{style:"font-size:1.15rem"},"Era ",h("strong",{},r.word))]}
  else if(q.type==="mime"){e="🎭";t=r.hits.length?(r.hits.length===1?"1 mímica certa":r.hits.length+" mímicas certas"):"Essa foi difícil!";d=[r.hits.length?h("p",{},r.hits.map(x=>x.w).join(", ")):null]}
  else if(q.type==="clock"){const v=r.vals[pid];e=gn>700?"🎯":"⏱️";t=v==null?"O tempo acabou":seg(v);d=[h("p",{},`O alvo era ${q.target/1000} segundos.`),melhor(r)]}
  else{e="🍾";t=(r.vals[pid]||0)+" toques";d=[melhor(r)]}
  return show(topoCel(),h("div",{class:"resultado col centro meio"},h("div",{class:"grande"},e),h("h2",{},t),d,h("div",{class:"num"},"+"+num(gn))),continuar())}
 if(s.phase==="score")return show(topoCel(),h("h2",{},"Placar"),s.mode==="teams"&&listaTimes(),lista(s.mode==="teams"?5:10),continuar());
 if(s.phase==="end"){const p=eu();if(engine&&engine.solo){const rec=store.get("recorde")||0,novo=p.s>rec;if(novo)store.set("recorde",p.s);
   return show(h("div",{class:"resultado col centro meio"},h("div",{class:"grande"},novo?"🏆":"🎆"),h("h2",{},novo?"Novo recorde!":"Fim de jogo"),h("div",{class:"num",style:"font-size:3.4rem"},num(p.s)),h("p",{},novo&&!rec?"Agora é só tentar superar.":`Seu recorde ${novo?"era":"é"} ${num(rec)}.`)),h("button",{class:"btn",onclick:()=>{engine.lobby();engine.start()}},"Jogar de novo"),h("button",{class:"btn claro",onclick:home},"Voltar ao início"))}
  const r=s.players.slice().sort((a,b)=>b.s-a.s),pos=p?r.filter(x=>x.s>p.s).length+1:0,tb=Math.max(...s.ts),win=p&&(s.mode==="teams"?s.ts[p.t]===tb:pos===1);if(win)Fogos.rate(1.5);
  return show(topoCel(),h("div",{class:"resultado col centro"},h("div",{class:"grande"},win?"🏆":["","🥇","🥈","🥉"][pos]||"🎆"),h("h2",{},win?(s.mode==="teams"?"Seu time venceu!":"Você venceu!"):p?`Você ficou em ${pos}º lugar`:"Fim de jogo")),meusPremios(),s.mode==="teams"&&listaTimes(),lista(20),s.premios&&s.premios.length>0&&[h("h3",{},"Prêmios da noite"),premios(s.premios)],imagemUI(),s.hall.length>0&&h("div",{class:"papel",style:"overflow-x:auto"},h("h3",{},"Ranking da festa"),tabela(s.hall)),h("button",{class:"btn claro",onclick:desejo},"✍️ Minha lembrança de "+anoLembranca()),lider()&&h("button",{class:"btn",onclick:()=>send({t:"ctl",cmd:"lobby"})},"Jogar de novo"))}}
function melhor(r){const b=Object.keys(r.vals).sort((a,b)=>r.gain[b]-r.gain[a])[0];return b&&S.players.length>1?h("p",{},"Melhor da rodada: ",h("strong",{},av(P(b))," ",P(b).n)):null}
function responder(v){if(mine.v!=null||S.paused||S.phase!=="play")return;if(S.q.type==="choice"&&left()<=0)return;mine.v=v;mine.ms=Math.max(0,S.q.dur-left());mostraReac();const m={t:"ans",q:S.qid,v,ms:mine.ms};if(S.q.type==="choice")Sound.fx("toque");send(m);
 // Reenvia até a tela principal confirmar que recebeu
 const qi=S.qid,t=setInterval(()=>{if(!S||S.qid!==qi||S.phase!=="play"||S.done.includes(pid))clearInterval(t);else send(m)},900);loops.push(t);patchCel()}
function patchCel(){const s=S,q=x=>app.querySelector(x);if(!s)return;
 if(s.phase==="lobby"){const pl=s.players.map(p=>[p.i,p.n,p.a,p.f,p.t,p.on]),p=eu();se("",[pl,s.mode,s.nTeams,s.desejos],q("[data-lobby]"),()=>[!engine&&h("h2",{},"Você está na sala!"),s.mode==="teams"&&p&&[h("strong",{},"Escolha seu time"),h("div",{class:"row"},s.ts.map((_,t)=>h("button",{class:"chip","aria-pressed":String(p.t===t),onclick:()=>send({t:"team",team:t})},TEAMS[t].e+" "+TEAMS[t].n)))],h("strong",{},s.players.length===1?"1 pessoa na sala":s.players.length+" pessoas na sala"),gente(!!engine),s.desejos>0&&(engine?h("button",{class:"chip",onclick:()=>capsula(volta)},(capAberta()?"💌 Abrir":"🔒")+` Cápsula do tempo (${s.desejos})`):h("p",{class:"contagem"},`🔒 ${s.desejos} ${s.desejos===1?"lembrança guardada":"lembranças guardadas"} na cápsula do tempo`))]);
  if(engine)se("",[s.mode,s.nTeams,s.len,s.games],q("[data-cfg]"),ajustes);
  se("",[lider(),podeIr()],q("[data-ir]"),()=>lider()?h("button",{class:"btn",style:"width:100%",onclick:()=>send({t:"ctl",cmd:"start"})},"Começar"):h("p",{class:"contagem"},"A partida já vai começar. Fique de olho na tela principal."));
  se("",1,q("[data-perfil]"),()=>engine?null:h("button",{class:"link",onclick:()=>join(code)},"Trocar nome ou foto"));return}
 if(s.phase!=="play"||!s.q)return;
 if(s.q.type==="choice"){app.querySelectorAll(".op").forEach(b=>{const k=+b.dataset.k;b.disabled=mine.v!=null;b.classList.toggle("minha",mine.v===k);b.classList.toggle("nao",mine.v!=null&&mine.v!==k)});}
 const m=q("[data-msg]");if(m)m.textContent=s.paused?"Jogo pausado":mine.v==null?"":s.done.includes(pid)?`Resposta enviada. Responderam ${s.done.length} de ${s.players.filter(p=>p.on).length}.`:"Enviando…";
 if(s.q.type==="draw")patchDesenho();
 if(s.q.type==="mime"){const act=s.q.actor===pid;const box=q("[data-mime]");
  se("",[act,priv&&priv.q===s.qid?priv.w:null,mine.lock,s.hits],box,()=>{
   if(!act){const p=eu(),meu=s.mode!=="teams"||p&&p.t===s.q.team;return h("div",{class:"col centro"},h("div",{class:"emoji"},"🎭"),h("p",{class:"perg"},vez()),h("p",{},meu?"Grite a resposta!":"Agora é a vez do outro time. Só assista."),h("div",{class:"gente"},s.hits.map(x=>h("span",{class:"pessoa"},"✅ "+x.w))))}
   if(!priv||priv.q!==s.qid){send({t:"mime",q:s.qid,act:"sync"});return h("p",{class:"centro"},"Buscando a palavra…")}
   const go=(a,who)=>{if(mine.lock)return;mine.lock=true;Sound.fx(a==="hit"?"certo":"toque");send({t:"mime",q:s.qid,w:priv.w,act:a,who});patchCel();const w=priv.w;setTimeout(()=>{if(mine.lock&&priv&&priv.w===w){mine.lock=false;send({t:"mime",q:s.qid,act:"sync"});if(S)patchCel()}},1600)};
   return[h("p",{class:"centro"},"Faça a mímica, sem falar nada:"),h("div",{class:"palavra"},priv.word),h("p",{class:"centro"},s.hits.length+" certas"),
    s.mode==="teams"?h("button",{class:"btn",disabled:!!mine.lock,onclick:()=>go("hit")},"Acertaram!"):[h("strong",{},"Quem acertou?"),h("div",{class:"row"},s.players.filter(p=>p.on&&p.i!==pid).map(p=>h("button",{class:"pessoa",disabled:!!mine.lock,onclick:()=>go("hit",p.i)},av(p),h("span",{},p.n))))],
    h("button",{class:"btn claro",disabled:!!mine.lock,onclick:()=>go("skip")},"Pular palavra")]})}}

// ---- perguntas das crianças
function minhaQ(){const q=S.q,p=eu();return q&&q.kid&&p&&p.k?{...q,...q.kid,kid:null,emoji:q.kid.emoji}:q}

// ---- reações
const reac=$("#reacoes"),flutua=$("#flutua");let ultSom=0;
REACOES.forEach((e,k)=>reac.append(h("button",{"aria-label":"Reagir com "+e,onclick:ev=>{const b=ev.currentTarget;b.classList.remove("pula");void b.offsetWidth;b.classList.add("pula");send({t:"reage",e:k});if(S&&!S.semtv)voa(e,null)}},e)));
function mostraReac(){const s=S,q=s&&s.q,ok=role==="cel"&&s&&eu()&&!(engine&&engine.solo);document.body.classList.toggle("reage",!!ok);
 const ocupado=ok&&s.phase==="play"&&q&&(q.type==="tap"||q.type==="clock"||q.type==="mime"&&q.actor===pid||q.type==="draw"&&!s.done.includes(pid)||q.type==="choice"&&mine.v==null);reac.hidden=!ok||!!ocupado||!!overlay}
function voa(e,p){if(flutua.children.length>36)flutua.firstChild.remove();const x=role==="tv"&&S&&S.phase==="lobby"?40+Math.random()*50:6+Math.random()*84,el=h("div",{class:"voa",style:`left:${x}%;--d:${(Math.random()*8-4).toFixed(1)}vw`},h("span",{class:"emo"},e),p&&h("span",{class:"quem"},av(p),h("span",{},p.n)));flutua.append(el);setTimeout(()=>el.remove(),3400)}
function onReage(m){if(!S||!REACOES[m.e])return;voa(REACOES[m.e],P(m.i));if(engine&&Date.now()-ultSom>140){ultSom=Date.now();Sound.fx("bolha")}}

// ---- desenho
let quadro={q:null,s:[],v:new Set()};
const tela=()=>h("canvas",{class:"quadro",width:700,height:700,"data-quadro":1,"aria-label":"Desenho"});
function risca(c,g){const x=c.getContext("2d"),k=c.width/1000;if(g.c===-1){x.clearRect(0,0,c.width,c.height);return}x.strokeStyle=x.fillStyle=TINTAS[g.c];x.lineWidth=(g.c===6?46:g.w?26:11)*k;x.lineCap=x.lineJoin="round";x.beginPath();x.moveTo(g.p[0]*k,g.p[1]*k);if(g.p.length<4)x.lineTo(g.p[0]*k+.1,g.p[1]*k);for(let i=2;i<g.p.length;i+=2)x.lineTo(g.p[i]*k,g.p[i+1]*k);x.stroke()}
function pintaTudo(){const c=$("[data-quadro]");if(c&&S&&quadro.q===S.qid)quadro.s.forEach(g=>risca(c,g))}
function onTraco(m){if(!Array.isArray(m.s))return;if(quadro.q!==m.q)quadro={q:m.q,s:[],v:new Set()};const c=$("[data-quadro]"),dono=role==="cel"&&S&&S.q&&S.q.actor===pid;m.s.forEach(g=>{if(!g||quadro.v.has(g.n)||!Array.isArray(g.p))return;quadro.v.add(g.n);if(g.c===-1)quadro.s=[];else quadro.s.push(g);if(c&&S.qid===m.q&&!dono)risca(c,g)})}
function telaDesenhista(){const qi=S.qid,c=tela();let cor=0,gros=0,n=0,fila=[],pts=null,ult=null;const nb=Date.now()%1e6*100;
 const manda=()=>{const novos=fila.splice(0);if(!novos.length)return;send({t:"traco",q:qi,w:priv&&priv.w,s:[...(ult||[]),...novos]});ult=novos.slice(-2)};
 const fecha=()=>{if(!pts)return;const g={n:nb+ ++n,c:cor,w:gros,p:pts};fila.push(g);pts=pts.slice(-2)};
 const pos=e=>{const b=c.getBoundingClientRect();return[Math.round(Math.max(0,Math.min(1000,(e.clientX-b.left)/b.width*1000))),Math.round(Math.max(0,Math.min(1000,(e.clientY-b.top)/b.height*1000)))]};
 c.addEventListener("pointerdown",e=>{e.preventDefault();if(!priv||priv.q!==qi||S.paused||left()<=0||pts)return;c._id=e.pointerId;try{c.setPointerCapture(e.pointerId)}catch(_){}pts=pos(e);risca(c,{c:cor,w:gros,p:pts});mine.desenhou=true;tr.hidden=true});
 c.addEventListener("pointermove",e=>{if(!pts||e.pointerId!==c._id)return;e.preventDefault();const p=pos(e),k=pts.length;if(Math.abs(p[0]-pts[k-2])+Math.abs(p[1]-pts[k-1])<5)return;risca(c,{c:cor,w:gros,p:[pts[k-2],pts[k-1],...p]});pts.push(...p);if(pts.length>180)fecha()});
 const solta=e=>{if(pts&&e.pointerId===c._id){fecha();pts=null;manda()}};c.addEventListener("pointerup",solta);c.addEventListener("pointercancel",solta);
 const t=setInterval(()=>{if(!S||S.qid!==qi||S.phase!=="play"){clearInterval(t);return}if(pts&&pts.length>2)fecha();manda()},160);loops.push(t);
 const cores=h("div",{class:"tintas"},TINTAS.map((x,k)=>h("button",{"aria-label":k===6?"Borracha":"Cor "+(k+1),style:`--c:${x}`,"aria-pressed":String(k===0),onclick:e=>{cor=k;cores.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)))}},k===6?"🧽":"")));
 const gr=h("button",{class:"chip",onclick:()=>{gros=1-gros;gr.textContent=gros?"Traço grosso":"Traço fino"}},"Traço fino"),lp=h("button",{class:"chip",onclick:()=>{risca(c,{c:-1});pts=null;fila.push({n:nb+ ++n,c:-1,w:0,p:[]});manda()}},"Limpar"),tr=h("button",{class:"chip",onclick:()=>{if(priv)send({t:"troca",q:qi,w:priv.w})}},"Trocar palavra");tr.hidden=!!mine.desenhou;
 show(topoCel(),tempo(),h("div",{class:"palavra","data-palavra":1,style:"font-size:2rem"}),h("p",{class:"centro","data-msg2":1,style:"font-size:.9rem;margin-top:-8px"}),c,cores,h("div",{class:"row",style:"justify-content:center"},gr,lp,tr))}
function telaPalpite(q){const i=h("input",{type:"text",id:"palpite",maxlength:24,autocomplete:"off",autocapitalize:"off",enterkeyhint:"send",placeholder:"Seu palpite","aria-label":"Seu palpite"}),qi=S.qid;
 show(topoCel(),tempo(),S.semtv?tela():h("p",{class:"perg"},av(P(q.actor))," "+P(q.actor).n+" está desenhando. Olhe para a tela!"),h("div",{class:"dica centro","data-dica":1}),
  h("form",{class:"row","data-form":1,onsubmit:e=>{e.preventDefault();const x=i.value.trim();if(!x||S.qid!==qi)return;send({t:"chute",q:qi,x});i.value="";mine.eco="Enviado: "+x;patchDesenho();i.focus()}},h("div",{style:"flex:1;min-width:0"},i),h("button",{class:"btn"},"Enviar")),
  h("p",{class:"centro","data-msg2":1,"aria-live":"polite",style:"font-weight:700;min-height:1.4em"}),S.semtv&&h("div",{class:"gente chutes","data-chutes":1}));pintaTudo()}
function onChute(m){mine.eco=m.perto?`“${m.x}” está quase lá!`:`“${m.x}” não é.`;patchDesenho()}
function patchDesenho(){const s=S;if(!s||s.phase!=="play"||!s.q||s.q.type!=="draw")return;const q=x=>app.querySelector(x),m=q("[data-msg2]"),d=q("[data-dica]");if(d)d.textContent=s.dica||"";
 if(s.q.actor===pid){const w=q("[data-palavra]");if(!priv||priv.q!==s.qid){if(Date.now()-(mine.pediu||0)>900){mine.pediu=Date.now();send({t:"troca",q:s.qid})}if(w)w.textContent="…"}else if(w)w.textContent=priv.word;if(m)m.textContent=s.done.length?(s.done.length===1?"1 pessoa acertou":s.done.length+" pessoas acertaram"):"Sem letras nem números!";return}
 const ok=s.done.includes(pid),f=q("[data-form]");if(ok&&!mine.certo){mine.certo=true;Sound.fx("certo");if(document.activeElement)document.activeElement.blur();mostraReac()}if(f)f.hidden=ok;if(m)m.textContent=ok?"Acertou! Agora é segredo.":mine.eco||"";
 se("",s.chutes,q("[data-chutes]"),()=>(s.chutes||[]).map(x=>h("span",{class:"chute"},av(P(x.i)),h("span",{},x.x))))}

// ---- prêmios e imagem para compartilhar
const premios=l=>h("ol",{class:"premios"},l.map(p=>h("li",{class:p.i===pid&&role==="cel"?"eu":""},h("span",{class:"pe"},p.e),h("div",{},h("strong",{},p.t),h("div",{class:"dono"},av(P(p.i)),h("span",{},p.n)),h("small",{},p.d)))));
function meusPremios(){const l=(S.premios||[]).filter(p=>p.i===pid);return l.length?h("p",{class:"centro",style:"font-size:1.15rem;font-weight:700"},"Você ganhou: "+l.map(p=>p.e+" "+p.t).join(", ")):null}
async function geraImagem(s){await Promise.all([document.fonts.load("80px Shrikhand"),document.fonts.load("700 40px Figtree")]).catch(()=>{});const W=1080,H=1350,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d"),g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#0b1546");g.addColorStop(1,"#2347b8");x.fillStyle=g;x.fillRect(0,0,W,H);
 const F=["#ff6b6b","#5cc8ff","#3ddc97","#ffc93c"];[[130,150,95],[950,190,120],[910,560,70],[90,620,60]].forEach(([a,b,r0],k)=>{x.fillStyle=F[k];for(let i=0;i<22;i++)[1,.62].forEach(z=>{x.globalAlpha=.5*z;x.beginPath();x.arc(a+Math.cos(i/22*6.283)*r0*z,b+Math.sin(i/22*6.283)*r0*z,4,0,7);x.fill()})});x.globalAlpha=1;
 const txt=(t,X,Y,f,col,al="left",mx)=>{x.font=f;x.fillStyle=col;x.textAlign=al;let z=t;while(mx&&x.measureText(z).width>mx&&z.length>3)z=z.slice(0,-2)+"…";x.fillText(z,X,Y)},D="px Shrikhand, sans-serif",B="px Figtree, sans-serif",OU="#ffc93c";
 txt("Virada em Família",W/2,130,"92"+D,OU,"center");
 const tm=s.mode==="teams",r=s.players.slice().sort((a,b)=>b.s-a.s),t=tm?s.ts.map((v,k)=>({v,k})).sort((a,b)=>b.v-a.v):[];txt(tm?(t[1]&&t[0].v===t[1].v?"Deu empate!":TEAMS[t[0].k].n+" venceu!"):r[1]&&r[0].s===r[1].s?"Deu empate!":r[0].n+" venceu!",W/2,212,"54"+D,"#fff","center",980);
 const imgs={};await Promise.all(s.players.map(p=>p.f&&fotos[p.f]?new Promise(ok=>{const i=new Image();i.onload=()=>{imgs[p.i]=i;ok()};i.onerror=ok;i.src=fotos[p.f]}):0));
 const cara=(p,X,Y,R)=>{x.save();x.beginPath();x.arc(X,Y,R,0,7);x.fillStyle="#fff";x.fill();if(imgs[p.i]){x.clip();x.drawImage(imgs[p.i],X-R,Y-R,2*R,2*R)}else{x.font=R*1.25+"px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillStyle="#000";x.fillText(p.a,X,Y+R*.08)}x.restore()};
 [1,0,2].forEach((k,j)=>{const p=r[k];if(!p)return;const X=[210,540,870][j],R=k?72:96,Y=k?400:368;cara(p,X,Y,R);txt((k+1)+"º "+p.n,X,Y+R+56,"800 40"+B,"#fff","center",310);txt(num(p.s),X,Y+R+108,"46"+D,OU,"center")});
 const pr=(s.premios||[]).slice(0,6);let y=640;if(pr.length){txt("Prêmios da noite",60,y,"50"+D,"#fff");y+=30;pr.forEach(p=>{x.fillStyle="#fff";x.beginPath();x.roundRect?x.roundRect(60,y,960,80,18):x.rect(60,y,960,80);x.fill();txt(p.e,84,y+55,"44px sans-serif","#111a45");txt(p.t,156,y+52,"800 34"+B,"#111a45","left",430);const q=s.players.find(z=>z.i===p.i)||p;cara(q,650,y+40,30);txt(p.n,694,y+52,"700 34"+B,"#111a45","left",310);y+=90})}
 const o=H-110;x.fillStyle="#fff";x.fillRect(0,o,W,110);x.fillStyle="#111a45";[0,56].forEach(d=>{x.beginPath();x.moveTo(0,o+18+d);for(let i=0;i<=W;i+=8)x.lineTo(i,o+18+d+Math.sin(i/W*6.283*4)*13);for(let i=W;i>=0;i-=8)x.lineTo(i,o+40+d+Math.sin(i/W*6.283*4)*13);x.fill()});
 txt(`Feliz ${anoDesejo()}!`,W/2,o-24,"46"+D,OU,"center");return new Promise(ok=>c.toBlob(ok,"image/png"))}
function imagemUI(){const box=h("div",{class:"col centro"}),s=S;geraImagem(s).then(b=>{if(!b||!S||S.phase!=="end")return;const f=new File([b],"virada-em-familia.png",{type:"image/png"}),u=URL.createObjectURL(b);const pode=navigator.canShare&&navigator.canShare({files:[f]});
  box.append(h("img",{src:u,alt:"Imagem com o resultado da partida",class:"previaimg"}),pode?h("button",{class:"btn",style:"width:100%",onclick:()=>navigator.share({files:[f]}).catch(()=>{})},"Compartilhar no WhatsApp"):h("a",{class:"btn",href:u,download:"virada-em-familia.png"},"Baixar imagem"))}).catch(()=>{});return box}

// ---- cápsula do tempo
function volta(){overlay=false;key="";if(engine)engine.push();else if(S){key=S.phase+S.qid;telaCel()}mostraReac()}
const capAberta=()=>teste?Date.now()>=t0:new Date().getFullYear()>=(store.get("capsula-ano")||anoDesejo());
let envio=null;
function desejo(){overlay="desejo";mostraReac();const t=h("textarea",{id:"des",rows:4,maxlength:160,placeholder:"Ex.: O dia em que choveu no churrasco e ninguém foi embora"});t.value=store.get("lembranca")||"";
 show(h("form",{class:"papel col inicio",onsubmit:e=>{e.preventDefault();const x=t.value.trim();store.set("lembranca",x);clearInterval(envio);let n=0;const vai=()=>{if(++n>6||!S){clearInterval(envio);aviso.textContent="Não consegui guardar a lembrança. Tente de novo.";return}send({t:"desejo",x})};envio=setInterval(vai,2000);volta();vai()}},h("h2",{},"Minha lembrança de "+anoLembranca()),h("label",{for:"des"},"Conte um momento marcante, uma história engraçada ou um agradecimento. Fica em segredo até a meia-noite. Depois, aparece na tela principal com o seu nome, para todo mundo ler."),t,h("button",{class:"btn"},"Guardar na cápsula"),h("button",{type:"button",class:"link",style:"color:inherit",onclick:volta},"Voltar")))}
function onDesejo(m){clearInterval(envio);aviso.textContent="";const el=h("div",{class:"selo"},m.x?"🔒 Lembrança guardada":"Lembrança apagada");document.body.append(el);setTimeout(()=>el.remove(),2500)}
function capsula(back){overlay="capsula";mostraReac();const l=Object.values(store.get(CAP)||{});const bv=()=>h("button",{class:"btn claro",onclick:()=>{overlay=false;back()}},"Voltar");
 if(!l.length||!capAberta())return show(h("div",{class:"col centro inicio"},h("div",{class:"emoji"},"🔒"),h("h2",{},"Cápsula do tempo"),h("p",{style:"font-size:1.15em"},l.length?`${l.length===1?"1 lembrança guardada":l.length+" lembranças guardadas"} neste aparelho. A cápsula abre na virada para ${store.get("capsula-ano")||anoDesejo()}.`:"Ainda não há lembranças neste aparelho. Na sala e no fim da partida, cada pessoa escreve a sua no celular."),bv()));
 let k=0,sure=false;const uma=()=>{if(k>=l.length){show(h("div",{class:"papel col inicio"},h("h2",{},"Lembranças de "+((store.get("capsula-ano")||anoDesejo())-1)),l.map(d=>h("p",{},h("strong",{},d.a+" "+d.n+": "),d.x)),h("button",{class:"btn",onclick:()=>{k=0;uma()}},"Ver de novo"),h("button",{class:"link",style:"color:inherit",onclick:e=>{if(!sure){sure=true;e.target.textContent="Toque de novo para apagar todas as lembranças"}else{store.del(CAP);overlay=false;back()}}},"Apagar as lembranças"),bv()));return}
  const d=l[k];Fogos.boom(.2);Fogos.boom(.8);Sound.fx("entrou");show(h("div",{class:"col centro meio carta"},h("div",{class:"papel"},h("p",{class:"dx"},d.x),h("strong",{},d.a+" "+d.n)),h("button",{class:"btn",onclick:()=>{k++;uma()}},k+1<l.length?`Próxima lembrança (${k+1} de ${l.length})`:"Ver todas juntas"),h("button",{class:"link",onclick:()=>{overlay=false;back()}},"Voltar")))};uma()}

// ---- contagem da meia-noite, em todos os aparelhos ao mesmo tempo
function alvo(){return teste?new Date(t0):new Date(new Date().getFullYear()+1,0,1)}
const ANO=new Date().getFullYear()+1,ZERO=alvo().getTime();let vs=null;
setInterval(()=>{const d=app.querySelector("[data-ate]");if(d)d.textContent=ate();const r=Math.ceil((ZERO-Date.now())/1000);
 if(r<=10&&r>-40&&vs!=="fora"){if(vs===null){virada.hidden=false;document.documentElement.classList.add("virando");if(engine&&!engine.paused&&S&&S.phase!=="lobby"&&S.phase!=="end"){engine.pause(true);vs="p";bar()}else vs="s";Sound.play(null)}
  if(r>0){if(virada._r!==r){virada._r=r;virada.replaceChildren(h("div",{class:"num"},r));Sound.fx("tic")}}
  else if(virada._r!=="f"){virada._r="f";Fogos.rate(3);Sound.play("final");virada.style.background="#0b154680";virada.replaceChildren(h("h1",{},`Feliz ${ANO}!`),h("p",{style:"font-size:1.4rem"},"Abracem todo mundo. O jogo espera."),engine&&!engine.solo&&Object.keys(engine.capsula()).length>0&&h("button",{class:"btn claro",onclick:()=>{const p=vs==="p";vs="s";fecha();capsula(()=>{if(p&&engine)engine.pause(false);volta()})}},"💌 Abrir a cápsula do tempo"),h("button",{class:"btn",onclick:fecha},role==="home"?"Fechar":"Voltar ao jogo"))}else if(r%2===0)Sound.fx("fogos")}
 else if(r<=-40&&(vs==="p"||vs==="s"))fecha()},200);
function fecha(){const p=vs==="p";vs="fora";virada.hidden=true;document.documentElement.classList.remove("virando");Fogos.rate(role==="home"?.5:0);Sound.play(null);if(engine){if(p)engine.pause(false);if(S)sons(S);bar()}}

window.__vf={get S(){return S},get engine(){return engine},get net(){return net}};
const c0=hashCode();c0?join(c0):home();
})();
