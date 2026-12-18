# Create the public replay from the two synthetic scenarios only.
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
dotnet build -c Release
if($LASTEXITCODE){throw 'Build failed'}
$cases=[ordered]@{}
foreach ($run in 'saturday','today'){
    $json=dotnet bin/Release/net10.0/SaturdayExport.dll packet $run
    if($LASTEXITCODE){throw 'Local database and reviewed example required'}
    $packet=$json | ConvertFrom-Json
    if($packet.Memories.Count -ne 1 -or $packet.Memories[0].Lesson.Id -ne 'export' -or $packet.Memories[0].Lesson.Revision -ne 2){throw 'Unexpected memory'}
    $cases[$run]=$packet
}
$html=(Get-Content index.html -Raw).Replace('src="/site.js"','src="site.js"').Replace('<option value="live">Local SQL + embeddings</option>','').Replace('<select id="source"','<select disabled id="source"')
$html | Set-Content docs/index.html -Encoding utf8NoBOM
Copy-Item morning.png docs -Force
$js=Get-Content site.js -Raw
$begin=$js.IndexOf('    const res=await fetch')
$end=$js.IndexOf('    el(''badge'')')
if($begin -lt 0 -or $end -le $begin){throw 'Check the site template'}
$js=$js.Substring(0,$begin)+"    const p=cases[run],answer=null;"+[Environment]::NewLine+$js.Substring($end)
$js='const cases='+($cases|ConvertTo-Json -Depth 12)+';'+[Environment]::NewLine+$js
$js | Set-Content docs/site.js -Encoding utf8NoBOM
if($js.Contains('fetch(')){throw 'Unexpected network call in replay'}
