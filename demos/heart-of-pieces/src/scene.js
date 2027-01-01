// Deterministic faceted sculpture: irregular clipped Voronoi cells extruded into real XYZ meshes.
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rn=i=>((Math.sin(i*127.1+311.7)*43758.5453)%1+1)%1;
const outline=Array.from({length:97},(_,i)=>{const t=i/96*TAU;return [Math.sin(t)**3,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16]});
const ymid=(Math.min(...outline.map(v=>v[1]))+Math.max(...outline.map(v=>v[1])))/2;
const border=outline.slice(0,-1).map(([x,y])=>[x,y-ymid]);
function inside(x,y){let c=false;for(let i=0,j=border.length-1;i<border.length;j=i++){const a=border[i],b=border[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function clip(poly,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
 const f=p=>(p[0]-mx)*dx+(p[1]-my)*dy;const out=[];
 for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],fp=f(p),fq=f(q);
  if(fp<=0)out.push(p);if((fp<0&&fq>0)||(fp>0&&fq<0)){const t=fp/(fp-fq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
 }return out;
}
function clean(poly){return poly.filter((p,i)=>Math.hypot(p[0]-poly[(i+poly.length-1)%poly.length][0],p[1]-poly[(i+poly.length-1)%poly.length][1])>1e-5);}
// Remove near-collinear border samples: curved outline stays, narrow redundant faces disappear.
function simplify(poly){
 let changed=true;
 while(changed&&poly.length>4){
  changed=false;
  for(let i=0;i<poly.length;i++){
   const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length];
   const dx=c[0]-a[0],dy=c[1]-a[1],length=Math.hypot(dx,dy)||1;
   if(Math.abs(dx*(a[1]-b[1])-dy*(a[0]-b[0]))/length<.0055){
    poly=poly.filter((_,j)=>j!==i);changed=true;break;
   }
  }
 }
 return poly;
}
function seedPoints(step,offset){
 const pts=[];let k=offset;
 for(let y=-.90;y<.96;y+=step)for(let x=-.96;x<1;x+=step){
  const xx=x+(rn(++k)-.5)*step*.68,yy=y+(rn(++k)-.5)*step*.68;
  if(inside(xx,yy))pts.push([xx,yy]);
 }
 return pts;
}
export function createFragments(){
 const pieces=[];let id=0;
 for(const layer of [-1,0,1]){
  const seeds=seedPoints(layer===0?.40:.34,layer===1?33:layer===0?212:402);
  for(const a of seeds){
   let poly=border;for(const b of seeds){if(b!==a&&poly.length)poly=clip(poly,a,b);}poly=simplify(clean(poly));if(poly.length<3)continue;
   // A gap between every cell; all shapes maintain their distinct sizes.
   const center=poly.reduce((s,p)=>[s[0]+p[0]/poly.length,s[1]+p[1]/poly.length],[0,0]);
   const k=++id,s=layer===0?.92:1;
   const x=center[0]*s,y=center[1]*s, dome=Math.sqrt(Math.max(.04,1-(x/1.05)**2-(y/1.05)**2));
   const taper=Math.max(.18,Math.pow(Math.max(0,1-(y/.95)**2),.72));
   const z=layer===0?(rn(k)-.5)*.1:layer*(.17+.54*dome)*taper;
   const thick=(.10+.14*dome+rn(k+70)*.065)*(.44+.56*taper);
   const v=poly.map(p=>[(p[0]-center[0])*s*.88,(p[1]-center[1])*s*.88]);
   const vertices=[...v.map(p=>[...p,-thick]),...v.map(p=>[...p,thick]),[0,0,thick+.055+rn(k+6)*.08],[0,0,-thick-.04]];
   const faces=[],n=v.length;
   for(let i=0;i<n;i++){const j=(i+1)%n;
    faces.push({ids:[i+n,j+n,2*n],kind:'front'});faces.push({ids:[j,i,2*n+1],kind:'back'});
    faces.push({ids:[i,j,j+n,i+n],kind:'edge'});
   }
   pieces.push({id:k,x,y,z,layer,vertices,faces,delay:rn(k+18)*.62,shade:rn(k+40),scatter:[(rn(k+100)-.5)*3.5,(rn(k+200)-.5)*3.0,(rn(k+300)-.5)*3],rotation:(rn(k+400)-.5)*4});
  }
 }
 return pieces;
}
export function assemblyPose(piece,progress){
 const t=clamp((progress-piece.delay*.72)/(1-piece.delay*.72),0,1), e=1-(1-t)**3;
 return {x:piece.x+piece.scatter[0]*(1-e),y:piece.y+piece.scatter[1]*(1-e),z:piece.z+piece.scatter[2]*(1-e),rotation:e===1?0:piece.rotation*(1-e),e};
}
export function project(x,y,z,yaw,pitch,scale,cx,cy){
 const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const xx=x*c+z*s,zz=-x*s+z*c,yy=y*cp-zz*sp,d=y*sp+zz*cp,p=5.6/Math.max(1.5,5.6-d);
 return {x:cx+xx*scale*p,y:cy+yy*scale*p,z:d};
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const color=(a,light,alpha=1)=>'rgba('+a.map(v=>Math.round(clamp(v*light,0,255))).join(',')+','+alpha+')';
function normal(a,b,c){
 const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],mag=Math.hypot(...n)||1;return n.map(x=>x/mag);
}
export function makeRenderer(config,state){
 const pieces=createFragments();
 const particles=Array.from({length:125},(_,i)=>({x:(rn(i+700)-.5)*3.9,y:(rn(i+800)-.5)*3.3,z:(rn(i+900)-.5)*2.8,r:.5+rn(i+1000)*1.0,phase:rn(i+1100)*TAU}));
 function update(c){config=c;}
 function draw(ctx,w,h,time){
  const begin=performance.now();state.elapsed=time;const t=Math.max(0,(time-state.start)/1000),still=state.static||state.reduce,progress=still?1:clamp(t/3.8,0,1);
  const yaw=state.yaw+(still?0:Math.sin(t*.29)*.33),pitch=state.pitch+(still?0:Math.sin(t*.23)*.055);
  const scale=Math.min(w*.39,h*.29)*state.zoom,cx=w*.5,cy=h*(w<600?.345:.405),low=state.effective==='low';
  const primary=rgb(config.palette.primary),accent=rgb(config.palette.accent),text=rgb(config.palette.text);
  for(let i=0;i<(low?38:particles.length);i++){
   const p=particles[i],q=project(p.x,p.y+(still?0:Math.sin(t*.34+p.phase)*.045),p.z,yaw,pitch,scale,cx,cy);
   ctx.beginPath();ctx.arc(q.x,q.y,p.r,0,TAU);ctx.fillStyle=color(accent,1,.16+.50*(.5+.5*Math.sin(p.phase+(still?0:t*.8))));ctx.fill();
  }
  const entries=[];let visiblePieces=0;
  for(const piece of pieces){
   if(low&&piece.layer===0&&piece.id%2===0)continue;
   visiblePieces++;
   const pose=assemblyPose(piece,progress),cs=Math.cos(pose.rotation),sn=Math.sin(pose.rotation);
   const verts=piece.vertices.map(([x,y,z])=>[pose.x+x*cs-y*sn,pose.y+x*sn+y*cs,pose.z+z]);
   const projected=verts.map(v=>project(...v,yaw,pitch,scale,cx,cy));
   // Layer independent shade: rose ceramic, gold highlights, dark metallic edges.
   const base=mix(primary,accent,piece.shade>.78?.65:.12+piece.shade*.18);
   for(const face of piece.faces){
    const [a,b,c]=face.ids.map(i=>verts[i]),n=normal(a,b,c);
    const facing=-n[0]*Math.sin(yaw)*Math.cos(pitch)+n[1]*Math.sin(pitch)+n[2]*Math.cos(yaw)*Math.cos(pitch);
    if(facing<=-.025)continue;
    const dots=face.ids.map(i=>projected[i]),depth=dots.reduce((sum,p)=>sum+p.z/dots.length,0);
    const light=clamp(.57+.47*(-n[0]*.35-n[1]*.56+n[2]*.70)+.12*facing,.32,1.25);
    const material=face.kind==='edge'?mix(base,accent,.32):base;
    entries.push({dots,depth,fill:color(material,light),edge:color(mix(accent,text,.12),.9,.14+facing*.20)});
   }
  }
  entries.sort((a,b)=>a.depth-b.depth);
  ctx.lineJoin='round';ctx.lineWidth=low?.45:.6;
  for(const {dots,fill,edge} of entries){ctx.beginPath();ctx.moveTo(dots[0].x,dots[0].y);for(const p of dots.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.stroke();}
  state.metrics.frames++;state.metrics.drawMs+=performance.now()-begin;state.metrics.wordCount=visiblePieces;
  if(state.metrics.frames%4===0||state.static)ctx.canvas.dataset.metrics=JSON.stringify({frames:state.metrics.frames,drawMs:state.metrics.drawMs,fragments:visiblePieces,totalFragments:pieces.length,faces:entries.length,progress,yaw:state.yaw,pitch:state.pitch,zoom:state.zoom,mode:state.effective});
 }
 return {draw,update,get fragments(){return pieces;}};
}
