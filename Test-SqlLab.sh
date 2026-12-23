#!/usr/bin/env bash
# Disposable SQL Server 2025 + Ollama on loopback. Run at repository root.
set -euo pipefail
[[ "${EXPORT_INSTANCE:-}" == CI && -n "${MSSQL_SA_PASSWORD:-}" ]] || {
  echo 'Use the isolated CI containers for this test.' >&2
  exit 1
}
export DOTNET_NOLOGO=1 DOTNET_CLI_TELEMETRY_OPTOUT=1 EXPORT_NO_BROWSER=1
dotnet build SaturdayExport.csproj -c Release
dotnet build database/SaturdayExportLab.sqlproj -c Release -p:UseTaskHostFactory=false
node --check site.js
node --check docs/site.js
node Test-Replay.mjs

# New process per command proves that the history survives a C# restart.
lab=(dotnet bin/Release/net10.0/SaturdayExport.dll)
"${lab[@]}" init
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
const dll='bin/Release/net10.0/SaturdayExport.dll';
const run=(...args)=>execFileSync('dotnet',[dll,...args],{encoding:'utf8',timeout:180000}).trim();
const data=(...args)=>JSON.parse(run(...args));
const initial=data('investigate','saturday');
assert.equal(initial.Packet.Memories[0].Lesson.Revision,1);
assert.equal(initial.Packet.Memories[0].Lesson.Id,'export');
assert.deepEqual(Object.keys(initial.Packet.Evidence),['timings','blocking']);
console.log('PASS initial investigation retrieved v1 with two checks');
run('review');
console.log(run('check'));
const after=data('investigate','saturday');
const today=data('investigate','today','Why did the weekend extract finish late?');
assert.equal(after.Packet.Memories[0].Lesson.Revision,2);
assert.equal(today.Packet.Memories[0].Lesson.Revision,2);
assert.equal(Object.keys(after.Packet.Evidence).length,5);
assert.ok(after.Packet.Evidence.replay);
assert.match(today.Packet.Finding,/142/);
assert.ok(!today.Packet.Evidence.replay);
const loop=data('loop');
assert.equal(loop.Preview.length,24);
assert.equal(loop.Before.Memories[0].Lesson.Revision,1);
assert.equal(loop.After.Memories[0].Lesson.Revision,2);
assert.ok(!loop.Challenge.Evidence.replay);
console.log('PASS reviewed recall, rephrased question and the blocking counterexample');
run('init');
for(const result of [initial,after,today])
  assert.deepEqual(data('show',String(result.RunId)),result.Packet);
assert.deepEqual(data('history').map(row=>row.Revision),[2,2,1]);
console.log('PASS SQL history kept both revisions and the original evidence across restarts');

const server=spawn('dotnet',[dll,'site'],{stdio:['ignore','ignore','inherit']});
try {
  const base='http://127.0.0.1:5278';
  for(let attempt=0;;attempt++){
    assert.equal(server.exitCode,null,'Temporary web host exited');
    try { if((await fetch(base)).ok)break; } catch {}
    if(attempt>=50)throw Error('Temporary web host did not start');
    await delay(200);
  }
  const post=(live,save)=>fetch(base+'/investigate',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({run:'today',question:initial.Packet.Question,live,save,generate:false})});
  assert.equal((await post(false,true)).status,400);
  const demo=await post(false,false);
  assert.equal(demo.status,200);
  assert.equal((await demo.json()).runId,null);
  assert.equal(data('history').length,3);
  const live=await post(true,true);
  assert.equal(live.status,200);
  const saved=await live.json();
  assert.ok(saved.runId>today.RunId);
  assert.deepEqual(data('show',String(saved.runId)),saved.packet);
  assert.equal(data('history').length,4);
  console.log('PASS recorded demo cannot write, live web report saved by explicit request');
} finally { server.kill(); }
JS
