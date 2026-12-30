// Fogos de artifício ao fundo, riscados como em gravura: sobem, abrem em traços e caem. Leve o bastante para navegador de TV.
const Fogos=(()=>{const c=document.getElementById("fogos"),x=c.getContext("2d");let ps=[],W,H,rate=0,last=0,acc=0,run=false;
 const calm=matchMedia("(prefers-reduced-motion:reduce)").matches,cor=["#f9b826","#ef6048","#62aee0","#58b878","#fff1d3","#e58aa9"];
 const size=()=>{W=c.width=Math.min(innerWidth,1280);H=c.height=Math.round(innerHeight*W/innerWidth)};size();addEventListener("resize",size);
 const sorte=()=>cor[Math.random()*cor.length|0];
 // O foguete sobe deixando rastro e só então estoura
 function boom(px=Math.random(),py=.08+Math.random()*.36){if(calm||ps.length>420)return;const X=px*W,Y=py*H,d=H*.62-Y;ps.push({t:"sobe",x:X+(Math.random()-.5)*W*.05,y:Y+d,X,Y,d,l:1,c:"#fff1d3",e:Math.random()*8|0});go()}
 function estoura(X,Y){const k=sorte(),k2=sorte(),n=18+(Math.random()*8|0),s=W/900*(3.4+Math.random()*2.6),g=Math.random();
  for(let i=0;i<n;i++){const a=(i+g)/n*6.2832,v=s*(.92+Math.random()*.16);ps.push({t:"risco",x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c:k,w:2.6})}
  for(let i=0;i<n/2;i++){const a=(i+g)/n*12.566,v=s*.5;ps.push({t:"risco",x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.85,c:k2,w:3.4})}}
 function confete(n=170){if(calm)return;for(let i=0;i<n;i++)ps.push({t:"papel",x:Math.random()*W,y:-Math.random()*H*.5,vx:(Math.random()-.5)*2,vy:1.5+Math.random()*2.5,l:2.6+Math.random(),c:cor[i%6],q:W/130*(.5+Math.random()*.8),g:Math.random()*6,r:Math.random()*3});go()}
 function go(){if(!run){run=true;last=performance.now();requestAnimationFrame(fr)}}
 function fr(t){const d=Math.min(3,(t-last)/16.7);last=t;if(rate){acc+=d*rate/60;if(acc>1){acc=0;boom()}}
  x.clearRect(0,0,W,H);x.lineCap="round";const novos=[];
  ps=ps.filter(p=>{
   if(p.t==="sobe"){p.l-=.026*d;const k=1-Math.max(0,p.l),z=1-(1-k)*(1-k),y=p.Y+p.d*(1-z),X=p.x+(p.X-p.x)*z;x.globalAlpha=.75;x.strokeStyle=p.c;x.lineWidth=W/480;x.beginPath();x.moveTo(X,y);x.lineTo(X-(p.X-p.x)*.05,y+H*.05*(1-k)+3);x.stroke();if(p.l<=0){novos.push([p.X,p.Y]);return false}return true}
   if(p.t==="risco"){p.l-=.0135*d;if(p.l<=0)return false;p.x+=p.vx*d;p.y+=p.vy*d;p.vy+=.028*d;const f=Math.pow(.968,d);p.vx*=f;p.vy*=f;const c=3+9*p.l;x.globalAlpha=Math.min(1,p.l*1.6);x.strokeStyle=p.c;x.lineWidth=W/1000*p.w;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.vx*c,p.y-p.vy*c);x.stroke();return true}
   p.l-=.014*d;if(p.l<=0||p.y>H)return false;p.x+=(p.vx+Math.sin(p.g))*d;p.y+=p.vy*d;p.g+=.08*d;x.globalAlpha=Math.min(1,p.l);x.fillStyle=p.c;x.save();x.translate(p.x,p.y);x.rotate(p.r+p.g*.3);x.fillRect(-p.q/2,0,p.q,p.q*1.5*Math.abs(Math.cos(p.g))+1);x.restore();return true});
  novos.forEach(n=>estoura(...n));x.globalAlpha=1;if(ps.length||rate)requestAnimationFrame(fr);else run=false}
 return{boom,confete,rate(r){rate=calm?0:r;if(rate)go()}}})();
