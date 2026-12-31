// Sons e músicas originais, gerados na hora pelo navegador (sem arquivos e sem direitos autorais).
const Sound=(()=>{const ler=k=>{try{return localStorage.getItem(k)}catch(e){return null}},por=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};let ctx,master,music,sfx,noise,timer=null,song=null,step=0,nextT=0;
 let vol={on:ler("vf-som")!=="0",music:ler("vf-musica")!=="0"};
 const f=m=>440*Math.pow(2,(m-69)/12);
 function init(){if(ctx){if(ctx.state!=="running")ctx.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();
  const lim=ctx.createDynamicsCompressor();lim.threshold.value=-12;lim.ratio.value=8;lim.connect(ctx.destination);
  master=ctx.createGain();master.gain.value=vol.on?.8:0;master.connect(lim);music=ctx.createGain();music.gain.value=vol.music?.32:0;music.connect(master);sfx=ctx.createGain();sfx.gain.value=.7;sfx.connect(master);
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;if(song)play(song)}
 function tone(m,t,d,g,type="triangle",out=sfx,slide){const o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f(m),t);if(slide!=null)o.frequency.exponentialRampToValueAtTime(f(slide),t+d);
  a.gain.setValueAtTime(0.0001,t);a.gain.exponentialRampToValueAtTime(g,t+.008);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(out);o.start(t);o.stop(t+d+.03)}
 function hit(t,d,g,freq,type="highpass",out=sfx){const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),a=ctx.createGain();s.buffer=noise;s.loop=true;b.type=type;b.frequency.value=freq;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(a).connect(out);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
 // Passos de semicolcheia; acordes por compasso; melodia em 4 compassos (null = pausa)
 const _=null;
 const SONGS={
  festa:{bpm:104,ch:[[60,64,67,69],[57,60,64,67],[62,65,69,72],[55,59,62,65]],bass:[36,33,38,31],stab:[1,0,0,1,0,0,1,0,0,1,0,1,0,0,1,0],
   mel:[76,_,_,79,_,_,76,_,74,_,72,_,_,_,_,_, 72,_,_,76,_,_,72,_,69,_,67,_,_,_,_,_, 69,_,_,72,_,_,74,_,77,_,76,_,74,_,72,_, 71,_,_,74,_,_,79,_,_,_,77,_,74,_,71,_],pand:1},
  tensao:{bpm:122,ch:[[57,60,64],[57,60,64],[53,57,60],[52,56,59]],bass:[33,33,29,28],stab:[0,0,1,0,0,0,1,0,0,0,1,0,0,1,0,0],mel:null,tick:1,pand:1},
  // Samba para a mímica e o desenho: surdo no segundo tempo e tamborim
  samba:{bpm:104,ch:[[57,60,65,67],[57,60,62,66],[58,62,65,67],[58,60,64,67]],bass:[41,38,43,36],stab:[1,0,1,0,0,1,0,1,0,1,0,0,1,0,1,0],sur:1,
   mel:[_,_,72,_,77,_,_,81,_,_,79,_,77,_,_,_, _,_,74,_,78,_,_,81,_,_,84,_,81,_,_,_, _,_,82,_,79,_,_,77,_,_,74,_,79,_,_,_, _,_,76,_,79,_,_,82,_,_,79,_,76,_,_,_]},
  // Segundo tema das perguntas, dedilhado, para alternar com o primeiro
  misterio:{bpm:112,ch:[[62,65,69],[58,62,65],[55,58,62],[57,61,64]],bass:[38,34,31,33],stab:[],arp:[0,_,1,2,_,1,2,_,0,_,1,2,_,1,2,1],mel:null,tick:1,pand:1},
  final:{bpm:126,ch:[[60,64,67],[65,69,72],[67,71,74],[60,64,67]],bass:[36,41,43,36],stab:[1,0,1,1,0,1,1,0,1,0,1,1,0,1,1,0],
   mel:[72,_,72,72,76,_,79,_,_,_,76,_,79,_,_,_, 81,_,81,81,77,_,81,_,_,_,84,_,81,_,_,_, 83,_,79,_,83,_,86,_,_,_,83,_,79,_,83,_, 84,_,_,79,_,_,76,_,72,_,_,_,_,_,_,_],pand:1}};
 // Trilhas da sala e do mural: músicas de mais de um minuto, em duas partes, que se revezam.
 // Cada compasso da melodia é "passo:nota"; as partes vêm em FORMA (0 = só a base, 1 = parte A, 2 = parte B)
 const pad=(m,t,d,g,type="sine")=>{const o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.value=f(m);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(g,t+d*.3);a.gain.linearRampToValueAtTime(.0001,t+d);o.connect(a).connect(music);o.start(t);o.stop(t+d+.02)};
 const bumbo=(t,g=.75)=>tone(42,t,.16,g,"sine",music,28),palma=(t,g=.17)=>hit(t,.11,g,1700,"bandpass",music),chim=(t,g=.07,d=.04)=>hit(t,d,g,7500,"highpass",music);
 const mel=x=>x.split("|").map(c=>{const r={};c.trim().split(" ").forEach(p=>{const[a,b]=p.split(":");if(b)r[a]=+b});return r}),ac=x=>x.split("|").map(c=>c.trim().split(" ").map(Number));
 const TRILHA={
  disco:{n:"Discoteca",bpm:118,forma:[0,1,2,1],
   ch:[ac("50 65 69 72|55 65 71 74|48 64 67 71|45 64 67 72|50 65 69 72|55 65 71 74|48 64 67 71|48 64 67 72"),ac("53 65 69 72|55 67 71 74|52 64 67 71|45 64 67 72|53 65 69 72|55 65 71 74|48 64 67 71|48 64 67 72")],
   mel:[mel("0:77 3:76 6:74 10:72 12:74|0:74 3:71 6:74 8:79|0:76 3:74 6:72 10:71 12:72|0:72 4:69 8:67|0:77 3:76 6:77 10:81 12:77|0:79 3:77 6:74 8:71|0:72 4:76 8:79|0:84"),mel("0:81 2:81 6:84 8:81 12:77|0:79 2:79 6:83 8:79 12:74|0:76 2:76 6:79 8:83 12:79|0:81 8:76 12:72|0:77 4:81 8:84 12:81|0:86 4:83 8:79 12:77|0:76 6:79 12:76|0:72")],
   toca(s,t,c,m){if(s%4===0)bumbo(t);if(s%8===4)palma(t);chim(t,s%4===2?.11:.035,s%4===2?.07:.025);if(s%2===0)tone(c[0]-12+(s%4?12:0),t,.15,.42,"triangle",music);if([3,6,11].includes(s))c.slice(1).forEach(n=>tone(n,t,.14,.085,"sawtooth",music));if(m){tone(m,t,.24,.17,"triangle",music);tone(m+12,t,.12,.05,"sine",music)}}},
  marcha:{n:"Marchinha",bpm:126,forma:[1,2,1,2],
   ch:[ac("55 67 71 74|52 67 71 76|57 64 69 72|50 66 69 72|57 64 69 72|50 66 69 72|55 67 71 74|55 67 71 74"),ac("48 64 67 72|50 66 69 72|55 67 71 74|52 67 71 76|57 64 69 72|50 66 69 72|55 67 71 74|55 67 71 74")],
   mel:[mel("0:74 2:74 4:79 8:83 12:79|0:76 2:76 4:79 8:83 12:79|0:84 4:81 8:76 12:81|0:78 8:74|0:76 2:76 4:81 8:84 12:81|0:84 4:81 8:78 12:74|0:79 4:83 8:86|0:79"),mel("0:84 3:84 6:88 8:84 12:79|0:81 3:81 6:86 8:81 12:78|0:79 3:79 6:83 8:79 12:74|0:76 4:79 8:83|0:84 4:81 8:84 12:88|0:86 4:84 8:81 12:78|0:79 4:74 8:79|14:74")],
   toca(s,t,c,m){if(s%8===0){bumbo(t,.7);tone(c[0]-12+(s?7:0),t,.2,.5,"triangle",music)}if(s%8===4){hit(t,.09,.13,2300,"bandpass",music);c.slice(1).forEach(n=>tone(n,t,.14,.11,"sawtooth",music))}if(s===6||s===14||s===15)hit(t,.05,.07,2300,"bandpass",music);if(s%4===0)chim(t,.05);if(m){tone(m,t,.24,.1,"sawtooth",music);tone(m,t,.3,.2,"triangle",music)}}},
  praia:{n:"Beira-mar",bpm:86,forma:[0,1,2],
   ch:[ac("50 66 69 74|45 64 69 73|47 66 71 74|43 67 71 74|50 66 69 74|45 64 69 73|43 67 71 74|45 64 69 73"),ac("43 67 71 74|45 64 69 73|50 66 69 74|47 66 71 74|43 67 71 74|45 64 69 73|50 66 69 74|50 66 69 74")],
   mel:[mel("0:78 4:81 10:78 12:76|0:76 6:73 8:69|0:74 4:78 10:74 12:71|0:71 8:74|0:78 4:81 10:83 12:81|0:81 6:76 8:73|0:74 4:71 8:74 12:76|0:73 8:76"),mel("0:83 6:79 8:83 12:79|0:81 6:76 8:81|0:78 6:74 8:78 12:81|0:78 8:74|0:79 4:83 8:86|0:85 8:81|0:86 8:81 12:78|0:74")],
   toca(s,t,c,m){if(s===8){bumbo(t,.7);palma(t,.12)}chim(t,s%4===2?.07:.03);if([0,3,6,10,12].includes(s))tone(c[0]-12+({6:7,10:12}[s]||0),t,.26,.5,"triangle",music);if(s%8===4||s%8===6)c.slice(1).forEach(n=>tone(n,t,s%8===4?.13:.08,s%8===4?.12:.06,"square",music));if(m)tone(m,t,.45,.28,"sine",music),tone(m,t,.32,.12,"triangle",music)}},
  bossa:{n:"Bossa da varanda",bpm:70,forma:[1,2,1],
   ch:[ac("48 64 67 71|45 64 67 72|50 65 69 72|43 65 69 71|52 62 67 71|45 64 67 73|50 65 69 72|43 65 69 71"),ac("53 64 69 72|53 65 68 74|52 62 67 71|45 64 67 73|50 65 69 72|43 65 69 71|48 64 67 71|48 64 67 69")],
   mel:[mel("0:79 6:76 10:71|0:72 8:76|0:77 6:74 10:69|0:71 8:74|0:79 6:76 10:74|0:73 8:76|0:77 6:76 10:74|0:71 8:67"),mel("0:81 6:84 12:81|0:80 6:84 12:80|0:79 6:83 12:79|0:76 8:73|0:74 6:77 12:81|0:79 6:77 12:74|0:76 8:72|0:79")],
   toca(s,t,c,m){if([0,6,8,14].includes(s))tone(c[0]-(s===6||s===8?5:0),t,.34,.36,"sine",music),tone(c[0]-(s===6||s===8?5:0),t,.2,.1,"triangle",music);if([0,3,6,10,13].includes(s))c.slice(1).forEach((n,k)=>tone(n,t+k*.012,.34,.1,"triangle",music));chim(t,s%4===0?.035:.018,.03);if(m)tone(m,t,.75,.25,"sine",music),tone(m,t,.35,.07,"triangle",music)}},
  caixinha:{n:"Caixinha de música",bpm:78,forma:[0,1,2],
   ch:[ac("53 65 69 72|48 64 67 72|50 65 69 74|46 65 70 74|53 65 69 72|48 64 67 72|46 65 70 74|48 64 67 72"),ac("46 65 70 74|48 64 67 72|45 64 69 72|50 65 69 74|43 62 67 70|48 64 67 72|53 65 69 72|53 65 69 72")],
   mel:[mel("0:81 8:84|0:79 8:76|0:77 8:81|0:74 8:77|0:84 8:81|0:79 8:72|0:74 8:82|0:79"),mel("0:82 8:86|0:84 8:79|0:81 8:84|0:81 8:77|0:79 8:82|0:79 8:76|0:77|8:81")],
   toca(s,t,c,m,dt){if(s===0){pad(c[0],t,dt*16,.2);c.slice(1).forEach(n=>pad(n-12,t,dt*16,.05,"triangle"))}if(s%2===0){const n=c[[1,2,3,2,1,3,2,3][s/2]]+12;tone(n,t,.55,.11,"sine",music);tone(n+12,t,.2,.025,"sine",music)}if(m)tone(m+12,t,1.3,.15,"sine",music),tone(m+24,t,.4,.03,"sine",music)}},
  luar:{n:"Luar na chácara",bpm:76,forma:[1,2,1],
   ch:[ac("50 66 69 73|47 66 69 74|52 64 67 71|45 64 67 73|54 64 69 73|47 66 69 74|52 64 67 71|45 64 67 73"),ac("43 66 71 74|45 64 67 73|54 64 69 73|47 66 69 74|52 64 67 71|45 64 67 73|50 66 69 73|50 66 69 74")],
   mel:[mel("0:78 6:81|0:78 8:74|0:76 6:79|0:76 8:73|0:81 6:78|0:74 8:78|0:79 6:76 12:71|0:73"),mel("0:83 6:78|0:81 8:76|0:81 6:85|0:83 8:78|0:79 6:83|0:81 8:79|0:78 8:81|0:74")],
   toca(s,t,c,m){if(s===0||s===10)bumbo(t,.45);if(s%8===4)hit(t,.09,.07,1500,"bandpass",music);if(s%2===0)chim(t,s%4===2?.035:.02);if(s===0||s===8)tone(c[0]-12,t,.5,.42,"sine",music),tone(c[0],t,.3,.1,"triangle",music);if(s===0||s===6)c.slice(1).forEach((n,k)=>tone(n,t+k*.01,s?.5:.7,.09,"triangle",music));if(m)tone(m,t,.85,.24,"sine",music),tone(m,t,.4,.08,"triangle",music)}}};
 const LISTAS={sala:["disco","marcha","praia"],mural:["bossa","caixinha","luar"]},vez={sala:Math.floor(Math.random()*3),mural:Math.floor(Math.random()*3)};
 const atual=()=>LISTAS[song]&&TRILHA[LISTAS[song][vez[song]]];
 function proxima(){if(!LISTAS[song])return null;vez[song]=(vez[song]+1)%LISTAS[song].length;step=0;return atual().n}
 function schedLista(){const S=atual(),dt=60/S.bpm/4;if(nextT<ctx.currentTime-.3)nextT=ctx.currentTime+.05;
  while(nextT<ctx.currentTime+.25){const s=step%16,c=Math.floor(step/16),p=S.forma[Math.floor(c/8)];
   if(p==null){proxima();nextT+=.5;return}
   const k=Math.max(0,p-1),b=c%8;S.toca(s,nextT+(s%2?dt*.06:0),S.ch[k][b],p?S.mel[k][b][s]:0,dt);step++;nextT+=dt}}
 function sched(){if(!ctx)return;if(LISTAS[song])return schedLista();const S=SONGS[song];if(!S||!ctx)return;const dt=60/S.bpm/4;if(nextT<ctx.currentTime-.3)nextT=ctx.currentTime+.05;
  while(nextT<ctx.currentTime+.25){const s=step%16,b=Math.floor(step/16)%4,t=nextT+(s%2?dt*.08:0),c=S.ch[b];
   if(s===0||s===8)tone(S.bass[b]+(s===8?7:0),t,.32,.75,"sine",music);if(s===8)tone(40,t,.22,.6,"sine",music,28);if(s===14)tone(S.bass[b],t,.12,.4,"sine",music);
   if(S.stab[s])c.forEach((n,k)=>tone(n+12,t+k*.007,.13,.1,"sawtooth",music));
   if(S.pand)hit(t,s%4===0?.05:.03,s%4===3?.16:.08,s%4===0?5000:8000,"highpass",music);
   if(S.sur){if(s===4||s===12)tone(38,t,.3,.8,"sine",music,30);if(s===0||s===8)tone(45,t,.12,.35,"sine",music,40);if([0,2,4,5,7,9,11,12,14].includes(s))hit(t,.035,.12,3200,"bandpass",music);hit(t,.025,s%4===3?.09:.045,8000,"highpass",music)}
   if(S.arp&&S.arp[s]!=null)tone(c[S.arp[s]]+12,t,.16,.2,"triangle",music);
   if(S.tick&&s%4===0)tone(s%8?88:93,t,.04,.12,"square",music);
   if(S.mel&&Math.floor(step/64)%2===0){const n=S.mel[step%64];if(n)tone(n,t,.26,.24,"triangle",music)}
   step++;nextT+=dt}}
 function play(n){if(song!==n){step=0;nextT=0;if(LISTAS[n])vez[n]=(vez[n]+1)%LISTAS[n].length}song=n;clearInterval(timer);timer=null;if(!n||!ctx)return;if(!nextT)nextT=ctx.currentTime+.06;timer=setInterval(sched,70)}
 const FX={
  toque:t=>tone(84+Math.random()*4,t,.07,.3),
  bolha:t=>tone(70+Math.random()*12,t,.08,.4,"sine",sfx,88),
  entrou:t=>{tone(72,t,.12,.4);tone(79,t+.09,.2,.4)},
  certo:t=>[72,76,79,84].forEach((n,k)=>tone(n,t+k*.07,.22,.4)),
  errado:t=>{tone(55,t,.2,.35,"sawtooth",sfx,50);tone(50,t+.18,.32,.35,"sawtooth",sfx,43)},
  revela:t=>{hit(t,.35,.25,2500);[67,74,79].forEach(n=>tone(n,t,.5,.25))},
  tic:t=>tone(91,t,.05,.35,"square"),
  rolha:t=>{tone(50,t,.12,.9,"sine",sfx,80);hit(t+.03,.6,.3,3000)},
  intro:t=>[60,67,72,76].forEach((n,k)=>tone(n,t+k*.1,.3,.35,"sawtooth")),
  // Assobio subindo, estouro grave e estalos espalhados
  fogos:t=>{const s=.35+Math.random()*.35,g=.6+Math.random()*.4;tone(66+Math.random()*8,t,s,.12,"sine",sfx,94+Math.random()*8);hit(t+s,1.1,.75*g,520,"lowpass");tone(38,t+s,.5,.9*g,"sine",sfx,24);for(let i=0;i<9;i++)hit(t+s+.12+Math.random()*.8,.05,.16*g,3500+Math.random()*3500)},
  carimbo:t=>{tone(45,t,.16,.9,"sine",sfx,30);hit(t,.09,.4,900,"lowpass");hit(t+.01,.05,.12,3000)},
  tac:t=>{tone(76,t,.05,.22,"triangle");hit(t,.03,.06,6000)},
  bip:t=>{tone(81,t,.22,.5,"square");tone(69,t,.25,.5)},
  tim:t=>{[96,103,108].forEach((n,k)=>tone(n,t+k*.012,.9-.2*k,.3-.07*k,"sine"))},
  gole:t=>[0,1,2].forEach(k=>tone(52+k*3,t+k*.13,.1,.5,"sine",sfx,60+k*3)),
  brilho:t=>[84,88,91,96,100,103].forEach((n,k)=>tone(n,t+k*.05,.3,.2,"sine")),
   tambor:t=>{for(let i=0;i<26;i++){const k=t+i*.062;tone(43,k,.09,.12+i*.018,"sine",sfx,36);hit(k,.05,.05+i*.009,1400,"bandpass")}},
  prato:t=>{hit(t,1.1,.45,5200);tone(36,t,.3,.8,"sine",sfx,24)},
  giro:t=>tone(86,t,.035,.25,"square"),
  bonus:t=>[79,83,86,91].forEach((n,k)=>tone(n,t+k*.05,.14,.35)),
  vitoria:t=>[60,64,67,72,67,72,76,79].forEach((n,k)=>{tone(n,t+k*.13,.35,.4,"sawtooth");tone(n+12,t+k*.13,.35,.2)})};
 function fx(n){if(ctx&&ctx.state==="running"&&vol.on)FX[n](ctx.currentTime+.005)}
 // O iPhone só libera o som quando o dedo sai da tela, então não basta ouvir o começo do toque
 const once=()=>init();["pointerdown","pointerup","touchend","click","keydown"].forEach(e=>addEventListener(e,once,{passive:true}));
 document.addEventListener("visibilitychange",()=>{if(ctx){document.hidden?ctx.suspend():ctx.resume()}});
 // Baixa a música enquanto o narrador fala
 function duck(on){if(ctx)music.gain.setTargetAtTime(vol.music?(on?.1:.32):0,ctx.currentTime,.15)}
 return{init,fx,play,duck,proxima,get lista(){return!!LISTAS[song]},get on(){return vol.on},get music(){return vol.music},
  toggle(){vol.on=!vol.on;por("vf-som",vol.on?"1":"0");if(ctx)master.gain.value=vol.on?.8:0;return vol.on},
  toggleMusic(){vol.music=!vol.music;por("vf-musica",vol.music?"1":"0");if(ctx)music.gain.value=vol.music?.32:0;return vol.music},
  _trilha:TRILHA,_probe(){return{state:ctx&&ctx.state,song,step,faixa:LISTAS[song]&&LISTAS[song][vez[song]]}}}})();
