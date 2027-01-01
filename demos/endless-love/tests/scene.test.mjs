import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ribbonPoint,project,formationAt,revealAlpha,makeMesh,makeRenderer} from '../src/scene.js';
import {normalizeConfig} from '../src/config.js';
const cfg=JSON.parse(fs.readFileSync(new URL('../content/config.json',import.meta.url)));
test('two closed distinct spatial ribbons, wide lobes and deep crossing',()=>{
 for(let strand=0;strand<2;strand++){
  const points=Array.from({length:180},(_,i)=>ribbonPoint(i*Math.PI/90,strand));
  assert.ok(Math.max(...points.map(p=>p.x))>1.6&&Math.min(...points.map(p=>p.x))< -1.6);
  assert.ok(Math.max(...points.map(p=>p.z))-Math.min(...points.map(p=>p.z))>1);
  for(const k of ['x','y','z'])assert.ok(Math.abs(ribbonPoint(0,strand)[k]-ribbonPoint(Math.PI*2,strand)[k])<1e-9);
  assert.ok(Math.abs(ribbonPoint(0,strand).z-ribbonPoint(Math.PI,strand).z)>.9);
 }
 assert.notDeepEqual(ribbonPoint(1,0),ribbonPoint(1,1));
});
test('ribbon mesh is a surface with nonzero cross-section, two independent strands',()=>{
 const mesh=makeMesh(180);assert.equal(mesh.length,360);
 for(const f of mesh){
  assert.equal(f.vertices.length,4);
  assert.ok(Math.hypot(...['x','y','z'].map(k=>f.vertices[0][k]-f.vertices[3][k]))>.1);
 }
 assert.equal(mesh.filter(m=>m.strand===1).length,180);
});
test('projection distinguishes crossing branches and exposes depth on orbit',()=>{
 const a=ribbonPoint(0,0),b=ribbonPoint(Math.PI,0);assert.ok(project(a,0,0,100,0,0).p>project(b,0,0,100,0,0).p);
 assert.ok(Math.abs(project(a,Math.PI/2,0,100,0,0).x-project(b,Math.PI/2,0,100,0,0).x)>80);
});
test('reveal starts empty, smooth mid-point, completes, static/reduced motion fully revealed',()=>{
 const s={start:0,static:false,reduce:false};assert.equal(formationAt(0,s),0);assert.equal(formationAt(1700,s),.5);assert.equal(formationAt(3400,s),1);
 assert.equal(revealAlpha(Math.PI,.5),0);assert.equal(revealAlpha(0,1),1);
 s.reduce=true;assert.equal(formationAt(0,s),1);
});
test('light mode reduces actual ribbon facets and particles and shows words',()=>{
 const noop=()=>{},ctx={canvas:{dataset:{}},beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop,fill:noop,arc:noop,closePath:noop,fillText:noop,fillRect:noop,createRadialGradient:()=>({addColorStop:noop})};
 const state={yaw:0,pitch:0,zoom:1,start:0,static:true,reduce:false,effective:'high',metrics:{frames:0,drawMs:0,wordCount:0}};
 const renderer=makeRenderer(cfg,state);
 renderer.draw(ctx,1200,650,0);const high=JSON.parse(ctx.canvas.dataset.metrics);
 assert.equal(high.facets,360);assert.equal(high.particles,184);assert.equal(high.labels,3);
 state.effective='low';renderer.draw(ctx,390,350,0);const low=JSON.parse(ctx.canvas.dataset.metrics);
 assert.equal(low.facets,176);assert.equal(low.particles,72);assert.equal(low.labels,2);
});
test('editable content supports languages and literal untrusted text, rejects malformed colors',()=>{
 assert.equal(normalizeConfig({...cfg,letter:'<b>literal</b>'}).letter,'<b>literal</b>');
 assert.throws(()=>normalizeConfig({...cfg,palette:{...cfg.palette,primary:'url()'}}));
});
test('standalone offline artifact has opaque root, no remote dependency and editable configuration',()=>{
 const html=fs.readFileSync(new URL('../Endless_Love.html',import.meta.url),'utf8');
 assert.match(html,/<body style="background:#100C19/);assert.match(html,/class="experience" style="background:#100C19/);
 assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+href=/);
 assert.match(html,/Ты и я\. Без конца\./);
});
