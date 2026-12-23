const {test}=require('node:test'),a=require('node:assert/strict'),H=require('../hardware_doctor.js');
const dev='a'.repeat(64),other='b'.repeat(64),key='extension:'+'c'.repeat(64);
const row=status=>({key,name:'Extension: Relay',status,value:'fixture'});
const scan=(t,rows,device=dev)=>({device,timestamp:new Date(t).toISOString(),checks:[{key:'identity',status:'ok'},{key:'extensions',status:'ok'},...rows]});
test('same identity, missing and unknown not offline, transitions only adjacent',()=>{const s=[scan(1000,[row('ok')]),scan(2000,[row('fault')]),scan(3000,[]),scan(4000,[row('ok')]),scan(5000,[row('fault')],other)];const h=H.history(s,scan(6000,[row('fault')]),7000);a.equal(h.scanCount,5);a.equal(h.items[0].counts.missing,1);a.equal(h.items[0].transitions,2);a.equal(h.items[0].recoveries,0);a.equal(h.items[0].status,'offline');});
test('duplicate identities and missing key never attributed',()=>{const h=H.history([],scan(1000,[row('ok'),row('fault'),{name:'Extension: no key',status:'fault'}]),2000);a.equal(h.ambiguous,3);a.equal(h.items.length,0);});
test('log evidence scoped, manual rows separate',()=>{const log={groups:[{protocol:'Tree',count:3}]},t='2026-12-10T12:00:00Z';a.equal(H.protocolEvidence(log,other,dev,t).rows.find(x=>x.name==='Tree').count,null);a.equal(H.protocolEvidence(log,dev,dev,t).rows.find(x=>x.name==='Tree').count,3);const m=H.manual('Air;Touch;online;75;-66\nTree;T;unknown;;\nAir;Bad;online;200;-1');a.equal(m.rows.length,2);a.equal(m.rejected,1);a.equal(m.rows[1].signal,null);});
test('duplicate scan timestamps excluded and export contains no identity or names',()=>{const h=H.history([scan(1000,[row('ok')]),scan(1000,[row('fault')])],scan(2000,[row('ok')]),3000);a.equal(h.scanCount,1);const text=JSON.stringify(H.report(h,H.protocolEvidence(null,'',dev,null)));a.ok(!text.includes(dev));a.ok(!text.includes('Relay'));});
test('KNX offline needs installation context, keeps reported evidence and never changes other offline devices',()=>{
 const original={key,name:'Extension: KNX/EIB',status:'fault',value:'Miniserver hlási offline. Overte Link. Firmvér: 0.0.0.0'};
 const unknown=H.contextualize([original])[0];a.equal(unknown.status,'review');a.equal(unknown.reportedState,'offline');a.equal(unknown.knxUsage,'unknown');a.ok(!unknown.value.includes('Link'));a.ok(!unknown.value.includes('0.0.0.0'));a.equal(original.status,'fault');
 const unused=H.contextualize([unknown],'unused')[0];a.equal(unused.status,'review');a.equal(unused.reportedState,'offline');a.match(unused.value,/nepoužívané/);a.equal(H.contextualize([unused])[0].knxUsage,'unused');
 a.equal(H.contextualize([unused],'used')[0].status,'fault');a.equal(H.contextualize([{...unknown,identityAmbiguous:true}],'used')[0].status,'unverified');
 a.equal(H.contextualize([row('fault')],'unused')[0].status,'fault');
 const h=H.history([],scan(1000,[unused]),2000);a.equal(h.items[0].status,'unknown');a.equal(h.items[0].reportedCounts.offline,1);a.equal(h.items[0].knxUsage,'unused');
});
test('usage preferences are bounded and apply only to one verified device identity',()=>{
 let raw=H.withUsage('',dev,'unused');a.equal(H.usageFor(raw,dev),'unused');a.equal(H.usageFor(raw,other),'unknown');a.equal(H.usageFor('broken',dev),'unknown');
 raw=H.withUsage(raw,dev,'used');a.equal(JSON.parse(raw).length,1);a.equal(H.usageFor(raw,dev),'used');
 a.equal(H.usageFor(JSON.stringify([{device:dev,knx:'used'},{device:dev,knx:'unused'}]),dev),'unknown');
 for(let i=0;i<30;i++)raw=H.withUsage(raw,i.toString(16).padStart(64,'0'),'unused');a.equal(JSON.parse(raw).length,20);
 a.throws(()=>H.withUsage('', 'not-an-identity','unused'));a.throws(()=>H.withUsage('',dev,'hide-faults'));
});
