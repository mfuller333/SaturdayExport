# Michael Fuller | Saturday Export | Build the offline site from the reviewed synthetic recording.
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$recording=Get-Content learning.json -Raw
$lesson=$recording | ConvertFrom-Json
foreach($name in 'Before','After','Rephrased','Challenge'){
    $packet=$lesson.$name
    $expected=if($name -eq 'Before'){1}else{2}
    if($packet.Memories.Count -ne 1 -or $packet.Memories[0].Lesson.Id -ne 'export' -or $packet.Memories[0].Lesson.Revision -ne $expected){throw 'Unexpected memory'}
}
if ($lesson.Preview.Count -ne 24 -or $lesson.Challenge.Evidence.replay -or $lesson.Before.Evidence.plan -or !$lesson.After.Evidence.replay){throw 'Unexpected evidence'}
ConvertTo-Json -InputObject @($lesson.After.Memories) -Depth 10 | Set-Content example.json -Encoding utf8NoBOM
$html=(Get-Content index.html -Raw).Replace('src="/site.js"','src="site.js"').Replace('<option value="live">Local SQL + embeddings</option>','').Replace('<select id="source"','<select disabled id="source"')
$html | Set-Content docs/index.html -Encoding utf8NoBOM
Copy-Item morning.png docs -Force
$js=Get-Content site.js -Raw
$begin=$js.IndexOf('    const res=await fetch')
$end=$js.IndexOf('    el(''badge'')')
if($begin -lt 0 -or $end -le $begin){throw 'Check the site template'}
$js=$js.Substring(0,$begin)+"    const p=run==='today'?recording.Challenge:recording.After,answer=null;"+[Environment]::NewLine+$js.Substring($end)
$begin=$js.IndexOf('async function loadLesson(')
$end=$js.IndexOf('async function startLesson(')
if($begin -lt 0 -or $end -le $begin){throw 'Check the learning template'}
$js=$js.Substring(0,$begin)+"async function loadLesson(){return recording;}"+[Environment]::NewLine+$js.Substring($end)
$js='const recording='+$recording.Trim()+';'+[Environment]::NewLine+$js
if($js.Contains('fetch(')){throw 'Unexpected network call in replay'}
$js | Set-Content docs/site.js -Encoding utf8NoBOM
