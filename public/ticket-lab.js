(() => {
  const get=id=>document.getElementById('tl-'+id);
  const modes=Array.from(document.querySelectorAll('#ticket-panel [data-mode]'));
  const prompts={
    regression:'Run the checks to see whether a late change reaches the ticket after suspension.',
    normal:'Run without the added fault. Confirm that approved work completes once and stopped work stays blocked.',
    missing:'Withhold one final ticket receipt. Check whether incomplete evidence holds the release.'
  };
  let report=null,mode='regression',active=null;
  const tag=(name,text,cls)=>{
    const n=document.createElement(name);
    if(cls)n.className=cls;
    n.textContent=text;
    return n;
  };
  function inspect(row){
    const out=get('trace');
    for(const b of get('checks').children)b.setAttribute('aria-pressed',String(b.dataset.test===row.id));
    out.replaceChildren(tag('div',row.ticket+'  /  '+row.title,'tl-id'));
    const facts=tag('div','','tl-facts');
    const data=[['Expected',row.expected],['Recorded',row.record?.state??'Unknown'],['Changes',row.history?.length??'Unknown']];
    for(const [key,value] of data){
      const cell=tag('div','');
      cell.append(tag('span',key),tag('strong',value));
      facts.append(cell);
    }
    out.append(facts);
    const list=tag('ol','','tl-timeline');
    row.trace.forEach(event=>{
      const li=tag('li','');
      li.append(tag('b',event.label),tag('span',event.detail));
      list.append(li);
    });
    out.append(list);
  }
  function status(message,tone=''){
    get('status').textContent=message;
    get('status').dataset.tone=tone;
  }
  function render(data){
    const checks=get('checks');
    checks.replaceChildren();
    for(const row of data.results){
      const b=tag('button','');
      b.type='button'; b.dataset.test=row.id;
      b.append(tag('span',row.title),tag('b',row.status,'tl-'+row.status));
      b.onclick=()=>inspect(row);
      checks.append(b);
    }
    const clean=data.passed===7;
    const why=clean?'The owner can review the results.':data.mode==='missing'?'One ticket outcome is unknown.':'A stopped job has a late closure in its record.';
    status(data.decision+' · '+data.passed+'/7 passed. '+why,clean?'pass':'hold');
    get('runid').textContent='Run '+data.runId.slice(0,8)+' · '+new Date(data.time).toLocaleString();
    get('results').hidden=false;
    inspect(data.results.find(x=>x.id==='stop'));
  }
  async function run(){
    report=null;
    get('results').hidden=true;
    modes.forEach(b=>b.disabled=true);
    get('run').disabled=true;
    get('run').textContent='Checking…';
    status('Running seven ticket checks and reading the stored history…');
    const controller=new AbortController();
    active=controller;
    const timer=setTimeout(()=>controller.abort(),15000);
    try {
      const r=await fetch('/api/ticket-lab?mode='+mode,{cache:'no-store',signal:controller.signal});
      if(!r.ok)throw new Error();
      const data=await r.json();
      if(active!==controller)return;
      if(data.mode!==mode||data.results.length!==7)throw new Error();
      render(data);
      report=data;
    } catch {
      if(active!==controller)return;
      get('results').hidden=true;
      status('No result available. The sandbox could not complete this run. Please retry.','hold');
    } finally {
      clearTimeout(timer);
      if(active===controller){
        active=null;
        get('run').disabled=false;
        get('run').textContent=report?'Run again':'Retry checks';
        modes.forEach(b=>b.disabled=false);
      }
    }
  }
  document.getElementById('reset').addEventListener('click',()=>{
    active?.abort();
    active=null;
    report=null;
    mode='regression';
    get('results').hidden=true;
    get('run').disabled=false;
    get('run').textContent='Run 7 checks';
    modes.forEach(b=>{
      b.disabled=false;
      b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    });
    status(prompts[mode]);
  });
  get('run').onclick=run;
  for(const b of modes)b.onclick=()=>{
    mode=b.dataset.mode;
    modes.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    if(report)run();
    else {status(prompts[mode]);get('run').textContent='Run 7 checks';}
  };
  get('download').onclick=()=>{
    if(!report)return;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    a.download='agentek-ticket-'+mode+'-'+report.runId.slice(0,8)+'.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  };
})();
