import { drawScene,revealMotion } from "./assets/motion.js";
import { reveal } from "./assets/love-components.js";
import { makeRenderer } from "./src/scene.js";
import { normalizeConfig } from "./src/config.js";
const $=id=>document.getElementById(id);
const defaults=JSON.parse($("bloom-config").textContent);
let cfg=normalizeConfig(defaults,defaults);
const canvas=$("scene"),stage=$("stage"),motionPref=matchMedia("(prefers-reduced-motion: reduce)");
const state={yaw:.12,pitch:-.15,zoom:1,targetYaw:.12,targetPitch:-.15,targetZoom:1,autoOrbit:true,paused:false,bloom:.82,bloomStarted:null,lastTime:null,effective:"high",frames:0,onBloomEnd:()=>{$("sceneStatus").textContent="Цветок расцвёл";}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const high={maxDpr:1.7,maxFps:60},low={maxDpr:1,maxFps:30},staticQ={maxDpr:1.3,maxFps:30};
const baseRenderer=makeRenderer(()=>cfg,()=>state);
const qa=new URLSearchParams(location.search).has("qa"),samples=[];
let lastFramePerf=0,qualityPerf="",slowFrames=[],priorAutoFrame=0,autoDowngraded=false;
const renderer=(ctx,w,h,t)=>{
 const now=performance.now();baseRenderer(ctx,w,h,t);const dur=performance.now()-now;
 if(quality.value==="auto"&&state.effective==="high"&&!state.paused&&!document.hidden){
  if(priorAutoFrame&&now-priorAutoFrame<250)slowFrames.push(now-priorAutoFrame);
  priorAutoFrame=now;
  if(slowFrames.length>=48){const average=slowFrames.reduce((a,b)=>a+b,0)/slowFrames.length;slowFrames=[];if(average>32){autoDowngraded=true;queueMicrotask(updateQuality);}}
 }else{slowFrames=[];priorAutoFrame=0;}

 if(qa){
  if(qualityPerf!==state.effective){samples.length=0;lastFramePerf=0;qualityPerf=state.effective;delete stage.dataset.fps;delete stage.dataset.drawMs;}
  if(!state.paused&&state.effective!=="static"&&lastFramePerf&&now-lastFramePerf<1000){samples.push([now-lastFramePerf,dur]);if(samples.length>120)samples.shift();}
  lastFramePerf=now;
  const d=stage.dataset;d.frames=String(state.frames);d.quality=state.effective;d.yaw=state.yaw.toFixed(4);d.zoom=state.zoom.toFixed(4);d.bloom=state.bloom.toFixed(4);d.samples=String(samples.length);
  if(samples.length){const sum=samples.reduce((r,x)=>[r[0]+x[0],r[1]+x[1]],[0,0]);d.fps=(1000/(sum[0]/samples.length)).toFixed(1);d.drawMs=(sum[1]/samples.length).toFixed(2);}
 }
};
if(qa&&typeof PerformanceObserver!=="undefined"){
 try{new PerformanceObserver(list=>{for(const e of list.getEntries())stage.dataset.lcpMs=e.startTime.toFixed(1);}).observe({type:"largest-contentful-paint",buffered:true});}catch{}
 try{let cls=0;new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)cls+=e.value;stage.dataset.cls=cls.toFixed(4);}).observe({type:"layout-shift",buffered:true});stage.dataset.cls="0";}catch{}
}

