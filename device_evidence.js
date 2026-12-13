/* RC41-50: passive device-level evidence. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxDeviceEvidence=api;})(typeof globalThis!=='undefined'?globalThis:this,function factory(){
'use strict';
const arr=x=>Array.isArray(x)?x:[],valid=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),str=(x,n=160)=>typeof x==='string'?x.slice(0,n):'',count=x=>Number.isSafeInteger(x)&&x>=0&&x<=200000?x:null;
const chips=['DS2438','DS18B20','DS18S20','DS1822','DS1963S','DS1990','1-Wire'];
const label=x=>str(x).trim();
const states=['online','offline','unknown','missing'],reads=['ok','auth','unsupported','unverified','service-error','not-read'];
function family(s){s=str(s);if(/1[- ]?wire|DS2438|DS18B20/i.test(s))return '1-Wire';if(/modbus/i.test(s))return 'Modbus';if(/\bTree\b/i.test(s))return 'Tree';if(/\bAir\b/i.test(s))return 'Air';if(/\bKNX\b|\bEIB\b/i.test(s))return 'KNX/EIB';if(/\bLink\b/i.test(s))return 'Link';return 'Ostatné';}
function keyed(rows,get){const m=new Map();for(const x of rows){const k=get(x);if(!k)continue;const a=m.get(k)||[];a.push(x);m.set(k,a);}return m;}
function extensions(hw){if(!hw?.verified)return [];const groups=keyed(arr(hw.items).slice(0,300),x=>/^extension:[a-f0-9]{64}$/.test(x?.key||'')?x.key:'');const out=[];for(const [key,a] of groups){if(a.length!==1)continue;const x=a[0],status=states.includes(x.status)?x.status:'unknown',samples=arr(x.samples).slice(-40).filter(y=>states.includes(y?.status)&&Number.isFinite(Date.parse(y.timestamp))).map(y=>({timestamp:new Date(y.timestamp).toISOString(),state:y.status}));const seen={online:0,offline:0,unknown:0,missing:0};for(const s of samples)seen[s.state]++;let transitions=0,recoveries=0;for(let i=1;i<samples.length;i++){if(Date.parse(samples[i].timestamp)<=Date.parse(samples[i-1].timestamp))continue;if(samples[i-1].state==='online'&&samples[i].state==='offline')transitions++;if(samples[i-1].state==='offline'&&samples[i].state==='online')recoveries++;}out.push({key,name:label(x.name)||'Extension',family:family(x.name),status,seen,transitions,recoveries,samples,priority:status==='offline'?'review':status==='unknown'||status==='missing'?'coverage':seen.offline>0?'history':'observed'});}return out.sort((a,b)=>['review','coverage','history','observed'].indexOf(a.priority)-['review','coverage','history','observed'].indexOf(b.priority)||b.seen.offline-a.seen.offline||a.name.localeCompare(b.name));}
function inputs(inventory,wire,batch,now){
const inv=keyed(arr(inventory?.entries).slice(0,200),x=>label(x?.name)),logs=keyed(arr(wire?.groups).slice(0,200),x=>label(x?.name)),values=keyed(arr(batch).slice(0,12),x=>label(x?.name));const out=[];
for(const name of new Set([...inv.keys(),...logs.keys(),...values.keys()])){
const i=inv.get(name)||[],l=logs.get(name)||[],b=values.get(name)||[],ambiguous=i.length>1||l.length>1||b.length>1;
const single=i.length===1?i[0]:null,g=l.length===1?l[0]:null,v=b.length===1?b[0]:null;
const interval=single?.intervalStatus==='explicit'&&Number.isFinite(single.interval)&&single.interval>0&&single.interval<=604800?single.interval:null;
const log24=g?count(g.periods?.h24):null,logTotal=g?count(g.count):null;
const chipSet=new Set([...i.map(x=>x.chip),...l.map(x=>x.chip)].filter(x=>chips.includes(x)&&x!=='1-Wire'));
const conflict=chipSet.size>1;const read=v&&reads.includes(v.status)?v.status:null;
const received=v&&Number.isSafeInteger(v.timestamp)&&v.timestamp>=0&&v.timestamp<=now?v.timestamp:null;
out.push({name,chip:conflict?'Nejednoznačný':[...chipSet][0]||'Neurčený',inventoryRows:i.length,logGroups:l.length,readRows:b.length,link:ambiguous||conflict?'ambiguous':(Number(i.length>0)+Number(l.length>0)+Number(b.length>0))>1?'label-only':'single-source',interval,log24,logTotal,read,received,priority:ambiguous||conflict?'coverage':log24>0?'review':read&&read!=='ok'?'coverage':'observed'});
}return out.sort((a,b)=>['review','coverage','observed'].indexOf(a.priority)-['review','coverage','observed'].indexOf(b.priority)||(b.log24??-1)-(a.log24??-1)||a.name.localeCompare(b.name));
}
function model(x={}){const now=Number.isSafeInteger(x.now)?x.now:Date.now(),s=x.scan,t=Date.parse(s?.timestamp);const verified=valid(x.device)&&s?.device===x.device&&Number.isFinite(t)&&t>=0&&t<=now&&arr(s.checks).filter(y=>y?.key==='identity').length===1&&arr(s.checks).some(y=>y?.key==='identity'&&y.status==='ok');
const empty={verified:false,scanAt:null,extensions:[],inputs:[],coverage:null,notice:'Názvová zhoda nie je fyzická identita. Chýbajúci údaj neznamená poruchu.'};if(!verified)return empty;
const bound=(source)=>source?.device===x.device?source.data:null,hw=bound(x.hardware),inv=bound(x.inventory),log=bound(x.log),batch=bound(x.batch);
const e=extensions(hw),rows=inputs(inv,log,batch,now);
return {...empty,verified:true,scanAt:new Date(t).toISOString(),extensions:e,inputs:rows,coverage:{extensionSource:['ok','fault','review','auth','unsupported','unverified','service-error'].includes(hw?.source)?hw.source:null,extensionAmbiguous:count(hw?.ambiguous),extensionScans:count(hw?.scanCount),romObserved:count(inv?.physicalObserved),candidateLabels:count(inv?.entryCount),explicitIntervals:count(inv?.intervalCount),inventoryAvailable:!!inv,logAvailable:!!log,batchAvailable:Array.isArray(batch),logAnchor:typeof log?.clock?.anchor==='string'&&/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d{3})?$/.test(log.clock.anchor)?log.clock.anchor:null}};
}
function filter(rows,q,mode){const term=str(q,100).trim().toLocaleLowerCase();return arr(rows).filter(x=>(!term||[x.name,x.chip,x.family].some(v=>str(v).toLocaleLowerCase().includes(term)))&&(mode==='all'||mode===x.priority));}
function report(m){return {schema:1,source:'local-device-evidence-rc50',verified:m.verified,scanAt:m.scanAt,coverage:m.coverage,extensions:m.extensions.map((x,i)=>({alias:'Extension '+(i+1),family:x.family,status:x.status,seen:x.seen,transitions:x.transitions,recoveries:x.recoveries,samples:x.samples})),inputs:m.inputs.map((x,i)=>({alias:'Vstup '+(i+1),chip:x.chip,link:x.link,inventoryRows:x.inventoryRows,logGroups:x.logGroups,readRows:x.readRows,interval:x.interval,log24:x.log24,logTotal:x.logTotal,read:x.read,received:x.received})),notice:'Agregované lokálne pozorovania; bez názvov, adries, ROM, UUID alebo meraných hodnôt. Názvová zhoda nepreukazuje fyzickú identitu.'};}
return {model,extensions,inputs,filter,report};
});
