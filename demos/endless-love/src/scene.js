// Original braided lemniscate: separate 3D ribbon edges, sorted surface facets,
// moving particles and text, projected onto Canvas2D without external assets.
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rand=i=>((Math.sin(i*127.1+311.7)*43758.5453)%1+1)%1;
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const rgba=(c,a)=>'rgba('+c.join(',')+','+clamp(a,0,1)+')';
export function ribbonPoint(t,strand,edge=0){
 const x=1.76*Math.sin(t),y=.70*Math.sin(2*t),z=.51*Math.cos(t)+.16*Math.sin(3*t);
 const dx=1.76*Math.cos(t),dy=1.40*Math.cos(2*t),len=Math.hypot(dx,dy)||1;
 const nx=-dy/len,ny=dx/len,tw=2*t+.55,side=strand===0?1:-1;
 // Each full ribbon twists around the centerline; crossing branches have different Z.
 const off=side*.126*Math.cos(tw),dz=side*.126*Math.sin(tw);
 const width=.065+.035*(.5+.5*Math.sin(t*3+strand));
 const cross=tw+.42;
 return {x:x+nx*(off+edge*width*Math.cos(cross)),y:y+ny*(off+edge*width*Math.cos(cross)),z:z+dz+edge*width*Math.sin(cross)};
}
export function project(q,yaw,pitch,scale,cx,cy){
 const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const x=q.x*c+q.z*s,z=-q.x*s+q.z*c,y=q.y*cp-z*sp,d=q.y*sp+z*cp,p=6.2/Math.max(1.7,6.2-d);
 return {x:cx+x*scale*p,y:cy+y*scale*p,z:d,p};
}
export function formationAt(time,state){
 if(state.static||state.reduce)return 1;
 const u=clamp((time-state.start)/3400,0,1);return u*u*(3-2*u);
}
export function revealAlpha(t,f){
 const u=((t%TAU)+TAU)%TAU/TAU,d=Math.min(u,1-u)*2;
 return f>=1?1:clamp((f-d)*9,0,1);
}
export function makeMesh(n){
 return Array.from({length:2*n},(_,i)=>{
  const strand=Math.floor(i/n),t=i%n/n*TAU,next=(i%n+1)/n*TAU;
  return {strand,t,vertices:[ribbonPoint(t,strand,-1),ribbonPoint(next,strand,-1),ribbonPoint(next,strand,1),ribbonPoint(t,strand,1)],axis:[ribbonPoint(t,strand),ribbonPoint(next,strand)]};
 });
}
function line(ctx,a,b,width,style){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineWidth=width;ctx.strokeStyle=style;ctx.stroke();}
function dot(ctx,p,r,color,alpha){ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.2,r),0,TAU);ctx.fillStyle=rgba(color,alpha);ctx.fill();}
export function makeRenderer(config,state){
 const full=makeMesh(180),light=makeMesh(88),dust=Array.from({length:66},(_,i)=>({x:rand(i+15),y:rand(i+90),r:.3+rand(i+240)*.85,a:.08+rand(i+380)*.27}));
 function update(c){config=c;}
 function draw(ctx,w,h,time){
  const begin=performance.now(),low=state.effective==='low',still=state.static||state.reduce,t=time/1000;state.elapsed=time;
  const f=formationAt(time,state);state.formation=f;
  const yaw=state.yaw+(still?0:.23*Math.sin(t*.35)),pitch=state.pitch+(still?-.04:-.04+.10*Math.sin(t*.25));
  const mobile=w<700,scale=Math.min(w*(mobile?.215:.225),h*(mobile?.39:.40))*state.zoom,cx=w*.5,cy=h*.48;
  const colors=[rgb(config.palette.primary),rgb(config.palette.accent)],white=rgb(config.palette.text);
  const proj=q=>project(q,yaw,pitch,scale,cx,cy);
  const haze=ctx.createRadialGradient(cx,cy,0,cx,cy,scale*2.2);
  haze.addColorStop(0,rgba(colors[1],.085));haze.addColorStop(.5,rgba(colors[0],.025));haze.addColorStop(1,rgba(colors[0],0));ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
  for(const s of dust)dot(ctx,{x:s.x*w,y:s.y*h},s.r,white,s.a);
  const mesh=low?light:full;
  const facets=mesh.map(m=>{const v=m.vertices.map(proj),axis=m.axis.map(proj);return {...m,v,axis,depth:v.reduce((a,p)=>a+p.z,0)/4,a:revealAlpha(m.t,f)};}).filter(m=>m.a>.001).sort((a,b)=>a.depth-b.depth);
  ctx.lineCap='round';ctx.lineJoin='round';
  // Soft halos are deliberately bounded to preserve the dark negative space inside both loops.
  for(const m of facets){const col=colors[m.strand],pw=(low?5:9)*m.axis[0].p;line(ctx,...m.axis,pw,rgba(col,.055*m.a));}
  // Painter sorting gives independent surfaces a clear over/under crossing.
  for(const m of facets){
   const [a,b,c,d]=m.v,col=colors[m.strand],depth=clamp((m.depth+1.1)/2.2,0,1),lightness=.46+.30*depth+.11*Math.sin(m.t*3+m.strand);
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();
   ctx.fillStyle=rgba(col,lightness*m.a);ctx.fill();
   line(ctx,a,b,Math.max(.55,m.axis[0].p*.95),rgba(col,.82*m.a));
   line(ctx,d,c,Math.max(.45,m.axis[0].p*.7),rgba(white,(.24+.32*depth)*m.a));
   line(ctx,...m.axis,Math.max(.5,m.axis[0].p*.75),rgba(white,.29*m.a));
  }
  // Two circulating streams with depth-dependent sparkle; no continuous filters.
  const total=low?72:184,particles=[];
  for(let i=0;i<total;i++){
   const strand=i%2,u=(i/total*TAU+(still?0:t*(strand===0?.24:-.19))+rand(i)*.23+TAU*100)%TAU,alpha=revealAlpha(u,f);
   if(alpha<.01)continue;const q=ribbonPoint(u,strand,(rand(i+400)-.5)*3.2);
   const p=proj(q);particles.push({p,strand,alpha,r:(.45+rand(i+300)*1.28)*p.p*(mobile?.85:1)});
  }
  particles.sort((a,b)=>a.p.z-b.p.z);
  for(const s of particles){dot(ctx,s.p,s.r*2.5,colors[s.strand],.085*s.alpha);dot(ctx,s.p,s.r,white,.72*s.alpha);}
  // Phrases travel along the outer lobes; full text is also available in semantic HTML.
  const rows=config.phrases,labels=mobile?2:3;
  let rendered=0;
  for(let i=0;i<labels;i++){
   const u=[.72,4.15,2.16][i]+(still?0:.19*Math.sin(t*.31+i)),a=revealAlpha(u,f);
   if(a<.16)continue;
   const p=proj(ribbonPoint(u,i%2));const size=clamp(scale*.052,10,17),offset=i===1?1:-1;
   const text=rows[i%rows.length][1],short=Array.from(text).length>28?Array.from(text).slice(0,27).join('')+'…':text;
   const labelX=clamp(p.x,Math.min(w*.25,120),w-Math.min(w*.25,120)),labelY=clamp(p.y+offset*(size*2.25),size+12,h-size-18);
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=size+'px Georgia, serif';ctx.fillStyle=rgba(white,.9*a);ctx.fillText(short,labelX,labelY,Math.min(w*.43,scale*1.3));rendered++;
  }
  state.metrics.frames++;state.metrics.drawMs+=performance.now()-begin;state.metrics.wordCount=rendered;
  if(state.metrics.frames%4===0||still)ctx.canvas.dataset.metrics=JSON.stringify({frames:state.metrics.frames,drawMs:state.metrics.drawMs,facets:facets.length,totalFacets:mesh.length,particles:particles.length,labels:rendered,formation:f,yaw:state.yaw,pitch:state.pitch,zoom:state.zoom,mode:state.effective});
 }
 return {draw,update};
}
