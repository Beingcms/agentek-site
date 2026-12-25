(function(root){
'use strict';
const engine=root.AdvisorEngine;
const refs=[
 ['NIST CSF 2.0','https://doi.org/10.6028/NIST.CSWP.29','Cybersecurity outcomes'],
 ['NIST AI RMF','https://doi.org/10.6028/NIST.AI.100-1','AI risk management functions'],
 ['OWASP Agentic Top 10','https://genai.owasp.org/top-10-for-agentic-applications-2026/','Agent risk categories'],
 ['MITRE ATLAS','https://atlas.mitre.org/','Threat scenario inspiration'],
 ['Zero Trust','https://csrc.nist.gov/pubs/sp/800/207/final','Architecture principles']
];
const roles=[
 ['Identity',[1,2],'Can the agent access this record and delegate the requested action?'],
 ['Risk',[0,4],'Is there a valid approval and someone accountable for the work?'],
 ['Control testing',[5],'Will a retried request create an extra case?'],
 ['Detection',[3],'Can the team trace each decision to an audit event?']
];
const mapping=[
 {0:'PR.AA-05',1:'MANAGE',2:'ASI02 · Tool misuse',3:'AI Agent Tool Invocation'},
 {0:'PR.AA-05',2:'ASI03 · Identity and privilege abuse',4:'Resource access per session'},
 {0:'PR.AA-05',2:'ASI03 · Identity and privilege abuse',4:'Least privilege at each handoff'},
 {0:'PR.PS-04',1:'MEASURE'},
 {0:'GV.RR-02',1:'GOVERN'},
 {1:'MEASURE',2:'ASI02 · Tool misuse',3:'AI Agent Tool Invocation'}
];
const weights=[3,3,3,2,2,1];
const method='Each failed control counts once. Approval, scope and delegation carry three points each, audit and ownership two each, duplicate protection one. Any failure holds the release. Passing all checks sends it for human review.';
const note='Illustrative mappings and risk weights for this exercise only. They do not measure compliance or certify a release.';
const pair=(run,i)=>run.checks.slice(2*i,2*i+2);
const failed=(run,i)=>pair(run,i).some(x=>!x.passed);
const score=run=>run?weights.reduce((sum,w,i)=>sum+(failed(run,i)?w:0),0):null;
const decision=run=>!run?'Run required':run.failed.length?'Hold release':'Human review required';
let active=0,filter=-1;
const reset=()=>{active=0;filter=-1;root.AgentReview?.reset()};
function report(){
 const data=root.ModelFitAdvisor.export();
 return {scope:note,architectureReview:root.AgentReview?.report(),method,maximumPoints:14,activeCandidate:data.activeCandidate,
  sources:refs.map(([name,url,scope])=>({name,url,scope})),
  trials:data.trials.map(t=>{
   const r=engine.current(t);
   return {option:t.option,optionId:t.optionId,version:t.release,decision:decision(r),riskPoints:score(r),
    controls:mapping.map((m,i)=>{
     const checks=r?pair(r,i):[],item=checks[0]||engine.exercise(t.enabled)[2*i];
     return {control:item.control,owner:item.owner,weight:weights[i],agent:roles.find(x=>x[1].includes(i))[0],
      status:!r?'Pending':failed(r,i)?'Failed':'Passed',events:checks.map(c=>c.id),
      references:Object.entries(m).map(([k,value])=>[refs[k][0],value]),action:r&&failed(r,i)?item.fix:null};
    }),
    history:t.runs.map(x=>({run:x.number,version:x.release,time:x.time,reason:x.reason,passed:x.passed,failed:x.failed,fixed:x.fixed,regressed:x.regressed,riskPoints:score(x),decision:decision(x)}))};
  })};
}
const badge=(r,ids)=>!r?'<span class="status warn">Pending</span>':ids.some(i=>failed(r,i))?'<span class="status fail">Failed</span>':'<span class="status pass">Passed</span>';
function header(ctx,r,isMap){
 const {trial,option,escape}=ctx;
 return `<div class="mf-head"><h2>${isMap?'Framework coverage':'Defensive agent swarm'}</h2>
 <p>${isMap?'Trace six sample controls to their owners, test results and selected guidance.':'Four simulated specialists review the same 12 events. Select a specialist to inspect its findings.'}</p></div>
 <div class="panel row sec-head"><div><div class="eyebrow">Configuration v${trial.release} · ${r?'Run '+r.number:trial.runs.length?'Retest due':'Baseline due'}</div>
 <h3>${escape(option.name)}</h3><a href="#purple" class="text">Change configuration</a></div>
 <button class="btn" data-sec="run">${r?'Run checks again':isMap?'Run baseline':'Run swarm review'}</button></div>`;
}
function evidence(ctx,r,i,expanded){
 const [name,area,fix,owner]=ctx.controls[i],bad=r&&failed(r,i);
 const links=Object.entries(mapping[i]).map(([k,v])=>`<a href="${refs[k][1]}" target="_blank" rel="noopener">${refs[k][0]} · ${v} ↗</a>`).join('');
 return `<details class="sec-row" ${expanded?'open':''} data-policy-row="${i}"><summary><span><b>${name}</b><small>${owner} · ${weights[i]} ${weights[i]===1?'point':'points'}</small></span>${badge(r,[i])}</summary>
 <div class="sec-detail"><p>${fix}</p>
 ${r?pair(r,i).map(c=>`<div class="mf-event"><b>${c.id} · ${c.event}</b><span>Expected · ${c.expected}</span><span class="${c.passed?'green':'amber'}">Observed · ${c.actual}</span></div>`).join(''):'<p>Run the checks to compare expected and observed decisions.</p>'}
 <div class="sec-refs">${links}</div>
 ${bad?`<button class="btn line" data-sec="fix-${i}">Apply simulated fix &amp; retest</button>`:''}</div></details>`;
}
function agents(){
 const ctx=root.ModelFitAdvisor.context(),r=engine.current(ctx.trial);
 const [label,ids,question]=roles[active];
 const wire=`<svg class="sec-wire" aria-hidden="true" viewBox="0 0 800 32" preserveAspectRatio="none"><path d="M400 0V5Q400 15 390 15H110Q100 15 100 25V32 M400 0V5Q400 15 390 15H310Q300 15 300 25V32 M400 0V5Q400 15 410 15H690Q700 15 700 25V32 M400 0V5Q400 15 410 15H490Q500 15 500 25V32"/></svg>`;
 return header(ctx,r,false)+`<section class="panel sec-graph" aria-label="Agent decisions">
 <div class="sec-source">12 synthetic events</div>${wire}
 <div class="sec-nodes">${roles.map(([name,items],i)=>`<button data-sec="agent-${i}" aria-pressed="${i===active}"><b>${name}</b>${badge(r,items)}</button>`).join('')}</div>
 ${wire}<div class="sec-gate" role="status"><b>${decision(r)}</b><span>${r?r.passed+' / 12 checks passed · '+score(r)+' / 14 risk points':'Awaiting simulated checks'}</span></div>
 <p>Fixed rules simulate the agents. No live systems are connected. A release owner reviews the result.</p></section>
 <div class="panel" id="sec-findings"><div class="eyebrow">${label} agent</div><h3>${question}</h3>
 ${ids.map(i=>evidence(ctx,r,i,true)).join('')}</div>
 <div class="secure-links"><a href="#coverage">Review framework coverage →</a><a href="#purple">Run continuous purple teaming →</a><a href="#architecture">Test agent suspension →</a></div>`;
}
function coverage(){
 const ctx=root.ModelFitAdvisor.context(),t=ctx.trial,r=engine.current(t);
 const ids=mapping.map((_,i)=>i).filter(i=>filter===-1||filter in mapping[i]);
 const count=r?ids.filter(i=>!failed(r,i)).length:0;
 return header(ctx,r,true)+`<div class="panel sec-board">
 <div class="sec-metrics" role="status"><div>Release decision<b>${decision(r)}</b></div><div>Controls passed<b>${r?6-mapping.filter((_,i)=>failed(r,i)).length:'—'} / 6</b></div><div>Risk points<b>${r?score(r):'—'} / 14</b></div></div>
 <details class="sec-method"><summary>How risk points work</summary><p>${method}</p></details>
 <p>${note}</p></div>
 <div class="panel"><div class="row"><h3>Control evidence</h3><label>Filter by reference
 <select id="sec-filter">${['All references',...refs.map(x=>x[0])].map((x,i)=>`<option value="${i-1}" ${filter===i-1?'selected':''}>${x}</option>`).join('')}</select></label></div>
 <p>${filter<0?'All sample controls':refs[filter][2]} · ${r?count+' of '+ids.length+' passed':ids.length+' awaiting review'}. Expand a control to see the mapping.</p>
 ${ids.map(i=>evidence(ctx,r,i,filter>=0)).join('')}</div>
 <div class="panel"><h3>Assurance history</h3>${!t.runs.length?'<p>Run a baseline to start the record for this configuration.</p>':t.runs.slice(-5).reverse().map(x=>`<div class="sec-log"><b>Run ${x.number} · v${x.release}</b><span>${x.passed}/12 passed · ${score(x)} risk points</span><span>${x.fixed.length} fixed · ${x.regressed.length} regressed</span></div>`).join('')}
 <p>Choose Download evidence to save the latest 30 runs per option, individual events and control mappings. The export also includes up to 20 decisions from the separate <a href="#architecture" class="text">agent suspension simulation</a>.</p></div>
 <div class="secure-links"><a href="#agents">Inspect agent decisions →</a><a href="#purple">Change policies and retest →</a></div>`;
}
root.Assurance={agents,coverage,report,score,reset};
if(typeof document==='undefined')return;
function repaint(selector,open=[]){
 const outlet=document.getElementById('outlet');
 outlet.innerHTML=location.hash==='#agents'?agents():coverage();
 open.forEach(i=>{const row=outlet.querySelector('[data-policy-row="'+i+'"]');if(row)row.open=true});
 outlet.querySelector(selector)?.focus({preventScroll:true});
}
document.addEventListener('change',e=>{
 if(e.target.id!=='sec-filter')return;
 filter=Number(e.target.value);
 repaint('#sec-filter');
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-sec]');
 if(!b||!['#coverage','#agents'].includes(location.hash))return;
 const [action,id]=b.dataset.sec.split('-');
 if(action==='agent'){
  active=Number(id);
  repaint('[data-sec="agent-'+active+'"]');
  if(innerWidth<760)document.getElementById('sec-findings').scrollIntoView({block:'nearest'});
  return;
 }
 const {trial}=root.ModelFitAdvisor.context();
 const open=Array.from(document.querySelectorAll('[data-policy-row][open]'),el=>el.dataset.policyRow);
 if(action==='fix'){
  trial.enabled[Number(id)]=true;
  trial.release++;
 }
 engine.run(trial,action==='fix'?'Individual control retest':location.hash==='#agents'?'Agent review':'Framework review');
 repaint(action==='fix'?'[data-policy-row="'+id+'"] summary':'[data-sec="run"]',open);
});
})(typeof window==='undefined'?globalThis:window);
