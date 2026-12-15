const {test}=require('node:test'),a=require('node:assert/strict'),O=require('../owner');
const device='a'.repeat(64),other='b'.repeat(64),now=Date.parse('2026-12-15T10:00:00.000Z');
const scan=(t=now-1000,id=device)=>({device:id,timestamp:new Date(t).toISOString(),latency:12,checks:[{key:'identity',status:'ok',value:'PRIVATE_SERIAL'},{key:'/jdev/sps/state',status:'ok',value:'PLC beží'},{key:'/jdev/sys/cpu',status:'ok',value:'24 %'},{key:'/jdev/sys/heap',status:'ok'},{key:'extensions',status:'ok'}]});
const input=(extra={})=>({symptom:'buttons',startedAt:new Date(now-5000).toISOString(),outcome:'completed',sameTarget:true,device,scan:scan(),logDevice:device,logAt:new Date(now-500).toISOString(),log:{lineCount:100,matched:7,raw:'PRIVATE_LOG'},deflog:{recognized:12},...extra});
test('mobile verdict distinguishes current partial, historical, future and foreign observations',()=>{
 a.equal(O.home(scan(),device,now).state,'observed');
 a.equal(O.home(scan(now-300001),device,now).state,'old');
 a.equal(O.home(scan(now+1),device,now).state,'unverified');
 a.equal(O.home(scan(),other,now).cpu,null);
 const s=scan();s.checks.push({key:'protected',status:'auth'});a.equal(O.home(s,device,now).state,'partial');
 s.checks.push({key:'extension:PRIVATE',status:'fault'});a.equal(O.home(s,device,now).state,'fault');
 s.checks.push({key:'identity',status:'ok'});a.equal(O.home(s,device,now).verified,false);
});
test('capture includes only matching sources collected during the chosen run',()=>{
 const r=O.capture(input(),now);a.equal(r.scan.verified,true);a.equal(r.scan.cpu,24);a.equal(r.log.bound,true);a.equal(r.clock,'phone-utc');
 a.equal(O.capture(input({scan:scan(now-6000)}),now).scan.verified,false);
 a.equal(O.capture(input({scan:scan(now+1)}),now).scan.verified,false);
 a.equal(O.capture(input({logDevice:other}),now).log.bound,false);
 a.equal(O.capture(input({logAt:new Date(now-6000).toISOString()}),now).log.bound,false);
 a.equal(O.capture(input({logAt:new Date(now+1).toISOString()}),now).log.bound,false);
 a.equal(O.capture(input({scan:scan(now-1000,other)}),now).scan.verified,false);
});
test('named device faults and high CPU lead to separate actionable findings without inventing a cause',()=>{
 const s=scan();s.checks[2].value='98 %';s.checks.push({key:'extension:synthetic',name:'Extension: DEMO input module',status:'fault',value:'Miniserver reports offline'});
 const m=O.home(s,device,now);a.equal(m.state,'fault');a.equal(m.findings[0].title,'DEMO input module');a.equal(m.findings[0].action,'hardware');a.ok(m.findings.some(x=>x.id==='cpu-high'&&x.action==='performance'));
 a.equal(m.counts.fault,1);a.equal(O.home(s,other,now).findings.length,0);
 s.checks.pop();a.equal(O.home(s,device,now).state,'review');a.equal(O.home(s,device,now).counts.fault,0);
 a.equal(O.home(s,device,now+300001).state,'old');
});
test('KNX installation context changes assessment without deleting the reported offline state',()=>{
 const H=require('../hardware_doctor'),s=scan();s.checks.push({key:'extension:synthetic',name:'Extension: KNX/EIB',status:'fault',value:'Offline; Link; 0.0.0.0'});
 a.equal(O.home(s,device,now).state,'review');a.equal(O.home(s,device,now).counts.fault,0);
 const unused={...s,checks:H.contextualize(s.checks,'unused')};a.equal(O.home(unused,device,now).state,'observed');a.ok(O.measurements(unused,device,now).some(r=>r.value==='Nepoužívané rozhranie'));
 const used={...s,checks:H.contextualize(s.checks,'used')};a.equal(O.home(used,device,now).counts.fault,1);a.equal(used.checks.at(-1).reportedState,'offline');a.ok(!O.home(used,device,now).findings[0].evidence.includes('Link'));
});
test('readings show actual values, preserve zero and distinguish readable data from hardware health',()=>{
 const s=scan();s.checks[3].value='420/1000 kB';s.checks.push({key:'/jdev/sys/numtasks',status:'ok',value:'12'},{key:'/jdev/sps/status',status:'ok',value:'Running 83/sec'},{key:'/jdev/sys/ints',status:'ok',value:'0'});
 const values=O.measurements(s,device,now);a.ok(values.some(r=>r.value==='24 %'));a.ok(values.some(r=>r.value==='12 úloh'));a.ok(values.some(r=>r.value==='83 cyklov/s'));a.ok(values.some(r=>r.value==='0 (čítač)'));a.ok(values.some(r=>r.value==='420 / 1000 kB'&&r.detail.includes('nie je overený')));
 s.checks[2].value='98';a.equal(O.measurements(s,device,now).find(r=>r.key==='/jdev/sys/cpu').value,'98');a.match(O.measurements(s,device,now).find(r=>r.key==='/jdev/sys/cpu').detail,/jednotka/);
 a.deepEqual(O.measurements(s,other,now),[]);
});
test('missing basic checks and duplicate observations count as unknown coverage',()=>{
 const s=scan();s.checks=s.checks.slice(0,1);
 a.deepEqual(O.snapshot(s,device,now).counts,{total:4,fault:0,unknown:4});
 a.equal(O.home(s,device,now).state,'partial');
 const repeated=scan();repeated.checks.push({key:'/jdev/sys/cpu',status:'fault'});
 a.deepEqual(O.snapshot(repeated,device,now).counts,{total:4,fault:0,unknown:1});
 a.equal(O.snapshot(repeated,device,now).cpu,null);
});
test('manual notes, unavailable runs and target changes never inherit existing diagnostic data',()=>{
 for(const outcome of ['manual','unavailable','target-changed']){const r=O.capture(input({outcome}),now);a.equal(r.scan.verified,false);a.equal(r.log.bound,false);a.match(r.conclusion,/nie je.*potvrdená/);}
 a.equal(O.capture(input({sameTarget:false}),now).scan.verified,false);
});
test('export and storage omit raw names, addresses, identifiers and arbitrary extra fields',()=>{
 const s=scan();s.checks[1].name='PRIVATE_ROOM';s.checks[1].value='192.0.2.77';s.password='SECRET';
 const r=O.capture(input({scan:s,token:'SECRET'}),now),stored=O.append('[]',{...r,raw:'PRIVATE_LOG',device});
 const text=JSON.stringify(stored);for(const item of ['PRIVATE','192.0.2','SECRET',device])a.ok(!text.includes(item));
 a.equal(O.read(text)[0].scan.verified,true);
});
test('strict CPU units, duplicate identity and stored timestamp checks do not fabricate measurements',()=>{
 const s=scan();s.checks.find(x=>x.key==='/jdev/sys/cpu').value='999 %';a.equal(O.snapshot(s,device,now).cpu,null);
 s.checks.find(x=>x.key==='/jdev/sys/cpu').value='0';a.equal(O.snapshot(s,device,now).cpu,null);
 s.checks.find(x=>x.key==='/jdev/sys/cpu').value='0 %';a.equal(O.snapshot(s,device,now).cpu,0);
 const r=O.capture(input(),now);r.scan.checks.push({key:'identity',status:'ok'});a.equal(O.canonical(r).scan.verified,false);
 a.throws(()=>O.capture(input({startedAt:'2026-02-30T00:00:00.000Z'}),now));
 a.throws(()=>O.capture(input({startedAt:new Date(now+1).toISOString()}),now));
});
test('local history is bounded, validates records and never merges a new scan into an older incident',()=>{
 const r=O.capture(input({outcome:'manual'}),now);let rows=[];
 for(let i=0;i<20;i++)rows=O.append(JSON.stringify(rows),{...r,symptom:i%2?'buttons':'slow'});
 a.equal(rows.length,12);a.equal(O.read(JSON.stringify(rows)).length,12);
 a.deepEqual(O.read('not json'),[]);a.deepEqual(O.read('x'.repeat(300001)),[]);
 a.deepEqual(O.read(JSON.stringify([{...r,symptom:'unknown'}])),[]);
 a.equal(O.append(JSON.stringify(rows),O.capture(input(),now))[1].scan.verified,false);
});
