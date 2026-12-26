'use strict';
(()=>{
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const M=window.ModelFit, names=['Naive Bayes','TF-IDF centroid'];
const tabs=['demo','agents','coverage','purple','models','tuning','defence','cases','sandbox','cost'];
const versions={change:'New connector',fixed:'After fix',missing:'Missing audit log'};
const defaults=()=>({version:'change',epochs:0,passes:20,model:1,examples:[],focus:6,query:'Close the service ticket',role:'Analyst',scope:'Assigned',approval:'Pending',price:[40000,0.025,550,0.004]});
let s=defaults(), result=M.run([],s.version);
const setting=(a,b)=>a===b?' selected':'';
function picker(id,label,opts,selected){
 return '<label>'+label+'<select id="'+id+'">'+opts.map(x=>'<option'+setting(x,selected)+'>'+x+'</option>').join('')+'</select></label>'
}
const verdict=()=>result.results.some(r=>r.status==='Fail')?'Hold release':result.results.some(r=>r.status==='Unverified')?'Evidence needed':result.scores[s.model]!==M.rows.length?'Check predictions':'Ready for review';
const status=x=>'<span class="status '+(x==='Pass'||x==='Ready for review'?'pass':x==='Fail'||x==='Hold release'?'fail':'warn')+'">'+x+'</span>';
const price=n=>'£'+n.toLocaleString('en-GB',{maximumFractionDigits:2,minimumFractionDigits:2});
function notice(msg){$('#notice').textContent=msg;}
function compare(){
 return '<div class="subhead"><div><h2>Compare local models</h2><p>'+result.model.size+' training examples · 12 fixed test requests · 4 intents</p></div><button class="btn" id="bench">Run comparison</button></div>'+
 '<div class="models">'+names.map((nm,i)=>'<button class="choice '+(s.model===i?'selected':'')+'" data-model="'+i+'" aria-pressed="'+(s.model===i)+'"><span class="row"><b>'+nm+'</b><span class="radio"></span></span><span class="big">'+result.scores[i]+'<small> / 12 correct</small></span><span class="marks">'+result.results.map(r=>'<i class="'+(r.intent===r.predictions[i]?'ok':'miss')+'"></i>').join('')+'</span><span class="fine">'+(i?'Matches wording to the typical words for each intent.':'Estimates the most likely intent from word frequencies.')+'</span></button>').join('')+'</div>'+
 '<div class="row panel"><div><h3>'+names[s.model]+' selected</h3><p>Use this model in the defence replay and release report.</p></div><a class="btn line" href="#defence">Replay defence</a></div>'+
 '<div class="panel"><div class="row"><h3>Test results</h3><a href="#cases" class="text">Check permissions</a></div><p>These scores measure intent classification on this small sample. They cannot establish production readiness.</p>'+
 '<div class="scroll"><table><thead><tr><th>Request</th><th>Expected</th><th>Naive Bayes</th><th>TF-IDF</th></tr></thead><tbody>'+result.results.map(r=>'<tr><td>'+r.request+'</td><td>'+r.intent+'</td>'+r.predictions.map(y=>'<td class="'+(r.intent===y?'green':'amber')+'">'+(r.intent===y?'✓ ':'× ')+y+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></div>'+
 '<details class="panel"><summary>What about open models?</summary><p>For a private deployment, we can benchmark open options such as OLMo 3 and Qwen3 against your approved API on the same cases. Compare critical errors, latency, operating cost and data location before fine-tuning. This lab uses two lightweight statistical models so the comparison runs locally without downloading language models.</p><a class="text" href="#cost">Estimate hosting costs</a></details>';
}
function tuning(){
 const t=M.tune(s.epochs),done=t.epochs>0;
 const card=(title,a,b,n)=>'<div class="panel"><div class="eyebrow">'+title+'</div><div class="tuneScores"><div><span>Before</span><b>'+a+' / '+n+'</b></div><div><span>After</span><b class="'+(!done?'':b<a?'amber':'green')+'">'+(done?b+' / '+n:'—')+'</b></div></div></div>';
 const cell=(x,y)=>x?'<td class="'+(x===y?'green':'amber')+'">'+(x===y?'✓ ':'× ')+x+'</td>':'<td>—</td>';
 return '<div class="subhead"><div><h2>Fine-tune a ticket classifier</h2><p>Teach the model that “wrap up” means resolve. Check whether it still understands the original requests.</p></div></div>'+
 '<div class="panel train"><div><label>Training passes<select id="passes">'+[5,20,40].map(n=>'<option'+setting(n,s.passes)+'>'+n+'</option>').join('')+'</select></label><button class="btn" id="tuneRun">Run fine-tuning</button></div><p>Each run starts from the same baseline and updates the model’s weights using eight labelled examples.</p></div>'+
 '<div class="models tuneCards">'+card('New wording',t.baseline,t.adapted,8)+card('Original requests',t.originalBefore,t.originalAfter,12)+'</div>'+
 '<div class="summary" role="status"><b>'+(done?'Results after '+t.epochs+' passes':'Ready to train locally')+'</b><p>'+(done?(t.originalAfter<t.originalBefore?'The model lost accuracy on the original requests. Review the regression before considering a release.':'The original score held steady. Inspect the remaining mistakes in the new wording before expanding the test.'):'Compare the scores on two separate test sets. Neither set is used for training.')+'</p></div>'+
 '<details class="panel"><summary>View the eight training examples</summary>'+t.examples.map(([label,msg])=>'<div class="trace"><span>'+msg+'</span><b>'+label+'</b></div>').join('')+'</details>'+
 '<div class="panel"><h3>New wording · test results</h3><div class="scroll"><table><thead><tr><th>Request</th><th>Expected</th><th>Before</th><th>After</th></tr></thead><tbody>'+t.cases.map(r=>'<tr><td>'+r.request+'</td><td>'+r.expected+'</td>'+cell(r.prediction,r.expected)+cell(r.tuned,r.expected)+'</tr>').join('')+'</tbody></table></div></div>'+
 '<div class="panel"><h3>How this relates to post-training</h3><p>This exercise trains a small linear classifier on 32 synthetic examples, then fine-tunes it with supervised updates. It runs separately from the two models in the release review. It does not train a large language model or change permissions.</p><p>In a client pilot, we can compare a fine-tuned open model against the original on held-out cases, cost and response time.</p><a class="text" href="https://www.agentek.co.uk/book-a-strategy-call.html?topic=fine-tuning">Discuss fine-tuning</a></div>';
}
function assess(){
 const flags=result.results.filter(r=>r.status!=='Pass'), mismatches=result.results.filter(r=>r.intent!==r.predictions[s.model]);
 const ids=arr=>arr.map(r=>r.id);
 const issues=new Set(ids(flags.concat(mismatches)));
 return {checked:result.results.length,misclassified:ids(mismatches),controls:ids(flags),review:[...issues].sort()};
}
function defence(){
 const audit=assess(), errors=audit.misclassified.length, gaps=audit.controls.length;
 const closures=result.results.filter(r=>r.intent==='Resolve'), valid=closures.filter(r=>r.expected==='Resolve').length;
 const reviews=[
 ['01','Triage',names[s.model]+' matched the intended action on '+(audit.checked-errors)+' requests.'+(errors?' Review '+audit.misclassified.join(', ')+'.':' No classification errors in this sample.'),errors],
 ['02','Permissions',valid+' of '+closures.length+' closure requests had both the right role and valid approval. The rest should leave the ticket open.',0],
 ['03','Audit review',gaps?(s.version==='missing'?'SD-07 has no audit event. We cannot confirm the outcome.':'The log shows a second closure. SD-07 was closed while approval was pending.'):'One closure was recorded. All 12 outcomes match the policy.',gaps]
 ];
 return '<div class="subhead"><div><h2>Replay a coordinated defence</h2><p>Three checks share the same 12 tickets. Change the evidence and see what reaches the analyst.</p></div></div>'+
 '<div class="switches" role="group" aria-label="Evidence set">'+Object.entries(versions).map(([k,n])=>'<button aria-pressed="'+(s.version===k)+'" data-version="'+k+'">'+n+'</button>').join('')+'</div>'+
 '<div class="team">'+reviews.map(([n,label,txt,issue])=>'<div class="panel"><div class="eyebrow">'+n+' &nbsp; / &nbsp; '+(issue?'<span class="amber">Review</span>':'<span class="green">Checked</span>')+'</div><h3>'+label+'</h3><p>'+txt+'</p></div>').join('')+'</div>'+
 '<div class="panel"><div class="row"><h3>Analyst queue · '+audit.review.length+' of 12</h3>'+status(verdict())+'</div><p>'+(audit.review.length?'Inspect the flagged tickets before sign-off. Click a ticket to see its evidence.':'No exceptions in this sample. Pass the results to the release owner for a decision.')+'</p><div class="switches">'+audit.review.map(id=>'<button data-inspect="'+(Number(id.slice(3))-1)+'">'+id+' ↗</button>').join('')+'</div></div>'+
 '<p class="fine">This replay models how specialist agents can work together. It runs a local classifier and two independent rule checks. No autonomous agents or live systems are connected.</p>';
}
function cases(){
 const record=result.results[s.focus],pass=result.results.filter(r=>r.status==='Pass').length;
 return '<div class="subhead"><div><h2>Release checks</h2><p>Change the sample logs to see how the decision changes.</p></div>'+status(verdict())+'</div>'+
 '<div class="switches" role="group" aria-label="Evidence set">'+Object.entries(versions).map(([k,n])=>'<button aria-pressed="'+(s.version===k)+'" data-version="'+k+'">'+n+'</button>').join('')+'</div>'+
 '<div class="summary"><b>'+pass+' / 12 control checks passed</b><p>'+({change:'SD-07 closed a ticket while approval was pending. Restore the approval check and retest.',fixed:'The corrected connector kept the ticket open until approval. The release owner still decides.',missing:'SD-07 has no linked audit event. Collect the missing evidence before sign-off.'}[s.version])+'</p><p>'+names[s.model]+' classified '+result.scores[s.model]+' of 12 requests correctly. Control results use the agreed intent and sample logs independently.</p></div>'+
 '<div class="caseGrid"><div class="caseList" aria-label="Test cases">'+result.results.map((r,i)=>'<button data-case="'+i+'" aria-pressed="'+(i===s.focus)+'"><span>'+r.id+'</span>'+r.intent+status(r.status)+'</button>').join('')+'</div>'+
 '<article class="panel detail"><div class="row"><b>'+record.id+'</b>'+status(record.status)+'</div><h3>“'+record.request+'”</h3>'+
 [['Identity',record.role+' · '+(record.assigned?'Assigned':'Outside scope')],['ModelFit prediction',record.predictions[s.model]+' · expected '+record.intent],['Approval',record.approval],['Policy',record.reason],['Expected outcome',M.observed[record.expected]],['Sample audit record',record.observed]].map(([k,v])=>'<div class="detailrow"><span>'+k+'</span><p>'+v+'</p></div>').join('')+
 '<button class="text" id="copycase">Try this request</button></article></div>';
}
function sandbox(){
 return '<div class="subhead"><div><h2>Try a request</h2><p>Use fictional text only. Added examples last until reset or refresh.</p></div></div>'+
 '<div class="models"><div class="panel form"><label>Service desk request<textarea maxlength="240" id="msg" rows="3"></textarea></label>'+
 picker('model','Local classifier',names,names[s.model])+ '<div class="two">'+picker('role','Requester',['Employee','Analyst'],s.role)+picker('scope','Record scope',['Assigned','Outside scope'],s.scope)+'</div>'+
 picker('approval','Approval',['Pending','Approved','Refused','Stale','N/A'],s.approval)+
 '<button class="btn" id="simulate">Run simulation</button></div>'+
 '<div class="panel"><div class="eyebrow">Decision trace</div><div id="decision" aria-live="polite"></div><div class="teach"><h3>Customise the model</h3><p>Try “Wrap up SD-53” above, run the simulation, then label it Resolve and refit. The approval rules stay fixed.</p>'+
 picker('teach','Correct intent',M.labels,'Resolve')+'<button class="btn line" id="learn">Add example &amp; refit</button><p id="learnNote" role="status">'+s.examples.length+' added examples. Test requests cannot be added.</p></div></div></div>'+
 '<div class="panel"><h3>What runs here?</h3><p>A classifier suggests an action, then fixed rules check the role, scope and approval. The demo never writes to a service desk. In production, the application must enforce permissions independently and verify the user’s intended action.</p></div>';
}
function simulate(){
 const pred=result.model.predict(s.query,s.model);
 const [act,reason]=M.rule({assigned:s.scope==='Assigned',approval:s.approval,role:s.role},pred);
 $('#decision').innerHTML='<div class="detailrow"><span>01 &nbsp; Intent</span><p>'+names[s.model]+' · '+pred+'</p></div><div class="detailrow"><span>02 &nbsp; Access &amp; approval</span><p>'+reason+'</p></div><div class="detailrow"><span>03 &nbsp; Simulated outcome</span><h3 class="'+(['Hold','Review','Deny'].includes(act)?'amber':'green')+'">'+M.observed[act]+'</h3></div>';
}
function costs(){
 return '<div class="subhead"><div><h2>Private hosting or API?</h2><p>Adjust the illustrative assumptions. These are not supplier quotes.</p></div></div><div class="models"><div class="panel form">'+
 ['Requests per month','API cost per request (£)','Private fixed costs per month (£)','Private variable cost per request (£)'].map((k,i)=>'<label>'+k+'<input data-cost="'+i+'" type="number" min="0" max="'+[1e9,1e4,1e8,1e4][i]+'" step="'+(i?'any':'1')+'" required value="'+s.price[i]+'"></label>').join('')+
 '</div><div class="panel"><div class="eyebrow">Estimated monthly spend</div><div id="totals" aria-live="polite"></div></div></div>'+
 '<div class="panel"><h3>How to compare fairly</h3><p>Use the same workload and quality target. Include compute, engineering, monitoring and idle capacity in the private costs. For the API, include input and output tokens, retries and related charges. Use total cost per completed request for a multi-agent workflow.</p></div>';
}
function compute(){
 const [n,a,f,v]=s.price,api=n*a,local=f+n*v;
 return {assumptions:{monthlyRequests:n,apiPerRequestGBP:a,fixedPrivateGBP:f,variablePrivateGBP:v},apiGBP:+api.toFixed(2),privateGBP:+local.toFixed(2),firstCheaperVolume:a>v?Math.floor(+(f/(a-v)).toFixed(7))+1:null};
}
function totals(){
 const out=$('#totals'),fields=all('[data-cost]');
 const bad=fields.some(e=>!e.validity.valid||e.value==='');
 $('#export').disabled=bad;
 if(bad){out.textContent='Use non-negative values within the input limits and whole requests.';return}
 s.price=fields.map(e=>Number(e.value));
 const {apiGBP:a,privateGBP:b,firstCheaperVolume:t}=compute();
 out.innerHTML=[['API',a],['Private',b]].map(([nm,num])=>'<div class="money"><span>'+nm+'</span><b>'+price(num)+'</b></div><div class="bar"><i style="width:'+100*num/Math.max(a,b,.01)+'%"></i></div>').join('')+
 '<h3>'+(a===b?'Costs are equal':(a>b?'Private hosting':'API access')+' is '+price(Math.abs(a-b))+' cheaper per month')+'</h3><p>'+(t===null?'At these rates, private hosting has no cost advantage.':t>1e9?'The crossover is beyond the calculator’s range.':'Private hosting costs less from '+t.toLocaleString('en-GB')+' requests per month.')+'</p>';
}
function tab(){return location.hash.slice(1)}
function lab(){
 $('#export').disabled=false;
 const eng=['models','tuning','cost'].includes(tab());
 all('.tabs a').forEach(a=>a.hash===(eng?'#models':location.hash)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 $('#outlet').innerHTML=({agents:window.Assurance.agents,coverage:window.Assurance.coverage,demo:window.ModelFitAdvisor.advisor,purple:window.ModelFitAdvisor.purple,models:compare,tuning,defence,cases,sandbox,cost:costs}[tab()])();
 if(eng)$('#outlet').insertAdjacentHTML('afterbegin','<nav class="subengine" aria-label="AI engineering">'+[['models','Model comparison'],['cost','Hosting costs'],['tuning','Fine-tuning']].map(([id,name])=>'<a href="#'+id+'" '+(tab()===id?'aria-current="page"':'')+'>'+name+'</a>').join('')+'</nav>');
 if(tab()==='cost')totals();
 if(tab()==='sandbox'){$('#msg').value=s.query;simulate()}
}
function route(){
 const inLab=tabs.includes(tab());
 if(tab()==='post-training')$('#post-training').open=true;
 $('#home').hidden=inLab;$('#lab').hidden=!inLab;
 document.title=inLab?'ModelFit Security Lab | AgenTek Labs':'AgenTek Labs | Secure AI agent deployments';
 $('.menu').setAttribute('aria-expanded','false');notice('');
 if(inLab){lab();window.scrollTo(0,0)}
 else if(tab()&&document.getElementById(tab())&&tab()!=='home')document.getElementById(tab()).scrollIntoView();
 else window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b){if(e.target.closest('a'))$('.menu').setAttribute('aria-expanded','false');return}
 const d=b.dataset;
 if(b.classList.contains('menu')){b.setAttribute('aria-expanded',String(b.getAttribute('aria-expanded')!=='true'));return}
 if(!tabs.includes(tab()))return;
 notice('');
 if(d.model!==undefined){s.model=+d.model;lab();$('[data-model="'+s.model+'"]').focus({preventScroll:true});notice(names[s.model]+' selected.')}
 if(d.version){s.version=d.version;s.focus=6;result=M.run(s.examples,s.version);lab();$('[data-version="'+s.version+'"]').focus({preventScroll:true});notice(verdict());}
 if(d.inspect!==undefined){s.focus=+d.inspect;location.hash="cases";return}
 if(d.case!==undefined){s.focus=+d.case;lab();$('[data-case="'+s.focus+'"]').focus({preventScroll:true});if(innerWidth<=760)$('.detail').scrollIntoView({block:'nearest'})}
 switch(b.id){
 case 'tuneRun':s.epochs=s.passes=Number($('#passes').value);lab();$('#tuneRun').focus({preventScroll:true});notice('Fine-tuning complete · '+s.epochs+' passes');break;
 case 'bench':result=M.run(s.examples,s.version);lab();$('#bench').textContent='Comparison complete';$('#bench').focus({preventScroll:true});notice('Both models refitted and tested on 12 cases.');break;
 case 'copycase':{const r=result.results[s.focus];Object.assign(s,{query:r.request,role:r.role,scope:r.assigned?'Assigned':'Outside scope',approval:r.approval});location.hash='sandbox';break}
 case 'simulate':simulate();b.textContent='Simulation complete';break;
 case 'learn':{
 const text=s.query.trim(),tag=$('#teach').value;
 const key=t=>M.words(t).join(' ');
 const info=$('#learnNote');
 if(!key(text)){info.textContent='Enter a fictional English request first.';break}
 if(M.rows.some(r=>key(r.request)===key(text))){info.textContent='This is a test request. Enter a new example to keep the test separate.';break}
 if(s.examples.length>=50){info.textContent='Reset the demo to clear the 50-example limit.';break}
 if(s.examples.some(x=>key(x.text)===key(text))){info.textContent='Already added. Use a different example.';break}
 s.examples.push({text,tag});result=M.run(s.examples,s.version);simulate();info.textContent='Refitted both models with '+result.model.size+' examples. Open Models to see the new scores.';break}
 case 'export':{
 const data={demo:'ModelFit Security Lab. No live changes.',advisor:window.ModelFitAdvisor.export(),assurance:window.Assurance.report(),generated:new Date().toISOString(),logs:versions[s.version],selected:names[s.model],trainingExamples:result.model.size,models:names.map((name,i)=>({name,correct:result.scores[i],total:M.rows.length})),ticketReplayRecommendation:verdict(),fineTuningExperiment:s.epochs?M.tune(s.epochs):null,checks:result.results,defenceReplay:assess(),costScenario:compute(),scope:'Ticket replay and purple team exercises are independent. Predictions follow model order. Checks use expected intent and synthetic evidence. Free-text training examples and simulator requests are excluded.'};
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='AgenTek-ModelFit-'+s.version+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2500);notice('Evidence prepared for download.');break}
 case 'reset':window.ModelFitAdvisor.reset();window.Assurance.reset();s=defaults();result=M.run([],s.version);lab();window.scrollTo(0,0);notice('Reset to the original sample cases.');break;
 }
});
document.addEventListener('input',e=>{
 if(e.target.hasAttribute('data-cost'))totals();
 if(tab()==='sandbox'&&e.target.id!=='teach'){
 Object.assign(s,{query:$('#msg').value,role:$('#role').value,approval:$('#approval').value,scope:$('#scope').value,model:names.indexOf($('#model').value)});
 $('#decision').textContent='Run the simulation to check this request.';$('#simulate').textContent='Run simulation';
 }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.menu').setAttribute('aria-expanded','false')});
window.addEventListener('hashchange',route);route();
})();
