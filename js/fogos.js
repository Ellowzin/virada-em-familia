// Fogos de artifício ao fundo. Leve o bastante para navegador de TV.
const Fogos=(()=>{const c=document.getElementById("fogos"),x=c.getContext("2d");let ps=[],W,H,rate=0,last=0,acc=0,run=false;
 const calm=matchMedia("(prefers-reduced-motion:reduce)").matches,cor=["#ffc93c","#ff6b6b","#5cc8ff","#3ddc97","#ffffff","#ff9ff3"];
 const size=()=>{W=c.width=Math.min(innerWidth,1280);H=c.height=Math.round(innerHeight*W/innerWidth)};size();addEventListener("resize",size);
 function boom(px=Math.random(),py=.1+Math.random()*.4,n=46){if(calm||ps.length>420)return;const k=cor[Math.random()*cor.length|0],k2=cor[Math.random()*cor.length|0],s=W/900*(1.4+Math.random()*1.6);
  for(let i=0;i<n;i++){const a=i/n*6.283,v=s*(i%2?1:.55);ps.push({x:px*W,y:py*H,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c:i%2?k:k2})}go()}
 function confete(n=170){if(calm)return;for(let i=0;i<n;i++)ps.push({x:Math.random()*W,y:-Math.random()*H*.5,vx:(Math.random()-.5)*2,vy:1.5+Math.random()*2.5,l:2.6+Math.random(),c:cor[i%6],q:W/150*(.5+Math.random()*.7),g:Math.random()*6});go()}
 function go(){if(!run){run=true;last=performance.now();requestAnimationFrame(fr)}}
 function fr(t){const d=Math.min(3,(t-last)/16.7);last=t;if(rate){acc+=d*rate/60;if(acc>1){acc=0;boom()}}
  x.clearRect(0,0,W,H);ps=ps.filter(p=>(p.l-=.014*d)>0);for(const p of ps){if(p.q){p.x+=(p.vx+Math.sin(p.g))*d;p.y+=p.vy*d;p.g+=.08*d;x.globalAlpha=Math.min(1,p.l);x.fillStyle=p.c;x.fillRect(p.x,p.y,p.q,p.q*Math.abs(Math.cos(p.g))+1);continue}p.x+=p.vx*d;p.y+=p.vy*d;p.vy+=.018*d;p.vx*=.985;p.vy*=.985;x.globalAlpha=p.l;x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,W/700*(1+p.l),0,7);x.fill()}
  x.globalAlpha=1;if(ps.length||rate)requestAnimationFrame(fr);else run=false}
 return{boom,confete,rate(r){rate=calm?0:r;if(rate)go()}}})();
