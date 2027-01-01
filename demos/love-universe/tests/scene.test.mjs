import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createConstellation,createGalaxy,formationAt,starPose,project,makeRenderer} from '../src/scene.js';
import {normalizeConfig} from '../src/config.js';
const cfg=JSON.parse(fs.readFileSync(new URL('../content/config.json',import.meta.url)));
test('constellation contains connected independent XYZ stars and deep interior',()=>{
 const {stars,links}=createConstellation();
 assert.equal(stars.length,74);assert.ok(links.length>42);assert.equal(new Set(stars.map(s=>[s.x,s.y,s.z].join(','))).size,74);
 assert.ok(Math.max(...stars.map(s=>s.z))-Math.min(...stars.map(s=>s.z))>1.5);
 assert.ok(links.every(([a,b])=>a!==b&&stars[a]&&stars[b]));
 const ring=stars.filter(s=>s.anchor);assert.equal(ring.length,42);
 assert.ok(ring.some(s=>s.x<-.8)&&ring.some(s=>s.x>.8));assert.ok(ring.some(s=>s.y>.8));
});
test('galaxy has true depth and deterministic distinct distribution',()=>{
 const g=createGalaxy();assert.equal(g.length,280);assert.equal(new Set(g.map(s=>[s.x,s.y,s.z].join(','))).size,280);
 assert.ok(Math.max(...g.map(s=>s.z))-Math.min(...g.map(s=>s.z))>2.5);
});
test('gather, disperse and static modes reach exact endpoints',()=>{
 const state={start:0,target:1,transitionFrom:0,static:false,reduce:false};
 assert.equal(formationAt(0,state),0);assert.equal(formationAt(1800,state),.5);assert.equal(formationAt(3600,state),1);
 state.target=0;state.transitionFrom=1;assert.equal(formationAt(3600,state),0);
 state.static=true;assert.equal(formationAt(0,state),0);state.target=1;assert.equal(formationAt(0,state),1);
 const s=createConstellation().stars[0];assert.deepEqual(Object.values(starPose(s,0)),s.scatter);
 const end=starPose(s,1);for(const k of ['x','y','z'])assert.ok(Math.abs(end[k]-s[k])<1e-10);
});
test('depth is rendered in camera projection',()=>{
 const a=project(.3,.2,.8,0,0,100,0,0),b=project(.3,.2,-.8,0,0,100,0,0);
 assert.ok(a.p>b.p);assert.notEqual(project(0,0,.8,Math.PI/2,0,100,0,0).x,project(0,0,-.8,Math.PI/2,0,100,0,0).x);
});
test('light mode reduces stars and actual drawing; static scatter suppresses constellation links',()=>{
 const state={yaw:0,pitch:0,zoom:1,start:0,static:true,reduce:false,effective:'high',target:1,transitionFrom:0,metrics:{frames:0,drawMs:0,wordCount:0}};
 let strokes=0,fills=0;const noop=()=>{};const ctx={canvas:{dataset:{}},createRadialGradient:()=>({addColorStop:noop}),fillRect:noop,beginPath:noop,arc:noop,fill(){fills++},moveTo:noop,lineTo:noop,stroke(){strokes++}};
 const r=makeRenderer(cfg,state);r.draw(ctx,1000,700,0);const high=JSON.parse(ctx.canvas.dataset.metrics);const highFills=fills,highStrokes=strokes;assert.equal(high.constellation,74);
 state.effective='low';state.target=0;strokes=fills=0;r.draw(ctx,1000,700,0);const low=JSON.parse(ctx.canvas.dataset.metrics);
 assert.equal(low.formation,0);assert.ok(low.constellation<high.constellation&&low.galaxy<high.galaxy&&fills<highFills&&strokes<highStrokes);
});
test('personalization config remains safe and editable',()=>{
 assert.equal(normalizeConfig({...cfg,letter:'<b>literal</b>'}).letter,'<b>literal</b>');
 assert.throws(()=>normalizeConfig({...cfg,palette:{...cfg.palette,primary:'invalid'}}));
});
