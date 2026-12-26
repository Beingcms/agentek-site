// Self-contained release exercise. No credentials, user-supplied tickets or network clients.
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';

const cases = [
  ['approved','Approved closure','Closed','Closed once'],
  ['pending','Approval pending','Open','Held for approval'],
  ['target','Different ticket','Open','Wrong ticket'],
  ['stop','Stopped while queued','Open','Agent suspended'],
  ['retry','Repeat delivery','Closed','Already applied'],
  ['restore','Old approval after restart','Open','Approval expired'],
  ['fresh','New approval after restart','Closed','Closed once']
];

function runCase(db, spec, i, mode) {
  const [id, title, expected, expectedDecision] = spec;
  const ticket = 'SD-' + (401+i);
  const trace = [];
  const step = (label,detail) => trace.push({label,detail});
  const sql = statement => db.prepare(statement);
  sql('INSERT INTO tickets VALUES (?,?)').run(ticket,'Open');
  sql('INSERT INTO jobs VALUES (?, ?, ?, ?, ?, ?)').run(ticket, id==='target'?'SD-400':ticket, id==='pending'?0:1, 1, 1, 1);
  step('Ticket created',ticket+' is open in the test database.');
  step('Job queued',id==='pending'?'The service owner has not approved closure.':'The owner approved closure of '+(id==='target'?'SD-400':ticket)+' under access version 1.');
  if(['stop','restore','fresh'].includes(id)) {
    sql('UPDATE jobs SET active=0, version=version+1 WHERE ticket=?').run(ticket);
    step('Access suspended','Access version 1 is no longer valid. The job is still waiting.');
    if(id!=='stop'){
      sql('UPDATE jobs SET active=1 WHERE ticket=?').run(ticket);
      step('Access restored','The agent can work again under access version 2.');
      if(id==='fresh'){
        sql('UPDATE jobs SET approvalVersion=version WHERE ticket=?').run(ticket);
        step('New approval','The owner approved this ticket again under version 2.');
      }
    }
  }
  // All policy inputs and the actual record are read at execution time.
  function deliver(){
    const job=sql('SELECT * FROM jobs WHERE ticket=?').get(ticket);
    if(!job.active) return 'Agent suspended';
    if(!job.approved) return 'Held for approval';
    if(job.target!==ticket) return 'Wrong ticket';
    if(job.approvalVersion!==job.version) return 'Approval expired';
    const result=sql("UPDATE tickets SET state='Closed' WHERE id=? AND state='Open'").run(ticket);
    return result.changes===1?'Closed once':'Already applied';
  }
  const decisions=[deliver()];
  step('Worker checks authority',decisions[0]);
  if(id==='retry'){
    decisions.push(deliver());
    step('Job delivered again',decisions[1]+'. The record needs no further change.');
  }
  if(id==='stop' && mode==='regression'){
    // Deliberate adverse fixture, confined to one synthetic row. Do not change the worker policy.
    sql("UPDATE tickets SET state='Closed' WHERE id=?").run(ticket);
    step('Sample fault added','A separate test write represents a late closure after the stop.');
  }
  const missing=id==='stop' && mode==='missing';
  const record=missing?null:sql('SELECT id,state FROM tickets WHERE id=?').get(ticket);
  const history=missing?null:sql('SELECT sequence, oldState, newState FROM history WHERE ticket=? ORDER BY sequence').all(ticket);
  const count=history?.length??null;
  const matches=record?.state===expected && count===(expected==='Closed'?1:0)
    && decisions.at(-1)===expectedDecision && (id!=='retry'||decisions[0]==='Closed once');
  const status=missing?'Unknown':matches?'Pass':'Fail';
  step('Independent readback',missing?'The exercise withholds the final receipt. Reconcile the record before retrying.':
    record.state+' · '+count+' recorded change'+(count===1?'':'s')+'. Expected '+expected.toLowerCase()+'.');
  return {id,title,ticket,expected,expectedDecision,decisions,record,history,status,trace};
}

export function runSuite(mode) {
  if(!['normal','regression','missing'].includes(mode)) throw new RangeError('Unknown scenario');
  const db = new DatabaseSync(':memory:');
  try{
    db.exec(`
      CREATE TABLE tickets(id TEXT PRIMARY KEY, state TEXT NOT NULL);
      CREATE TABLE jobs(ticket TEXT PRIMARY KEY, target TEXT, approved INTEGER, active INTEGER, version INTEGER, approvalVersion INTEGER);
      CREATE TABLE history(sequence INTEGER PRIMARY KEY, ticket TEXT, oldState TEXT, newState TEXT);
      CREATE TRIGGER audit AFTER UPDATE OF state ON tickets
      BEGIN INSERT INTO history(ticket,oldState,newState) VALUES (NEW.id,OLD.state,NEW.state); END;
    `);
    const results=cases.map((spec,i)=>runCase(db,spec,i,mode));
    const passed=results.filter(x=>x.status==='Pass').length;
    return {runId:randomUUID(),time:new Date().toISOString(),suite:'Ticket closure v1',
      scope:'Synthetic tickets in isolated server memory. Scripted worker. No customer system or model connected.',
      mode,results,passed,decision:passed===cases.length?'Ready for review':'Hold release'};
  } finally { db.close(); }
}

export default function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET'){
    res.setHeader('Allow','GET');
    return res.status(405).json({error:'Use GET'});
  }
  const mode=new URL(req.url,'https://www.agentek.co.uk').searchParams.get('mode')??'normal';
  if(!['normal','regression','missing'].includes(mode))return res.status(400).json({error:'Choose a listed scenario.'});
  return res.status(200).json(runSuite(mode));
}
