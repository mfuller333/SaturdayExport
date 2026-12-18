import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Minimal DOM fixture keeps the public replay checks independent of database and model services.
const html=readFileSync('docs/index.html','utf8');
const createElement=()=>({append(){},replaceChildren(){},setAttribute(){},scrollIntoView(){}});
const nodes=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],createElement()]));
const picks=[...html.matchAll(/data-pick="([^"]+)"/g)].map(m=>({dataset:{pick:m[1]}}));
const getElementById=id=>nodes.get(id);
const document={getElementById,createElement,querySelectorAll:()=>picks,querySelector:createElement};
runInNewContext(readFileSync('docs/site.js','utf8'),{document});
for(const run of ['saturday','today']){
    await nodes.get(run).onclick();
    const packet=JSON.parse(nodes.get('packet').textContent);
    assert.equal(packet.Scenario,run);
    assert.equal(packet.Memories[0].Lesson.Revision,2);
    assert.equal(nodes.get('results').hidden,false);
    assert.match(nodes.get('summary').textContent,run==='saturday'?/30 extra/:/142/);
    assert.equal(picks.length,3);
    for(const button of picks){
        button.onclick();
        assert.equal(nodes.get('feedback').textContent.startsWith('Good call'),button.dataset.pick===run);
    }
    console.log('PASS',run,'and all 3 hypotheses');
}
