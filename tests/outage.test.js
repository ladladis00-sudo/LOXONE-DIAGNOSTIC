const {test}=require('node:test'),a=require('node:assert/strict'),O=require('../outage');
const device='a'.repeat(64),other='b'.repeat(64),now=Date.parse('2026-12-13T18:00:00Z');
const form={start:'2026-12-12 19:50:00',end:'2026-12-12 20:10:00',powerCycle:'yes',recovered:'yes',intervention:'2026-12-12 20:05:00',scope:'all',offset:'+01:00'};
const scan=(t=now,cpu='20 %',id=device)=>({device:id,timestamp:new Date(t).toISOString(),checks:[{key:'identity',status:'ok'},{key:'/jdev/sys/cpu',status:'ok',value:cpu}]});
const log=(message,time='20:00:00')=>'2026-12-12 '+time+';Warning 503, '+message;
const model=(raw,extra={})=>O.model({draft:form,device,scan:scan(),logDevice:device,index:raw===null?null:O.index(raw),...extra},now);

test('power-cut restart after manual intervention is not blamed for the original freeze',()=>{
  const m=model(log('Váš Miniserver byl restartován po výpadku proudu!','20:05:08'));
  a.equal(m.timeline[1].type,'restart-power');a.equal(m.timeline[1].phase,'after-intervention');
  a.ok(m.notes.some(x=>x.includes('nasleduje po uvedenom zásahu')));a.match(m.conclusion,/nie je potvrdená/);
  a.ok(!m.directions.some(x=>x.id==='power'));
});

test('a joint Miniserver and Quido power cycle is a reported intervention, not an isolated cause',()=>{
  const m=model(log('Váš Miniserver byl restartován po výpadku proudu!','20:05:08'),{draft:{...form,quido:'yes',powerScope:'miniserver-quido'}});
  a.equal(O.report(m).form.powerScope,'miniserver-quido');
  a.ok(m.notes.some(x=>x.includes('Spoločný zásah nerozlišuje')));
  a.equal(m.counts['quido-frame'],undefined);a.equal(m.counts['restart-script'],undefined);
  a.match(m.conclusion,/nie je potvrdená/);
  a.ok(!m.directions.some(x=>x.id==='runtime'));
});

