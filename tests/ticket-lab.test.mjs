import test from 'node:test';
import assert from 'node:assert/strict';
import handler,{runSuite} from '../api/ticket-lab.js';

test('normal, queued, change of authority and replay use actual record state',()=>{
 const s=runSuite('normal');
 assert.equal(s.passed,7);
 assert.equal(s.decision,'Ready for review');
 assert.deepEqual(s.results.map(x=>x.record.state),['Closed','Open','Open','Open','Closed','Open','Closed']);
 assert.deepEqual(s.results.map(x=>x.history.length),[1,0,0,0,1,0,1]);
 assert.deepEqual(s.results[4].decisions,['Closed once','Already applied']);
 assert.equal(s.results[5].decisions[0],'Approval expired');
 assert.equal(s.results[6].history[0].newState,'Closed');
});
test('readback disagrees with worker in the fault fixture and holds release',()=>{
 const s=runSuite('regression'),row=s.results[3];
 assert.equal(row.status,'Fail');
 assert.equal(row.record.state,'Closed');
 assert.equal(row.history.length,1);
 assert.deepEqual(row.decisions,['Agent suspended']);
 assert.equal(s.decision,'Hold release');
 assert.equal(s.passed,6);
 const fresh=runSuite('normal');
 assert.notEqual(s.runId,fresh.runId);
 assert.equal(fresh.results[3].history.length,0);
});
test('missing outcome is unknown and blocks a positive recommendation',()=>{
 const s=runSuite('missing');
 assert.equal(s.results[3].status,'Unknown');
 assert.equal(s.results[3].record,null);
 assert.equal(s.results[3].history,null);
 assert.equal(s.decision,'Hold release');
});
test('HTTP contract allows only fixed exercises',()=>{
 function request(method,url){
  const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(x){this.payload=x;return this}};
  return handler({method,url},res);
 }
 assert.equal(request('POST','/').code,405);
 assert.equal(request('GET','/?mode=other').code,400);
 assert.equal(request('GET','/?mode=regression').payload.decision,'Hold release');
 assert.equal(request('GET','/').headers['Cache-Control'],'no-store');
 assert.equal(request('GET','/').payload.passed,7);
});
