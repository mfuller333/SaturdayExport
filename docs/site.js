const recording={"Before":{"Question":"Why is the morning file taking so long?","Scenario":"saturday","Memories":[{"Lesson":{"Id":"export","Revision":1,"QueryKey":"daily-export","Finding":"Slow morning file delivery. Compare the longest export step with previous Saturdays.","Source":"Training case A, initial review","Checks":["timings"]},"Distance":0.20433032512664795,"Score":0.795669674873352}],"Evidence":{"timings":"05:00\u201306:24 Central. 84 min vs 54 min median (53, 54, 55 at similar volume). Filter 12 \u2192 42 min. Same output rows, 15\u00D7 logical reads.","blocking":"20 min blocking belonged to another application. Export lock wait 4 seconds."},"Finding":"The filter accounts for all 30 extra minutes [timings]. Cause unresolved. Check the plan and load sequence.","Unknown":"Why did the overnight load finish late?"},"After":{"Question":"Why is the morning file taking so long?","Scenario":"saturday","Memories":[{"Lesson":{"Id":"export","Revision":2,"QueryKey":"daily-export","Finding":"Delayed morning export file after the weekend load finished late. The latest business date was missing from the statistics histogram. Compare the plan and rule out unrelated blocking.","Source":"Training case A, reviewed replay","Checks":["timings","blocking","plan","schedule","replay"]},"Distance":0.27422022819519043,"Score":0.7257797718048096}],"Evidence":{"timings":"05:00\u201306:24 Central. 84 min vs 54 min median (53, 54, 55 at similar volume). Filter 12 \u2192 42 min. Same output rows, 15\u00D7 logical reads.","blocking":"20 min blocking belonged to another application. Export lock wait 4 seconds.","plan":"Hash join changed to nested loops with key lookups. Estimated 800 rows, actual 1800000. Physical reads and PAGEIOLATCH_SH increased.","schedule":"Statistics finished 04:30, load finished 04:52 Central. Histogram stopped at Friday.","replay":"Isolated replay with original statistics: 42 min. Refreshing date statistics and recompiling: 12 min."},"Finding":"The filter accounts for all 30 extra minutes [timings]. Statistics missed the load. The plan underestimated rows by 2,250\u00D7 [schedule] [plan] [replay].","Unknown":"Why did the overnight load finish late?"},"Rephrased":{"Question":"Why did the weekend extract finish late?","Scenario":"saturday","Memories":[{"Lesson":{"Id":"export","Revision":2,"QueryKey":"daily-export","Finding":"Delayed morning export file after the weekend load finished late. The latest business date was missing from the statistics histogram. Compare the plan and rule out unrelated blocking.","Source":"Training case A, reviewed replay","Checks":["timings","blocking","plan","schedule","replay"]},"Distance":0.24321025609970093,"Score":0.7567897439002991}],"Evidence":{"timings":"05:00\u201306:24 Central. 84 min vs 54 min median (53, 54, 55 at similar volume). Filter 12 \u2192 42 min. Same output rows, 15\u00D7 logical reads.","blocking":"20 min blocking belonged to another application. Export lock wait 4 seconds.","plan":"Hash join changed to nested loops with key lookups. Estimated 800 rows, actual 1800000. Physical reads and PAGEIOLATCH_SH increased.","schedule":"Statistics finished 04:30, load finished 04:52 Central. Histogram stopped at Friday.","replay":"Isolated replay with original statistics: 42 min. Refreshing date statistics and recompiling: 12 min."},"Finding":"The filter accounts for all 30 extra minutes [timings]. Statistics missed the load. The plan underestimated rows by 2,250\u00D7 [schedule] [plan] [replay].","Unknown":"Why did the overnight load finish late?"},"Challenge":{"Question":"Why is the morning file taking so long?","Scenario":"today","Memories":[{"Lesson":{"Id":"export","Revision":2,"QueryKey":"daily-export","Finding":"Delayed morning export file after the weekend load finished late. The latest business date was missing from the statistics histogram. Compare the plan and rule out unrelated blocking.","Source":"Training case A, reviewed replay","Checks":["timings","blocking","plan","schedule","replay"]},"Distance":0.27422022819519043,"Score":0.7257797718048096}],"Evidence":{"timings":"05:00 Central start. Still running. Typical duration 54 min. Final runtime unknown.","blocking":"SPID 142 directly blocks export SPID 88. Lock wait 18 minutes.","plan":"Same hash join as baseline. No observed plan change.","schedule":"Load finished 04:15, statistics finished 04:30 Central. Histogram includes today."},"Finding":"SPID 142 has blocked the export for 18 minutes [blocking]. The prior plan regression is absent [plan].","Unknown":"Why is SPID 142 holding the lock?"},"Preview":[-0.016218074,-0.008607627,-0.012799003,-0.068631805,0.041377526,-0.025070144,0.005700819,-0.06506606,-0.096698254,-0.02448553,-0.035084773,-0.015014152,-0.009267894,-0.011618287,-0.063008994,0.08313604,-0.04273499,-0.050211247,0.009676696,0.06835982,-0.010064056,-0.04482851,0.00034716353,0.015304421]};
// Michael Fuller | Saturday Export | Guided investigation of two synthetic runs
const el=id=>document.getElementById(id);
const promptText=el('question').value;
const picks=document.querySelectorAll('[data-pick]');
const trail=document.querySelectorAll('#trail li');
let current='saturday', sequence=0, packet, step=0, guess='';
const liveMode=()=>el('source').value==='live';

