/* Mobile owner observations. Fixed vocabulary; no raw messages or installation IDs in exports. */
(function(root,factory){const common=typeof module==='object'&&module.exports,api=factory(common?require('./hardware_doctor'):root.LoxHardware,common?require('./dashboard'):root.LoxDashboard);if(common)module.exports=api;else root.LoxOwner=api;})(typeof globalThis!=='undefined'?globalThis:this,function(H,D){
'use strict';
const symptoms={buttons:'Nereagujú tlačidlá alebo svetlá',slow:'Systém reaguje pomaly',app:'Nefunguje ovládanie z aplikácie',sensor:'Senzor neukazuje hodnotu',other:'Iný problém'};
const states=['ok','fault','review','auth','unsupported','service-error','unverified'];
const keys=['identity','/jdev/sps/state','/jdev/sys/cpu','/jdev/sys/heap','extensions'];
const id=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),arr=x=>Array.isArray(x)?x:[],integer=x=>Number.isSafeInteger(x)&&x>=0;
const time=x=>{if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x))return null;const t=Date.parse(x);return integer(t)&&new Date(t).toISOString()===x?t:null;};
function unique(rows,key){const a=arr(rows).filter(x=>x?.key===key);return a.length===1?a[0]:null;}
function snapshot(scan,device,now=Date.now()){
 if(scan)scan={...scan,checks:H.contextualize(scan.checks)};
 const t=time(scan?.timestamp),identity=unique(scan?.checks,'identity'),verified=id(device)&&scan?.device===device&&identity?.status==='ok'&&t!==null&&t<=now;
 if(!verified)return {verified:false,at:null,fresh:false,cpu:null,latency:null,checks:[],counts:{total:0,fault:0,unknown:0}};
 const checks=keys.map(key=>{const r=unique(scan.checks,key);return {key,status:r&&states.includes(r.status)?r.status:'unverified'};});
 const cpuRow=unique(scan.checks,'/jdev/sys/cpu'),match=cpuRow?.status==='ok'&&typeof cpuRow.value==='string'?/^(\d{1,3}(?:[.,]\d+)?)\s*%$/.exec(cpuRow.value.trim()):null;
 const cpu=match?Number(match[1].replace(',','.')):null;
 const observedKeys=new Set([...keys.slice(1),...arr(scan.checks).filter(x=>x&&typeof x.key==='string'&&x.key!=='identity').map(x=>x.key)]);
 const rows=[...observedKeys].map(key=>unique(scan.checks,key)).concat(arr(scan.checks).filter(r=>r?.deviceKind&&!r.key)),counts={total:rows.length,fault:rows.filter(x=>x?.status==='fault').length,unknown:rows.filter(x=>!x||!['ok','fault','review'].includes(x.status)).length};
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
  else if(items.some(x=>x.id==='knx-context')){state='review';title='Overte používanie KNX/EIB';detail='Stav „bez spojenia“ s nepoužívaným rozhraním nemusí znamenať poruchu inštalácie.';}
 }
 return {...s,state,title,detail,findings:items};
}
function findings(scan,device,now=Date.now()){
 const s=snapshot(scan,device,now);if(!s.verified)return [];
 const text=(x,fallback)=>typeof x==='string'&&x.trim()?x.trim().slice(0,400):fallback,items=[];
 const rows=H.contextualize(scan.checks);
 for(const r of rows.filter(r=>r&&r.key!=='identity'&&r.status==='fault'&&(!r.key&&r.deviceKind&&!r.identityAmbiguous||unique(rows,r.key)===r))){
  const extension=!!r.deviceKind||typeof r.key==='string'&&r.key.startsWith('extension:'),plc=r.key==='/jdev/sps/state';
  items.push({id:'reported-'+items.length,level:'fault',headline:H.knx(r)?'KNX/EIB hlási stratu spojenia':extension?'Zariadenie hlási nedostupnosť':plc?'Program Miniservera hlási problém':'Miniserver hlási problém',title:text(r.name,extension?'Nedostupné zariadenie':'Hlásenie Miniservera').replace(/^Extension:\s*/i,''),evidence:text(r.value,'V odpovedi je hlásená porucha.'),meaning:H.knx(r)?'Podľa vášho nastavenia sa KNX používa. Overte KNX napájanie, zbernicu a súvisiace hlásenia.':extension?'Tento stav hlási Miniserver. Príčinu nedostupnosti treba overiť pri zariadení.':plc?'Overte stav programu a čas systémových hlásení.':'Hlásenie samo neurčuje príčinu výpadku celého domu.',action:extension?'hardware':plc?'logs':'connection',actionLabel:extension?'Otvoriť stav zariadení':plc?'Pozrieť systémový log':'Pozrieť odpovede kontroly'});
 }
 if(rows.some(r=>H.knx(r)&&r.identityAmbiguous!==true&&r.observationConflict!==true&&r.reportedState==='offline'&&r.knxUsage==='unknown'))items.push({id:'knx-context',level:'review',title:'KNX/EIB bez potvrdeného používania',evidence:'Miniserver uvádza rozhranie bez spojenia.',meaning:'Gen. 1 má aj vstavané KNX rozhranie. Potvrďte nižšie, či vaša inštalácia KNX používa; samotný tento údaj nepotvrdzuje pokazené zariadenie.',action:'hardware',actionLabel:'Pozrieť pôvodný stav rozhrania'});
 if(s.cpu!==null&&s.cpu>=90)items.push({id:'cpu-high',level:'review',title:'Zaťaženie procesora '+s.cpu+' %',evidence:'Jedno odčítanie počas kontroly.',meaning:'Môže ísť o krátku špičku. Sledovaním overte, či hodnota zostáva vysoká; táto vzorka nepotvrdzuje príčinu nefunkčných tlačidiel.',action:'performance',actionLabel:'Sledovať zaťaženie'});
 if(s.counts.unknown)items.push({id:'coverage',level:'unknown',title:'Časť kontroly sa nepodarilo overiť',evidence:s.counts.unknown+' položiek bez jednoznačného výsledku.',meaning:arr(scan.checks).some(r=>r?.status==='auth')?'Niektoré údaje vyžadujú prihlásenie. Chýbajúce oprávnenie nie je porucha.':'Nepodporované alebo chýbajúce údaje nehovoria, že je zariadenie pokazené.',action:'connection',actionLabel:'Doplniť pripojenie a oprávnenia'});
 return items;
}
function measurements(scan,device,now=Date.now()){
 if(!snapshot(scan,device,now).verified)return [];
 const rows=H.contextualize(scan.checks),data=D.snapshot(rows),text=x=>typeof x==='string'?x.trim().slice(0,600):'',num=n=>String(Math.round(n*100)/100).replace('.',',');
 const titles={'/jdev/sys/cpu':'Zaťaženie procesora','/jdev/sys/heap':'Údaj pamäte','/jdev/sys/numtasks':'Systémové úlohy','/jdev/sps/state':'Program Miniservera','/jdev/sps/status':'Frekvencia programu','/jdev/sys/ints':'Systémové prerušenia','/jdev/sys/date':'Dátum Miniservera','/jdev/sys/time':'Čas Miniservera',extensions:'Zoznam zariadení',configuration:'Konfigurácia'};
 return rows.filter(r=>r&&r.key!=='identity').map(r=>{
  const title=titles[r.key]||text(r.name).replace(/^Extension:\s*/i,'')||'Ďalší údaj',raw=text(r.value),base={key:r.key,title,status:r.status,value:raw||'Bez čitateľnej hodnoty',detail:'Odpoveď pri kontrole. Samotné načítanie údaja nepotvrdzuje bezchybnú funkciu.'};
  if(r.key&&rows.filter(x=>x?.key===r.key).length!==1)return {...base,status:'unverified',value:'Nejednoznačný údaj',detail:'Pre rovnaký údaj prišlo viac odpovedí.'};
  if(r.identityAmbiguous===true)return {...base,status:'unverified',value:'Nejednoznačná identita',detail:'Duplicitná identita rozhrania; stav konkrétneho zariadenia sa nepodarilo overiť.'};
  if(r.observationConflict===true)return {...base,status:'unverified',value:'Rozdielne odpovede',detail:raw||'Stavové zdroje sa nezhodujú. Zopakujte kontrolu.'};
  if(H.knx(r))return {...base,value:r.knxUsage==='unused'?'Nepoužívané rozhranie':r.reportedState==='offline'?(r.knxUsage==='used'?'Bez spojenia s KNX/EIB':'Používanie nepotvrdené'):r.reportedState==='online'?'Miniserver hlási online':'Stav neoverený',detail:raw};
  if(r.status!=='ok')return {...base,value:({auth:'Vyžaduje prihlásenie',unsupported:'Údaj nie je podporovaný','service-error':'Chyba služby',unverified:'Nepodarilo sa overiť',fault:'Miniserver hlási problém',review:'Na preverenie'})[r.status]||'Neoverené',detail:raw||base.detail};
  if(r.key==='/jdev/sys/cpu')return {...base,value:data.cpu===null?raw||'Neoverené':num(data.cpu)+' %',detail:data.cpu===null?'Formát alebo jednotka zaťaženia sa nepodarili overiť.':'Jedna vzorka zaťaženia procesora. Trvanie zvýšenia overíte sledovaním.'};
  if(r.key==='/jdev/sys/heap')return {...base,value:data.heap?data.heap.first+' / '+data.heap.total+' kB':raw||'Neoverené',detail:data.heap?'Pomer '+num(data.heap.ratio)+' %. Význam čitateľa (voľná/použitá pamäť) pre tento firmware nie je overený.':'Formát alebo jednotka pamäte sa nepodarili overiť.'};
  if(r.key==='/jdev/sys/numtasks')return {...base,value:data.tasks===null?raw||'Neoverené':data.tasks+' úloh',detail:'Počet systémových úloh. Tento počet sám neoznačuje chybu.'};
  if(r.key==='/jdev/sps/state')return {...base,value:/^(?:PLC beží|Beží|5)$/i.test(raw)?'Program beží':raw||'Stav neoverený',detail:'Stav vykonávania programu pri kontrole; neoveruje každé fyzické tlačidlo.'};
  if(r.key==='/jdev/sps/status')return {...base,value:data.hz===null?raw||'Neoverené':data.hz+' cyklov/s',detail:'Frekvencia programu uvedená Miniserverom. Bez porovnania v čase nejde o diagnózu spomalenia.'};
  if(r.key==='/jdev/sys/ints')return {...base,value:/^\d{1,15}$/.test(raw)?raw+' (čítač)':raw||'Neoverené',detail:'Systémový čítač. Na posúdenie pribúdania sú potrebné opakované merania.'};
  if(['/jdev/sys/date','/jdev/sys/time'].includes(r.key))return {...base,detail:'Hodiny Miniservera. Časové pásmo sa z tohto údaja automaticky nepreberá.'};
  if(r.key==='extensions')return {...base,value:'Zoznam načítaný',detail:raw};
  if(r.key==='configuration')return {...base,value:'Konfigurácia načítaná',detail:raw};
  return base;
 });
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
return {symptoms,snapshot,home,findings,measurements,capture,canonical,read,append};
});
