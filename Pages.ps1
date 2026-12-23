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
# Keep the text edition independent of scripts and use the same case and evidence as the player.
$guide=[regex]::Match($html,'(?s)<div id="guide">.*?</div>').Value
if(!$guide){throw 'Written guide missing'}
$sheet=[regex]::Match($html,'(?s)<style>.*?</style>').Value
if(!$sheet){throw 'Styles missing'}
$codec=[Globalization.CultureInfo]::InvariantCulture
$values=foreach($value in $lesson.Preview){
    $number=([double]$value).ToString('R',$codec)
    if($value -gt 0){$number='+'+$number}
    "<li>$number</li>"
}
$records=foreach($item in @('Before','After','Rephrased','Challenge')){
    $data=$lesson.$item
    $caption=switch($item){
        'Before' {'Saturday before review'}
        'After' {'Saturday after review'}
        'Rephrased' {'Saturday with a rephrased question'}
        'Challenge' {"Today's blocking case"}
    }
    $distance=([double]$data.Memories[0].Distance).ToString('F4',$codec)
    $question=[Net.WebUtility]::HtmlEncode($data.Question)
    $answer=[Net.WebUtility]::HtmlEncode($data.Finding)
    $json=[Net.WebUtility]::HtmlEncode(($data | ConvertTo-Json -Depth 12))
    $rev=$data.Memories[0].Lesson.Revision
    "<article class='record'><small>Export v$rev · Cosine distance $distance</small><h3>$caption</h3><p><b>$question</b></p><p>$answer</p><details><summary>Inspect agent JSON</summary><pre>$json</pre></details></article>"
}
$reading=@"
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Saturday Export · Written walkthrough and evidence</title>
<meta name="description" content="Read the entire investigation, SQL vector search and recorded evidence for two synthetic exports. No installation or JavaScript required.">
$sheet
</head><body>
<header><nav class="reading"><b>Saturday Export</b><a href="./#learning">Open interactive demo →</a></nav></header>
<main class="reading">
<div class="welcome" style="margin-top:22px"><strong>No installation required</strong><a href="#evidence">Jump to evidence ↓</a></div>
<article>
$($guide.Replace('<h2>','<h1>').Replace('</h2>','</h1>').Replace('<h3>','<h2>').Replace('</h3>','</h2>'))
</article>
<h2 id="evidence">How the search worked</h2>
<article>
<p>The same encoder turned each question and each approved finding into a vector. For this comparison, the revision ceiling was 1 for the first search and 2 for the second. Both searches used the same question and Saturday measurements.</p>
<pre><code>DECLARE @q vector(1024) = CAST(@query AS vector(1024));
WITH approved AS (
    SELECT Payload, Embedding, Encoder,
           ROW_NUMBER() OVER(PARTITION BY Id ORDER BY Revision DESC) AS rn
    FROM dbo.Lesson WHERE Verified=1 AND Revision&lt;=@through
)
SELECT TOP (8) Payload, VECTOR_DISTANCE('cosine',Embedding,@q) AS Distance
FROM approved WHERE rn=1 AND Encoder=@encoder
ORDER BY Distance, Payload;</code></pre>
<p>Revision 1 scored closer to the question, but revision 2 supplied better checks. The distance measures text similarity, not diagnostic accuracy.</p>
<p><a href="https://github.com/mfuller333/SaturdayExport/blob/main/MemoryStore.cs">Read the SQL search in C#</a> · <a href="https://github.com/mfuller333/SaturdayExport/blob/main/Investigation.cs">Inspect the simulated tools</a></p>
<details><summary>First 24 of 1,024 signed values in the approved revision 2 vector</summary>
<ol id="coordinateValues">$($values -join ' ')</ol></details>
</article>
<h2>Recorded evidence</h2>
<p>These synthetic investigation packets include the question, reviewed memory, tool results, conclusion and remaining uncertainty. Expand any packet to read its full contents.</p>
$($records -join [Environment]::NewLine)
<footer class="split"><a href="./#learning">Play the learning loop</a><a href="https://github.com/mfuller333/SaturdayExport/blob/main/README.md#pick-your-saturday">Run the SQL Server 2025 lab</a><a href="https://github.com/mfuller333/SaturdayExport/archive/refs/heads/main.zip">Download current source ZIP</a></footer>
</main></body></html>
"@
$reading | Set-Content walkthrough.html -Encoding utf8NoBOM
Copy-Item walkthrough.html docs -Force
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
