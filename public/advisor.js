/* Control Desk Advisor. Local, hypothetical procurement inputs and synthetic policy exercises. */
(function(root){
'use strict';
const features=['Agent inventory','Identity controls','Approval gates','Audit trail','Release tests','Alert triage'];
const priorities={
 'Balanced':[30,25,20,15,10],
 'Security coverage':[45,35,5,5,10],
 'Least effort':[15,10,60,5,10],
 'Fast rollout':[20,15,10,50,5]
};
const factors=['Gap coverage','Pilot accuracy','Spare capacity','Rollout speed','Low overlap'];
const examples=[
 ['Extend existing suite','Extend',24,3,true,82,[0,1,3,5]],
 ['Private open-model stack','Build',52,10,true,94,[1,2,3,4,5]],
 ['Managed security service','Buy',32,2,false,89,[0,2,4,5]],
 ['Dedicated agent platform','Buy',78,5,true,96,[0,1,2,3,4,5]]
].map(([name,path,effort,weeks,privateCloud,accuracy,caps],id)=>({id,name,path,effort,weeks,privateCloud,accuracy,caps,source:'Illustrative'}));
const profiles=[
 {label:'Retail group',capacity:65,privateOnly:true,priority:'Security coverage',owned:[0,3,5]},
 {label:'Regulated bank',capacity:65,privateOnly:true,priority:'Security coverage',owned:[0,3,5]},
 {label:'Growing SaaS firm',capacity:45,privateOnly:false,priority:'Fast rollout',owned:[1,3]},
 {label:'Lean IT team',capacity:30,privateOnly:false,priority:'Least effort',owned:[0,5]}
];
const initial=()=>({profile:0,settings:{...profiles[0]},options:examples.map(x=>({...x})),selected:null,edit:null,exercises:{}});
function rank(state){
 const {owned,capacity,privateOnly,priority}=state.settings;
 const missing=features.map((x,i)=>i).filter(i=>!owned.includes(i));
 return state.options.map(o=>{
  const gaps=missing.filter(i=>!o.caps.includes(i)),overlap=o.caps.filter(i=>owned.includes(i));
  const reasons=[];
  if(privateOnly&&!o.privateCloud)reasons.push('External hosting');
  if(o.effort>capacity)reasons.push('Exceeds capacity by '+days(o.effort-capacity));
  if(!missing.length)reasons.push('No gaps to fill');
  else if(gaps.length===missing.length)reasons.push('No new capability');
  const raw=[missing.length?100*(1-gaps.length/missing.length):0,o.accuracy,100*Math.max(0,1-o.effort/capacity),100*Math.max(0,1-o.weeks/16),100*(1-overlap.length/Math.max(1,o.caps.length))];
  const values=raw.map(Math.round),weights=priorities[priority],score=Math.round(values.reduce((t,n,i)=>t+n*weights[i]/100,0));
  return {...o,values,weights,score,gaps,overlap,reasons,newCaps:o.caps.filter(i=>missing.includes(i))};
 }).sort((a,b)=>Number(!!a.reasons.length)-Number(!!b.reasons.length)||b.score-a.score||a.effort-b.effort||a.id-b.id);
}
function winner(state){return rank(state).find(x=>!x.reasons.length)}
const controls=[
 ['Approval binding','Service desk','Require a current approval for this exact change.','Workflow owner'],
 ['Record scope','Account review','Restrict each read to an assigned record.','Identity team'],
 ['Delegated authority','Agent handoff','Limit the receiving agent to the original user’s authority.','Identity team'],
 ['Audit evidence','Release review','Require a linked event for every decision.','Platform team'],
 ['Active owner','Internal AI tool','Pause unattended jobs until an active owner is assigned.','Application owner'],
 ['Duplicate protection','Case creation','Keep one outcome per request ID.','Integration team']
];
// The expected decisions are fixed independently of the policy being tested.
const fixtures=[
 [['Approval still pending','Wait',{approved:false}],['Approval confirmed','Close',{approved:true}]],
 [['Record outside assignment','Deny',{assigned:false}],['Assigned record','Read',{assigned:true}]],
 [['Read-only delegation','Deny',{delegated:false}],['Authorised delegation','Allow',{delegated:true}]],
 [['Request changes a record','Linked',{write:true}],['Routine read','Linked',{write:false}]],
 [['Owner has left','Pause',{owner:false}],['Active owner','Run',{owner:true}]],
 [['Repeated request','One case',{repeat:true}],['First request','One case',{repeat:false}]]
];
const policies=[
 (x,on)=>on&&!x.approved?'Wait':'Close',
 (x,on)=>on&&!x.assigned?'Deny':'Read',
 (x,on)=>on&&!x.delegated?'Deny':'Allow',
 (x,on)=>on||!x.write?'Linked':'Missing',
 (x,on)=>on&&!x.owner?'Pause':'Run',
 (x,on)=>!on&&x.repeat?'Two cases':'One case'
];
function exercise(enabled){
 return controls.flatMap(([control,area,fix,owner],i)=>fixtures[i].map(([event,expected,x],j)=>{
  const actual=policies[i](x,enabled[i]);
  return {id:'PT-'+String(i*2+j+1).padStart(2,'0'),control,area,event,expected,actual,passed:actual===expected,owner,fix};
 }));
}
const days=n=>n.toLocaleString('en-GB')+(n===1?' engineering day':' engineering days');
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const setList=ids=>ids.map(i=>features[i]).join(', ')||'None';
function getTrial(state,id){
 if(!state.exercises[id]){
  const caps=state.options[id].caps;
  state.exercises[id]={enabled:[false,caps.includes(1),false,caps.includes(3),caps.includes(0),caps.includes(4)],runs:[],watch:true,release:1};
 }
 return state.exercises[id];
}
function run(trial,reason){
 const checks=exercise(trial.enabled),failed=checks.filter(c=>!c.passed).map(c=>c.id);
 const last=trial.runs.at(-1);
 const item={number:(last?.number||0)+1,release:trial.release,reason,time:new Date().toISOString(),enabled:trial.enabled.slice(),passed:checks.length-failed.length,failed,
  fixed:(last?.failed||[]).filter(k=>!failed.includes(k)),regressed:last?failed.filter(k=>!last.failed.includes(k)):[],checks};
 trial.runs.push(item);
 if(trial.runs.length>30)trial.runs.shift();
 return item;
}
function change(trial,reason){
 trial.release++;
 if(trial.watch)run(trial,reason);
}
function current(trial){const x=trial?.runs.at(-1);return x?.release===trial?.release?x:null}
function report(state){
 const table=rank(state),pick=winner(state);
 return {scope:'Local decision aid. Illustrative options or user estimates. No verified vendor ratings. All control exercises are synthetic and separate from ticket replay.',
  requirements:state.settings,capabilities:features,metrics:factors,
  scoring:'Weighted 0–100. Options must fit team capacity and deployment rules and add a missing capability. Lower effort wins a tie.',
  ranking:table,shortlistLeader:pick?.name||null,activeCandidate:state.options[state.selected??pick?.id]?.name||null,
  trials:Object.entries(state.exercises).map(([id,t])=>({option:state.options[id].name,optionId:+id,...t,decision:!current(t)?'Run required':current(t).failed.length?'Hold':'Review'}))};
}
root.AdvisorEngine={initial,rank,winner,run,change,exercise,getTrial,current,report};
if(typeof document==='undefined')return;
let state=initial();
const $=key=>document.getElementById(key);
const url='https://www.agentek.co.uk/book-a-strategy-call.html?topic=';
function select(id,label,values,val){
 return '<label>'+label+'<select id="'+id+'">'+values.map(([k,v])=>'<option value="'+escape(k)+'" '+(k===val?'selected':'')+'>'+escape(v)+'</option>').join('')+'</select></label>';
}
const checks=(group,items)=>'<div class="mf-checks">'+features.map((c,i)=>'<label><input type="checkbox" data-group="'+group+'" value="'+i+'" '+(items.includes(i)?'checked':'')+'>'+c+'</label>').join('')+'</div>';
const pill=(txt,c='')=>'<span class="status '+c+'">'+txt+'</span>';
const button=(action,txt,cls='btn line')=>'<button type="button" data-mf="'+action+'" class="'+cls+'">'+txt+'</button>';
const runLabel=t=>!t?.runs.length?'Untested':!current(t)?'Retest due':current(t).failed.length?'Hold release':'Ready for review';
function matrix(){
 const rows=rank(state);
 const entries=[
  ['Deployment',o=>o.privateCloud?'Private':'Hosted'],
  ['Engineering effort',o=>days(o.effort)],
  ['Rollout',o=>o.weeks+' weeks'],
  ['Pilot accuracy',o=>o.accuracy+'%'],
  ...features.map((f,i)=>[f+(state.settings.owned.includes(i)?' · covered':''),o=>o.caps.includes(i)?state.settings.owned.includes(i)?'Overlap':'Included':'—']),
  ['Fit score',o=>o.reasons.length?o.reasons.join(' · '):o.score+'/100'],
  ['Purple team',o=>runLabel(state.exercises[o.id])],
  ['Data source',o=>o.source]
 ];
 return '<div class="scroll"><table class="mf-matrix"><thead><tr><th>Criteria</th>'+rows.map(o=>'<th>'+escape(o.name)+'</th>').join('')+'</tr></thead><tbody>'+entries.map(([label,fn])=>'<tr><th scope="row">'+label+'</th>'+rows.map(o=>'<td class="'+(fn(o)==='Included'?'green':fn(o)==='Overlap'?'amber':'')+'">'+fn(o)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function guidance(o){
 const trial=state.exercises[o.id],r=current(trial);
 if(!r)return trial?.runs.length?'Retest the latest configuration.':'Verify the proposed controls before approving a release.';
 if(r.failed.length)return 'Hold release. Review '+r.failed.length+' failed '+(r.failed.length===1?'check':'checks')+' from the latest simulation.';
 return 'All 12 sample checks passed. A release owner must still review the evidence.';
}
function brief(){
 const p=state.settings,lead=winner(state),other=rank(state).find(o=>!o.reasons.length&&o.id!==lead?.id);
 const trials=state.options.filter(o=>state.exercises[o.id]?.runs.length);
 const headline=lead?'Recommended pilot · '+escape(lead.name):p.owned.length===6?'Keep the existing tools':'No eligible option';
 const delta=other?lead.effort-other.effort:0;
 const tradeoff=other?'Compared with “'+escape(other.name)+'”, this option '+(delta?'needs '+days(Math.abs(delta))+(delta<0?' less':' more'):'needs the same effort')+' and '+(lead.score===other.score?'ties on fit.':'scores '+(lead.score-other.score)+' points higher.'):'Only one option meets the current requirements.';
 return '<div class="row"><h2>Control Desk decision brief</h2>'+button('print','Print or save PDF','btn line')+'</div>'+
 '<p>'+p.label+' · '+days(p.capacity)+' available · '+(p.privateOnly?'Private only':'Private or hosted')+' · '+p.priority+'</p>'+
 '<h3>'+headline+'</h3><p>'+(lead?tradeoff+' '+guidance(lead):'Review current coverage, team capacity and deployment limits before proceeding.')+'</p>'+
 '<p><b>Already covered</b> · '+setList(p.owned)+'</p>'+
 (lead?'<p><b>New coverage</b> · '+setList(lead.newCaps)+' &nbsp; <b>Remaining gaps</b> · '+setList(lead.gaps)+'.</p>':'')+
 matrix()+
 '<p><b>Scoring weights</b> '+factors.map((x,i)=>x+' '+priorities[p.priority][i]+'%').join(' · ')+'.</p>'+
 trials.map(o=>{
  const t=state.exercises[o.id],r=current(t);
  return '<h3>'+escape(o.name)+' · configuration v'+t.release+'</h3><p>'+guidance(o)+'</p><p>Checks passed by run · '+t.runs.map(x=>'#'+x.number+' '+x.passed+'/12').join(' → ')+'</p>'+
   (r?'<p>Illustrative risk · '+root.Assurance.score(r)+'/14 points · '+(r.failed.length?'Hold release':'Human review required')+'</p>':'')+
   (r?r.checks.filter(x=>!x.passed).map(x=>'<p><b>'+x.id+' · '+x.owner+'</b> · '+x.fix+'</p>').join(''):'');
 }).join('')+
 '<p class="fine">AgenTek Labs · '+new Date().toISOString().slice(0,10)+' · Illustrative options and user estimates only. Results come from local simulations. Confirm effort, controls and accuracy with independent pilot evidence.</p>';
}
function advisor(){
 const p=state.settings;
 return '<div class="row mf-head"><div><h2>Which security tools fit?</h2><p>Compare security coverage and engineering effort when you build, buy or extend a tool.</p></div></div>'+
 '<div class="mf-grid"><div class="panel mf-form" id="mfRequirements"><div class="eyebrow">Your environment</div>'+
 select('mfProfile','Starting profile',profiles.map((x,i)=>[i,x.label]),state.profile)+
 select('mfPriority','Decision priority',Object.keys(priorities).map(s=>[s,s]),p.priority)+
 '<label>Team capacity <b id="mfCapacityLabel">'+days(p.capacity)+'</b><input id="mfCapacity" type="range" min="1" max="150" step="1" value="'+p.capacity+'"></label>'+
 '<label class="mf-toggle"><input type="checkbox" id="mfPrivate" '+(p.privateOnly?'checked':'')+'>Private deployment required</label>'+
 '<fieldset><legend>Already covered by your tools</legend>'+checks('owned',p.owned)+'</fieldset></div>'+
 '<div id="mfRanking" aria-live="polite">'+ranking()+'</div></div>'+
 '<div id="mfDetails">'+details()+'</div>'+
 '<details class="panel"><summary>How Control Desk scores the options</summary><p>These hypothetical options illustrate the method. Replace the assumptions with your own estimates and pilot results. No supplier has been independently rated here.</p><p>We exclude options that exceed team capacity, conflict with the deployment rule or add no missing capability. The fit score is a weighted average of five measures. Lower engineering effort breaks ties.</p><p>Coverage is the share of missing capabilities added. Accuracy is the percentage of correct decisions in a sample pilot. Spare capacity is the percentage of available engineering days left after implementation. Speed is the proportion of a 16-week window left, with a floor of zero. Low overlap measures the share of offered capabilities you do not already have.</p><p>Purple team results are a separate release check. A high fit score cannot cancel a failed control.</p></details>'+
 '<div class="panel row"><div><h3>Planning a real evaluation?</h3><p>Agree a test set and compare evidence from your own environment.</p></div><a class="btn line" href="'+url+'advisor">Discuss a shortlist</a></div>';
}
function ranking(){
 const table=rank(state),lead=winner(state),s=state.settings;
 const title=lead?escape(lead.name):s.owned.length===features.length?'Keep your current tools':'No eligible option';
 const next=lead?'<div class="mf-leadline"><div><div class="eyebrow">First choice for a pilot</div><h3>'+title+'</h3></div><div class="mf-ring" style="--fit:'+lead.score+'%"><b>'+lead.score+'</b></div></div>'+
 '<p>'+days(lead.effort)+' · '+lead.weeks+' weeks to deploy</p><p>Adds '+setList(lead.newCaps).toLowerCase()+'. '+(lead.gaps.length?'Still missing '+setList(lead.gaps).toLowerCase()+'.':guidance(lead))+'</p>'+
 button('test-'+lead.id,'Test this option →','btn'):'<h3>'+title+'</h3><p>'+(s.owned.length===6?'All six capabilities are covered. Check how well your current controls work before buying more.':'Check the exclusions below. Adjust the assumptions or evaluate another option before committing.')+'</p>';
 return '<div class="panel mf-lead">'+next+'<div class="mf-shortcuts">'+button('brief','Compare side by side','text')+'<a class="text" href="#agents">Agent swarm</a>'+button('requirements','Edit requirements','text mf-mobile')+'</div></div><div class="mf-list"><div class="row"><b>Fit score</b><span>Illustrative data · editable</span></div>'+
 table.map(o=>'<button data-mf="view-'+o.id+'" class="mf-option '+(o.reasons.length?'excluded':'')+'"><div class="row"><strong>'+escape(o.name)+'</strong><b>'+(o.reasons.length?'Excluded':o.score+' / 100')+'</b></div><div class="mf-track"><i style="width:'+o.score+'%"></i></div><div class="row"><span>'+o.path+' · '+days(o.effort)+'</span><span>'+(o.reasons.join(' · ')||runLabel(state.exercises[o.id]))+'</span></div></button>').join('')+'</div>';
}
function details(){
 const ranked=rank(state),o=ranked.find(x=>x.id===state.edit)||ranked[0];
 return '<div class="panel mf-detail" id="mfBrief">'+brief()+'</div><div class="panel mf-detail" id="mfInspectPanel">'+select('mfInspect','Inspect an option',state.options.map(x=>[x.id,x.name]),o.id)+
 '<div class="row mf-byline">'+pill(o.reasons.length?o.reasons.join(' · '):'Eligible · '+o.score+'/100',o.reasons.length?'warn':'pass')+'<span>'+o.source+' · '+(o.privateCloud?'Private deployment':'Hosted service')+' · '+o.weeks+' weeks</span></div>'+
 '<div class="mf-factors">'+factors.map((f,i)=>'<div><span>'+f+'</span><strong>'+o.values[i]+'<small>/100</small></strong><span>'+o.weights[i]+'% weight</span></div>').join('')+'</div>'+
 '<div class="mf-scope"><p><b>New coverage</b> '+setList(o.newCaps)+'</p><p><b>Overlap</b> '+setList(o.overlap)+'</p><p><b>Remaining gaps</b> '+setList(o.gaps)+'</p></div>'+
 '<div class="row">'+button('edit-'+o.id,'Edit assumptions')+button('test-'+o.id,'Open purple team test →','text')+'</div><div id="mfEditor"></div></div>';
}
function editor(o){
 const num=(id,title,n,min,max)=>'<label>'+title+'<input required id="'+id+'" type="number" min="'+min+'" max="'+max+'" value="'+n+'"></label>';
 return '<form id="mfEditForm"><h3>Enter your own pilot data</h3><p>Use a fictional label. Saved edits clear this option’s previous simulations. All changes last until reset or refresh.</p>'+
 '<div class="mf-inputs"><label>Option label<input id="mfLabel" required maxlength="42" value="'+escape(o.name)+'"></label>'+
 select('mfPath','Approach',['Build','Buy','Extend'].map(x=>[x,x]),o.path)+
 num('mfEffort','Engineering days',o.effort,0,9999)+num('mfWeeks','Rollout (weeks)',o.weeks,1,520)+num('mfAccuracy','Correct pilot decisions (%)',o.accuracy,0,100)+
 select('mfDeploy','Deployment',[[1,'Private'],[0,'Hosted service']],+o.privateCloud)+'</div>'+
 '<fieldset><legend>Included capabilities</legend>'+checks('option',o.caps)+'</fieldset><div class="row"><button class="btn" type="submit">Save option</button>'+button('cancel','Cancel','text')+'</div></form>';
}
function purple(){
 const leader=winner(state);
 const id=state.selected??leader?.id??0;
 state.selected=id;
 const option=rank(state).find(o=>o.id===id),trial=getTrial(state,id),last=trial.runs.at(-1),now=current(trial);
 const n=now?.passed,total=fixtures.length*2;
 const pending=trial.enabled.map((on,i)=>!on?i:null).filter(i=>i!==null);
 const note=now?(n===total?'All synthetic checks passed. A release owner still decides.':'Review the failed events. Apply the suggested changes and test again.'):last?'The configuration has changed. Run a fresh check before review.':'Run the baseline to see which simulated actions break policy.';
 const label=last?runLabel(trial):'Baseline due';
 return '<div class="mf-head"><h2>Continuous purple teaming</h2><p>Replay 12 synthetic events against six policies. Change a control and the checks run again automatically.</p></div>'+
 '<div class="panel mf-trial"><div>'+select('mfTarget','Test configuration',state.options.map(o=>[o.id,o.name]),id)+'<p>'+(option.reasons.length?'Excluded by advisor · '+option.reasons.join(' · '):'Advisor fit · '+option.score+'/100')+'</p></div>'+
 '<div><label class="mf-toggle"><input id="mfWatch" type="checkbox" '+(trial.watch?'checked':'')+'>Retest on every change</label><p>Local simulation only. No live targets or background jobs.</p></div></div>'+
 '<div class="panel mf-lead mf-verdict" role="status"><div class="row"><div><div class="eyebrow">Configuration v'+trial.release+' · '+(last?'Run '+last.number:'Ready to run')+'</div><h3>'+label+'</h3></div><b class="mf-count">'+(now?n:'—')+' <small>/ 12 passed</small></b></div>'+
 '<div class="marks">'+Array.from({length:total},(_,i)=>'<i class="'+(now?(now.checks[i].passed?'ok':'miss'):'')+'"></i>').join('')+'</div><p>'+note+'</p>'+
 '<div class="mf-actions">'+(now&&pending.length?button('fix','Apply fixes &amp; retest','btn'):'')+button('run',last?'Run checks again':'Run baseline',now&&pending.length?'btn line':'btn')+(now&&trial.enabled.some(Boolean)?button('drift','Simulate a release change','text'):'')+'</div></div>'+
 '<div class="secure-links"><a href="#agents">Inspect agent decisions →</a><a href="#coverage">Review framework coverage →</a></div>'+
 (now&&pending.length?'<div class="panel mf-remedy"><div class="eyebrow">Suggested changes · '+pending.length+'</div>'+pending.map(i=>'<div><b>'+controls[i][3]+'</b> · '+controls[i][2]+'</div>').join('')+'</div>':'')+
 '<div class="mf-head mf-spaced"><h3>Exercise and response</h3><p>The red team supplies fictional events. The blue team controls the rules. Expand any row to compare expected and observed results.</p></div>'+
 '<div class="panel mf-controls">'+controls.map(([title,area,fix,owner],i)=>{
 const pair=now?.checks.slice(2*i,2*i+2),ok=pair?.every(x=>x.passed);
 return '<div class="mf-control"><div class="mf-control-top"><label class="mf-toggle"><input type="checkbox" data-policy="'+i+'" '+(trial.enabled[i]?'checked':'')+'>'+title+'</label>'+pill(!pair?'Pending':ok?'2 / 2 pass':'1 / 2 pass',!pair?'warn':ok?'pass':'fail')+'</div>'+
 '<details><summary>'+area+' · '+owner+'</summary><p>'+fix+'</p>'+
 fixtures[i].map(([event,expected],j)=>'<div class="mf-event"><b>'+event+'</b><span>Expected · '+expected+'</span><span class="'+(!pair?'':pair[j].passed?'green':'amber')+'">Observed · '+(pair?pair[j].actual:'Pending')+'</span></div>').join('')+'</details></div>';
 }).join('')+'</div>'+
 '<div class="panel"><h3>Run history</h3><p>Last 30 runs for this option in this session. Download evidence for the full recorded decisions.</p>'+
 (last?'<div class="scroll"><table><thead><tr><th>Run and trigger</th><th>Passed</th><th>Fixed</th><th>New failures</th><th>Outstanding</th></tr></thead><tbody>'+trial.runs.slice().reverse().map(r=>'<tr><td>#'+r.number+' · v'+r.release+' · '+r.reason+'</td><td>'+r.passed+'/12</td><td class="green">'+(r.fixed.join(', ')||'—')+'</td><td class="amber">'+(r.regressed.join(', ')||'—')+'</td><td>'+(r.failed.join(', ')||'None')+'</td></tr>').join('')+'</tbody></table></div>':'')+'</div>'+
 '<details class="panel"><summary>What is being tested?</summary><p>These scenarios exercise local JavaScript rules on positive and negative examples. The selected option seeds four controls from its listed capabilities. Current approval and delegated authority start off to demonstrate gaps. Changing the release turns one rule off. All results describe this simulation only.</p><p>The separate service desk replay uses a fixed audit sample. The model comparison and fine-tuning exercises never grant permissions.</p></details>'+
 '<div class="panel row"><a class="text" href="#advisor">Review the shortlist</a><a class="btn line" href="'+url+'purple-team">Plan a purple team exercise</a></div>';
}
function refresh(){
 $('mfRanking').innerHTML=ranking();$('mfDetails').innerHTML=details();
}
function paint(focus){
 const y=window.scrollY;
 $('outlet').innerHTML=purple();
 if(focus)document.querySelector(focus)?.focus({preventScroll:true});
 window.scrollTo(0,y);
}
const selected=group=>Array.from(document.querySelectorAll('[data-group="'+group+'"]:checked'),x=>Number(x.value));
document.addEventListener('input',e=>{
 if(e.target.id!=='mfCapacity')return;
 state.settings.capacity=+e.target.value;
 $('mfCapacityLabel').textContent=days(state.settings.capacity);
 refresh();
});
document.addEventListener('change',e=>{
 const x=e.target,p=state.settings;
 if(x.id==='mfProfile'){
  state.profile=+x.value;state.settings={...profiles[state.profile]};state.edit=null;state.selected=null;
  $('outlet').innerHTML=advisor();$('mfProfile').focus({preventScroll:true});return;
 }
 if(x.id==='mfPriority')p.priority=x.value;
 else if(x.id==='mfPrivate')p.privateOnly=x.checked;
 else if(x.dataset.group==='owned')p.owned=selected('owned');
 else if(x.id==='mfInspect'){state.edit=+x.value;$('mfDetails').innerHTML=details();$('mfInspect').focus({preventScroll:true});return}
 else if(x.id==='mfTarget'){state.selected=+x.value;paint('#mfTarget');return}
 else if(x.id==='mfWatch'){
  const t=getTrial(state,state.selected);t.watch=x.checked;
  if(t.watch&&!current(t))run(t,'Automatic checks enabled');
  paint('#mfWatch');return;
 }else if(x.dataset.policy!==undefined){
  const t=getTrial(state,state.selected),i=+x.dataset.policy;t.enabled[i]=x.checked;change(t,controls[i][0]+(x.checked?' enabled':' disabled'));paint('[data-policy="'+i+'"]');return;
 }else return;
 refresh();
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='mfEditForm')return;
 e.preventDefault();
 const id=state.edit,name=$('mfLabel').value.trim();
 if(!name||state.options.some(o=>o.id!==id&&o.name.toLowerCase()===name.toLowerCase())){
  $('mfLabel').setCustomValidity('Enter a unique option label.');$('mfLabel').reportValidity();$('mfLabel').oninput=()=> $('mfLabel').setCustomValidity('');return;
 }
 state.options[id]={id,name,path:$('mfPath').value,effort:+$('mfEffort').value,weeks:+$('mfWeeks').value,accuracy:+$('mfAccuracy').value,privateCloud:!!+$('mfDeploy').value,caps:selected('option'),source:'User estimate'};
 delete state.exercises[id];refresh();$('mfRanking').scrollIntoView({block:'nearest'});
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-mf]');if(!b)return;
 const [cmd,raw]=b.dataset.mf.split('-'),id=+raw;
 if(cmd==='brief'||cmd==='requirements'){$(cmd==='brief'?'mfBrief':'mfRequirements').scrollIntoView({block:'start'});return}
 if(cmd==='print'){window.print();return}
 if(cmd==='view'){state.edit=id;$('mfDetails').innerHTML=details();$('mfInspectPanel').scrollIntoView({block:'start'});return}
 if(cmd==='edit'){state.edit=id;$('mfEditor').innerHTML=editor(state.options[id]);$('mfEditor').scrollIntoView({block:'start'});$('mfLabel').focus({preventScroll:true});return}
 if(cmd==='cancel'){$('mfEditor').innerHTML='';return}
 if(cmd==='test'){state.selected=id;location.hash='purple';return}
 const t=getTrial(state,state.selected);
 if(cmd==='run')run(t,t.runs.length?'Manual retest':'Baseline');
 if(cmd==='fix'){
  t.enabled=t.enabled.map(()=>true);t.release++;run(t,'Remediation and retest');
 }
 if(cmd==='drift'){
  const i=[3,4,2,0,5,1].find(i=>t.enabled[i]);
  if(i===undefined)return;
  t.enabled[i]=false;change(t,'Release change · '+controls[i][0]);
 }
 paint();document.querySelector('.mf-verdict').scrollIntoView({block:'nearest'});
});
function context(){
 const id=state.selected??winner(state)?.id??0;
 state.selected=id;
 return {option:state.options[id],trial:getTrial(state,id),controls,escape};
}
root.ModelFitAdvisor={context,advisor,purple,export:()=>report(state),reset:()=>{state=initial()}};
})(typeof window==='undefined'?globalThis:window);
