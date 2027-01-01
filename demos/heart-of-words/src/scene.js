// Actual 3D typography: heart cross-sections are sampled into independent XYZ text billboards.
// No path, mask, background heart or filled heart polygon is rendered.
const TAU=Math.PI*2;
const outline=Array.from({length:721},(_,i)=>{const t=i/720*TAU;return [Math.sin(t)**3,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16]});
const top=Math.min(...outline.map(p=>p[1])),bottom=Math.max(...outline.map(p=>p[1])),mid=(top+bottom)/2;
export function spansAt(y){
  const yy=y+mid, xs=[];
  for(let i=1;i<outline.length;i++){const [a,b]=[outline[i-1],outline[i]];if((a[1]<=yy&&b[1]>yy)||(b[1]<=yy&&a[1]>yy))xs.push(a[0]+(b[0]-a[0])*(yy-a[1])/(b[1]-a[1]));}
  xs.sort((a,b)=>a-b);const spans=[];for(let i=0;i+1<xs.length;i+=2)spans.push([xs[i],xs[i+1]]);return spans;
}
function random(seed){return ((Math.sin(seed*127.1+311.7)*43758.5453)%1+1)%1;}
export function createHeart(phrases){
  const words=[];let index=0;
  const rows=19, height=bottom-top;
  // Front, interior and rear layers: independent z geometry, all within the same contour.
  for(const layer of [0,-1,1]){
    for(let row=0;row<rows;row++){
      if(layer!==1&&row%2===1)continue;
      const y=(top-mid)+(row+.64)*height/rows;
      for(const [a,b] of spansAt(y)){
        const width=b-a;if(width<.055)continue;
        const count=Math.max(1,Math.round(width/(layer===1?.36:.44)));
        const slot=width/count;
        for(let j=0;j<count;j++){
          const x=a+(j+.5)*slot;
          const dome=Math.sqrt(Math.max(.02,1-(x/1.05)**2-(y/1.22)**2));
          const z=layer===0?(random(index+23)-.5)*.13:layer*(.12+.76*dome);
          const phrase=phrases[index%phrases.length][1], seed=index+1;
          const style=layer===1?random(seed):random(seed+99);
          words.push({id:index++,phrase,x,y:y+(random(seed+17)-.5)*.018,z,layer,width:slot*(layer===1?.94:.85),size:(layer===1?.072:.054)*(style>.76?1.25:.85+style*.35),angle:(random(seed+9)-.5)*.10,delay:random(seed+40)*.65,accent:style>.74});
        }
      }
    }
  }
  // Side shells fill the depth, without adding any face-on text.
  // Each band contains text along Z on the left/right curved boundary.
  for(const side of [-1,1]){
    for(let row=1;row<rows-1;row++){
      const y=(top-mid)+(row+.64)*height/rows;
      const spans=spansAt(y);if(!spans.length)continue;
      const [a,b]=side<0?spans[0]:spans[spans.length-1];
      const edge=side<0?a:b;
      const depth=.82*Math.sqrt(Math.max(.04,1-(y/.96)**2));
      const count=Math.max(1,Math.round(depth*2/.38));
      for(let j=0;j<count;j++){
        const z=-depth+(j+.5)*2*depth/count;
        const x=edge*(.70+.26*Math.sqrt(Math.max(0,1-(z/depth)**2)));
        const seed=index+1;
        words.push({id:index++,phrase:phrases[index%phrases.length][1],x,y:y+(random(seed)-.5)*.024,z,layer:2,side,width:depth*2/count*.94,size:.074*(.8+random(seed+8)*.48),angle:(random(seed+9)-.5)*.075,delay:random(seed+40)*.65,accent:random(seed+4)>.7});
      }
    }
  }
  return words;
}
export function project(x,y,z,yaw,pitch,scale,cx,cy){
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const xx=x*c+z*s,zz=-x*s+z*c,yy=y*cp-zz*sp,depth=y*sp+zz*cp;
  const perspective=5.2/(5.2-depth);
  return {x:cx+xx*scale*perspective,y:cy+yy*scale*perspective,z:depth,p:perspective};
}
function rgba(hex,a){return "rgba("+parseInt(hex.slice(1,3),16)+","+parseInt(hex.slice(3,5),16)+","+parseInt(hex.slice(5,7),16)+","+a+")";}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function makeRenderer(config,state){
  let words=createHeart(config.phrases), cache=new Map(), sprites=new Map();
  const particles=Array.from({length:125},(_,i)=>({x:(random(i+300)-.5)*3.8,y:(random(i+600)-.5)*2.8,z:(random(i+900)-.5)*2.4,r:.35+random(i+1200)*1.05,phase:random(i+1500)*TAU}));
  function update(c){config=c;words=createHeart(c.phrases);cache.clear();sprites.clear();}
  function draw(ctx,w,h,time){
    const begin=performance.now(), t=Math.max(0,(time-state.start)/1000);
    state.elapsed=time;
    const still=state.static||state.reduce, blend=still?1:clamp(t/2.8,0,1);
    const eased=1-(1-blend)**3;
    const yaw=state.yaw+(still?0:Math.sin(t*.30)*.27),pitch=state.pitch+(still?0:Math.sin(t*.22)*.045);
    const scale=Math.min(w*.425,h*.375)*state.zoom, cx=w/2,cy=h*.48;
    const colors=config.palette,low=state.effective==="low";
    // Sparse drifting points in 3D, in front and behind the heart.
    const count=low?42:particles.length;
    for(let i=0;i<count;i++){const p=particles[i],v=project(p.x,p.y+(still?0:Math.sin(t*.32+p.phase)*.035),p.z,yaw,pitch,scale,cx,cy);const a=(.22+.48*(.5+.5*Math.sin(p.phase+(still?0:t*.9))))*(.3+.7*eased);ctx.fillStyle=rgba(colors.accent,a);ctx.beginPath();ctx.arc(v.x,v.y,p.r*(low?.8:1)*v.p,0,TAU);ctx.fill();}
    const entries=[];
    for(const item of words){
      const face=Math.cos(yaw), sideView=Math.abs(Math.sin(yaw));
      const visibleSide=Math.sign(-Math.sin(yaw))||1;
      const sideWeight=clamp((sideView-.18)/.64,0,1);
      const faceWeight=1-sideWeight*.83;
      if(item.layer===2&&sideWeight<.08)continue;
      if(item.layer===2&&item.side!==visibleSide)continue;
      if(low&&item.layer===0&&item.id%3!==0)continue;
      if(low&&item.layer===2&&sideWeight<.35&&item.id%2!==0)continue;
      const brightness=item.layer===2?sideWeight:item.layer===0?.32+sideWeight*.2:(item.layer===Math.sign(face)?1:.28)*faceWeight;
      if(brightness<.08)continue;
      const e=still?1:clamp((eased-item.delay*.72)/(.50-item.delay*.22),0,1);if(e<=0)continue;
      const spread=1+(1-e)*.46;
      const pos=project(item.x*spread,item.y*spread+(1-e)*.11,item.z*spread,yaw,pitch,scale,cx,cy);
      const edge=project(item.x+item.width/2,item.y,item.z,yaw,pitch,scale,cx,cy);
      const edge2=project(item.x-item.width/2,item.y,item.z,yaw,pitch,scale,cx,cy);
      // Screen-facing billboards keep a readable width at edge-on angles.
      const billboardWidth=item.width*scale*pos.p;
      entries.push({item,pos,e,brightness,maxWidth:Math.max(billboardWidth*.86,Math.hypot(edge.x-edge2.x,edge.y-edge2.y))});
    }
    entries.sort((a,b)=>a.pos.z-b.pos.z);
    ctx.textAlign="center";ctx.textBaseline="middle";
    for(const {item,pos,e,maxWidth,brightness} of entries){
      const front=item.layer!==0, depth=clamp((pos.z+1.0)/2,0,1);
      const alpha=e*brightness*(front?.74+.26*depth:.42+.24*depth);
      const desired=Math.max(4,item.size*scale*pos.p);
      const family=front&&item.accent?'Georgia, serif':'system-ui, sans-serif',weight=front&&item.accent?500:400;
      const key=weight+"|"+family+"|"+item.phrase;
      let unit=cache.get(key);if(!unit){ctx.font=weight+" 100px "+family;unit=ctx.measureText(item.phrase).width/100;cache.set(key,unit);}
      const font=Math.max(3.5,Math.min(desired,maxWidth/Math.max(.1,unit)));
      const color=front?(item.accent?colors.text:colors.primary):colors.accent;
      const glow=!low&&front&&item.accent;
      const spriteBase=Math.max(8,Math.round(font*1.6/2)*2);
      const spriteKey=key+"|"+color+"|"+glow+"|"+spriteBase;
      let sprite=sprites.get(spriteKey);
      if(!sprite&&typeof document!=="undefined"){
        const c=document.createElement("canvas"),pad=glow?8:3,base=spriteBase;
        c.width=Math.ceil(unit*base)+pad*2;c.height=base*1.5+pad*2;
        const g=c.getContext("2d");g.font=weight+" "+base+"px "+family;
        g.textAlign="center";g.textBaseline="middle";g.fillStyle=color;
        if(glow){g.shadowColor=colors.primary;g.shadowBlur=6;}
        g.fillText(item.phrase,c.width/2,c.height/2);
        sprite={canvas:c,base};if(sprites.size>1000)sprites.clear();sprites.set(spriteKey,sprite);
      }
      ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(item.angle+pitch*.10);
      if(sprite){
        ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="medium";const ratio=font/sprite.base;
        ctx.drawImage(sprite.canvas,-sprite.canvas.width*ratio/2,-sprite.canvas.height*ratio/2,sprite.canvas.width*ratio,sprite.canvas.height*ratio);
      }else{
        ctx.font=weight+" "+font+"px "+family;ctx.fillStyle=rgba(color,alpha);ctx.fillText(item.phrase,0,0);
      }
      ctx.restore();
    }
    state.metrics.frames++;state.metrics.drawMs+=performance.now()-begin;
    state.metrics.wordCount=entries.length;
    if(state.metrics.frames%4===0||state.static)ctx.canvas.dataset.metrics=JSON.stringify({frames:state.metrics.frames,drawMs:state.metrics.drawMs,wordCount:entries.length,totalWords:words.length,mode:state.effective,yaw:state.yaw,pitch:state.pitch,zoom:state.zoom});
  }
  return {draw,update,get words(){return words;}};
}
