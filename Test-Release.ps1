param([switch]$Live,[switch]$Native,[switch]$Generate)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$zip='bin/SaturdayExport-win-x64.zip'
if((Get-FileHash $zip).Hash -ne (Get-Content "$zip.sha256").Split(' ')[0]){throw 'Checksum failed'}
$work=Join-Path (Resolve-Path bin).Path ("verify-"+[guid]::NewGuid().ToString('N'))
Expand-Archive $zip $work
Push-Location $work
$prior=$env:EXPORT_NO_BROWSER
try {
    $env:EXPORT_NO_BROWSER='1'
    $base='http://127.0.0.1:5278'
    if(Get-NetTCPConnection -LocalPort 5278 -State Listen -ErrorAction SilentlyContinue){throw 'Stop the existing lab first'}
    $proc=Start-Process -FilePath "$work/SaturdayExport.exe" -ArgumentList 'site' -WorkingDirectory $work -PassThru -WindowStyle Hidden
    foreach($attempt in 1..60){
        if($proc.HasExited){throw 'Site exited early'}
        try{$page=Invoke-WebRequest $base -TimeoutSec 3;break}catch{Start-Sleep -Seconds 1}
    }
    if(!$page -or $page.Content -notmatch 'id="headline-lab"' -or $page.Content -notmatch 'id="saveRun"'){throw 'Site did not open'}
    foreach($asset in 'morning.png','site.js'){
        if((Invoke-WebRequest "$base/$asset").RawContentLength -lt 1000){throw 'Missing asset'}
    }
    $reading=(Invoke-WebRequest "$base/walkthrough.html").Content
    if($reading -match '<script' -or $reading -notmatch 'SPID 142' -or $reading -notmatch '2,250' -or
       ($reading -split 'Inspect agent JSON').Count -ne 5 -or $page.Content -notmatch 'No installation required'){
        throw 'Missing written walkthrough or recorded evidence'
    }
    'PASS written walkthrough and homepage'
    foreach($mode in @($false,$true)){
        if($mode -and !$Live){continue}
        $loop=if($mode){Invoke-RestMethod "$base/learning" -Method Post -TimeoutSec 180}else{Invoke-RestMethod "$base/learning.json"}
        if($loop.Before.Memories[0].Lesson.Revision -ne 1 -or $loop.Before.Evidence.plan -or
           $loop.After.Memories[0].Lesson.Revision -ne 2 -or !$loop.After.Evidence.replay -or
           $loop.Rephrased.Question -eq $loop.After.Question -or $loop.Rephrased.Memories[0].Lesson.Revision -ne 2 -or
           $loop.Before.Evidence.timings -ne $loop.After.Evidence.timings -or $loop.Preview.Count -ne 24 -or
           $loop.Challenge.Evidence.replay -or $loop.Challenge.Finding -notmatch '142'){throw 'Learning comparison failed'}
        "PASS learning live=$mode"
        foreach($run in 'saturday','today'){
            $body=@{question='Why is the morning file taking so long?';run=$run;live=$mode;generate=($Generate.IsPresent -and $mode)}|ConvertTo-Json
            $response=Invoke-RestMethod "$base/investigate" -Method Post -Body $body -ContentType application/json
            $expected=if($run -eq 'saturday'){'30 extra'}else{'142'}
            if($response.packet.Finding -notmatch $expected -or $response.packet.Memories[0].Lesson.Revision -ne 2){throw 'Wrong run or revision'}
            if($Generate -and $mode){if(!$response.answer){throw 'No model output'}; $response.answer}
            "PASS $run live=$mode"
        }
    }
    $bad=Invoke-WebRequest "$base/investigate" -Method Post -ContentType application/json -Body '{}' -SkipHttpErrorCheck
    if($bad.StatusCode -ne 400){throw 'Bad input accepted'}
    $foreign=Invoke-WebRequest $base -Headers @{Origin='https://example.invalid'} -SkipHttpErrorCheck
    if($foreign.StatusCode -ne 403){throw 'Cross-origin request allowed'}
    if($Live){
        $draft=.\SaturdayExport.exe preview today | ConvertFrom-Json
        if(!$draft.dryRun -or !$draft.jira.fields.description.content -or !$draft.pagerDuty.dedup_key -or $draft.pagerDuty.dedup_key -ne $draft.resolveOnlyAfterVerification.dedup_key){throw 'Preview check failed'}
        'PASS payload previews'
        if($Native){.\SaturdayExport.exe gpu; if($LASTEXITCODE){throw 'Native distance mismatch'}}
    }
} finally {
    if($proc -and !$proc.HasExited){$proc.Kill(); $proc.WaitForExit()}
    $env:EXPORT_NO_BROWSER=$prior
    Pop-Location
}
