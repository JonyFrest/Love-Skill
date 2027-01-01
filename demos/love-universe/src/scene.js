// Love Universe: real XYZ stars, a sparse constellation graph, and an independent spiral galaxy.
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rn=i=>((Math.sin(i*127.1+311.7)*43758.5453)%1+1)%1;
function heart(t){return [Math.sin(t)**3,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16-.14];}
export function createConstellation(){
 const stars=[],links=[],ring=42;
 for(let i=0;i<ring;i++){
  const t=i/ring*TAU,[x,y]=heart(t),z=.31*Math.sin(t*2)+.32*Math.cos(t*3)+(rn(i+31)-.5)*.21;
  stars.push({id:i,x,y,z,r:1.5+rn(i+50)*2.0,phase:rn(i+80)*TAU,scatter:[(rn(i+100)-.5)*3.9,(rn(i+200)-.5)*3.1,(rn(i+300)-.5)*3.0],anchor:true});
  links.push([i,(i+1)%ring]);
 }
 for(let i=0;i<32;i++){
  const id=ring+i,t=(i+.4)/32*TAU,[x,y]=heart(t),scale=.22+rn(id+1)*.62;
  stars.push({id,x:x*scale,y:y*scale,z:(rn(id+77)-.5)*1.95,r:.65+rn(id+12)*1.8,phase:rn(id+9)*TAU,scatter:[(rn(id+100)-.5)*3.8,(rn(id+200)-.5)*3,(rn(id+300)-.5)*3.5],anchor:false});
  if(i%3===0){links.push([id,Math.round(t/TAU*ring)%ring]);if(i>2)links.push([id,id-3]);}
 }
 return {stars,links};
}
export function createGalaxy(){
 return Array.from({length:280},(_,i)=>{
  const arm=i%3,dist=.17+Math.sqrt(rn(i+700))*2.42,angle=arm*TAU/3+dist*1.78+(rn(i+800)-.5)*.85;
  // Tilted disk with genuine depth. Star positions never form the heart itself.
  const x=Math.cos(angle)*dist,y=Math.sin(angle)*dist*.50+(rn(i+900)-.5)*.20,z=Math.sin(angle)*dist*.79+(rn(i+1000)-.5)*.3;
  return {x,y,z,r:.30+rn(i+1100)*1.15,phase:rn(i+1200)*TAU};
 });
}
export function formationAt(time,state){
 if(state.static||state.reduce)return state.target;
 const u=clamp((time-state.start)/3600,0,1),e=u*u*(3-2*u);
 return state.transitionFrom+(state.target-state.transitionFrom)*e;
}
export function starPose(star,f){
 return {x:star.scatter[0]+(star.x-star.scatter[0])*f,y:star.scatter[1]+(star.y-star.scatter[1])*f,z:star.scatter[2]+(star.z-star.scatter[2])*f};
}
export function project(x,y,z,yaw,pitch,scale,cx,cy){
 const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),xx=x*c+z*s,zz=-x*s+z*c,yy=y*cp-zz*sp,depth=y*sp+zz*cp,p=5.6/Math.max(1.6,5.6-depth);
 return {x:cx+xx*scale*p,y:cy+yy*scale*p,z:depth,p};
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const rgba=(c,a)=>'rgba('+c.join(',')+','+clamp(a,0,1)+')';
function point(ctx,p,r,color,alpha){
 ctx.fillStyle=rgba(color,alpha);ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.2,r),0,TAU);ctx.fill();
}
export function makeRenderer(config,state){
 const {stars,links}=createConstellation(),galaxy=createGalaxy();
 const background=Array.from({length:64},(_,i)=>({x:rn(i+2000),y:rn(i+2100),r:.35+rn(i+2200)*.65,alpha:.13+rn(i+2300)*.36}));
 function update(c){config=c;}
 function draw(ctx,w,h,time){
  const begin=performance.now();state.elapsed=time;const still=state.static||state.reduce,low=state.effective==="low",t=time/1000;
  const f=formationAt(time,state);state.formation=f;
  const yaw=state.yaw+(still?0:Math.sin(t*.22)*.24),pitch=state.pitch+(still?0:.06*Math.sin(t*.19));
  const mobile=w<800,scale=Math.min(w*(mobile?.33:.27),h*(mobile?.33:.31))*state.zoom,cx=w*(mobile?.5:.665),cy=h*(mobile?.46:.45);
  const primary=rgb(config.palette.primary),accent=rgb(config.palette.accent),white=rgb(config.palette.text);
  // Subtle nebulosity and a starfield extending beyond the constellation.
  const haze=ctx.createRadialGradient(cx,cy,0,cx,cy,scale*1.8);haze.addColorStop(0,rgba(primary,.1));haze.addColorStop(.55,rgba(primary,.035));haze.addColorStop(1,rgba(primary,0));ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
  for(const s of background)point(ctx,{x:s.x*w,y:s.y*h},s.r,white,s.alpha);
  const dust=low?galaxy.slice(0,90):galaxy;
  for(const s of dust){
   const p=project(s.x,s.y,s.z,yaw,pitch+.18,scale,cx,cy),depth=clamp((p.z+2.4)/4.8,0,1),tw=still?.7:.64+.36*Math.sin(s.phase+t*.7);
   point(ctx,p,s.r*p.p*(low?.8:1),primary,(.12+.34*depth)*tw);
  }
  const pts=stars.map(s=>{const q=starPose(s,f),p=project(q.x,q.y,q.z,yaw,pitch,scale,cx,cy);return {...p,s};});
  // Sparse luminous links show an actual constellation, not a filled heart or text figure.
  ctx.lineWidth=low?.68:.9;
  for(const [a,b] of links){const p=pts[a],q=pts[b];if(f<.10)continue;ctx.strokeStyle=rgba(a<42&&b<42?primary:accent,(a<42&&b<42?.48:.19)*f**2.7);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
  pts.sort((a,b)=>a.z-b.z);
  let shown=0;
  for(const p of pts){
   const s=p.s;if(low&&!s.anchor&&s.id%2===0)continue;
   shown++;const depth=clamp((p.z+1.1)/2.2,0,1),tw=still?.83:.74+.26*Math.sin(s.phase+t*(.85+s.r*.19));
   const r=s.r*p.p*(.76+.30*depth),color=s.anchor?(s.id%7===0?accent:primary):white,alpha=(s.anchor?.72:.30)+.25*depth;
   // inexpensive layered halos instead of continuous per-star shadow filters.
   if(s.anchor||!low){point(ctx,p,r*3.6,color,.05*tw);point(ctx,p,r*2.0,color,.14*tw);}
   point(ctx,p,r,color,alpha*tw);point(ctx,p,Math.max(.5,r*.43),white,.85*tw);
   if(s.anchor&&s.id%7===0){ctx.lineWidth=.65;ctx.strokeStyle=rgba(color,.52*tw);ctx.beginPath();ctx.moveTo(p.x-r*3,p.y);ctx.lineTo(p.x+r*3,p.y);ctx.moveTo(p.x,p.y-r*3);ctx.lineTo(p.x,p.y+r*3);ctx.stroke();}
  }
  state.metrics.frames++;state.metrics.drawMs+=performance.now()-begin;state.metrics.wordCount=shown;
  if(state.metrics.frames%4===0||still)ctx.canvas.dataset.metrics=JSON.stringify({frames:state.metrics.frames,drawMs:state.metrics.drawMs,constellation:shown,totalConstellation:stars.length,galaxy:dust.length,background:background.length,links:links.length,formation:f,yaw:state.yaw,pitch:state.pitch,zoom:state.zoom,mode:state.effective});
 }
 return {draw,update};
}