function reset(run,clearGuess=true){
  pause();
  closeLesson();
  current=run;
  ++sequence;
  packet=null;
  if(clearGuess)guess='';
  el('feedback').textContent=el('status').textContent='';
  el('walk').hidden=el('results').hidden=true;
  el('start').disabled=false;
  el('start').textContent='Investigate →';
  for(const id of ['saturday','today'])el(id).setAttribute('aria-pressed',String(id===run));
  for(const b of picks)b.setAttribute('aria-pressed',String(guess===b.dataset.pick));
}
function mode(){
  const live=liveMode();
  el('loopMode').textContent=live?'Local SQL search · Fixed example questions · Requires reviewed v2':'Recorded SQL searches · Synthetic cases · No setup';
  el('toggle').hidden=!live;
  el('quiz').hidden=live;
  el('question').readOnly=!live;
  if(!live)el('question').value=promptText;
  el('mode').textContent=live?'Click Investigate to search local vectors and automatically walk through simulated evidence.':
    'Choose a run and click Investigate. Watch five steps play automatically, from recorded vector search to simulated checks and the answer. Pause anytime.';
  reset(current);
}
async function investigate(run){
  reset(run,false);
  const seq=sequence, live=liveMode();
  el('start').disabled=true;
  el('status').textContent='Preparing the investigation…';
  try{

    const p=run==='today'?recording.Challenge:recording.After,answer=null;
    el('badge').textContent=run==='today'?'Running':'Succeeded · +30 min';
    el('summary').textContent=p.Finding;
    el('bars').hidden=run==='today';
    el('unknown').textContent=p.Unknown;
    el('evidence').replaceChildren();
    for(const [key,value] of Object.entries(p.Evidence)){
      const section=document.createElement('div');
      section.className='evidence';
      const title=document.createElement('small'),body=document.createElement('p');
      title.textContent='['+key+']';body.textContent=value;section.append(title,body);el('evidence').append(section);
    }
    const hit=p.Memories[0];
    el('citation').textContent=hit?hit.Lesson.Id+' · revision '+hit.Lesson.Revision:'No matching lesson';
    el('finding').textContent=hit?.Lesson.Finding??'Only the baseline checks ran.';
    el('sourceInfo').textContent=hit?hit.Lesson.Source+' · cosine distance '+hit.Distance.toFixed(4):'';
    el('packet').textContent=JSON.stringify(p,null,2);
    el('model').hidden=!answer;el('answer').textContent=answer??'';
    el('status').textContent='';
    packet=p;
    el('start').disabled=false;
    el('start').textContent='Restart ↻';
    show(0,true);
    el('walk').scrollIntoView({block:'start'});
  }catch(e){
    if(seq===sequence){el('status').textContent=e.message;el('start').disabled=false;}
  }
}

