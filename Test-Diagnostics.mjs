// Michael Fuller | Saturday Export | Local stdio protocol and SQL integration checks
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
const child=process.argv[2]?spawn(process.argv[2],['mcp']):spawn('dotnet',['bin/Release/net10.0/SaturdayExport.dll','mcp']);
child.stderr.pipe(process.stderr);
const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
const timer=setTimeout(()=>child.kill(),95000);
let id=0;
async function call(method,params){
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method,id:++id,params})+'\n');
  const result=JSON.parse((await lines.next()).value);
  assert.equal(result.id,id);
  assert.ok(!result.error,JSON.stringify(result.error));
  return result.result;
}
try {
  await call('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'local-check',version:'1'}});
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
  const {tools}=await call('tools/list',{});
  assert.deepEqual(tools.map(t=>t.name).sort(),['active_requests','query_history','search_lessons','session_sample']);
  let ids=[];
  for(const t of tools.sort((a,b)=>a.name.localeCompare(b.name))){
    const result=await call('tools/call',{name:t.name,arguments:t.name==='search_lessons'?{question:'Why did the weekend extract finish late?'}:{}});
    assert.ok(!result.isError,JSON.stringify(result.content));
    const text=result.content[0].text;
    assert.doesNotMatch(text,/sql_text|login_name|query_plan|host_name/i);
    if(t.name==='search_lessons')assert.equal(JSON.parse(text)[0].Revision,2);
    else if(t.name==='session_sample' && text.startsWith('Unavailable')){
      console.log('SKIP optional procedure missing');continue;
    }else {
      const rows=JSON.parse(text).rows;
      assert.ok(rows.length<=20);
      if(t.name==='active_requests')ids=rows.map(r=>r.session_id);
      if(t.name==='session_sample' && process.env.EXPORT_CHECK_WAIT==='1')assert.ok(rows.some(r=>ids.includes(r.session_id)));
      console.log(t.name,rows.length,'rows',Object.keys(rows[0]??{}));
      if(rows.length && t.name!=='query_history')assert.ok('session_id' in rows[0]);
    }
    console.log('PASS',t.name);
  }
}finally{clearTimeout(timer);child.stdin.end();child.kill();}
