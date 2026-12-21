# Run with PowerShell 7 from a clean checkout after init and review.
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$target='bin/release-kit'
dotnet publish SaturdayExport.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o $target
if ($LASTEXITCODE) {throw 'Publish failed'}
$files='SaturdayExport.exe','Start.cmd','Setup.cmd','README.md','INTEGRATIONS.md','morning.png','index.html','walkthrough.html','site.js','example.json','learning.json'
foreach($name in $files | Select-Object -Skip 1){Copy-Item -LiteralPath $name -Destination $target -Force}
foreach($native in 'ExportCpu.dll','ExportGpu.dll'){
    if(Test-Path "bin/native/$native"){Copy-Item "bin/native/$native" $target -Force; $files+=$native}
}
New-Item -ItemType Directory -Path "$target/native","$target/examples" -Force | Out-Null
Copy-Item native/cosine.cu,native/cosine.cpp,native/Build.cmd "$target/native" -Force
Copy-Item NativeCompare.cs,MemoryStore.cs,LearningReplay.cs,Investigation.cs "$target/examples" -Force
$files+='native','examples'
$zip='bin/SaturdayExport-win-x64.zip'
Compress-Archive -LiteralPath ($files | ForEach-Object {Join-Path $target $_}) -DestinationPath $zip -Force
"$((Get-FileHash $zip).Hash)  SaturdayExport-win-x64.zip" | Set-Content "$zip.sha256" -Encoding ascii
Get-Item $zip | Select-Object Name,Length
