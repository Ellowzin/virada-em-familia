// Conexão entre os aparelhos: servidores públicos e gratuitos de mensagens (MQTT), usados ao mesmo tempo.
// Se um cair, os outros seguram o jogo. Tudo vai criptografado com uma chave tirada do código da sala.
const BROKERS=(()=>{const b=new URLSearchParams(location.search).get("broker");return b?b.split(","):
 ["wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt","wss://public:public@public.cloud.shiftr.io:443/mqtt"]})();
class Net{
 constructor(code,role,pid,onmsg,onstatus){this.role=role;this.pid=pid;this.onmsg=onmsg;this.onstatus=onstatus||(()=>{});this.seen=new Set();this.clients=[];this.up=0;this.ready=this.init(code)}
 async init(code){const enc=new TextEncoder();const base=await crypto.subtle.importKey("raw",enc.encode(code),"PBKDF2",false,["deriveBits"]);
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:enc.encode("virada-em-familia/2"),iterations:300000},base,512));
  if(this.closed)return;
  this.key=await crypto.subtle.importKey("raw",bits.slice(0,32),"AES-GCM",false,["encrypt","decrypt"]);
  this.topic="vf1/"+[...bits.slice(32,48)].map(b=>b.toString(16).padStart(2,"0")).join("");
  const subs=this.role==="host"?["/h"]:["/a","/p/"+this.pid];
  this.clients=BROKERS.map(end=>{const[,p,u,s,r]=/^(wss?:\/\/)(?:(\w+):(\w+)@)?(.*)$/.exec(end),c=mqtt.connect(p+r,{username:u,password:s,clientId:"vf"+crypto.getRandomValues(new Uint32Array(2)).join("").slice(0,18),reconnectPeriod:2500,connectTimeout:8000,keepalive:12,clean:true,queueQoSZero:false});
   let falhas=0;c.on("connect",()=>{falhas=0;c.options.reconnectPeriod=2500;c.subscribe(subs.map(s=>this.topic+s),{qos:0},()=>{this.status();this.onopen&&this.onopen()})});
   // Servidor que não responde é tentado com menos pressa enquanto outro segura o jogo
   c.on("close",()=>{this.status();c.options.reconnectPeriod=++falhas>3&&this.up?15000:2500});c.on("error",()=>{});c.on("message",(t,p)=>this.recv(p));return c})}
 status(){const n=this.clients.filter(c=>c.connected).length;if(n!==this.up){this.up=n;this.onstatus(n)}}
 async recv(p){try{const d=await crypto.subtle.decrypt({name:"AES-GCM",iv:p.slice(0,12)},this.key,p.slice(12));const m=JSON.parse(new TextDecoder().decode(d));
  if(this.seen.has(m._))return;this.seen.add(m._);if(this.seen.size>800)this.seen=new Set([...this.seen].slice(-300));this.onmsg(m)}catch(e){}}
 async send(kind,obj,pid){await this.ready;if(!this.key||this.closed)return;const iv=crypto.getRandomValues(new Uint8Array(12));
  const body=new TextEncoder().encode(JSON.stringify({...obj,_:Array.from(crypto.getRandomValues(new Uint32Array(2)),x=>x.toString(36)).join("")}));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},this.key,body));const out=new Uint8Array(12+ct.length);out.set(iv);out.set(ct,12);
  const t=this.topic+(kind==="p"?"/p/"+pid:"/"+kind);this.clients.forEach(c=>{if(c.connected)c.publish(t,out,{qos:0})})}
 wake(){this.clients.forEach(c=>{if(!c.connected&&!c.reconnecting)try{c.reconnect()}catch(e){}})}
 // Troca de antena no 4G deixa conexões mortas que parecem abertas: derruba e conecta de novo
 refaz(){this.clients.forEach(c=>{try{if(c.connected)c.stream.destroy();else if(!c.reconnecting)c.reconnect()}catch(e){}})}
 close(){this.closed=true;this.clients.forEach(c=>c.end(true))}
}