const source=[
  ['MemoryStore.cs',`DECLARE @q vector(1024) = CAST(@query AS vector(1024));
-- Excerpt from the approved revisions query
SELECT TOP (8) Payload, VECTOR_DISTANCE('cosine',Embedding,@q) AS Distance
FROM approved WHERE rn=1 AND Encoder=@encoder
ORDER BY Distance, Payload;`],
  ['MemoryStore.cs',`if (lesson.QueryKey != queryKey || distance > 0.65) continue;
hits.Add(new(lesson, distance, 1 - distance));`],
  ['Investigation.cs',`var checks = new[]{"timings","blocking"}
    .Concat(hits.SelectMany(h=>h.Lesson.Checks)).Distinct();
// Only known cases in the switch can supply evidence.`],
  ['Investigation.cs',`var before = Investigation.Investigate(question, "saturday", hits);
var after = Investigation.Investigate(question, "today", hits);
// Compare before.Evidence["blocking"] with after.Evidence["blocking"].`],
  ['LocalModels.cs',`// Optional local chat request, excerpt
messages=new[] { new {role="system",content=Instructions},
                 new {role="user",content=packet} }`]
];
const names={timings:'Run history',blocking:'Blocking chain',plan:'Execution plan',schedule:'Load schedule',replay:'Controlled replay'};
const nextText=['View memory →','Inspect tools →','Weigh evidence →','Reveal answer →','Compare runs →'];
function card(name,body){
  const box=document.createElement('div'),title=document.createElement('strong'),text=document.createElement('p');
  title.textContent=name;text.textContent=body;box.append(title,text);el('cards').append(box);
}
const seconds=[9,9,18,12,0];
const coming=['Memory','Tools','Reasoning','Answer'];
let timer=null, remaining=0;
function renderClock(){
  const done=step===4;
  el('playback').textContent=done?'Replay ↻':timer===null?'Resume':'Pause';
  el('finish').hidden=done;
  el('cue').textContent=done?'Investigation complete':timer===null?'Paused · '+coming[step]+' next':'Next · '+coming[step]+' in '+remaining+'s';
  el('elapsed').style.width=(done?100:100*(1-remaining/seconds[step]))+'%';
}
function pause(){
  if(timer!==null)clearInterval(timer);
  timer=null;
  renderClock();
}
function play(){
  if(timer!==null || !packet || step===4 || document.hidden)return;
  timer=setInterval(()=>{
    if(--remaining===0)show(step+1,true);
    else renderClock();
  },1000);
  renderClock();
}
el('playback').onclick=()=>{
  if(step===4)show(0,true);
  else if(timer===null)play();
  else pause();
};
el('finish').onclick=()=>show(4);
for(const id of ['code','gpu'])el(id).ontoggle=()=>{if(el(id).open)pause();};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();pauseLoop();}});
function show(index,auto=false){
  pause();
  remaining=seconds[index];
  step=index;
  const p=packet, hit=p.Memories[0], evidence=p.Evidence, old=current==='saturday';
  const full=!!(evidence.plan && evidence.schedule && (!old || evidence.replay));
  el('walk').hidden=false;
  el('caseName').textContent=(old?'Saturday':'Today')+(liveMode()?' · Local search':' · Recorded search');
  el('count').textContent='Step '+(step+1)+' of 5';
  trail.forEach((item,i)=>{
    item.className=i===step?'here':i<step?'done':'';
    item.setAttribute('aria-current',i===step?'step':'false');
  });
  el('prev').disabled=step===0;
  el('next').textContent=step===4?(old?'Try today →':'Try Saturday →'):nextText[step];
  el('results').hidden=step!==4;
  el('cards').replaceChildren();
  const inspect=step===2 || step===3;
  el('planTrace').hidden=!(inspect && old && full);
  el('blockTrace').hidden=!(inspect && !old && evidence.blocking);
  el('baseline').hidden=!full;
  el('privacy').hidden=step!==4;
  el('privacy').open=step===4;
  el('distance').hidden=step!==0 || !hit;
  el('code').open=false;
  el('gpu').hidden=step!==0;el('gpu').open=false;
  const [file,code]=source[step];
  el('codeLabel').textContent=step===0?'See the SQL search':step===3?'See a C# comparison example':'See the C# code';
  el('snippet').textContent=code;
  el('file').textContent='Open '+file+' ↗';
  el('file').href='https://github.com/mfuller333/SaturdayExport/blob/main/'+file;
  function heading(label,title,description){
    el('kind').textContent=label;el('headline').textContent=title;el('intro').textContent=description;
  }
  if(step===0){
    heading('01 / SQL Server 2025','Which past incident sounds similar?',p.Question);
    card('1 · Embed the question','The embedding model represents the question as 1,024 numbers. Each reviewed note uses the same encoder.');
    card('2 · Compare vectors','SQL ranks the latest verified revisions by cosine distance. Drafts never enter the search.');
    card('3 · Check scope',hit?'The closest retained match is within 0.65 and belongs to '+hit.Lesson.QueryKey+'. A close match is a lead, not proof.':'No note passed both the query and distance checks. Continue with baseline tools.');
    if(hit){
      el('score').textContent='Cosine distance '+hit.Distance.toFixed(4);
      el('marker').style.left=(hit.Distance*50)+'%';
    }
  }else if(step===1){
    heading('02 / Verified memory',el('citation').textContent,el('finding').textContent);
    if(hit){
      card('Source',hit.Lesson.Source);
      card('Suggested checks',hit.Lesson.Checks.map(k=>names[k]||k).join(' · '));
      card('What would rule it out?','If the load finished before maintenance and the plan stayed the same, look for a different explanation.');
    }else card('Fallback','Run history and blocking checks are available even without a memory.');
    if(hit)card('Learning without retraining', 'A DBA verified this lesson. SQL stored its revision and embedding. The agent uses the match to choose checks for this run. The language model’s weights stay unchanged.');
  }else if(step===2){
    heading('03 / Simulated tools','What did each check find?','Run history and blocking are always checked. Additional checks come from the lesson and are limited to this run.');
    for(const [key,value] of Object.entries(evidence))card(names[key]+' ['+key+']',value);
    if(!old && hit?.Lesson.Checks.includes('replay'))card('Controlled replay · skipped','Today’s export is still running. The Saturday replay belongs to a different run.');
  }else if(step===3){
    heading('04 / Test the explanation','Which evidence fits the delay?','Compare the export session with the server as a whole.');
    if(old){
      card('Time accounted for','84 − 54 = 30 extra minutes. The filter alone grew from 12 to 42 minutes with the same output row count.');
      card('Blocking ruled out','The export waited four seconds on locks. The 20-minute blocking chain belonged to another application.');
      if(full)card('Plan regression supported','The load finished 22 minutes after maintenance. The estimate missed by 2,250×. Refreshing statistics and recompiling returned the filter to 12 minutes.');
      else card('Cause unconfirmed','The plan, schedule and replay are needed to establish why the filter slowed down.');
    }else{
      card('Direct evidence','The blocked session is the export itself. SPID 88 waited 18 minutes on SPID 142.');
      if(full)card('Prior cause ruled out','The load finished 15 minutes before maintenance. The histogram covers today and the hash join stayed in place.');
      card('Still running','A lock wait is measurable now. Total runtime and final output volume remain unknown.');
    }
  }else{
    heading('05 / Conclusion',old?'Where the 30 minutes went':'What is holding up the file?',p.Finding);
    if(guess)card(old && !full?'Cause still open':guess===current?'Your prediction fits':'Revisit your prediction',
      picksAsText()+' · '+(old?(full?'The replay supports a statistics problem.':'Only the slow step has been identified.'):'The current blocking chain identifies the wait.'));
    card('Next question',p.Unknown);
    card('Evidence packet','Below, inspect the full JSON supplied to the optional agent, including the lesson revision and the checks for this run.');
  }
  renderClock();
  if(auto){play();return;}
  el('headline').focus({preventScroll:true});
  el('walk').scrollIntoView({block:'start'});
}
function picksAsText(){return Array.from(picks).find(b=>b.dataset.pick===guess)?.textContent;}
el('prev').onclick=()=>{if(step>0)show(step-1);};
el('next').onclick=()=>{
  if(step<4)return show(step+1);
  reset(current==='saturday'?'today':'saturday');
  el(current).focus();el(current).scrollIntoView({block:'center'});
};
el('source').onchange=mode;
el('question').oninput=el('generate').onchange=()=>reset(current);
for(const id of ['saturday','today'])el(id).onclick=()=>reset(id);
document.querySelector('form').onsubmit=e=>{e.preventDefault();return investigate(current);};
for(const button of picks)button.onclick=()=>{
  guess=button.dataset.pick;reset(current,false);
  el('feedback').textContent='Prediction saved for this run. Select Investigate to test it.';
};
// The animation replays a completed human review. No browser action approves a note.
const stages=['Investigate','Discover','Review','Embed','Recall','Challenge','Compare'];
const lengths=[9,12,10,9,10,10,0];
let lesson=null, chapter=0, left=0, running=null, request=0;
const chapters=stages.map((label,i)=>{
  const b=document.createElement('button');
  b.textContent=(i+1)+' · '+label;
  b.onclick=()=>present(i);
  el('chapters').append(b);
  return b;
});
function stopLesson(){
  if(running!==null)clearInterval(running);
  running=null;
}
function closeLesson(){
  ++request;
  stopLesson();
  lesson=null;
  el('loopPanel').hidden=true;
  el('loopStatus').textContent='';
  el('loopStart').textContent='Play learning loop ▶';
}
async function loadLesson(){return recording;}
async function startLesson(compare){
  const previous=lesson;
  reset(current);
  const id=request;
  el('loopStatus').textContent=liveMode()?'Comparing approved SQL revisions with local embeddings…':'Opening the recorded investigation…';
  try{
    const data=previous??await loadLesson(liveMode());
    if(request!==id)return;
    if(data.Before.Memories[0].Lesson.Revision!==1 || data.After.Memories[0].Lesson.Revision!==2 ||
        data.Challenge.Scenario!=='today' || data.Challenge.Evidence.replay || data.Rephrased.Memories[0].Lesson.Revision!==2)
      throw Error('This comparison needs the original and reviewed examples.');
    lesson=data;
    el('loopStatus').textContent='';
    el('loopStart').textContent='Restart loop ↻';
    el('loopPanel').hidden=false;
    present(compare?6:0,!compare);
    el('loopPanel').scrollIntoView({block:'start'});
  }catch(error){
    if(request===id)el('loopStatus').textContent=error.message;
  }
}
function updateLoopClock(){
  const done=chapter===6, playing=running!==null;
  el('loopPause').textContent=done?'Replay ↻':playing?'Pause':'Resume';
  el('loopCue').textContent=done?'Comparison complete':(playing?'Next · ':'Paused · ')+stages[chapter+1]+(playing?' in '+left+'s':'');
  el('loopProgress').style.width=(done?100:100*(1-left/lengths[chapter]))+'%';
}
function pauseLoop(){
  stopLesson();
  if(lesson)updateLoopClock();
}
function playLoop(){
  if(!lesson || document.hidden || chapter===6 || running!==null)return;
  running=setInterval(()=>{
    if(--left===0)present(chapter+1,true);
    else updateLoopClock();
  },1000);
  updateLoopClock();
}
function panel(label,title,body,checks){
  const box=document.createElement('section');
  for(const [tag,value] of [['small',label],['h3',title],['p',body],['p',checks]]){
    const part=document.createElement(tag);
    part.textContent=value;
    box.append(part);
  }
  box.children[3].className='checklist';
  el('loopCards').append(box);
}
function present(i,auto=false){
  if(!lesson)return;
  stopLesson();
  chapter=i;
  left=lengths[i];
  const {Before:a,After:b,Rephrased:r,Challenge:c,Preview}=lesson;
  const old=a.Memories[0], hit=b.Memories[0], other=r.Memories[0];
  const checks=p=>Object.keys(p.Evidence).map(k=>names[k]).join(' · ');
  const distance=h=>'Cosine distance '+h.Distance.toFixed(4);
  const ev=b.Evidence;
  el('loopCards').replaceChildren();
  el('loopDetails').open=false;
  el('dimensions').hidden=i!==3;
  el('coordinateList').open=false;
  el('loopLabel').textContent=liveMode()?'Local vector search · Synthetic review':'Recorded vector search · Synthetic review';
  el('loopCount').textContent='Stage '+(i+1)+' of 7';
  el('loopBack').disabled=i===0;
  el('loopNext').textContent=i===6?'Explore runs ↓':'Next →';
  chapters.forEach((button,n)=>{
    button.className=n<i?'past':'';
    button.setAttribute('aria-current',n===i?'step':'false');
  });
  function describe(kicker,title,lead,takeaway,details){
    el('loopKicker').textContent=kicker;
    el('loopTitle').textContent=title;
    el('loopLead').textContent=lead;
    el('loopTakeaway').textContent=takeaway;
    el('loopJson').textContent=JSON.stringify(details,null,2);
  }
  switch(i){
    case 0:
      describe('Saturday · 05:00 Central',a.Question,'The file arrived at 06:24. The export succeeded, but similar runs usually finish by 05:54.',
        'We found the slow step. We still need to explain why it slowed down.',a);
      panel('Before · export v1','Two checks',old.Lesson.Finding,checks(a)+' · '+distance(old));
      panel('What we know','30 extra minutes',a.Evidence.timings,a.Evidence.blocking);
      break;
    case 1:
      describe('Investigation · Test copy','Why did the plan change?','A DBA compared the plan, the histogram and the order of events, then tested a correction on a copy.',
        'The replay changed two things together. It cannot tell us which change alone would have been enough.',ev);
      panel('Execution plan','800 estimated → 1.8M actual',ev.plan,'The optimizer underestimated the row count by 2,250×.');
      panel('Load & replay','42 min → 12 min',ev.schedule,ev.replay);
      break;
    case 2:
      describe('Human review · Recorded decision','Which lesson should future searches find?','This example replays a completed review. Your predictions stay separate from approved knowledge.',
        'The reviewed correction becomes export v2. Revision 1 stays in history. No model weights change.',{previous:old.Lesson,approved:hit.Lesson});
      panel('Unverified draft','“Assume a network fault”','No network measurement supports that guess. Matching the question word for word does not make it reliable.','Excluded from search · No embedding');
      panel('Verified correction',hit.Lesson.Source,hit.Lesson.Finding,'Added checks · Execution plan, load schedule and controlled replay');
      break;
    case 3:
      describe('SQL Server 2025 · VECTOR(1024)','How the correction becomes searchable','The local encoder turns the reviewed finding into 1,024 numbers. SQL stores the vector with the lesson ID, revision and source.',
        'At search time SQL compares the question with the latest verified revision of each lesson using cosine distance.',{lesson:hit.Lesson,dimensions:1024,first24:Preview});
      panel('Stored lesson','export · v2',hit.Lesson.Source,'Verified · 1,024 dimensions');
      panel('Search boundary','Only approved notes','The search checks the encoder, query scope and distance before suggesting tools.','Scope · '+hit.Lesson.QueryKey+' · Distance limit 0.65');
      el('vectorStrip').replaceChildren();
      el('coordinateValues').replaceChildren();
      const positives=Preview.filter(value=>value>0).length;
      const negatives=Preview.filter(value=>value<0).length;
      const zeros=Preview.length-positives-negatives;
      el('vectorCaption').textContent='First 24 of 1,024 values. '+positives+' positive above the line, '+
        negatives+' negative below'+(zeros?', '+zeros+' zero on the line':'')+'.';
      const scale=35/Math.max(0.00001,...Preview.map(Math.abs));
      Preview.forEach(value=>{
        const number=document.createElement('li');
        number.textContent=(value>0?'+':'')+String(value);
        el('coordinateValues').append(number);
        const bar=document.createElement('i');
        bar.className=value<0?'neg':'pos';
        bar.style.height=Math.abs(value)*scale+'px';
        bar.style.top=(-value*scale/2)+'px';
        el('vectorStrip').append(bar);
      });
      break;
    case 4:
      describe('Recall · Different wording',r.Question,'The question changed. The job and Saturday’s evidence stayed the same.',
        'A match suggests what to check. The measurements decide whether the lesson applies.',r);
      panel('Vector match','export · v'+other.Lesson.Revision,other.Lesson.Finding,distance(other)+' · Lower is closer');
      panel('Five checks', 'The filter explains the delay',r.Finding,checks(r));
      break;
    case 5:
      describe('Counterexample · Today','Same question, different cause',c.Question,
        'Investigate why SPID 142 holds the lock. Saturday’s replay does not apply to an export that is still running.',c);
      panel('Prior explanation ruled out','The histogram is current',c.Evidence.schedule,c.Evidence.plan);
      panel('Direct evidence','18 minutes blocked',c.Evidence.blocking,'SPID 142 → SPID 88 · Final runtime unknown');
      break;
    case 6:
      describe('Before & after · Same Saturday run','What did the investigation learn?',a.Question+' Both versions see the same 84-minute export.',
        'The reviewed lesson added three checks. Today the plan and histogram rule out the old explanation. The blocking chain identifies the wait.',{before:a,after:b,rephrased:r,challenge:c});
      panel('Before · export v1','Where it slowed down',a.Finding,'2 checks · '+checks(a));
      panel('After · export v2','Why it slowed down',b.Finding,'5 checks · '+checks(b));
      break;
  }
  updateLoopClock();
  if(auto)playLoop();
}
el('loopStart').onclick=()=>startLesson(false);
el('jumpCompare').onclick=()=>startLesson(true);
el('loopBack').onclick=()=>{if(chapter>0)present(chapter-1);};
el('loopNext').onclick=()=>{
  if(chapter<6)return present(chapter+1);
  closeLesson();
  el(current).focus();el(current).scrollIntoView({block:'center'});
};
el('loopPause').onclick=()=>{
  if(chapter===6)present(0,true);
  else if(running!==null)pauseLoop();
  else playLoop();
};
for(const id of ['loopDetails','coordinateList','textGuide']){
  el(id).ontoggle=()=>{if(el(id).open){pauseLoop();pause();}};
}
el('loopClose').onclick=()=>{closeLesson();el('loopStart').focus();};
mode();
// Keep the written case and links usable until the entire player has initialized.
el('textGuide').open=false;
el('sourceSlot').hidden=el('source').disabled;
el('interactiveCases').hidden=el('interactiveLoop').hidden=false;

