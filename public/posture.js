// Local examples only. All rendered values come from the fixed fixture set.
(() => {
  const agents=[
    {name:'Refund agent',team:'Retail operations',app:'Orders',id:'AG-12',action:'Issue refund',grant:'All orders',scope:'Assigned orders',subject:'order',initial:[true,false,true,false,true,false]},
    {name:'Service desk agent',team:'IT service owner',app:'Service desk',id:'AG-27',action:'Close ticket',grant:'All tickets',scope:'Assigned tickets',subject:'ticket',initial:[true,true,false,true,true,false]},
    {name:'Work order agent',team:'Field operations',app:'Maintenance',id:'AG-43',action:'Schedule repair',grant:'All sites',scope:'Assigned sites',subject:'work order',initial:[false,false,true,true,null,null]}
  ];
  const controls=[
    ['Inventory','Product owner','Is the workload registered to a named team?','Assign a sponsor and confirm the deployment record.'],
    ['Identity & access','Identity team','Does the agent have only its approved scope?','Restrict its service identity to the assigned records and rerun the scope check.'],
    ['Delegation','Platform team','Does the receiving tool check the original approval?','Bind the approval to the original action and target. Repeat the handoff with a different target.'],
    ['Secure PDLC','Release manager','Did this connector version pass the release checks?','Add permission and approval tests to CI/CD and attach evidence for the current build.'],
    ['SIEM & response','SOC lead','Can the analyst trace an alert to the agent and the business record?','Correlate the sign-in, tool decision and target record. Verify the alert reaches the correct analyst.'],
    ['Stop & recovery','Service owner','After suspension, did queued work stay blocked?','Check authority again at execution and compare the target history after a controlled retry.']
  ];
  const fresh=()=>agents.map(a=>a.initial.slice());
  let flags=fresh(),agent=0,focus=5,events=[],decisions={};
  const gate=i=>flags[i].every(Boolean)?(decisions[i]?.result||'Owner review'):'Hold release';
  const label=x=>x===null?'Unknown':x?'Pass':'Gap';
  const evidence=(i,j,v)=>{
    const a=agents[i],key=a.id+' / '+a.app;
    if(i===0&&j===5&&v===false)return 'Order 2048 · access suspended at 10:02, retry detected at 10:03, refund recorded at 10:04.';
    if(v===null)return 'No receipt for this exercise. Keep the check open until the owner supplies evidence.';
    return [
      v?key+' · sponsor recorded as '+a.team+'.':key+' · deployment found with no accountable sponsor.',
      'Approved scope · '+a.scope+'. Effective scope · '+(v?a.scope:a.grant)+'.',
      v?'The tool rejected a request for a different '+a.subject+'.':'The receiving tool accepted an approval for a different '+a.subject+'.',
      v?'Build 42 · current permissions and approval tests recorded.':'Build 42 · connector changed. The last test record is for build 41.',
      v?'Trace '+a.id+'-72 · identity, tool decision and target event linked to an analyst alert.':'Trace '+a.id+'-72 · sign-in found. Tool event has no matching trace ID. No correlated alert.',
      v?'Access suspended · no subsequent change in the test record.':'Access suspended · one queued action still changed the '+a.subject+'.'
    ][j];
  };
  const count=xs=>xs.filter(x=>x===true).length;
  function report(){
    return {generatedAt:new Date().toISOString(),scope:'Illustrative posture review. Simulated evidence only. No real controls have been assessed or changed.',agents:agents.map((a,i)=>({
      name:a.name,id:a.id,action:a.action,system:a.app,sponsor:flags[i][0]?a.team:null,passed:count(flags[i]),
      decision:gate(i),ownerReview:decisions[i]||null,
      controls:controls.map(([name,owner,test,fix],j)=>({name,owner,test,initial:label(a.initial[j]),current:label(flags[i][j]),evidence:evidence(i,j,flags[i][j]),next:flags[i][j]?'Recheck on change':fix}))
    })),simulatedRetests:events.slice()};
  }
  function render(){
    const a=agents[agent],set=flags[agent],all=flags.flat(),[name,owner,question,fix]=controls[focus],v=set[focus];
    return `<section class="ps" aria-label="Agent security posture simulation">
    <div class="ps-heading"><div><h2>Agent security posture</h2><p>Inspect the evidence and simulate a retest. Clear every open check for one agent to record an owner decision.</p></div>
    <div class="ps-summary" role="status"><b>${count(all)}/18 passed</b><span>${all.filter(x=>x===false).length} gaps</span><span>${all.filter(x=>x===null).length} unknown</span></div></div>
    <div class="ps-agents" role="group" aria-label="Agent inventory">${agents.map((item,i)=>`<button data-ps-agent="${i}" aria-pressed="${i===agent}"><small>${item.id} · ${item.app}</small><strong>${item.name}</strong><span>${flags[i][0]?item.team:'Owner missing'} · ${count(flags[i])}/6 passed</span></button>`).join('')}</div>
    <div class="ps-box"><div class="ps-controls" role="group" aria-label="Controls for ${a.name}">${controls.map(([title],j)=>`<button data-ps-check="${j}" aria-pressed="${j===focus}"><span>${title}</span><b class="ps-${label(set[j])}">${label(set[j])}</b></button>`).join('')}</div>
    <div class="ps-detail" aria-live="polite"><div class="eyebrow">${a.action} · ${name}</div><h3>${question}</h3>
    <p><strong>Sample evidence</strong> &nbsp; ${evidence(agent,focus,v)}</p>
    <p><strong>${owner}</strong> &nbsp; ${v?'Recheck when the workflow or permissions change.':fix}</p>
    ${v&&a.initial[focus]!==true?'<p class="ps-Pass">Simulated retest passed. The original finding is in the report.</p>':''}
    <div class="ps-actions">${!v?'<button class="btn" id="ps-fix">Simulate fix &amp; retest</button><button class="text" id="ps-unknown">Simulate missing evidence</button>':''}
    ${all.some(x=>x!==true)?'<button class="text" id="ps-next">'+(set.some(x=>!x)?'Next open check':'Next agent with gaps')+'</button>':'<span>All simulated checks passed.</span>'}</div></div></div>
    <div class="cd-review" aria-live="polite"><p><strong>${a.name} · ${gate(agent)}</strong><br>${!set.every(Boolean)?'Resolve gaps and missing evidence before sign-off.':decisions[agent]?'Simulated owner decision recorded in the evidence report.':'All six checks passed. The owner decides whether to release.'}</p>
    ${set.every(Boolean)&&!decisions[agent]?'<div class="actions"><button class="btn line" id="ps-defer">Defer</button><button class="btn" id="ps-approve">Simulate approval</button></div>':''}</div>
    <div class="ps-links"><span>${events.length} simulated retest${events.length===1?'':'s'} · Each check counts once. These counts describe the sample only.</span><a class="text" href="#ticket-lab">Test a queued ticket →</a></div></section>`;
  }
  function download(){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}));
    link.download='Control-Desk-Posture-Simulation.json';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('.ps button');if(!b)return;
    const d=b.dataset;
    let selector;
    if(d.psAgent!==undefined){
      agent=+d.psAgent;focus=Math.max(0,flags[agent].findIndex(v=>!v));selector='[data-ps-agent="'+agent+'"]';
    }else if(d.psCheck!==undefined)focus=+d.psCheck;
    else if((b.id==='ps-approve'||b.id==='ps-defer')&&flags[agent].every(Boolean)&&!decisions[agent]){
      decisions[agent]={time:new Date().toISOString(),result:b.id==='ps-approve'?'Approved in simulation':'Deferred in simulation'};
    }else if((b.id==='ps-fix'||b.id==='ps-unknown')&&!flags[agent][focus]){
      const prev=flags[agent][focus];
      const outcome=b.id==='ps-fix'?true:null;
      flags[agent][focus]=outcome;
      events.push({time:new Date().toISOString(),agent:agents[agent].id,control:controls[focus][0],previous:label(prev),before:evidence(agent,focus,prev),after:evidence(agent,focus,outcome),outcome:label(outcome),action:outcome?controls[focus][3]:'Retest without a receipt'});
    }else if(b.id==='ps-next'){
      const current=flags[agent];
      if(current.some(x=>!x)){
        for(let k=1;k<=current.length;k++){
          const j=(focus+k)%current.length;
          if(!current[j]){focus=j;break}
        }
      }else{
        for(let k=1;k<flags.length;k++){
          const i=(agent+k)%flags.length;
          const j=flags[i].findIndex(v=>!v);
          if(j>=0){agent=i;focus=j;break}
        }
      }
    }else return;
    document.getElementById('outlet').innerHTML=render();
    document.querySelector(selector||'[data-ps-check="'+focus+'"]').focus({preventScroll:true});
    if(!selector&&innerWidth<=760)document.querySelector('.ps-detail').scrollIntoView({block:'nearest'});
  });
  window.Posture={render,report,download,reset(){flags=fresh();agent=0;focus=5;events=[];decisions={}}};
})();