test('intervention scope is explicit, backwards compatible and cleared without a power cycle',()=>{
  a.equal(O.draft(form).powerScope,'unknown');
  a.equal(O.draft({...form,powerScope:'PRIVATE 192.0.2.77'}).powerScope,'unknown');
  for(const scope of ['miniserver-only','quido-only','shared']){
    const m=model(null,{draft:{...form,powerScope:scope}});
    a.equal(m.form.powerScope,scope);a.equal(m.form.quido,'unknown');
    a.ok(!m.notes.some(x=>x.includes('vypnutie Miniservera aj Quida')));
  }
  for(const powerCycle of ['no','unknown']){
    const m=model(null,{draft:{...form,powerCycle,powerScope:'miniserver-quido'}});
    a.equal(m.form.powerScope,'unknown');a.ok(!m.notes.some(x=>x.includes('Spoločný zásah')));
  }
});
test('specific restart text is retained while an unknown code does not become a restart reason',()=>{
  const m=model(log('Miniserveru došla paměť a byl restartován!'));
  a.equal(m.counts['restart-memory'],1);a.equal(m.directions[0].id,'runtime');
  a.equal(model(log('Something unknown')).counts.restart,undefined);
  a.equal(model(log('Something unknown')).counts.status,1);
});
test('current high CPU does not explain an earlier outage without historical samples',()=>{
  const m=model('2026-12-12 19:40:00;ordinary\n2026-12-12 20:20:00;ordinary',{scan:scan(now,'99 %')});
  a.equal(m.counts['cpu-high'],undefined);a.equal(m.directions[0].id,'insufficient');
  a.equal(m.coverage.logBoundsContainWindow,true);a.ok(m.notes.some(x=>x.includes('nepreukazujú súvislý záznam')));
});
test('history merges only after explicit timezone and exact same-installation binding',()=>{
  const history=[scan(Date.parse('2026-12-12T19:00:00Z'),'92 %')];
  a.equal(model(log('ordinary'),{history}).counts['cpu-high'],1);
  a.equal(model(log('ordinary'),{history,draft:{...form,offset:null}}).coverage.historySamples,0);
  const foreign=model(log('ordinary'),{history,logDevice:other});
  a.equal(foreign.counts['cpu-high'],undefined);a.equal(foreign.coverage.historySamples,0);a.equal(foreign.directions[0].id,'insufficient');
  a.equal(model(log('ordinary'),{history,device:other}).coverage.historySamples,0);
});
test('no log still permits independently scoped historical evidence',()=>{
  const m=model(null,{history:[scan(Date.parse('2026-12-12T19:00:00Z'),'90 %')]});
  a.equal(m.coverage.logLoaded,false);a.equal(m.counts['cpu-high'],1);
});
test('zoned log and unzoned incident are not silently aligned',()=>{
  const raw='2026-12-12T19:00:00Z Tree device timeout';
  a.equal(model(raw,{draft:{...form,offset:null}}).counts.communication,undefined);
  a.equal(model(raw).counts.communication,1);a.equal(model(raw).timeline[0].wall,'2026-12-12 20:00:00');
});
test('unrelated times, acknowledgements and recovery messages cannot prove an active bus fault',()=>{
  const raw=[log('Tree device timeout','18:00:00'),log('Tree device no errors'),log('Tree device recovered'),log('Tree device offline').replace('503,','503 QUITTED,')].join('\n');
  a.equal(model(raw).counts.communication,undefined);
});
test('communication and stopped PLC are leads, not automatic hardware diagnoses',()=>{
  const m=model(log('Loxone Link extension offline')+'\n'+log('PLC is stopped','20:01:00'));
  a.equal(m.counts.communication,1);a.equal(m.counts['plc-stop'],1);
  a.ok(m.directions.some(x=>x.id==='bus')&&m.directions.some(x=>x.id==='runtime'));
  a.match(m.conclusion,/nie je potvrdená/);
});
test('old rare restart survives thousands of later communication indicators',()=>{
  const flood=Array.from({length:17000},()=>log('Modbus TCP timeout','20:09:00')).join('\n');
  const m=model(log('Miniserveru došla paměť a byl restartován!')+'\n'+flood);
  a.equal(m.counts['restart-memory'],1);a.equal(m.coverage.eventsDropped,1000);
  a.ok(m.timeline.some(x=>x.type==='restart-memory'));a.ok(m.timeline.some(x=>x.count===16000));
});
test('background auth and unknown responses are not inferred power failures',()=>{
  const t=Date.parse('2026-12-12T19:01:00Z'),session='c'.repeat(32);
  const m=model(null,{background:{device,rows:[{session,t,state:'unverified'},{session,t:t+60000,state:'auth'},{session,t:t+120000,state:'response'}]}});
  a.equal(m.coverage.backgroundSamples,3);a.equal(m.counts['api-auth'],1);a.equal(m.counts['api-unverified'],1);
  a.equal(m.counts['restart-power'],undefined);
});
test('duplicate, future and foreign recorded evidence excluded',()=>{
  const history=[scan(now+1,'99 %'),scan(Date.parse('2026-12-12T19:00:00Z'),'99 %',other)];
  const t=Date.parse('2026-12-12T19:01:00Z'),row={session:'d'.repeat(32),t,state:'unverified'};
  const m=model(null,{history,background:{device,rows:[row,row]}});a.equal(m.coverage.historySamples,0);a.equal(m.coverage.backgroundSamples,0);
});
test('clock rollback, missing time and missing coverage remain visible',()=>{
  const m=model(log('Tree device timeout','18:00:00')+'\n'+log('Tree device offline','17:00:00')+'\nPRIVATE untimed text');
  a.equal(m.coverage.clockWarning,true);a.equal(m.coverage.logOverlap,false);a.equal(m.coverage.untimedLines,1);
});
test('strict date, timezone, window length and intervention bounds',()=>{
  for(const x of [{...form,start:'2026-02-30 20:00:00'},{...form,end:form.start},{...form,end:'2026-12-30 00:00:00'},{...form,offset:'+14:30'},{...form,intervention:'2026-12-12 10:00:00'}])a.throws(()=>O.draft(x));
  a.equal(O.offset('+05:30'),330);a.equal(O.offset('-03:30'),-210);a.equal(O.offset(''),null);
});
test('index and report contain no raw names, IP, UUID, serial, credentials or identity',()=>{
  const privateText='PRIVATE_ROOM admin@example.com 192.0.2.99 secretTOKEN 12345678-1234-1234-1234567890123456';
  const data=O.index(log('Tree device timeout '+privateText)),m=model('',{index:data});
  const raw=JSON.stringify(O.report(m));
  for(const text of ['PRIVATE_ROOM','admin@example','192.0.2.99','secretTOKEN','12345678',device])a.ok(!raw.includes(text));
  a.equal(O.draft({...form,password:'secret'}).password,undefined);
});
test('size and line limits are enforced',()=>{
  a.throws(()=>O.index('x'.repeat(8*1024*1024+1)));a.throws(()=>O.index('x\n'.repeat(200001)));a.throws(()=>O.index('x\0y'));
});
test('uncertain day is evaluated as separate candidate windows, never one combined incident',()=>{
  const raw=log('Tree device timeout')+'\n'+log('Miniserveru došla paměť a byl restartován!').replace('2026-12-12','2026-12-11');
  const reports=O.alternatives({draft:{...form,alternatePreviousDay:true},device,scan:scan(),logDevice:device,index:O.index(raw)},now);
  a.equal(reports.length,2);a.equal(reports[0].counts.communication,1);a.equal(reports[0].counts['restart-memory'],undefined);
  a.equal(reports[1].counts['restart-memory'],1);a.equal(reports[1].counts.communication,undefined);a.equal(reports[1].form.start,'2026-12-11 19:50:00');
  a.equal(O.reportAlternatives(reports).datesAreAlternatives,true);a.equal(O.reportAlternatives([reports[0]]).source,'outage-investigation');
});
test('all buttons and app failure guide shared-path inspection without declaring a frozen CPU',()=>{
  const m=model(null,{draft:{...form,app:'failed'}});
  a.ok(m.directions.some(x=>x.id==='control-path'));a.equal(m.counts.watchdog,undefined);
  a.ok(m.notes.some(x=>x.includes('Nie je tým potvrdené')));a.match(m.conclusion,/nie je potvrdená/);
});
test('negated fault text is not promoted to a positive diagnostic lead',()=>{
  const m=model([log('SD card not defective'),log('Tree device offline=false'),log('watchdog disabled')].join('\n'));
  a.equal(m.counts.sd,undefined);a.equal(m.counts.communication,undefined);a.equal(m.counts.watchdog,undefined);
});

