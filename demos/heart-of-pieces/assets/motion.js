// Optional one-shot motion. Content remains visible without JS or animation.
export function revealMotion(element) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !element.animate) return null;
  return element.animate([{opacity:0, transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:420,easing:"ease-out"});
}
// Backward-compatible disposer with explicit lifecycle controls and bounded DPR.
export function drawScene(canvas, draw, options={}) {
  const ctx=canvas.getContext("2d");
  if (!ctx) {
    canvas.hidden=true;
    return Object.assign(()=>{}, {pause(){},resume(){},render(){},setQuality(){},get paused(){return true;}});
  }
  let id=null, active=true, paused=!!options.paused, elapsed=0,last=null;
  let maxDpr=Math.max(.5,Math.min(2,Number(options.maxDpr)||2));
  let maxFps=Math.max(10,Math.min(60,Number(options.maxFps)||60));
  const media=matchMedia("(prefers-reduced-motion: reduce)");
  function cancel(){if(id!==null)cancelAnimationFrame(id);id=null;}
  function schedule(){if(active&&!document.hidden&&id===null)id=requestAnimationFrame(frame);}
  function frame(time) {
    id=null;
    if(!active||document.hidden)return;
    const moving=!paused&&!media.matches;
    if(moving&&last!==null&&time-last<1000/maxFps-1){schedule();return;}
    if(moving&&last!==null)elapsed+=Math.min(100,time-last);
    last=moving?time:null;
    const ratio=Math.min(devicePixelRatio||1,maxDpr), rect=canvas.getBoundingClientRect();
    const w=Math.max(1,Math.round(rect.width*ratio)), h=Math.max(1,Math.round(rect.height*ratio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,rect.width,rect.height);
    draw(ctx,rect.width,rect.height,media.matches?0:elapsed);
    if(moving)schedule();
  }
  function refresh(){cancel();last=null;schedule();}
  function pause(){paused=true;refresh();}
  function resume(){paused=false;refresh();}
  function render(){schedule();}
  function setQuality({maxDpr:d,maxFps:f}={}) {
    if(Number.isFinite(d))maxDpr=Math.max(.5,Math.min(2,d));
    if(Number.isFinite(f))maxFps=Math.max(10,Math.min(60,f));
    refresh();
  }
  media.addEventListener("change",refresh);document.addEventListener("visibilitychange",refresh);
  window.addEventListener("resize",refresh);
  const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(render):null;
  observer?.observe(canvas);refresh();
  function dispose(){active=false;cancel();observer?.disconnect();media.removeEventListener("change",refresh);document.removeEventListener("visibilitychange",refresh);window.removeEventListener("resize",refresh);}
  Object.assign(dispose,{pause,resume,render,setQuality});Object.defineProperty(dispose,"paused",{get:()=>paused});return dispose;
}
