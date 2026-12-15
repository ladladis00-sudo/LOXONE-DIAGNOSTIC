const {test}=require('node:test'),a=require('node:assert/strict'),C=require('../onewire_config');

const config={serverCount:1,unscopedExtensions:0,extensions:[{label:'PRIVATE EXTENSION',devices:[{label:'PRIVATE SENSOR',channels:[{label:'Temperature'},{label:'Voltage'},{label:'Repeated'},{label:'Repeated'},{label:'Absent'},{label:'Duplicated API'}]}]}],deviceCount:1,channelCount:6,romVerified:1,duplicateRoms:0,unverifiedRoms:0,conflictingRoms:0,unscopedDevices:0};
const inventory={entries:[{name:'Temperature',rows:1},{name:'Voltage',rows:1},{name:'Duplicated API',rows:2}]};

test('Config comparison requires an inventory and explicit same-installation confirmation',()=>{
  a.equal(C.compare(null,inventory,true).status,'no-project');
  a.equal(C.compare(config,null,true).status,'no-inventory');
  a.equal(C.compare(config,inventory,false).status,'unconfirmed');
  a.equal(C.compare({...config,serverCount:2},inventory,true).status,'unsupported-scope');
  a.equal(C.compare({...config,unscopedExtensions:1},inventory,true).status,'unsupported-scope');
  a.equal(C.compare({...config,unscopedDevices:1},inventory,true).status,'unsupported-scope');
});

test('channel labels are compared without converting absent definitions to offline sensors',()=>{
  const r=C.compare(config,inventory,true);
  a.equal(r.matchedLabels,2);a.equal(r.notRecognizedLabels,1);a.equal(r.ambiguousLabels,2);
  a.match(r.notice,/nie je dôkaz offline/);
  a.equal(r.offline,undefined);
});

test('duplicate API rows cannot provide an unambiguous label match',()=>{
  const r=C.compare(config,{entries:[{name:'Temperature'},{name:'Temperature'}]},true);
  a.equal(r.matchedLabels,0);a.equal(r.ambiguousLabels,2);
});

test('Config summary keeps configured devices separate from channels and excludes private text',()=>{
  const r=C.summary(config,C.compare(config,inventory,true));
  a.equal(r.configuredDevices,1);a.equal(r.configuredInputChannels,6);
  const raw=JSON.stringify(r);
  for(const name of ['PRIVATE','Temperature','Voltage','Absent'])a.ok(!raw.includes(name));
  a.equal(r.comparison.matchedLabels,2);a.match(r.notice,/nie aktuálny stav/);
  a.equal(C.summary(config,C.compare(config,inventory,false)).comparison.status,'unconfirmed');
});

test('oversized XML and external entities are refused before parser access',()=>{
  a.throws(()=>C.parse(' '.repeat(C.MAX_BYTES+1)),/2 MiB/);
  a.throws(()=>C.parse('<!DOCTYPE ControlList SYSTEM "file:///private"><ControlList/>'),/DTD/);
});
