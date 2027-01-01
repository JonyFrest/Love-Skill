import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createFragments,assemblyPose,project,makeRenderer} from '../src/scene.js';
import {normalizeConfig} from '../src/config.js';
const config=JSON.parse(fs.readFileSync(new URL('../content/config.json',import.meta.url)));
test('dozens of irregular solid meshes occupy three depth layers',()=>{
 const pieces=createFragments();
 assert.ok(pieces.length>=40);assert.equal(new Set(pieces.map(p=>p.layer)).size,3);
 assert.ok(new Set(pieces.map(p=>p.vertices.length)).size>6);
 assert.ok(pieces.every(p=>p.vertices.some(v=>v[2]>.1)&&p.vertices.some(v=>v[2]<-.1)));
 assert.ok(Math.max(...pieces.map(p=>p.z))-Math.min(...pieces.map(p=>p.z))>1.2);
 assert.ok(pieces.every(p=>p.faces.every(f=>f.ids.every(i=>i<p.vertices.length))));
});
test('assembly is deterministic and finishes at exact target pose',()=>{
 const pieces=createFragments();for(const p of pieces){
  const a=assemblyPose(p,0),b=assemblyPose(p,1);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.001);
  assert.deepEqual([b.x,b.y,b.z,b.rotation,b.e],[p.x,p.y,p.z,0,1]);
 }
});
test('camera distinguishes depths at side angle',()=>{
 const p=project(0,0,.75,Math.PI/2,0,100,0,0),q=project(0,0,-.75,Math.PI/2,0,100,0,0);assert.ok(Math.abs(p.x-q.x)>140);
});
test('renderer draws actual faces and light mode reduces fragments',()=>{
 const state={yaw:0,pitch:0,zoom:1,start:0,static:true,reduce:false,effective:'high',metrics:{frames:0,drawMs:0,wordCount:0}};
 let fills=0;const noop=()=>{};const ctx={canvas:{dataset:{}},beginPath:noop,arc:noop,fill(){fills++},moveTo:noop,lineTo:noop,closePath:noop,stroke:noop};
 const r=makeRenderer(config,state);r.draw(ctx,800,600,0);const high=JSON.parse(ctx.canvas.dataset.metrics);assert.ok(high.faces>100);assert.ok(fills>high.faces);
 state.effective='low';state.yaw=Math.PI/2;r.draw(ctx,800,600,0);const low=JSON.parse(ctx.canvas.dataset.metrics);assert.ok(low.fragments<high.fragments&&low.faces>50);
});
test('editable content remains validated and literal',()=>{
 assert.equal(normalizeConfig({...config,letter:'<b>text</b>'}).letter,'<b>text</b>');
 assert.throws(()=>normalizeConfig({...config,palette:{...config.palette,accent:'red'}}));
});