const quidoFixture=require('node:fs').readFileSync(require('node:path').join(__dirname,'../fixtures/quido-outage.synthetic.log'),'utf8');
const quidoForm={start:'2026-01-02 21:30:00',end:'2026-01-02 22:30:00',powerCycle:'yes',recovered:'yes',scope:'all',app:'failed',quido:'yes'};
test('real reboot wording is distinct from Quido socket maintenance and extension resets',()=>{
  const data=O.index(quidoFixture);
  a.equal(data.events.filter(x=>x.type==='restart').length,2);
  a.equal(data.events.filter(x=>x.type==='quido-cycle').length,4);
  a.equal(data.events.filter(x=>x.type==='quido-start').length,2);
  const m=O.model({draft:{...quidoForm,end:'2026-01-02 23:15:00',intervention:'2026-01-02 23:01:00'},index:data},now);
  a.equal(m.counts.restart,2);a.equal(m.counts['restart-power'],undefined);
  a.equal(m.headline,'Zachytený je reštart po uvedenom zásahu.');
  a.ok(m.timeline.filter(x=>x.type==='restart').every(x=>x.phase==='after-intervention'));
  a.ok(m.directions.some(x=>x.id==='quido'));a.match(m.conclusion,/nie je potvrdená/);
});
test('nearby reboot is outside-window context, never an incident count or an inferred intervention',()=>{
  const m=O.model({draft:quidoForm,index:O.index(quidoFixture)},now);
  a.equal(m.counts.restart,undefined);a.equal(m.timeline.some(x=>x.type==='restart'),false);
  a.equal(m.nearbyRestart.wall,'2026-01-02 23:01:26');a.equal(m.nearbyRestart.minutesAfterEnd,31);
  a.equal(m.form.intervention,null);a.equal(O.report(m).nearbyRestart.line,4);
  const shifted=quidoFixture.replaceAll('2026-01-02','2026-01-03').replaceAll('2026-01-03 00:','2026-01-04 00:');
  a.equal(O.model({draft:quidoForm,index:O.index(shifted)},now).nearbyRestart,null);
});
test('socket maintenance neither diagnoses a reboot nor measures outage duration',()=>{
  const m=O.model({draft:{start:'2026-01-02 20:00:00',end:'2026-01-02 21:30:00'},index:O.index(quidoFixture)},now);
  a.equal(m.counts['quido-cycle'],2);a.equal(m.counts.restart,undefined);
  a.equal(m.directions[0].id,'insufficient');a.match(m.headline,/Chýbajú dôkazy/);
  a.ok(m.notes.some(x=>x.includes('Chýbajúci záznam neurčuje trvanie')));
  a.equal(m.outageDuration,undefined);
});
test('SPINEL frame and stream errors remain separate from maintenance and prior-day events',()=>{
  const m=O.model({draft:{start:'2026-01-03 20:50:00',end:'2026-01-03 21:15:00'},index:O.index(quidoFixture)},now);
  a.equal(m.counts['quido-frame'],1);a.equal(m.counts['quido-cycle'],1);a.equal(m.counts.restart,undefined);
  a.equal(m.timeline.find(x=>x.type==='quido-frame').protocol,'Papouch Quido');
  a.ok(m.directions.some(x=>x.id==='quido'));a.match(m.conclusion,/nie je potvrdená/);
  a.equal(model(log('SPINEL - STREAM READ ERROR on UDP stream!')).counts['quido-stream-error'],1);
  a.equal(model(log('SPINEL DATA ERROR, recovered')).counts['quido-frame'],undefined);
});
test('nearby reboot respects clock domains, limit, unknown 503, acknowledgements and lookalikes',()=>{
  const raw='2026-12-12T19:40:00Z PRG Reboot 15.3.12.13';
  a.equal(model(raw,{draft:{...form,offset:null}}).nearbyRestart,null);
  a.equal(model(raw).nearbyRestart.wall,'2026-12-12 20:40:00');
  a.equal(model(raw.replace('19:40:00','02:40:00').replace('2026-12-12','2026-12-13')).nearbyRestart,null);
  const negative=['503 unknown','Air device software reset','PRG Reboot unknown','Please PRG Reboot 15.3.12.13','Restart systému, admins, 1-Wire Extension'];
  for(const text of negative)a.equal(model(log(text)).counts.restart,undefined);
  a.equal(model(log('Test - Restart systému, admins, Miniserver').replace('503,','503 QUITTED,')).counts.restart,undefined);
});
test('a maintenance flood does not evict real Miniserver restart evidence',()=>{
  const raw=log('PRG Reboot 15.3.12.13')+'\n'+Array.from({length:17000},()=>log('SPINEL - Automatic socket restart - fix for slowdown?')).join('\n');
  const m=model(raw);a.equal(m.counts.restart,1);a.equal(m.coverage.eventsDropped,1000);
  a.ok(m.timeline.some(x=>x.type==='restart'));a.equal(O.draft({...form,quido:'arbitrary'}).quido,'unknown');
});
