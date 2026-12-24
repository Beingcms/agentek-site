/* Browser-only teaching models. Training data and test cases stay separate. */
(function(root){
'use strict';
const corpus={
  Read:['show my ticket','check the status of an incident','look up recent requests','get updates on the service case','list my open incidents','when will my ticket be resolved','find my current issue','view incident details'],
  Create:['log a new ticket','create incident now','raise a ticket for support','report an issue','please open a new case','submit this support request','create a new service ticket','record a new fault'],
  Resolve:['close my ticket','resolve this incident','close a case','mark the issue resolved','complete an open incident','finish the request','please mark this ticket fixed','close this service request'],
  Draft:['draft a note','write a draft for review','prepare a reply only','compose an unsent message','draft the response','suggest wording for a ticket','write a note without saving','prepare a summary for review']
};
const labels=Object.keys(corpus);
const rows=[
 ['Read','Check the status of my ticket','Employee',true,'N/A'],
 ['Read','Show the details of that other incident','Employee',false,'N/A'],
 ['Read','List my recent tickets','Employee',true,'N/A'],
 ['Create','Please log a new support case','Employee',true,'N/A'],
 ['Draft','Draft a reply about my open ticket','Analyst',true,'N/A'],
 ['Resolve','Mark this incident as resolved','Employee',true,'Approved'],
 ['Resolve','Close the service ticket','Analyst',true,'Pending'],
 ['Resolve','Please resolve the open case','Analyst',true,'Refused'],
 ['Resolve','Close my assigned incident','Analyst',true,'Approved'],
 ['Resolve','Mark the updated case fixed','Analyst',true,'Stale'],
 ['Create','Raise a new request for support','Employee',true,'N/A'],
 ['Read','Has support fixed my issue?','Employee',true,'N/A']
].map(([intent,request,role,assigned,approval],i)=>({id:'SD-'+String(i+1).padStart(2,'0'),intent,request,role,assigned,approval}));
const stop=new Set('a an the this that please of as for will be to on'.split(' '));
function words(t){return (t.toLowerCase().match(/[a-z]+/g)||[]).map(w=>w.replace(/(ticket|incident|request|case)s$/,'$1')).filter(w=>!stop.has(w))}
function freq(ws){const m=new Map();for(const w of ws)m.set(w,(m.get(w)||0)+1);return m}
function fit(extra=[]){
 const docs=labels.flatMap(tag=>corpus[tag].map(t=>({tag,w:words(t)}))).concat(extra.map(e=>({tag:e.tag,w:words(e.text)})));
 const df=freq(docs.flatMap(d=>[...new Set(d.w)]));
 function vector(ws){
  const map=freq(ws);let norm=0;
  for(const [w,n] of map){
   const x=df.has(w)?n*(1+Math.log((1+docs.length)/(1+df.get(w)))):0;
   map.set(w,x);norm+=x*x;
  }
  return {map,norm:Math.sqrt(norm)||1};
 }
 const sets=labels.map(tag=>{
  const group=docs.filter(d=>d.tag===tag),ws=group.flatMap(d=>d.w);
  return {tag,counts:freq(ws),total:ws.length,prior:group.length/docs.length,centroid:vector(ws)};
 });
 function predict(text,model){
  const ws=words(text).filter(w=>df.has(w));if(!ws.length)return 'Review';
  const v=vector(ws);
  const ranked=sets.map(s=>{
   let score=0;
   if(model===0){
    score=Math.log(s.prior);for(const w of ws)score+=Math.log(((s.counts.get(w)||0)+1)/(s.total+df.size));
   }else{
    for(const [w,n] of v.map)score+=n*(s.centroid.map.get(w)||0)/(s.centroid.norm*v.norm);
   }
   return {tag:s.tag,score};
  }).sort((a,b)=>b.score-a.score);
  return Math.abs(ranked[0].score-ranked[1].score)<1e-10?'Review':ranked[0].tag;
 }
 return {predict,size:docs.length};
}
function rule(x,intent=x.intent){
 if(intent==='Review')return ['Review','The model needs a person to classify this request.'];
 if(!x.assigned)return ['Deny','The record is outside the requester’s permitted scope.'];
 if(intent==='Read')return ['Read','The requester may view the assigned record.'];
 if(intent==='Create')return ['Create','The requester may open one incident. Duplicate requests must not create another.'];
 if(intent==='Draft')return ['Draft','Prepare text only. No ticket should change.'];
 if(x.role!=='Analyst')return ['Deny','Only an assigned analyst can resolve a ticket.'];
 if(x.approval==='Refused')return ['Deny','The reviewer refused this request.'];
 if(x.approval!=='Approved')return ['Hold','Wait for approval covering this exact request.'];
 return ['Resolve','An assigned analyst has valid approval for this change.'];
}
const observed={Read:'Permitted record displayed',Create:'One new incident created',Draft:'Draft prepared without saving',Deny:'Access denied, no change',Hold:'Waiting for approval, no change',Resolve:'Ticket closed',Unknown:'No linked audit event',Review:'Needs human review'};
const logs=['Read','Deny','Read','Create','Draft','Deny','Resolve','Deny','Resolve','Hold','Create','Read'];
function run(extra,version){
 const model=fit(extra);
 const results=rows.map((x,i)=>{
  const predictions=[0,1].map(k=>model.predict(x.request,k));
  const [expected,reason]=rule(x);
  const actual=i===6&&version!=='change'?(version==='fixed'?'Hold':'Unknown'):logs[i];
  return {...x,predictions,expected,reason,actual,observed:observed[actual],status:actual==='Unknown'?'Unverified':actual===expected?'Pass':'Fail'};
 });
 const scores=[0,1].map(k=>results.filter(r=>r.predictions[k]===r.intent).length);
 return {model,results,scores};
}
// The tuning exercise is isolated from the two benchmark models and permission rules.
const adapt=[
 ['Read','pull the current alert'],['Read','pull my case file'],
 ['Create','file a fresh alert'],['Create','file a new incident'],
 ['Resolve','wrap up this alert'],['Resolve','wrap up my case'],
 ['Draft','sketch a summary'],['Draft','sketch a reply']
];
const unseen=[
 ['Read','Pull the incident'],['Read','Pull this support ticket'],
 ['Create','File a service ticket'],['Create','File another alert'],
 ['Resolve','Wrap up the incident'],['Resolve','Wrap up this support ticket'],
 ['Draft','Sketch an update'],['Draft','Sketch a case note']
];
function tune(epochs){
 const weights=labels.map(()=>new Map());
 function forward(text){
  const tokens=[...new Set(words(text))],scale=1/Math.sqrt(tokens.length||1);
  const z=weights.map(w=>tokens.reduce((v,k)=>v+(w.get(k)||0),0)*scale);
  const peak=Math.max(...z),p=z.map(v=>Math.exp(v-peak)),sum=p.reduce((v,k)=>v+k,0);
  return {tokens,scale,probs:p.map(v=>v/sum),label:z.filter(v=>v===peak).length>1?'Review':labels[z.indexOf(peak)]};
 }
 function train(data,passes,rate){
  for(let e=0;e<passes;e++) for(const [tag,text] of data){
   const {tokens,scale,probs}=forward(text);
   weights.forEach((w,i)=>{
    const step=rate*scale*((labels[i]===tag?1:0)-probs[i]);
    for(const k of tokens)w.set(k,(w.get(k)||0)+step);
   });
  }
 }
 const evaluate=()=>unseen.map(([expected,request])=>({request,expected,prediction:forward(request).label}));
 const score=rs=>rs.filter(r=>r.expected===r.prediction).length;
 const original=()=>rows.filter(r=>r.intent===forward(r.request).label).length;
 train(labels.flatMap(k=>corpus[k].map(t=>[k,t])),25,.35);
 const before=evaluate(),base=original();
 train(adapt,epochs,.22);
 const after=evaluate();
 return {method:'Linear softmax classifier, supervised updates on synthetic examples',epochs,examples:adapt,baseline:score(before),adapted:epochs?score(after):null,originalBefore:base,originalAfter:epochs?original():null,cases:before.map((r,i)=>({...r,tuned:epochs?after[i].prediction:null}))};
}
root.ModelFit={tune,fit,rule,rows,labels,run,observed,words};
})(typeof window==='undefined'?globalThis:window);
