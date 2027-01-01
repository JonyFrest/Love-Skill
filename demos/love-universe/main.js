import {drawScene} from "./assets/motion.js";
import {reveal} from "./assets/love-components.js";
import {makeRenderer} from "./src/scene.js";
import {normalizeConfig} from "./src/config.js";
const $=id=>document.getElementById(id);
const defaults=normalizeConfig(JSON.parse($("heart-config").textContent));let config=normalizeConfig(defaults);
const media=matchMedia("(prefers-reduced-motion: reduce)"), state={yaw:0,pitch:0,zoom:1,start:0,elapsed:0,static:false,target:1,transitionFrom:0,formation:0,reduce:media.matches,effective:"high",metrics:{frames:0,drawMs:0,wordCount:0}};
const renderer=makeRenderer(config,state),stage=$("stage"),canvas=$("heart"),pause=$("pause");
const loop=drawScene(canvas,renderer.draw,{maxDpr:1.6,maxFps:60});

const quality=$("quality");let userPaused=false, adaptiveLow=false, audioURL=null;
const player=$("player");
function stopAudio(){player.pause();player.removeAttribute("src");player.load();player.hidden=true;if(audioURL){URL.revokeObjectURL(audioURL);audioURL=null;}}
function currentQuality(){
 const q=quality.value;state.static=q==="static";state.effective=q==="low"||state.static||(q==="auto"&&(adaptiveLow||innerWidth<700||(navigator.hardwareConcurrency||8)<=4))?"low":"high";
 loop.setQuality(state.effective==="low"?{maxDpr:1,maxFps:30}:{maxDpr:1.6,maxFps:60});
 syncPause();
}
function syncPause(){
 if(userPaused||state.static||state.reduce)loop.pause();else loop.resume();
 pause.setAttribute("aria-pressed",String(userPaused||state.static||state.reduce));pause.textContent=userPaused||state.static||state.reduce?"Продолжить":"Пауза";
 $("motionLabel").textContent=state.reduce||state.static?"Без автоматического движения":"Вращайте созвездие";
}
quality.addEventListener("change",currentQuality);window.addEventListener("resize",currentQuality);
media.addEventListener("change",()=>{state.reduce=media.matches;syncPause();});
pause.onclick=()=>{if(state.reduce){$("motionLabel").textContent="Ограничение движения включено в системе";return;}if(state.static){quality.value="auto";userPaused=false;currentQuality();return;}userPaused=!userPaused;syncPause();};
$("replay").onclick=()=>{state.start=state.elapsed;state.target=1;state.transitionFrom=0;$("scatter").textContent="Рассеять";$("scatter").setAttribute("aria-pressed","false");state.yaw=state.pitch=0;state.zoom=1;userPaused=false;if(state.static)quality.value="auto";currentQuality();};
$("scatter").onclick=()=>{state.target=state.target===1?0:1;state.transitionFrom=loop.paused?state.target:state.formation;state.start=state.elapsed;$("scatter").textContent=state.target===0?"Собрать":"Рассеять";$("scatter").setAttribute("aria-pressed",String(state.target===0));loop.render();};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function changeZoom(factor){state.zoom=clamp(state.zoom*factor,.7,1.40);loop.render();}
$("in").onclick=()=>changeZoom(1.1);$("out").onclick=()=>changeZoom(1/1.1);
const pointers=new Map();
stage.addEventListener("pointerdown",e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});stage.setPointerCapture(e.pointerId);});
stage.addEventListener("pointermove",e=>{
 const prev=pointers.get(e.pointerId);if(!prev)return;
 if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];const before=Math.hypot(prev.x-other.x,prev.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(before>5)changeZoom(after/before);}
 else{const dx=e.clientX-prev.x,dy=e.clientY-prev.y;state.yaw+=dx*.007;state.pitch=clamp(state.pitch+dy*.005,-.7,.7);}
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});loop.render();
});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])stage.addEventListener(ev,e=>pointers.delete(e.pointerId));
stage.addEventListener("wheel",e=>{e.preventDefault();changeZoom(Math.exp(-e.deltaY*.001));},{passive:false});
stage.addEventListener("keydown",e=>{const actions={ArrowLeft:()=>state.yaw-=.12,ArrowRight:()=>state.yaw+=.12,ArrowUp:()=>state.pitch=clamp(state.pitch-.10,-.7,.7),ArrowDown:()=>state.pitch=clamp(state.pitch+.10,-.7,.7),"+":()=>changeZoom(1.1),"=":()=>changeZoom(1.1),"-":()=>changeZoom(1/1.1)," ":()=>pause.click()};if(actions[e.key]){e.preventDefault();actions[e.key]();loop.render();}});
function renderContent(){
 for(const [k,v] of Object.entries(config.palette))document.documentElement.style.setProperty("--"+(k==="background"?"bg":k),v);
 const primary=config.phrases.find(p=>p[0]===config.primary)||config.phrases[0];$("phrase").textContent=primary[1];$("phrase").lang=primary[0];
 $("recipient").textContent=config.recipient;$("recipient").hidden=!config.recipient;
 $("letterText").textContent=config.letter;$("sender").textContent=config.sender;$("letterToggle").hidden=!config.letter;
 if(!config.letter){$("letterPanel").hidden=true;$("letterToggle").setAttribute("aria-expanded","false");}
 $("translationList").replaceChildren(...config.phrases.map(([tag,value])=>{const li=document.createElement("li");li.lang=tag;li.dir="auto";li.textContent=value;return li;}));
 $("subline").textContent="Среди всех звёзд я выбираю тебя.";
 $("fallback").textContent=primary[1];$("fallback").hidden=!canvas.hidden;renderer.update(config);loop.render();
}
reveal($("letterToggle"),$("letterPanel"));
const editor=$("editor"),phraseInput=$("phrases"),language=$("language"),music=$("music"),auth=$("authorized"),file=$("audioFile");
function parsePhrases(){return phraseInput.value.split(/\r?\n/).filter(x=>x.trim()).map(line=>{const i=line.indexOf("|");return i<0?[line,""]:[line.slice(0,i).trim(),line.slice(i+1).trim()];});}
function languageOptions(rows,selected){language.replaceChildren(...rows.map(([tag])=>{const o=document.createElement("option");o.value=tag;o.textContent=tag.toUpperCase();return o;}));language.value=rows.some(([tag])=>tag===selected)?selected:rows[0]?.[0]||"";}
function syncAudio(){const custom=music.value==="user-audio";$("localAudio").hidden=!custom;file.disabled=!auth.checked||!custom;}
function fillEditor(c){phraseInput.value=c.phrases.map(p=>p.join(" | ")).join("\n");languageOptions(c.phrases,c.primary);$("to").value=c.recipient;$("from").value=c.sender;$("letter").value=c.letter;for(const [k,v] of Object.entries(c.palette))$(k).value=v;music.value=c.music;auth.checked=!!audioURL;file.value="";syncAudio();$("error").textContent="";}
$("settings").onclick=()=>{fillEditor(config);editor.showModal();};
$("close").onclick=()=>editor.close();editor.addEventListener("cancel",()=>{$("error").textContent="";});
phraseInput.addEventListener("input",()=>languageOptions(parsePhrases(),language.value));music.addEventListener("change",syncAudio);auth.addEventListener("change",syncAudio);
$("reset").onclick=()=>fillEditor(defaults);
function readEditor(){return normalizeConfig({phrases:parsePhrases(),primary:language.value,recipient:$("to").value,sender:$("from").value,palette:Object.fromEntries(Object.keys(defaults.palette).map(k=>[k,$(k).value])),letter:$("letter").value,music:music.value});}
$("configForm").addEventListener("submit",e=>{
 e.preventDefault();try{
  const next=readEditor(),selected=file.files[0];
  if(next.music==="user-audio"){
   if(!auth.checked||(!selected&&!audioURL))throw Error("Подтвердите права и выберите локальный аудиофайл");
   if(selected){if(selected.type&&!selected.type.startsWith("audio/"))throw Error("Выберите аудиофайл");stopAudio();audioURL=URL.createObjectURL(selected);player.src=audioURL;player.hidden=false;}
  }else stopAudio();
  config=next;renderContent();editor.close();
 }catch(err){$("error").textContent=err.message;}
});
$("export").onclick=()=>{try{const c=readEditor();const link=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(c,null,2)],{type:"application/json"}));link.href=url;link.download="universe-config.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(err){$("error").textContent=err.message;}};
let prevFrames=0,prevTime=performance.now(),slow=0;
setInterval(()=>{const now=performance.now(),fps=(state.metrics.frames-prevFrames)*1000/(now-prevTime);prevFrames=state.metrics.frames;prevTime=now;if(quality.value==="auto"&&state.effective==="high"&&!loop.paused&&!document.hidden){slow=fps<26?slow+1:0;if(slow>=2){adaptiveLow=true;currentQuality();}}},1800);
window.addEventListener("pagehide",()=>{stopAudio();loop();},{once:true});
currentQuality();renderContent();
