// Parametric point field. A static mesh is reused while a few signals travel along its strands.
(()=>{
 const c=document.querySelector('#field'), ctx=c.getContext('2d');
 if(!ctx)return;
 const layer=document.createElement('canvas'),g=layer.getContext('2d');
 const tau=2*Math.PI,{sin,cos}=Math;
 let frame,active=false,last=-100,w,h,k;
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 function point(t,s,r=1){
  const v=s+3*t+.42*cos(3*t);
  let tube=62+20*cos(3*t+.3);
  let radial=181+16*sin(3*t)+r*tube*cos(v);
  const y=radial*sin(t),z=tube*r*sin(v)+35*sin(2*t+.5),x=radial*cos(t);
  const tilt=.78*y-.62*z,depth=.62*y+.78*z;
  return [x*.91+tilt*.415,tilt*.91-x*.415,depth];
 }
 function glow(a,x,y,r,col){
  let d=a.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,col);d.addColorStop(1,'rgba(70,13,160,0)');a.fillStyle=d;a.fillRect(x-r,y-r,2*r,2*r);
 }
 function paint(){
  let seed=1774;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const rect=c.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const d=Math.min(devicePixelRatio||1,2);
  w=c.width=layer.width=Math.round(rect.width*d);h=c.height=layer.height=Math.round(rect.height*d);
  k=Math.min(w/625,h/535);
  g.setTransform(k,0,0,k,w*.5,h*.51);
  glow(g,0,0,280,'#4020817a');
  g.globalCompositeOperation='lighter';
  for(let i=0;i<1500;i++){
   const t=tau*rnd(),r=215+rnd()*169;
   g.fillStyle='rgba(173,149,255,'+rnd()*.52+')';g.fillRect(cos(t)*r,sin(t)*r*.77,.35+rnd()*1.15,.35+rnd()*1.1);
  }
  for(let j=0;j<4;j++){
   g.beginPath();g.ellipse(0,0,249+j*16,161+j*14,-.5,0,tau);g.setLineDash(j%2?[1.7,6]:[]);g.strokeStyle='#a282fe33';g.lineWidth=.65;g.stroke();
  }
  g.setLineDash([]);
  for(let j=0;j<104;j++){
   const s=j*tau/104;
   const lime=j>=29&&j<=33;
   const col=lime?'186,253,93':j%6?'125,71,255':'189,151,255';
   g.strokeStyle='rgba('+col+','+(lime?.36:.13)+')';
   g.lineWidth=j%9?.45:.9;g.beginPath();
   for(let i=0;i<=520;i++){
    const [x,y]=point(i*tau/520,s);if(i===0||i===520)g.moveTo(x,y);else g.lineTo(x,y);
   }
   g.stroke();
   for(let i=0;i<258;i++){
    const [x,y,z]=point(i*tau/258,s);const b=.46+.44*(z/215);
    const r=(.32+rnd()*.68)*(.9+b*.56);
    g.fillStyle='rgba('+col+','+Math.min(.94,(.15+b*.95)*(.4+rnd()*.66))+')';
    g.fillRect(x-r,y-r,2*r,2*r);
   }
  }
  for(let j=0;j<4400;j++){
   const [x,y,z]=point(tau*rnd(),rnd()*tau,1+.8*rnd()**3);
   let v=.3+rnd()**4*1.7;
   g.fillStyle='rgba(179,126,255,'+.54*rnd()+')';g.fillRect(x,y,v,v);
  }
  for(const [x,y] of [[-224,77],[188,-160],[205,58],[-134,-145],[-140,174],[44,-194]]){
   glow(g,x,y,12,'#ad87ffcc');g.fillStyle='#dfc8ff';g.beginPath();g.arc(x,y,1.9,0,tau);g.fill();
  }
  g.globalCompositeOperation='source-over';
  glow(g,0,0,80,'#201338bb');
  g.lineCap='round';g.lineJoin='round';
  g.strokeStyle='#d6fb68';g.lineWidth=9;g.beginPath();g.moveTo(-32,24);g.lineTo(-3,-33);g.quadraticCurveTo(0,-38,3,-33);g.lineTo(32,24);g.stroke();
  g.strokeStyle='#be94ff';g.beginPath();g.moveTo(-10,4);g.lineTo(10,4);g.stroke();
  draw(0);
 }
 function draw(ms){
   if(!k)return;
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.drawImage(layer,0,0);
   ctx.setTransform(k,0,0,k,w*.5,h*.51);
   for(let i=0;i<14;i++){
    const t=(ms*.00022*(1+(i%3)*.45)+i*1.87)%tau;
    const [x,y]=point(t,2.71*i);
    const l=i%4===0;glow(ctx,x,y,14,l?'#c2ff6388':'#ad72ffbf');
    ctx.fillStyle=l?'#d6fb68':'#eee5ff';ctx.beginPath();ctx.arc(x,y,l?3:2.15,0,tau);ctx.fill();
   }
 }
 function tick(ms){if(ms-last>50){draw(ms);last=ms}frame=requestAnimationFrame(tick)}
 function sync(){cancelAnimationFrame(frame);if(active&&!still.matches&&!document.hidden)frame=requestAnimationFrame(tick)}
 new ResizeObserver(paint).observe(c);
 new IntersectionObserver(entries=>{active=entries[0].isIntersecting;sync()}).observe(c);
 still.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
})();
