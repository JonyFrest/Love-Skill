// Original three-dimensional rose geometry, projected and depth-sorted on Canvas 2D.
// No downloaded media or external dependencies.
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function color(a,b,t,alpha=1){return 'rgba('+a.map((v,i)=>Math.round(mix(v,b[i],t))).join(',')+','+alpha+')';}
function petalPoint(p,u,v){
  // Radial surface, cupped cross-section, raised and curled rim.
  const r=p.start+(p.end-p.start)*u;
  const w=p.width*Math.pow(Math.sin(Math.PI*u),.64)*(1+.18*u);
  const turn=p.angle+.27*Math.sin(u*Math.PI/2);
  const side=v*w;
  const z=p.height+(.20+(.08*p.layer))*Math.sin(Math.PI*u)-.13*u+.19*Math.pow(u,5)+.16*v*v*Math.sin(Math.PI*u);
  return [Math.cos(turn)*r-Math.sin(turn)*side,Math.sin(turn)*r+Math.cos(turn)*side,z];
}
export function createGeometry(){
  const random=rng(2841),petals=[],words=[],stars=[];
  const rings=[{n:4,start:.035,end:.42,width:.16,height:.38},{n:6,start:.09,end:.67,width:.23,height:.26},{n:8,start:.19,end:.92,width:.32,height:.10},{n:9,start:.29,end:1.18,width:.40,height:-.09}];
  rings.forEach((r,l)=>{
    for(let i=0;i<r.n;i++){
      const p={...r,layer:l,angle:i*TAU/r.n+l*.44, end:r.end*(.92+random()*.14),width:r.width*(.9+random()*.18),phase:random()};
      p.outline=[];
      for(let j=0;j<=16;j++)p.outline.push(petalPoint(p,j/16,-1));
      for(let j=16;j>=0;j--)p.outline.push(petalPoint(p,j/16,1));
      p.ribs=[-.65,0,.65].map(v=>Array.from({length:15},(_,j)=>petalPoint(p,(j+1)/16,v)));
      p.center=petalPoint(p,.55,0);
      petals.push(p);
      for(let j=0;j<(l===0?1:l===1?2:3);j++){
        const u=.44+j*.17, v=(j%2?-.33:.20)+(random()-.5)*.22;
        words.push({pos:petalPoint(p,u,v), tangent:petalPoint(p,u+.045,v), layer:l, index:words.length, size:9+l*1.5+random()*1.6, phase:random()});
      }
    }
  });
  for(let i=0;i<350;i++){
    const theta=random()*TAU,z=(random()-.5)*2.1,r=.25+random()*1.55;
    stars.push({pos:[Math.cos(theta)*r,Math.sin(theta)*r,z-.45],size:.45+random()*1.35,phase:random()*TAU});
  }
  return {petals,words,stars};
}
export function project(point, camera, w,h,bloom=1){
  const [x0,y0,z0]=point;
  const scaleBloom=.40+.60*bloom;
  let x=x0*scaleBloom, y=y0*scaleBloom, z=z0*(.66+.34*bloom)+(1-bloom)*(.28-Math.hypot(x,y)*.30);
  const c=Math.cos(camera.yaw),s=Math.sin(camera.yaw);
  const xx=x*c+z*s,zz=-x*s+z*c; x=xx;z=zz;
  const cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch);
  const yy=y*cp-z*sp; z=y*sp+z*cp; y=yy;
  const distance=4.9/camera.zoom, focal=Math.min(w,h)*1.78;
  const k=focal/Math.max(1,distance-z);
  return {x:w*.50+x*k,y:h*.49-y*k,z,k};
}
export function makeRenderer(getConfig,getState) {
  const geometry=createGeometry();
  let cachedPalette=null,colors=null;
  return function render(ctx,w,h,t){
    if(w<2||h<2)return;
    const cfg=getConfig(),st=getState();
    if(cachedPalette!==cfg.palette){cachedPalette=cfg.palette;colors={rose:rgb(cfg.palette.rose),light:rgb(cfg.palette.light),deep:rgb(cfg.palette.deep),bg:rgb(cfg.palette.background)};}
    const low=st.effective==="low",still=st.effective==="static";
    const delta=st.lastTime===null?0:Math.max(0,Math.min(100,t-st.lastTime));st.lastTime=t;
    if(!st.paused&&!still&&st.autoOrbit)st.targetYaw=.12+.40*Math.sin(t*.00025*cfg.motion.speed);
    const eased=st.paused||still?1:clamp(delta/110,.12,.6);
    st.yaw=mix(st.yaw,st.targetYaw,eased);st.pitch=mix(st.pitch,st.targetPitch,eased);st.zoom=mix(st.zoom,st.targetZoom,eased);
    if(st.bloomStarted!==null){
      const progress=still?1:clamp((t-st.bloomStarted)/cfg.motion.bloomDuration,0,1);
      st.bloom=mix(.38,1,smooth(progress));
      if(progress>=1){st.bloomStarted=null;st.bloom=1;st.onBloomEnd?.();}
    }
    if(still){st.bloom=1;}
    const camera={yaw:st.yaw,pitch:st.pitch,zoom:st.zoom};
    const P=point=>project(point,camera,w,h,st.bloom);
    const center=P([0,0,.2]);
    const radius=Math.min(w,h)*.48;
    const gr=ctx.createRadialGradient(center.x,center.y,0,center.x,center.y,radius);
    gr.addColorStop(0,color(colors.deep,colors.rose,.17,.24));gr.addColorStop(.46,color(colors.deep,colors.rose,.2,.10));gr.addColorStop(1,color(colors.bg,colors.bg,0,0));
    ctx.fillStyle=gr;ctx.fillRect(0,0,w,h);
    // Background particles in true XYZ space.
    const max=Math.min(cfg.motion.particles,low?65:still?85:350);
    for(let i=0;i<max;i++){
      const a=geometry.stars[i],f=still?0:Math.sin(t*.00035+a.phase)*.07;
      const pt=P([a.pos[0]+f,a.pos[1]+f*.7,a.pos[2]]);
      const alpha=.12+.48*(.5+.5*Math.sin((still?0:t*.001)+a.phase));
      ctx.fillStyle=color(colors.rose,colors.light,.55,alpha);
      const size=a.size*clamp(pt.k/(Math.min(w,h)*.38),.7,1.4);
      ctx.beginPath();ctx.arc(pt.x,pt.y,size,0,TAU);ctx.fill();
      if(!low&&i%9===0){ctx.fillStyle=color(colors.rose,colors.light,.3,alpha*.12);ctx.beginPath();ctx.arc(pt.x,pt.y,size*3.2,0,TAU);ctx.fill();}
    }
    // Petals: filled translucent surfaces with rim and fine veins, farthest first.
    const layers=geometry.petals.map(p=>({p,z:P(p.center).z})).sort((a,b)=>a.z-b.z);
    for(const {p,z} of layers){
      const pts=p.outline.map(P), tint=clamp(.25+z*.55+(3-p.layer)*.09,.08,.9);
      ctx.beginPath();pts.forEach((a,i)=>i?ctx.lineTo(a.x,a.y):ctx.moveTo(a.x,a.y));ctx.closePath();
      const pg=ctx.createLinearGradient(pts[0].x,pts[0].y,pts[16].x,pts[16].y);pg.addColorStop(0,color(colors.deep,colors.rose,.10,.28));pg.addColorStop(.58,color(colors.deep,colors.rose,tint,.24+.16*tint));pg.addColorStop(1,color(colors.rose,colors.light,.32,.13));ctx.fillStyle=pg;ctx.fill();
      ctx.strokeStyle=color(colors.deep,colors.rose,tint,.68);ctx.lineWidth=low?.55:.8;ctx.stroke();
      for(const rib of low?[p.ribs[1]]:p.ribs){
        ctx.beginPath();rib.forEach((a,i)=>{const b=P(a);i?ctx.lineTo(b.x,b.y):ctx.moveTo(b.x,b.y);});
        ctx.strokeStyle=color(colors.deep,colors.light,.28,.17);ctx.lineWidth=.65;ctx.stroke();
      }
    }
    const lines=geometry.words.filter((v,i)=>!low||i%2===0).map(word=>({word,a:P(word.pos),b:P(word.tangent)})).sort((a,b)=>a.a.z-b.a.z);
    const fontScale=clamp(Math.min(w,h)/510,.62,1.28);
    ctx.textAlign="center";ctx.textBaseline="middle";
    for(const {word,a,b} of lines){
      const size=word.size*fontScale*(.52+.48*st.bloom)*clamp(a.k/(Math.min(w,h)*.38),.73,1.35);
      let angle=Math.atan2(b.y-a.y,b.x-a.x);if(angle>Math.PI/2)angle-=Math.PI;if(angle< -Math.PI/2)angle+=Math.PI;
      const alpha=clamp(.65+a.z*.24+(3-word.layer)*.02,.42,.99);
      const frase=cfg.phrases[(word.index+Math.floor(word.phase*cfg.phrases.length))%cfg.phrases.length];
      ctx.save();ctx.translate(a.x,a.y);ctx.rotate(angle);
      ctx.font=(word.layer%2?"italic ":"")+size.toFixed(1)+"px Georgia, serif";
      ctx.fillStyle=color(colors.rose,colors.light,clamp(.42+a.z*.6,.22,.95),alpha);
      if(!low&&word.index%5===0){ctx.shadowColor=color(colors.rose,colors.light,.4,.5);ctx.shadowBlur=5;}
      ctx.fillText(frase,0,0,Math.max(32,Math.min(w,h)*.21));
      ctx.restore();
    }
    const core=P([0,0,.55]);
    ctx.fillStyle=color(colors.light,colors.rose,.2,.8);ctx.beginPath();ctx.arc(core.x,core.y,1.8,0,TAU);ctx.fill();
    const glow=ctx.createRadialGradient(core.x,core.y,0,core.x,core.y,Math.max(12,Math.min(w,h)*.045));glow.addColorStop(0,color(colors.light,colors.rose,.25,.35));glow.addColorStop(1,color(colors.rose,colors.rose,0,0));ctx.fillStyle=glow;ctx.fillRect(core.x-45,core.y-45,90,90);
    st.frames++;
  };
}
