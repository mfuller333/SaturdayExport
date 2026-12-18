// Michael Fuller | Saturday Export | Offline walkthrough regression checks
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync('docs/index.html','utf8');
const js=readFileSync('docs/site.js','utf8');
assert.doesNotMatch(js,/fetch\(/);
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
      if(i===0)assert.match(el('score').textContent,/0\.2755/);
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
