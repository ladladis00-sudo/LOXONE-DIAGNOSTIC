/* Mobile owner observations. Fixed vocabulary; no raw messages or installation IDs in exports. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxOwner=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const symptoms={buttons:'Nereagujú tlačidlá alebo svetlá',slow:'Systém reaguje pomaly',app:'Nefunguje ovládanie z aplikácie',sensor:'Senzor neukazuje hodnotu',other:'Iný problém'};
const states=['ok','fault','review','auth','unsupported','service-error','unverified'];
const keys=['identity','/jdev/sps/state','/jdev/sys/cpu','/jdev/sys/heap','extensions'];
const id=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),arr=x=>Array.isArray(x)?x:[],integer=x=>Number.isSafeInteger(x)&&x>=0;
const time=x=>{if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x))return null;const t=Date.parse(x);return integer(t)&&new Date(t).toISOString()===x?t:null;};
function unique(rows,key){const a=arr(rows).filter(x=>x?.key===key);return a.length===1?a[0]:null;}
function snapshot(scan,device,now=Date.now()){
 const t=time(scan?.timestamp),identity=unique(scan?.checks,'identity'),verified=id(device)&&scan?.device===device&&identity?.status==='ok'&&t!==null&&t<=now;
 if(!verified)return {verified:false,at:null,fresh:false,cpu:null,latency:null,checks:[],counts:{total:0,fault:0,unknown:0}};
 const checks=keys.map(key=>{const r=unique(scan.checks,key);return {key,status:r&&states.includes(r.status)?r.status:'unverified'};});
 const cpuRow=unique(scan.checks,'/jdev/sys/cpu'),match=cpuRow?.status==='ok'&&typeof cpuRow.value==='string'?/^(\d{1,3}(?:[.,]\d+)?)\s*%$/.exec(cpuRow.value.trim()):null;
 const cpu=match?Number(match[1].replace(',','.')):null;
 const observedKeys=new Set([...keys.slice(1),...arr(scan.checks).filter(x=>x&&typeof x.key==='string'&&x.key!=='identity').map(x=>x.key)]);
 const rows=[...observedKeys].map(key=>unique(scan.checks,key)),counts={total:rows.length,fault:rows.filter(x=>x?.status==='fault').length,unknown:rows.filter(x=>!x||!['ok','fault','review'].includes(x.status)).length};
 return {verified:true,at:scan.timestamp,fresh:now-t<=300000,cpu:cpu!==null&&cpu<=100?cpu:null,latency:Number.isFinite(scan.latency)&&scan.latency>=0&&scan.latency<=60000?scan.latency:null,checks,counts};
}
function home(scan,device,now=Date.now()){
 const s=snapshot(scan,device,now);let state='unverified',title='Najskôr overte Miniserver',detail='Pripojte sa k domácej Wi-Fi a spustite kontrolu.';
 if(s.verified){
  if(!s.fresh){state='old';title='Kontrola je staršia';detail='Zopakujte ju pre aktuálne pozorovanie.';}
  else if(s.counts.fault){state='fault';title='Kontrola hlási problém';detail=s.counts.fault+' poruchových položiek. Otvorte podrobnosti a dostupné dôkazy.';}
  else if(s.counts.unknown||s.checks.some(x=>x.status!=='ok')){state='partial';title='Kontrola je neúplná';detail='Časť údajov sa nepodarilo overiť. Neznámy stav nie je porucha.';}
  else{state='observed';title='Bez hlásenej poruchy v kontrole';detail='Pozorovanie vybraných rozhraní; neoveruje každé tlačidlo ani zariadenie.';}
 }
 const items=findings(scan,device,now);
 if(s.verified&&s.fresh){
  if(s.counts.fault){title=items.find(x=>x.level==='fault')?.headline||title;detail='Nižšie je konkrétne hlásenie a odporúčaný ďalší krok.';}
  else if(items.some(x=>x.id==='cpu-high')){state='review';title='Vysoké zaťaženie Miniservera';detail='Jedna vzorka nestačí na určenie príčiny. Overte, či zaťaženie pretrváva.';}
 }
 return {...s,state,title,detail,findings:items};
}
function findings(scan,device,now=Date.now()){
 const s=snapshot(scan,device,now);if(!s.verified)return [];
 const text=(x,fallback)=>typeof x==='string'&&x.trim()?x.trim().slice(0,400):fallback,items=[];
 for(const r of arr(scan.checks).filter(r=>r&&r.key!=='identity'&&r.status==='fault'&&unique(scan.checks,r.key)===r)){
  const extension=typeof r.key==='string'&&r.key.startsWith('extension:'),plc=r.key==='/jdev/sps/state';
  items.push({id:'reported-'+items.length,level:'fault',headline:extension?'Zariadenie hlási nedostupnosť':plc?'Program Miniservera hlási problém':'Miniserver hlási problém',title:text(r.name,extension?'Nedostupné zariadenie':'Hlásenie Miniservera').replace(/^Extension:\s*/i,''),evidence:text(r.value,'V odpovedi je hlásená porucha.'),meaning:extension?'Tento stav hlási Miniserver. Príčinu nedostupnosti treba overiť pri zariadení.':plc?'Overte stav programu a čas systémových hlásení.':'Hlásenie samo neurčuje príčinu výpadku celého domu.',action:extension?'hardware':plc?'logs':'connection',actionLabel:extension?'Otvoriť stav zariadení':plc?'Pozrieť systémový log':'Pozrieť odpovede kontroly'});
 }
 if(s.cpu!==null&&s.cpu>=90)items.push({id:'cpu-high',level:'review',title:'Zaťaženie procesora '+s.cpu+' %',evidence:'Jedno odčítanie počas kontroly.',meaning:'Môže ísť o krátku špičku. Sledovaním overte, či hodnota zostáva vysoká; táto vzorka nepotvrdzuje príčinu nefunkčných tlačidiel.',action:'performance',actionLabel:'Sledovať zaťaženie'});
 if(s.counts.unknown)items.push({id:'coverage',level:'unknown',title:'Časť kontroly sa nepodarilo overiť',evidence:s.counts.unknown+' položiek bez jednoznačného výsledku.',meaning:arr(scan.checks).some(r=>r?.status==='auth')?'Niektoré údaje vyžadujú prihlásenie. Chýbajúce oprávnenie nie je porucha.':'Nepodporované alebo chýbajúce údaje nehovoria, že je zariadenie pokazené.',action:'connection',actionLabel:'Doplniť pripojenie a oprávnenia'});
 return items;
}
const statuses=x=>keys.map(key=>{const r=unique(x,key);return {key,status:states.includes(r?.status)?r.status:'unverified'};});
function canonical(x){
 if(x?.schema!==1||x.source!=='owner-incident'||!Object.hasOwn(symptoms,x.symptom)||time(x.startedAt)===null||time(x.finishedAt)===null||time(x.finishedAt)<time(x.startedAt)||!['manual','completed','cancelled','expired','unavailable','target-changed'].includes(x.outcome))throw Error('Neplatný servisný záznam.');
 const s=x.scan,t=time(s?.at),ok=['completed','cancelled','expired'].includes(x.outcome)&&s?.verified===true&&unique(s.checks,'identity')?.status==='ok'&&t!==null&&t>=time(x.startedAt)&&t<=time(x.finishedAt),count=n=>integer(n)&&n<=200000?n:0;
 const log=x.log,lt=time(log?.loadedAt),logOk=ok&&log?.bound===true&&lt!==null&&lt>=time(x.startedAt)&&lt<=time(x.finishedAt);
 return {schema:1,source:'owner-incident',symptom:x.symptom,startedAt:x.startedAt,finishedAt:x.finishedAt,clock:'phone-utc',outcome:x.outcome,
  scan:ok?{verified:true,at:s.at,cpu:Number.isFinite(s.cpu)&&s.cpu>=0&&s.cpu<=100?s.cpu:null,latency:Number.isFinite(s.latency)&&s.latency>=0&&s.latency<=60000?s.latency:null,checks:statuses(s.checks),counts:{total:count(s.counts?.total),fault:count(s.counts?.fault),unknown:count(s.counts?.unknown)}}:{verified:false,at:null,cpu:null,latency:null,checks:[],counts:{total:0,fault:0,unknown:0}},
  log:logOk?{bound:true,loadedAt:log.loadedAt,lines:count(log.lines),communicationRecords:count(log.communicationRecords),systemRecords:count(log.systemRecords)}:{bound:false,loadedAt:null,lines:0,communicationRecords:0,systemRecords:0},
  conclusion:'Príčina poruchy nie je týmto záznamom potvrdená.',notice:'Čas telefónu v UTC. Historické časy logu sa s ním bez overeného pásma nezlučujú. Súhrn neobsahuje surový log; pôvodné riadky po zatvorení nemusia byť dostupné.'};
}
function capture(x,now=Date.now()){
 const started=time(x.startedAt);if(started===null||started>now)throw Error('Neplatný čas zachytenia.');
 const s=snapshot(x.scan,x.device,now),usable=x.sameTarget===true&&['completed','cancelled','expired'].includes(x.outcome)&&s.verified&&time(s.at)>=started;
 const bound=usable&&x.logDevice===x.device&&x.log&&time(x.logAt)!==null&&time(x.logAt)>=started&&time(x.logAt)<=now;
 return canonical({schema:1,source:'owner-incident',symptom:x.symptom,startedAt:x.startedAt,finishedAt:new Date(now).toISOString(),outcome:x.outcome,
  scan:usable?s:null,log:bound?{bound:true,loadedAt:x.logAt,lines:x.log.lineCount,communicationRecords:x.log.matched,systemRecords:x.deflog?.recognized}:null});
}
function read(raw){
 if(typeof raw!=='string'||raw.length>300000)return [];
 try{const p=JSON.parse(raw);if(!Array.isArray(p))return [];return p.slice(0,12).flatMap(x=>{try{return [canonical(x)];}catch{return [];}});}catch{return [];}
}
function append(raw,record){return [canonical(record),...read(raw)].slice(0,12);}
return {symptoms,snapshot,home,findings,capture,canonical,read,append};
});
