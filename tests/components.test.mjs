import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../skills/love/assets/components/love-components.js',import.meta.url),'utf8');
const {elapsed,reveal}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('elapsed with timezone',()=>assert.deepEqual(elapsed('2026-01-01T00:00:00Z',Date.parse('2026-01-02T02:03:04Z')),{days:1,hours:2,minutes:3,seconds:4}));
test('future start clamps at zero',()=>assert.equal(elapsed('2027-01-01T00:00:00Z',0).days,0));
test('invalid and ambiguous timestamp rejected',()=>{assert.throws(()=>elapsed('2026-01-01'));assert.throws(()=>elapsed('nonsense'));});
test('reveal syncs visible state and aria; cleanup detaches',()=>{
 const panel={hidden:true};let listener;const attrs={};const button={setAttribute:(k,v)=>attrs[k]=v,addEventListener:(_,f)=>listener=f,removeEventListener:(_,f)=>{assert.equal(f,listener);listener=null;}};
 const cleanup=reveal(button,panel);assert.equal(attrs['aria-expanded'],'false');listener();assert.equal(panel.hidden,false);assert.equal(attrs['aria-expanded'],'true');cleanup();assert.equal(listener,null);
});

const motionSource=await readFile(new URL('../skills/love/assets/animations/motion.js',import.meta.url),'utf8');
const {drawScene}=await import('data:text/javascript;base64,'+Buffer.from(motionSource).toString('base64'));
function mockScene(reduced=false,withCanvas=true){
 let frames=new Map(),next=0,mediaListeners=new Map(),docListeners=new Map(),winListeners=new Map(),clock=0;
 const media={matches:reduced,addEventListener:(e,f)=>mediaListeners.set(e,f),removeEventListener:e=>mediaListeners.delete(e)};
 globalThis.matchMedia=()=>media;
 Object.defineProperty(globalThis,'devicePixelRatio',{value:2,configurable:true});
 globalThis.requestAnimationFrame=f=>{frames.set(++next,f);return next;};
 globalThis.cancelAnimationFrame=i=>frames.delete(i);
 globalThis.document={hidden:false,addEventListener:(e,f)=>docListeners.set(e,f),removeEventListener:e=>docListeners.delete(e)};
 globalThis.window={addEventListener:(e,f)=>winListeners.set(e,f),removeEventListener:e=>winListeners.delete(e)};
 const context={setTransform(){},clearRect(){}};
 const canvas={width:0,height:0,hidden:false,getContext:()=>withCanvas?context:null,getBoundingClientRect:()=>({width:200,height:100})};
 const tick=(ms=17)=>{clock+=ms;const pending=[...frames.values()];frames.clear();for(const f of pending)f(clock);};
 return {canvas,tick,frames,media,mediaListeners,docListeners,winListeners};
}
test('scheduler pauses and on-demand redraw is a single frame',()=>{
 const m=mockScene(),times=[];const stop=drawScene(m.canvas,(_,w,h,t)=>times.push(t));m.tick();m.tick();assert.equal(times.length,2);assert.equal(times[1],17);stop.pause();assert.equal(stop.paused,true);m.tick();assert.equal(m.frames.size,0);const n=times.length;m.tick();assert.equal(times.length,n);stop.render();m.tick();assert.equal(times.length,n+1);assert.equal(m.frames.size,0);stop.resume();assert.equal(stop.paused,false);m.tick();m.tick();assert.equal(times.at(-1),34);stop();assert.equal(m.frames.size,0);
});
test('quality cap changes resolution and frame scheduling',()=>{
 const m=mockScene(),times=[];const stop=drawScene(m.canvas,(_,w,h,t)=>times.push(t),{maxDpr:1,maxFps:30});m.tick();m.tick(16);assert.equal(times.length,1);m.tick(18);assert.equal(times.length,2);assert.equal(m.canvas.width,200);stop.setQuality({maxDpr:1.5,maxFps:60});m.tick();assert.equal(m.canvas.width,300);stop();
});
test('reduced motion renders only on demand and reacts to preference',()=>{
 const m=mockScene(true),times=[];const stop=drawScene(m.canvas,(_,w,h,t)=>times.push(t));m.tick();assert.deepEqual(times,[0]);assert.equal(m.frames.size,0);m.media.matches=false;m.mediaListeners.get('change')();m.tick();assert.equal(m.frames.size,1);m.media.matches=true;m.mediaListeners.get('change')();m.tick();assert.equal(m.frames.size,0);stop();assert.equal(m.mediaListeners.size,0);
});
test('visibility stops scheduler and disposer detaches listeners',()=>{
 const m=mockScene(),stop=drawScene(m.canvas,()=>{});m.tick();document.hidden=true;m.docListeners.get('visibilitychange')();assert.equal(m.frames.size,0);document.hidden=false;m.docListeners.get('visibilitychange')();m.tick();assert.equal(m.frames.size,1);stop();assert.equal(m.frames.size,0);assert.equal(m.winListeners.size,0);assert.equal(m.docListeners.size,0);
});
test('missing Canvas is an inert fallback with same control API',()=>{
 const m=mockScene(false,false);const stop=drawScene(m.canvas,()=>{throw Error('unexpected draw')});assert.equal(m.canvas.hidden,true);stop.pause();stop.resume();stop.setQuality({maxDpr:1});stop.render();stop();assert.equal(m.frames.size,0);
});
