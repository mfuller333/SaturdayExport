const cases={
  "saturday": {
    "Question": "Why is the morning file taking so long?",
    "Scenario": "saturday",
    "Memories": [
      {
        "Lesson": {
          "Id": "export",
          "Revision": 2,
          "QueryKey": "daily-export",
          "Finding": "Delayed morning export file after the weekend load finished late. The latest business date was missing from the statistics histogram. Compare the plan and rule out unrelated blocking.",
          "Source": "Training case A, reviewed replay",
          "Checks": [
            "timings",
            "blocking",
            "plan",
            "schedule",
            "replay"
          ]
        },
        "Distance": 0.2755158543586731,
        "Score": 0.7244841456413269
      }
    ],
    "Evidence": {
      "timings": "05:00–06:24 Central. 84 min vs 54 min median (53, 54, 55 at similar volume). Filter 12 → 42 min. Same output rows, 15× logical reads.",
      "blocking": "20 min blocking belonged to another application. Export lock wait 4 seconds.",
      "plan": "Hash join changed to nested loops with key lookups. Estimated 800 rows, actual 1800000. Physical reads and PAGEIOLATCH_SH increased.",
      "schedule": "Statistics finished 04:30, load finished 04:52 Central. Histogram stopped at Friday.",
      "replay": "Isolated replay with original statistics: 42 min. Refreshing date statistics and recompiling: 12 min."
    },
    "Finding": "The filter accounts for all 30 extra minutes [timings]. Statistics missed the load. The plan underestimated rows by 2,250× [schedule] [plan] [replay].",
    "Unknown": "Why did the overnight load finish late?"
  },
  "today": {
    "Question": "Why is the morning file taking so long?",
    "Scenario": "today",
    "Memories": [
      {
        "Lesson": {
          "Id": "export",
          "Revision": 2,
          "QueryKey": "daily-export",
          "Finding": "Delayed morning export file after the weekend load finished late. The latest business date was missing from the statistics histogram. Compare the plan and rule out unrelated blocking.",
          "Source": "Training case A, reviewed replay",
          "Checks": [
            "timings",
            "blocking",
            "plan",
            "schedule",
            "replay"
          ]
        },
        "Distance": 0.2755158543586731,
        "Score": 0.7244841456413269
      }
    ],
    "Evidence": {
      "timings": "05:00 Central start. Still running. Typical duration 54 min. Final runtime unknown.",
      "blocking": "SPID 142 directly blocks export SPID 88. Lock wait 18 minutes.",
      "plan": "Same hash join as baseline. No observed plan change.",
      "schedule": "Load finished 04:15, statistics finished 04:30 Central. Histogram includes today."
    },
    "Finding": "SPID 142 has blocked the export for 18 minutes [blocking]. The prior plan regression is absent [plan].",
    "Unknown": "Why is SPID 142 holding the lock?"
  }
};
const el=id=>document.getElementById(id);
const promptText=el('question').value;
let current='saturday', sequence=0;
function mode(){
  const live=el('source').value==='live';
  el('toggle').hidden=!live;
  el('question').readOnly=!live;
  if(!live) el('question').value=promptText;
  el('mode').textContent=live?'Ask about the export. SQL searches local vectors. Run telemetry is simulated.':
    'Switch runs to compare the same question and recorded SQL match against two different sets of evidence.';
  investigate(current);
}
async function investigate(run){
  current=run;el('feedback').textContent='';el('quiz').hidden=el('source').value==='live';
  const seq=++sequence;
  for(const id of ['saturday','today']) el(id).setAttribute('aria-pressed',String(id===run));
  el('results').hidden=true;
  el('status').textContent='Checking evidence…';
  const live=el('source').value==='live';
  try{
    const p=cases[run],answer=null;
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
    el('results').hidden=false;el('status').textContent='';
  }catch(e){if(seq===sequence)el('status').textContent=e.message;}
}
el('source').onchange=mode;
for(const id of ['saturday','today'])el(id).onclick=()=>investigate(id);
document.querySelector('form').onsubmit=e=>{e.preventDefault();investigate(current);};
mode();

for(const button of document.querySelectorAll('[data-pick]')){
  button.onclick=()=>{
    const why=current==='saturday'?'The load finished after statistics maintenance. Only the isolated replay tests the fix.':'SPID 142 is blocking the export itself. The plan matches the baseline.';
    el('feedback').textContent=(button.dataset.pick===current?'Good call. ':'Look again. ')+why;
    el('results').scrollIntoView({block:'nearest'});
  };
}

