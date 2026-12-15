const {test}=require('node:test'),a=require('node:assert/strict'),S=require('../signal_check');
const device='a'.repeat(64),other='b'.repeat(64),target='synthetic-target',scope={device,target},now=Date.parse('2026-12-15T10:00:00Z');
const input='11111111-2222-3333-4444444444444444',output='55555555-2222-3333-4444444444444444';
const row=(key,name,value)=>({key,name,value:String(value)});
const sample=(at,value,out='0',extra={})=>S.snapshot({device,target,at,input:{status:'ok',rows:[row(input,'PRIVATE_INPUT',value)]},output:{status:'ok',rows:[row(output,'PRIVATE_OUTPUT',out)]},...extra},scope,now);
const build=(b='0',h='1',r='0',extra={})=>S.model({before:sample(now-3000,b),held:sample(now-2000,h,'1'),released:sample(now-1000,r),input,output,confirmed:true,...extra},now);
test('three explicit snapshots distinguish return, other change and unchanged without hardware diagnosis',()=>{
 a.equal(build().state,'returned');a.equal(build('0','1','1').state,'changed');
 const m=build('0','0','0');a.equal(m.state,'unchanged');a.ok(m.notes.some(x=>x.includes('nie sú dôkaz nefunkčného')));
 a.match(m.conclusion,/nie sú.*potvrdené/);a.equal(build().outputChanged,true);
});
test('unknown, truncated-looking values, numeric zero and permission results remain distinct',()=>{
 a.equal(S.number('0'),0);a.equal(S.number('0.00'),0);a.equal(S.number('false'),null);a.equal(S.number('1 %'),null);a.equal(S.number('1e999'),null);
 a.equal(build('0','?','0').state,'unverified');
 const denied=sample(now-2000,'1','1',{input:{status:'auth',rows:[row(input,'PRIVATE_INPUT','1')]}});
 a.equal(build('0','1','0',{held:denied}).state,'unverified');
 a.equal(sample(now-2000,'1','1',{input:{status:'raw',rows:[row(input,'PRIVATE_INPUT','1')]}}).input.rows.length,0);
});
test('foreign targets, future sources, duplicate identifiers and changed definitions cannot prove a response',()=>{
 a.throws(()=>sample(now+1,0));a.throws(()=>sample(now-1,0,0,{device:other}));a.throws(()=>sample(now-1,0,0,{target:'foreign'}));
 const duplicate=sample(now-2000,1,1,{input:{status:'ok',rows:[row(input,'A',1),row(input,'B',1)]}});a.equal(duplicate.input.rows.length,0);a.equal(build('0','1','0',{held:duplicate}).state,'unverified');
 const renamed=sample(now-2000,1,1,{input:{status:'ok',rows:[row(input,'RENAMED',1)]}});a.equal(build('0','1','0',{held:renamed}).state,'unverified');
 const foreign={...sample(now-2000,1),device:other};a.equal(build('0','1','0',{held:foreign}).state,'expired');
});
test('source ordering, five-minute session limit and explicit operator mapping are required',()=>{
 a.equal(build('0','1','0',{held:sample(now-3000,1)}).state,'expired');
 a.equal(build('0','1','0',{released:sample(now-2500,0)}).state,'expired');
 a.equal(build('0','1','0',{confirmed:false}).state,'selection');
 const old=sample(now-300001,0);a.equal(S.model({before:old,input,confirmed:true},now).state,'expired');
 a.equal(build('0','1','0',{before:sample(now-302000,0)}).state,'expired');
 a.equal(build('0','1','0',{released:{...sample(now-1,0),at:now+1},confirmed:false}).state,'expired');
 const complete=build();a.equal(S.model({before:sample(now-3000,0),held:sample(now-2000,1),released:sample(now-1000,0),input,confirmed:true},now+3600000).state,'returned');
});
test('inventory changes are definitions, not offline devices or numeric zero',()=>{
 const b=sample(now-3000,0),h=sample(now-2000,1,0,{output:{status:'ok',rows:[]}}),d=S.difference(b,h,'output');
 a.equal(d.definitions,1);a.equal(d.changed,0);a.equal(S.difference(b,h,'input').changed,1);
});
test('service export omits names, values, identifiers, addresses and source scope',()=>{
 const m=build('91.27','92.27','91.27'),r=S.report(m),raw=JSON.stringify(r);
 for(const privateText of ['PRIVATE','91.27','92.27',input,output,device,target])a.ok(!raw.includes(privateText));
 a.equal(r.clock,'phone-utc-receipt');a.equal(r.phases.length,3);a.equal(r.state,'returned');
});
