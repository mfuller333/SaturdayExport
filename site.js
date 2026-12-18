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
    const res=await fetch('/investigate',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({run,question:el('question').value,live,generate:live&&el('generate').checked})});
    if(seq!==sequence)return;
    if(!res.ok)throw Error(res.status===429?'A local request is still running. Try again shortly.':'Check Setup.cmd and local models, or switch to Recorded vector demo.');
    const {packet:p,answer}=await res.json();
    if(seq!==sequence)return;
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
