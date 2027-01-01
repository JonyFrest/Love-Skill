import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
async function module(path){const source=await readFile(new URL(path,import.meta.url),'utf8');return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))}
const {createGeometry,project}=await module('../src/scene.js');
const {normalizeConfig}=await module('../src/config.js');
const defaults=JSON.parse(await readFile(new URL('../content/config.json',import.meta.url),'utf8'));
test('flower uses original XYZ petals, typography and particles',()=>{const g=createGeometry();assert.equal(g.petals.length,27);assert.ok(g.words.length>50);assert.equal(g.stars.length,350);assert.ok(g.petals.every(p=>p.outline.every(v=>v.length===3&&v.every(Number.isFinite))));assert.deepEqual(g,createGeometry());});
test('perspective changes with depth, yaw and zoom',()=>{const c={yaw:0,pitch:0,zoom:1}, a=project([.5,.1,.2],c,500,500),b=project([.5,.1,1],c,500,500);assert.ok(b.x>a.x);assert.notEqual(project([.5,.1,.2],{...c,yaw:1},500,500).x,a.x);assert.ok(project([.5,.1,.2],{...c,zoom:1.4},500,500).x>a.x);});
test('bloom expands petal position',()=>{const c={yaw:0,pitch:0,zoom:1};assert.ok(project([1,0,0],c,500,500,1).x>project([1,0,0],c,500,500,.38).x)});
test('personalization has no required real names',()=>{const c=normalizeConfig(defaults,defaults);assert.equal(c.recipient,'');assert.equal(c.phrases.length,12);assert.deepEqual(normalizeConfig({...c,recipient:'Synthetic'},defaults).recipient,'Synthetic')});
test('rejects data outside safe color, phrase and particle limits',()=>{for(const bad of [{palette:{background:'url(https://example.com)'}},{phrases:[]},{phrases:['x'.repeat(81)]},{motion:{particles:351}},{motion:{speed:0}},{headline:''}])assert.throws(()=>normalizeConfig({...defaults,...bad},defaults));});
test('text stays data, not HTML',()=>{const c=normalizeConfig({...defaults,headline:'<img src=x onerror=alert(1)>'},defaults);assert.equal(c.headline,'<img src=x onerror=alert(1)>');});
