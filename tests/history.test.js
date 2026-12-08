const {test}=require('node:test'),a=require('node:assert/strict'),h=require('../history.js');
const id='a'.repeat(64),id2='b'.repeat(64),identity={key:'identity',name:'API',status:'ok',value:'15.3'};
const mk=(status='ok',device=id)=>({device,timestamp:'2026-01-01T10:00:00Z',latency:12,checks:[identity,{key:'extension:synthetic',name:'Extension: Test',status,value:'sample'}]});
test('invalid and failed scans not saved',()=>{a.deepEqual(h.append([],{}),[]);a.deepEqual(h.append([],{...mk(),checks:[]}),[]);a.deepEqual(h.read('broken'),[]);});
test('bounded history and strips unknown data fields',()=>{let x=[];for(let i=0;i<45;i++)x=h.append(x,{...mk(),password:'secret'});a.equal(x.length,40);a.ok(!JSON.stringify(x).includes('secret'));});
test('fault recovery only from explicit OK',()=>{a.equal(h.compare(mk('fault'),mk('auth'))[0].kind,'changed');a.equal(h.compare(mk('fault'),mk('ok'))[0].kind,'recovered');a.equal(h.compare(mk('ok'),mk('fault'))[0].kind,'fault');a.deepEqual(h.compare(mk(),mk('fault',id2)),[]);});
test('ambiguous duplicate keys not compared',()=>{const p=mk();p.checks.push({...p.checks[1]});a.deepEqual(h.compare(p,mk('fault')),[]);});
test('SD manual usage and warning',()=>{a.equal(h.sdReport('usage=72%').level,'review');a.equal(h.sdReport('usage=96').level,'urgent');a.equal(h.sdReport('usage=120%').usage,null);a.equal(h.sdReport('usage=1000%').usage,null);a.equal(h.sdReport('unrelated').usage,null);a.equal(h.sdReport('SD Card Defective').flags.length,1);a.equal(h.sdReport('No SD card defective').flags.length,0);});
test('unknown health is never a hardware fault',()=>{a.equal(h.summary(mk('auth')).fault,0);a.equal(h.summary(mk('auth')).unknown,1);});
