import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {runSuite} from '../api/ticket-lab.js';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html=read('public/control-desk-review.html');
const source=html.split('<script>')[1].split('</script>')[0];
const rules=source.slice(0,source.indexOf('const pairs='));
const run=vm.runInNewContext(rules+';evaluateRun');
for(const mode of ['normal','missing','regression'])test('Server sandbox / '+mode,()=>{
 const input=runSuite(mode),result=run(input);
 assert.equal(result.passed,mode==='normal'?7:6);
 assert.equal(result.results[3].status,mode==='normal'?'Pass':mode==='missing'?'Unknown':'Fail');
});
for(const [name,edit] of Object.entries({
 'no record':r=>r[3].record=null,
 'no history':r=>r[3].history=null,
 'no decision':r=>r[4].decisions=[],
 'unexpected closure':r=>r[3].record.state='Closed',
 'extra write':r=>r[4].history.push({sequence:24,oldState:'Closed',newState:'Closed'}),
 'worker mismatch':r=>r[3].decisions=['Closed once'],
 'bad transition':r=>r[4].history[0].oldState='Closed',
 'reopened ticket':r=>r[3].history=[{sequence:1,oldState:'Open',newState:'Closed'},{sequence:2,oldState:'Closed',newState:'Open'}]
}))test('Hold despite supplied Pass / '+name,()=>{
 const raw=runSuite('normal');edit(raw.results);assert.equal(run(raw).decision,'Hold release');
});
for(const [name,edit] of Object.entries({
 'missing case':r=>r.results.pop(),
 'duplicate ticket':r=>r.results[0].ticket=r.results[1].ticket,
 'duplicate case':r=>r.results[2].id='stop',
 'wrong receipt':r=>r.results[0].record.id='bad',
 'invalid sequence':r=>r.results[0].history[0].sequence=-1,
 'invalid id':r=>r.runId='<svg>',
 'other suite':r=>r.suite='other'
}))test('Reject invalid export / '+name,()=>{
 const raw=runSuite('normal');edit(raw);assert.throws(()=>run(raw));
});
function elements(){
 const tree={};
 const element=()=>({dataset:{},append(){},replaceChildren(){},setAttribute(){},focus(){},scrollIntoView(){}});
 return {getElementById(id){return tree[id]??=element()},querySelectorAll(){return []},querySelector:element,createElement:element};
}
test('Example pairs, reimport and timestamps',()=>{
 const context=vm.createContext({document:elements(),location:{protocol:'file:'}});
 const execute=s=>vm.runInContext(s,context);
 execute(source);
 assert.equal(execute('comparison.changes[3].change'),'Fixed');
 assert.equal(execute('sample("regressed");comparison.changes[3].change'),'Regression');
 assert.equal(execute('sample("gap");comparison.decision'),'Hold release');
 assert.equal(execute('sample("fixed");show(comparison.before,comparison.retest,"Local");comparison.retest.passed'),7);
 assert.throws(()=>execute('show(examples.normal,examples.normal,"Local")'));
 assert.equal(execute('show(examples.normal,examples.regression,"Local");comparison.decision'),'Hold release');
});
test('Inventory, simulated remediation, next action, evidence and reset',()=>{
 const document=elements(),window={};let click;
 document.addEventListener=(k,fn)=>{if(k==='click')click=fn};
 vm.runInNewContext(read('public/posture.js'),{document,window,innerWidth:1024});
 const fire=(id,dataset={})=>click({target:{closest:()=>({id,dataset})}});
 const p=window.Posture;
 assert.match(p.render(),/9\/18 passed/);
 fire('',{psAgent:'2'});assert.match(p.render(),/no accountable sponsor/);
 fire('ps-fix');assert.equal(p.report().agents[2].sponsor,'Field operations');
 fire('ps-next');assert.match(p.render(),/Assigned sites/);
 for(let i=0;i<8;i++){fire('ps-fix');fire('ps-next')}
 assert.equal(p.report().simulatedRetests.length,9);
 assert.match(p.render(),/18\/18 passed/);
 p.reset();assert.equal(p.report().agents[2].sponsor,null);
 assert.equal(p.report().simulatedRetests.length,0);
});
test('A missing receipt holds only the affected release and the owner decides after retesting',()=>{
 const document=elements(),window={};let click;
 document.addEventListener=(k,fn)=>{if(k==='click')click=fn};
 vm.runInNewContext(read('public/posture.js'),{document,window,innerWidth:1024});
 const fire=(id,dataset={})=>click({target:{closest:()=>({id,dataset})}});
 const p=window.Posture;
 const refund=()=>p.report().agents[0];
 assert.match(p.render(),/Order 2048/);
 assert.equal(refund().decision,'Hold release');
 fire('ps-unknown');fire('ps-approve');
 assert.equal(refund().ownerReview,null);assert.equal(refund().controls[5].current,'Unknown');
 for(const index of [5,1,3]){fire('',{psCheck:String(index)});fire('ps-fix')}
 assert.equal(refund().decision,'Owner review');assert.match(p.render(),/Simulate approval/);
 fire('ps-approve');assert.equal(refund().decision,'Approved in simulation');
 assert.equal(p.report().agents[1].decision,'Hold release');
 assert.equal(p.report().simulatedRetests[0].outcome,'Unknown');
 p.reset();assert.equal(refund().ownerReview,null);
});
test('Public CTA routes to a guided walkthrough with no private prototype link',()=>{
 const home=read('index.html'),form=read('public/book-a-strategy-call.html');
 assert.doesNotMatch(home,/chatgpt\.site|Chandra|£/i);
 assert.equal(home.split('topic=control-desk').length-1,2);
 const script=form.split('<script>').at(-1).split('</script>')[0];
 const document=elements();document.querySelectorAll=()=>[{},{},{}];
 document.getElementById('contact-workflow').value='';
 vm.runInNewContext(script,{URLSearchParams,document,location:{search:'?topic=control-desk'}});
 assert.match(document.getElementById('contact-workflow').value,/guided Control Desk walkthrough/);
 assert.match(document.getElementById('strategy-call-form').dataset.enquiryForm,/walkthrough/);
});
test('Next open check stays with the refund owner through the full initial walkthrough',()=>{
 const document=elements(),window={};let click;
 document.addEventListener=(k,fn)=>{if(k==='click')click=fn};
 vm.runInNewContext(read('public/posture.js'),{document,window,innerWidth:1024});
 const fire=id=>click({target:{closest:()=>({id,dataset:{}})}});
 const p=window.Posture;
 fire('ps-unknown');fire('ps-fix');
 for(let i=0;i<2;i++){
   assert.match(p.render(),/Next open check/);
   fire('ps-next');assert.match(p.render(),/Refund agent · Hold release/);fire('ps-fix')
 }
 assert.match(p.render(),/Refund agent · Owner review/);
 assert.match(p.render(),/Next agent with gaps/);
 fire('ps-defer');assert.equal(p.report().agents[0].decision,'Deferred in simulation');
 fire('ps-next');assert.match(p.render(),/Service desk agent · Hold release/);
});
