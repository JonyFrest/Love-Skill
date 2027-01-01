import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHeart,spansAt,project,makeRenderer} from '../src/scene.js';
import {normalizeConfig} from '../src/config.js';
const cfg=JSON.parse(fs.readFileSync(new URL('../content/config.json',import.meta.url)));
test('12 unique languages and 100+ independent XYZ objects',()=>{
 const normalized=normalizeConfig(cfg), words=createHeart(normalized.phrases);
 assert.equal(normalized.phrases.length,12);assert.ok(words.length>100);
 assert.equal(new Set(words.map(w=>w.phrase)).size,12);
 assert.equal(new Set(words.map(w=>[w.x,w.y,w.z].join(','))).size,words.length);
 assert.ok(Math.min(...words.map(w=>w.z))<-.75);assert.ok(Math.max(...words.map(w=>w.z))>.75);
 assert.equal(new Set(words.map(w=>w.layer)).size,4);
 assert.ok(new Set(words.map(w=>w.size.toFixed(3))).size>10);
});
test('heart cross section has two lobes and single lower tip',()=>{
 assert.equal(spansAt(-.65).length,2);assert.equal(spansAt(.2).length,1);
 const width=y=>spansAt(y).reduce((n,[a,b])=>n+b-a,0);
 assert.ok(width(.6)<width(.1));assert.equal(spansAt(2).length,0);
});
test('perspective and camera distinguish front and back',()=>{
 const a=project(.3,.2,.4,0,0,100,0,0),b=project(.3,.2,-.4,0,0,100,0,0);
 assert.ok(a.p>b.p);assert.notEqual(a.x,b.x);
 assert.notEqual(project(.3,.2,.4,.6,.1,100,0,0).x,a.x);
});
test('config rejects duplicates, empty phrases and invalid colors',()=>{
 for(const change of [{phrases:[['ru','A'],['RU','B']]},{phrases:[['ru',' ']]},{palette:{...cfg.palette,text:'bad'}}]){
  assert.throws(()=>normalizeConfig({...cfg,...change}));
 }
 assert.equal(normalizeConfig({...cfg,primary:'zz'}).primary,'ru');
});
test('arbitrary personal text is literal and primary language is selected',()=>{
 const c=normalizeConfig({...cfg,phrases:[['ru','<script>alert(1)</script>'],['en','You']],primary:'en',letter:'<b>Words</b>'});
 assert.equal(c.primary,'en');assert.equal(c.phrases[0][1],'<script>alert(1)</script>');assert.equal(c.letter,'<b>Words</b>');
});
test('each mode actually draws phrases and lower mode draws fewer',()=>{
 const state={yaw:0,pitch:0,zoom:1,start:0,static:true,reduce:false,effective:'high',metrics:{frames:0,drawMs:0,wordCount:0}};
 let count=0;const noop=()=>{};const ctx={canvas:{dataset:{}},fillText(){count++},measureText(v){return {width:v.length*50}},beginPath:noop,arc:noop,fill:noop,save:noop,restore:noop,translate:noop,rotate:noop};
 const r=makeRenderer(cfg,state);r.draw(ctx,800,500,0);const high=count;assert.ok(high>100);count=0;state.effective='low';r.draw(ctx,800,500,0);assert.ok(count<high);assert.ok(count>40);
});

test('side shell adds visible depth and readable text at a 90 degree orbit',()=>{
 const words=createHeart(cfg.phrases),side=words.filter(w=>w.layer===2);
 assert.ok(side.length>=50);assert.ok(side.some(w=>w.side===-1));assert.ok(side.some(w=>w.side===1));
 assert.ok(Math.max(...side.map(w=>w.z))-Math.min(...side.map(w=>w.z))>1.15);
 const state={yaw:Math.PI/2,pitch:0,zoom:1,start:0,static:true,reduce:false,effective:'low',metrics:{frames:0,drawMs:0,wordCount:0}};
 const sizes=[],noop=()=>{};const ctx={canvas:{dataset:{}},fillText(){sizes.push(parseFloat(this.font.match(/([\d.]+)px/)[1]))},measureText(v){return {width:v.length*50}},beginPath:noop,arc:noop,fill:noop,save:noop,restore:noop,translate:noop,rotate:noop};
 makeRenderer(cfg,state).draw(ctx,1000,700,0);
 assert.ok(sizes.length>40);assert.ok(sizes.filter(x=>x>=8).length>20);
});
test('offline root keeps a non-transparent background even when embedded',()=>{
 const html=fs.readFileSync(new URL('../Heart_of_Words.html',import.meta.url),'utf8');
 assert.match(html,/<body style="background-color:#100D13;background-color:var\(--bg,#100D13\)/);
 assert.match(html,/<main id="main" class="experience" style="background-color:#100D13;background-color:var\(--bg,#100D13\)/);
 assert.match(html,/\.experience\{[^}]*width:100%;background-color:#100D13/);
});
