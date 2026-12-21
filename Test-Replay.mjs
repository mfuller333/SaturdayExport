// Michael Fuller | Saturday Export | Offline walkthrough regression checks
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync('docs/index.html','utf8');
const js=readFileSync('docs/site.js','utf8');
assert.doesNotMatch(js,/fetch\(/);
const reading=readFileSync('docs/walkthrough.html','utf8');
const recorded=JSON.parse(readFileSync('learning.json','utf8'));
assert.equal(reading,readFileSync('walkthrough.html','utf8'));
assert.doesNotMatch(reading,/<script\b/i);
assert.match(html,/No installation required/);
assert.match(html,/<details id="textGuide" open>/);
assert.match(html,/id="interactiveLoop" hidden/);
assert.match(html,/id="interactiveCases" hidden/);
assert.ok(reading.includes('VECTOR_DISTANCE'));
assert.ok(reading.includes('SPID 142'));
assert.equal(reading.split('Inspect agent JSON').length,5);
assert.match(html,/<figcaption>.*12 to 42 minutes/);
console.log('PASS script-free walkthrough and accessible chart descriptions');
for(const link of ['ollama.com/download/windows','developer.nvidia.com/cuda-downloads','native/cosine.cu'])
  assert.ok(html.includes(link));
const createElement=()=>({children:[],style:{},append(...c){this.children.push(...c);},
  replaceChildren(){this.children=[];},setAttribute(k,v){this[k]=v;},scrollIntoView(){},focus(){}});
const nodes=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],createElement()]));
const picks=[...html.matchAll(/data-pick="([^"]+)">([^<]+)/g)].map(m=>({...createElement(),dataset:{pick:m[1]},textContent:m[2]}));
const trail=Array.from({length:5},createElement);
const el=id=>nodes.get(id);
const form={};
const document={getElementById:el,createElement,querySelectorAll:q=>q==='#trail li'?trail:picks,querySelector:()=>form};
let tick=null;
const listeners={};
document.addEventListener=(name,handler)=>listeners[name]=handler;
runInNewContext(js,{document,setInterval(fn,ms){
  assert.equal(ms,1000);assert.equal(tick,null);tick=fn;return fn;
},clearInterval(fn){assert.equal(fn,tick);tick=null;}});
const start=()=>form.onsubmit({preventDefault(){}});
const next=()=>el('next').onclick();
assert.equal(picks.length,3);
assert.equal(el('toggle').hidden,true);
assert.equal(el('quiz').hidden,false);
for(const run of ['saturday','today']){
  for(const pick of picks){
    el(run).onclick();
    pick.onclick();
    assert.equal(el('walk').hidden,true);
    await start();
    for(let i=0;i<5;i++){
      assert.equal(el('count').textContent,'Step '+(i+1)+' of 5');
      assert.equal(trail[i].className,'here');
      assert.equal(el('results').hidden,i!==4);
      assert.ok(el('snippet').textContent.length>40);
      assert.equal(el('planTrace').hidden,run!=='saturday'||![2,3].includes(i));
      assert.equal(el('blockTrace').hidden,run!=='today'||![2,3].includes(i));
      assert.equal(el('privacy').hidden,i!==4);
      if(i===0)assert.match(el('score').textContent,new RegExp(JSON.parse(readFileSync('learning.json','utf8')).After.Memories[0].Distance.toFixed(4)));
      if(i===1)assert.equal(el('headline').textContent,'export · revision 2');
      if(i===2){
        const checks=JSON.stringify(el('cards').children);
        assert.match(checks,run==='saturday'?/42 min/:/142/);
        if(run==='today')assert.doesNotMatch(checks,/Isolated replay with original/);
      }
      if(i===3){
        el('prev').onclick();
        assert.equal(trail[2].className,'here');
        next();
      }
      if(i<4)next();
    }
    assert.equal(el('cards').children[0].children[0].textContent==='Your prediction fits',pick.dataset.pick===run);
    const packet=JSON.parse(el('packet').textContent);
    assert.equal(packet.Scenario,run);
    assert.equal(packet.Memories[0].Lesson.Revision,2);
    assert.match(el('summary').textContent,run==='saturday'?/30 extra/:/142/);
    next();
    assert.equal(el('walk').hidden,true);
    assert.equal(el('results').hidden,true);
    await start();
    assert.equal(trail[0].className,'here');
    assert.equal(el('results').hidden,true);
  }
  console.log('PASS',run,'all 3 predictions, 5 steps, code, back, comparison and reset');
}
for(const run of ['saturday','today']){
  el(run).onclick();
  await start();
  tick();
  el('playback').onclick();
  assert.equal(tick,null);
  el('playback').onclick();
  for(let i=0;i<8;i++)tick();
  assert.equal(trail[1].className,'here');
  el('code').open=true;el('code').ontoggle();
  assert.equal(tick,null);
  el('playback').onclick();
  document.hidden=true;listeners.visibilitychange();assert.equal(tick,null);
  document.hidden=false;
  el('playback').onclick();
  for(let i=0;i<39;i++)tick();
  assert.equal(tick,null);
  assert.equal(el('results').hidden,false);
  assert.equal(el('playback').textContent,'Replay ↻');
  el('playback').onclick();
  assert.equal(trail[0].className,'here');
  el('finish').onclick();
  assert.equal(tick,null);
  assert.equal(trail[4].className,'here');
  el('playback').onclick();
  el(run).onclick();
  assert.equal(tick,null);
  console.log('PASS',run,'autoplay, pause, resume, inspection, hidden tab, replay, skip and reset');
}
const loop=()=>el('loopStart').onclick();
const record=()=>JSON.parse(el('loopJson').textContent);
const advance=n=>{for(let i=0;i<n;i++)tick();};
await loop();
assert.equal(el('walk').hidden,true);
assert.equal(record().Memories[0].Lesson.Revision,1);
assert.deepEqual(Object.keys(record().Evidence),['timings','blocking']);
assert.match(record().Finding,/unresolved/);
advance(9);
assert.match(record().plan,/1800000/);
assert.match(record().schedule,/Friday/);
advance(12);
assert.equal(record().approved.Revision,2);
assert.match(JSON.stringify(el('loopCards').children),/No embedding/);
advance(10);
assert.equal(record().first24.length,24);
assert.equal(el('vectorStrip').children.length,24);
assert.deepEqual(el('coordinateValues').children.map(n=>Number(n.textContent)),recorded.Preview);
const positive=recorded.Preview.filter(n=>n>0).length;
assert.ok(el('vectorCaption').textContent.includes(positive+' positive'));
el('coordinateList').open=true;el('coordinateList').ontoggle();
assert.equal(tick,null);
el('loopPause').onclick();
el('loopDetails').open=true;
el('loopDetails').ontoggle();
assert.equal(tick,null);
el('loopPause').onclick();
document.hidden=true;listeners.visibilitychange();assert.equal(tick,null);
document.hidden=false;el('loopPause').onclick();
advance(9);
assert.equal(record().Question,'Why did the weekend extract finish late?');
assert.equal(record().Memories[0].Lesson.Revision,2);
advance(10);
assert.equal(record().Scenario,'today');
assert.match(record().Evidence.blocking,/142/);
assert.equal(record().Evidence.replay,undefined);
advance(10);
assert.equal(tick,null);
const {before,after,rephrased,challenge}=record();
assert.equal(before.Question,after.Question);
assert.equal(before.Evidence.timings,after.Evidence.timings);
assert.equal(Object.keys(after.Evidence).length,5);
assert.match(after.Finding,/2,250/);
assert.notEqual(rephrased.Question,after.Question);
assert.equal(challenge.Scenario,'today');
assert.equal(el('loopPause').textContent,'Replay ↻');
el('loopBack').onclick();
assert.equal(record().Scenario,'today');
el('loopNext').onclick();
el('loopPause').onclick();
assert.equal(record().Scenario,'saturday');
await el('jumpCompare').onclick();
assert.equal(tick,null);
assert.deepEqual(record().after,after);
el('chapters').children[3].onclick();
assert.equal(record().dimensions,1024);
el('loopClose').onclick();
assert.equal(el('loopPanel').hidden,true);
await loop();
await start();
assert.equal(el('loopPanel').hidden,true);
assert.equal(el('walk').hidden,false);
el('finish').onclick();
assert.equal(tick,null);
console.log('PASS learning, evidence, review boundary, paraphrase, comparison, challenge and timer isolation');
