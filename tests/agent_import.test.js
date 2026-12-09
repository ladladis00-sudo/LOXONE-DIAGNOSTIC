const test=require('node:test'),a=require('node:assert/strict'),A=require('../agent_import');const dev='a'.repeat(64),session='b'.repeat(32),now=10000000;
const row=(t,state,latency=null,s=session)=>({session:s,t,state,latency});
const parse=rows=>A.parse(JSON.stringify({schema:1,source:'manual-local-agent-export',device:dev,observations:rows}),now);
test('manual source and response sequence',()=>{const p=parse([row(1,'start'),row(2,'unverified'),row(3,'auth'),row(4,'response',12),row(5,'stop')]);a.equal(p.source,'manual-unverified');const s=A.summarize(p);a.equal(s.episodes[0].responseAt,4);a.equal(s.episodes[0].auth,1);a.equal(s.latency.mean,12);});
test('gaps and absent session starts do not infer recovery',()=>{const p=parse([row(1,'start'),row(2,'unverified'),row(4000000,'response',1),row(3,'unverified',null,'c'.repeat(32))]);const x=A.summarize(p);a.equal(x.episodes.length,1);a.equal(x.episodes[0].responseAt,null);});
test('invalid input rejected',()=>{a.throws(()=>parse([row(1,'evil')]));a.throws(()=>parse([row(now+60001,'response',1)]));a.throws(()=>parse([row(1,'unverified',2)]));});
