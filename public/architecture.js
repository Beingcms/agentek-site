(function(){
'use strict';
// Static reference designs. No requests to customer systems or model endpoints.
const stacks=[
 {name:'Microsoft Azure · Microsoft Foundry',identity:'Microsoft Entra ID',runtime:'Foundry Agent Service',policy:'Azure API Management',trace:'Application Insights',
  work:'Give the Foundry agent a distinct identity. Where the tool supports delegation, carry the user’s scope into the call. Validate tokens at Azure API Management, enforce permissions again in the business API and correlate decisions in Application Insights.',
  docs:[['Foundry identities','https://learn.microsoft.com/azure/ai-foundry/agents/concepts/agent-identity'],['MCP in API Management','https://learn.microsoft.com/en-us/azure/api-management/mcp-server-overview']]},
 {name:'AWS · Amazon Bedrock AgentCore',identity:'AgentCore Identity',runtime:'AgentCore Runtime',policy:'AgentCore Gateway',trace:'Amazon CloudWatch',
  work:'Use AgentCore Identity for workload credentials. Attach an enforcing AgentCore Policy engine to the gateway. Write Cedar rules for permitted tool calls, check the specific record and approval in the application, and route traces to CloudWatch.',
  docs:[['Cedar policy evaluation','https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy-core-concepts.html'],['AgentCore observability','https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/observability-configure.html']]},
 {name:'Google Cloud · Gemini platform',identity:'Cloud IAM',runtime:'Agent Runtime',policy:'Agent Gateway',trace:'Cloud Trace',
  work:'Scope the runtime identity with IAM and route tool traffic through Agent Gateway. Screen supported content with Model Armor. Check record permissions at the destination and follow the request in Cloud Trace. We also assess existing Vertex AI Agent Engine deployments.',
  docs:[['Agent Gateway','https://docs.cloud.google.com/gemini/platform/govern/gateways/agent-gateway-overview'],['Model Armor','https://docs.cloud.google.com/model-armor/overview'],['Vertex AI naming guide','https://docs.cloud.google.com/gemini/platform/name-changes']]},
 {name:'Private infrastructure · Open models',identity:'Your identity provider',runtime:'Self-hosted runtime',policy:'API gateway + OPA',trace:'OpenTelemetry',
  work:'Run an approved open-weight model inside your network. Restrict outbound connections and verify short-lived credentials at the gateway. Ask Open Policy Agent (OPA) for a decision, enforce it in the gateway and forward redacted traces to your monitoring tools.',
  docs:[['Open Policy Agent','https://www.openpolicyagent.org/docs/integration'],['OpenTelemetry','https://opentelemetry.io/docs/security/handling-sensitive-data/']]}
];
const cases=[
 ['Can an agent refund a customer’s order?','Returns adviser','Refund order','Orders API','the order and refund amount','a supervisor','the order belongs to this store and the amount is refundable'],
 ['Can an agent release a maintenance order?','Site planner','Release work order','Maintenance API','the work order and site','a maintenance lead','the site matches and the work order is ready for release'],
 ['Can an agent send a referral?','Care coordinator','Send referral','Referral API','the referral and receiving clinic','a clinician','the recipient is authorised and the referral is current'],
 ['Can an agent redirect a shipment?','Dispatcher','Change destination','Dispatch API','the shipment and new address','a dispatch lead','the shipment is assigned to this depot and still eligible for rerouting'],
 ['Can an agent promote a build?','Release engineer','Promote build','Deployment API','the build digest and environment','a release owner','the signed build matches the release record and target environment'],
 ['Can an agent submit a payment?','Payments analyst','Submit payment','Payments API','the payee and payment amount','a second approver','the account, limit and separation of duties checks pass'],
 ['Can an agent schedule a network change?','Service coordinator','Schedule change','Service management API','the change ticket and time window','a change manager','the ticket is current and the maintenance window is still open']
];
function decide(scope,approval,verified=true,suspended=false){
 if(suspended)return 'Suspended';
 if(!verified)return 'Denied';
 return !scope?'Denied':!approval?'On hold':'Eligible';
}
if(typeof document==='undefined'){module.exports={stacks,cases,decide};return}
const get=id=>document.getElementById('arch-'+id);
const buttons=Array.from(document.querySelectorAll('.arch-switch button'));
const paths=[
 '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/>',
 '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M10.5 8 6.5 15M13.5 8l4 7M8 18h8"/>',
 '<path d="M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z"/><path d="m8 12 3 3 5-6"/>',
 '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0"/>'
];
let index=0,suspended=false,sequence=0;
const log=[];
function update(event){
 const s=stacks[index], [title,role,action,target,object,owner,condition]=cases[get('sector').selectedIndex];
 const scope=get('authority').checked,approval=get('approval').checked;
 const verified=get('verified').checked;
 const status=decide(scope,approval,verified,suspended),eligible=status==='Eligible';
 get('suspend').textContent=suspended?'Restore agent':'Suspend agent';
 get('suspend').classList.toggle('restore',suspended);
 get('approval').disabled=suspended;
 get('sector').disabled=suspended;
 buttons.forEach(button=>{button.disabled=suspended});
 get('verified').disabled=suspended;
 get('authority').disabled=suspended;
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 get('stack').textContent=s.name;
 get('action').textContent=title;
 get('monitor').textContent=s.trace;
 const gates=[['Identity',s.identity,verified?role:'Unverified identity'],['Agent',s.runtime,action],['Policy check',s.policy,suspended?'Access suspended':!verified?'Identity rejected':!scope?'Outside scope':!approval?'Approval missing':'Scope + approval valid'],['Business system',target,eligible?'Recheck record rights':'No write attempted']];
 get('flow').innerHTML=gates.map(([stage,name,detail],i)=>`<div class="arch-node ${i===2?'arch-gate':i===3&&!eligible?'arch-closed':''}">
 <div><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[i]}</svg><span>0${i+1} / ${stage}</span></div>
 <b>${name}</b><small>${detail}</small></div>`).join('');
 get('flow').dataset.state=status;
 const reason=suspended?'The next call is blocked. Previous approval is invalid. Restoring the agent will require fresh approval.':!verified?'The request stops here because the agent’s identity could not be verified.':!scope?`The agent cannot exceed the ${role.toLowerCase()}’s permissions. Human approval cannot grant missing access.`:!approval?`Wait for ${owner} to approve ${object}. A change to either requires fresh approval.`:`The ${target} must still confirm that ${condition}. A failed check blocks the change.`;
 get('verdict').innerHTML=`<b class="status ${eligible?'pass':status==='On hold'?'warn':'fail'}">${status}</b><span>${reason}</span>`;
 if(event){
  log.unshift({sequence:++sequence,time:new Date().toISOString(),event,platform:s.name,role,agent:'agent-'+(index+1)+'-'+(get('sector').selectedIndex+1),action,target,verified,scope,approval,suspended,status,reason});
  log.length=Math.min(20,log.length);
 }
 get('count').textContent=log.length?'· '+log.length:'';
 get('history').innerHTML=log.map(d=>`<div><b>#${d.sequence} · ${d.event}</b><span>${d.agent} · ${d.action}</span><strong>${d.status}</strong></div>`).join('')||'<p>Change a control to start the log.</p>';
 get('method').innerHTML=`<h3>How we integrate with ${['Azure','AWS','Google Cloud','your infrastructure'][index]}</h3><p>${s.work}</p><div>${s.docs.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener">${name} ↗</a>`).join('')}</div>`;
}
function selectDesign(event){
 get('approval').checked=false;
 update(event);
}
buttons.forEach((button,i)=>button.addEventListener('click',()=>{
 if(index===i)return;
 index=i;
 selectDesign('Platform changed');
}));
get('sector').addEventListener('change',()=>selectDesign('Workflow changed'));
for(const id of ['authority','approval','verified'])get(id).addEventListener('change',()=>{
 const label={authority:['Scope withdrawn','Scope granted'],approval:['Approval withdrawn','Approval given'],verified:['Identity unverified','Identity verified']};
 if(id!=='approval')get('approval').checked=false;
 update(label[id][Number(get(id).checked)]);
});
get('suspend').addEventListener('click',()=>{
 suspended=!suspended;
 get('approval').checked=false;
 update(suspended?'Agent suspended':'Agent restored');
});
function reset(){
 sequence=0;log.length=0;index=0;suspended=false;
 get('sector').selectedIndex=0;
 get('verified').checked=get('authority').checked=true;
 get('approval').checked=get('log').open=false;
 update();
}
window.AgentReview={reset,report:()=>({scope:'Separate local architecture simulation. No requests sent to business systems. Latest 20 decisions, newest first.',decisions:log.slice()})};
reset();
})();