const scheduler=drawScene(canvas,renderer,{...high,paused:false});
const hasCanvas=!canvas.hidden;
if(!hasCanvas){$("fallback").hidden=false;$("sceneStatus").textContent="Текстовый режим";}
const quality=$("quality");
let autoLow=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||innerWidth<480;
function updateQuality(){
  state.effective=motionPref.matches?"static":quality.value==="auto"?((autoLow||autoDowngraded)?"low":"high"):quality.value;
  scheduler.setQuality(state.effective==="low"?low:state.effective==="static"?staticQ:high);
  if(state.effective==="static"||state.paused)scheduler.pause();else scheduler.resume();
  if(state.effective==="static"){state.bloom=1;state.bloomStarted=null;$("sceneStatus").textContent="Статичный режим";}
  else if(hasCanvas)$("sceneStatus").textContent=state.paused?"Пауза":state.effective==="low"?"Лёгкий режим":"Можно вращать";
  scheduler.render();
}
function updatePause(){
  $("pause").textContent=state.paused?"▷":"Ⅱ";$("pause").setAttribute("aria-pressed",String(state.paused));$("pause").setAttribute("aria-label",state.paused?"Продолжить":"Пауза");$("pause").title=state.paused?"Продолжить":"Пауза";
  updateQuality();
}
function togglePause(){state.paused=!state.paused;updatePause();}
function bloom(replay=false){
 if(!hasCanvas){$("fallback").hidden=false;return;}
 if(state.effective==="static"){state.bloom=1;state.bloomStarted=null;$("sceneStatus").textContent="Цветок расцвёл";scheduler.render();return;}
 if(replay){state.targetYaw=.12;state.targetPitch=-.15;state.targetZoom=1;state.yaw=.12;state.pitch=-.15;state.zoom=1;state.autoOrbit=true;}
 state.paused=false;updatePause();state.bloom=.38;state.bloomStarted=state.lastTime??0;$("sceneStatus").textContent="Цветок раскрывается";scheduler.render();
}
function zoom(n){state.targetZoom=clamp(state.targetZoom*n,.65,1.60);scheduler.render();}
function orbit(dx,dy){state.autoOrbit=false;state.targetYaw+=dx;state.targetPitch=clamp(state.targetPitch+dy,-1.12,1.12);scheduler.render();}
$("bloom").addEventListener("click",()=>bloom(false));$("replay").addEventListener("click",()=>bloom(true));$("pause").addEventListener("click",togglePause);$("zoomIn").addEventListener("click",()=>zoom(1.12));$("zoomOut").addEventListener("click",()=>zoom(1/1.12));
quality.addEventListener("change",updateQuality);motionPref.addEventListener("change",updateQuality);
window.addEventListener("resize",()=>{const old=autoLow;autoLow=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||innerWidth<480;if(quality.value==="auto"&&old!==autoLow)updateQuality();scheduler.render();});
const pointers=new Map();let lastDistance=null;
canvas.addEventListener("pointerdown",e=>{if(e.button!==0&&e.pointerType==="mouse")return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);lastDistance=null;state.autoOrbit=false;});
canvas.addEventListener("pointermove",e=>{
 const old=pointers.get(e.pointerId);if(!old)return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(lastDistance&&lastDistance>5)zoom(d/lastDistance);lastDistance=d;}
 else orbit((e.clientX-old.x)*.007,(e.clientY-old.y)*.006);
});
function release(e){pointers.delete(e.pointerId);lastDistance=null;}
for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,release);
canvas.addEventListener("wheel",e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-100,100)*.002));},{passive:false});
stage.addEventListener("keydown",e=>{
 const actions={ArrowLeft:()=>orbit(-.13,0),ArrowRight:()=>orbit(.13,0),ArrowUp:()=>orbit(0,-.11),ArrowDown:()=>orbit(0,.11),"+":()=>zoom(1.12),"=":()=>zoom(1.12),"-":()=>zoom(1/1.12)," ":togglePause};
 if(actions[e.key]){e.preventDefault();actions[e.key]();}
});
const letter=$("letter"),letterToggle=$("letterToggle");reveal(letterToggle,letter);letterToggle.addEventListener("click",()=>{if(!letter.hidden){revealMotion(letter);letter.scrollIntoView({behavior:"instant",block:"start"});}letterToggle.firstChild.textContent=letter.hidden?"Прочитать письмо ":"Свернуть письмо ";});
function text(id,value,optional=false){const el=$(id);el.textContent=value;if(optional)el.hidden=!value;}
function applyConfig(){
 text("recipient",cfg.recipient?"Для "+cfg.recipient:"",true);text("headline",cfg.headline);text("subtitle",cfg.subtitle);text("letterText",cfg.letter);text("sender",cfg.sender?"С теплом, "+cfg.sender:"",true);text("fallbackWords",cfg.phrases.slice(0,4).join(" · "));
 for(const [key,value] of Object.entries(cfg.palette))document.documentElement.style.setProperty("--"+key,value);
 // Ensure text contrast even when the configured background is light.
 const lum=hex=>{const vals=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*vals[0]+.7152*vals[1]+.0722*vals[2];};
 const bright=lum(cfg.palette.background)>.30;
 document.documentElement.style.setProperty("--fg",bright?"#211622":"#f8eeee");document.documentElement.style.setProperty("--muted",bright?"#43313f":"#c7b5c1");document.documentElement.style.setProperty("--line",bright?"#21162255":"rgba(243,210,229,.16)");document.documentElement.style.setProperty("--button-fg",lum(cfg.palette.light)>.30?"#201820":"#fff");
 scheduler.render();
}
const dialog=$("settings"),form=$("settingsForm");
function fill(){
 $("editRecipient").value=cfg.recipient;$("editSender").value=cfg.sender;$("editHeadline").value=cfg.headline;$("editSubtitle").value=cfg.subtitle;$("editLetter").value=cfg.letter;$("editPhrases").value=cfg.phrases.join("\n");
 for(const key of ["background","rose","light","deep"])$("edit"+key[0].toUpperCase()+key.slice(1)).value=cfg.palette[key];
 $("editSpeed").value=String(cfg.motion.speed);$("editParticles").value=cfg.motion.particles;$("configError").hidden=true;
}
function fromForm(){return normalizeConfig({recipient:$("editRecipient").value,sender:$("editSender").value,headline:$("editHeadline").value,subtitle:$("editSubtitle").value,letter:$("editLetter").value,phrases:$("editPhrases").value.split(/\r?\n/).map(v=>v.trim()).filter(Boolean),palette:{background:$("editBackground").value,rose:$("editRose").value,light:$("editLight").value,deep:$("editDeep").value},motion:{speed:Number($("editSpeed").value),particles:Number($("editParticles").value),bloomDuration:cfg.motion.bloomDuration}},defaults);}
function error(e){$("configError").textContent=e.message||String(e);$("configError").hidden=false;}
$("settingsOpen").addEventListener("click",()=>{fill();dialog.showModal();});
$("settingsClose").addEventListener("click",()=>dialog.close());
form.addEventListener("submit",e=>{e.preventDefault();try{cfg=fromForm();applyConfig();dialog.close();}catch(err){error(err);}});
$("resetConfig").addEventListener("click",()=>{cfg=normalizeConfig(defaults,defaults);fill();applyConfig();});
$("exportConfig").addEventListener("click",()=>{try{const data=fromForm(),a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.href=url;a.download="bloom-config.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(err){error(err);}});
$("importConfig").addEventListener("change",async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>30000)throw new Error("JSON должен быть меньше 30 КБ.");cfg=normalizeConfig(JSON.parse(await file.text()),defaults);fill();applyConfig();}catch(err){error(err);}finally{e.target.value="";}});
applyConfig();updateQuality();
if(!hasCanvas){for(const id of ["pause","replay","zoomIn","zoomOut","quality"])$(id).disabled=true;$("sceneStatus").textContent="Текстовый режим";}
