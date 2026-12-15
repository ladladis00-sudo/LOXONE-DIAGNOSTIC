(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxHardware=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const validId=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const keyPattern=/^extension:[a-f0-9]{64}$/;
function validScan(s,device,now){return !!s&&validId(device)&&s.device===device&&Number.isFinite(Date.parse(s.timestamp))&&Date.parse(s.timestamp)>=0&&Date.parse(s.timestamp)<=now&&Array.isArray(s.checks)&&s.checks.filter(c=>c?.key==='identity').length===1&&s.checks.some(c=>c?.key==='identity'&&c.status==='ok');}
function state(c){return c.status==='ok'?'online':c.status==='fault'?'offline':'unknown';}
const uses=['unknown','used','unused'];
function knx(c){return c?.interfaceFamily==='knx'||typeof c?.name==='string'&&/\b(?:KNX|EIB)\b/i.test(c.name);}
function contextualize(checks,usage){return (Array.isArray(checks)?checks:[]).map(c=>{
 if(!c||!knx(c))return c;
 if(c.identityAmbiguous===true||c.observationConflict===true)return {...c,status:'unverified',knxUsage:'unknown'};
 const reported=['online','offline','unknown'].includes(c.reportedState)?c.reportedState:state(c),use=uses.includes(usage)?usage:uses.includes(c.knxUsage)?c.knxUsage:'unknown';
 const status=use==='unused'?'review':reported==='offline'?(use==='used'?'fault':'review'):reported==='online'?'ok':'unverified';
 const value=use==='unused'?'KNX/EIB ste označili ako nepoužívané. Pôvodný stav rozhrania: '+({online:'online',offline:'bez spojenia',unknown:'neoverený'})[reported]+'.':reported==='offline'?(use==='used'?'Miniserver hlási KNX/EIB bez spojenia. Overte napájanie a pripojenie KNX zbernice.':'Miniserver hlási KNX/EIB bez spojenia. Najskôr potvrďte, či túto zbernicu používate.'):reported==='online'?'Miniserver hlási KNX/EIB online.':'Stav KNX/EIB sa nepodarilo overiť.';
 return {...c,interfaceFamily:'knx',reportedState:reported,knxUsage:use,status,value};
});}
function usageRows(raw){try{if(typeof raw!=='string'||raw.length>6000)return [];const p=JSON.parse(raw);return Array.isArray(p)?p.slice(0,20).filter(x=>validId(x?.device)&&uses.includes(x.knx)).map(x=>({device:x.device,knx:x.knx})):[];}catch{return [];}}
function usageFor(raw,device){if(!validId(device))return 'unknown';const a=usageRows(raw).filter(x=>x.device===device);return a.length===1?a[0].knx:'unknown';}
function withUsage(raw,device,knxUse){if(!validId(device)||!uses.includes(knxUse))throw Error('Nepodarilo sa overiť inštaláciu.');return JSON.stringify([{device,knx:knxUse},...usageRows(raw).filter(x=>x.device!==device)].slice(0,20));}
function entries(scan){
 const checks=contextualize(scan?.checks),groups=new Map(),unkeyed=[];
 for(const c of checks){if(typeof c?.name!=='string'||!c.name.startsWith('Extension:'))continue;const row={name:c.name.slice(10).trim().slice(0,160)||'Extension',key:keyPattern.test(c.key||'')?c.key:'',status:state(c),value:String(c.value??'').slice(0,500)};if(knx(c)){row.knxUsage=c.knxUsage;row.reportedState=c.reportedState;}
 if(!row.key){row.status='unknown';unkeyed.push(row);continue;}const a=groups.get(row.key)||[];a.push(row);groups.set(row.key,a);}
 const unique=new Map();let ambiguous=unkeyed.length;
 for(const [k,a] of groups){if(a.length===1)unique.set(k,a[0]);else ambiguous+=a.length;}
 return {unique,ambiguous,source:checks.filter(c=>c?.key==='extensions').length===1?checks.find(c=>c.key==='extensions').status:'unknown'};
}
function history(scans,current,now=Date.now()){
 if(!validScan(current,current?.device,now))return {verified:false,items:[],ambiguous:0,scanCount:0,source:'unknown',timestamp:null};
 const device=current.device,latest=Date.parse(current.timestamp),byTime=new Map();
 for(const s of Array.isArray(scans)?scans.slice(0,40):[]){if(!validScan(s,device,now)||Date.parse(s.timestamp)>=latest)continue;const t=Date.parse(s.timestamp);byTime.set(t,byTime.has(t)?null:s);}
 const list=[...byTime.entries()].filter(x=>x[1]).sort((a,b)=>a[0]-b[0]).slice(-39).map(x=>x[1]);list.push(current);
 const maps=list.map(s=>({timestamp:s.timestamp,...entries(s)})),last=maps[maps.length-1],ids=new Set(maps.flatMap(m=>[...m.unique.keys()]));
 const items=[];
 for(const key of ids){const latestRow=last.unique.get(key);let label=latestRow?.name||'',value=latestRow?.value||'';
 const samples=maps.map(m=>{const r=m.unique.get(key);if(!latestRow&&r){label=r.name;value=r.value;}return {timestamp:m.timestamp,status:r?r.status:'missing',...(r?.knxUsage?{reportedState:r.reportedState}: {})};});
 const counts={online:0,offline:0,unknown:0,missing:0};let transitions=0,recoveries=0;
 for(let i=0;i<samples.length;i++){const s=samples[i].status;counts[s]++;if(i&&samples[i-1].status==='online'&&s==='offline')transitions++;if(i&&samples[i-1].status==='offline'&&s==='online')recoveries++;}
 const reportedCounts={online:0,offline:0,unknown:0,missing:0};for(const s of samples)reportedCounts[s.reportedState||s.status]++;
 items.push({key,name:label,value,status:latestRow?latestRow.status:'missing',samples,counts,transitions,recoveries,...(latestRow?.knxUsage?{knxUsage:latestRow.knxUsage,reportedCounts}: {})});}
 items.sort((a,b)=>({offline:0,unknown:1,missing:2,online:3}[a.status]-{offline:0,unknown:1,missing:2,online:3}[b.status])||a.name.localeCompare(b.name));
 return {verified:true,items,ambiguous:last.ambiguous,scanCount:maps.length,source:last.source,timestamp:current.timestamp};
}
const family=['Loxone Link','Tree','Air','Modbus TCP','Modbus RTU','Modbus'];
function protocolEvidence(log,logDevice,device,timestamp){const same=validId(device)&&device===logDevice&&!!log&&Number.isFinite(Date.parse(timestamp));return {same,source:same?timestamp:null,rows:family.map(name=>({name,count:same?(log.groups||[]).filter(g=>g.protocol===name).reduce((a,g)=>a+(Number.isSafeInteger(g.count)&&g.count>=0?g.count:0),0):null}))};}
function manual(raw){if(typeof raw!=='string'||raw.length>65536)throw Error('Maximálne 64 KiB textu.');const lines=raw.split(/\r?\n/).filter(x=>x.trim());if(lines.length>100)throw Error('Maximálne 100 riadkov.');const rows=[];let rejected=0;
 for(const line of lines){const a=line.split(';').map(x=>x.trim());if(a.length!==5||!['Tree','Air','Link','Extension'].includes(a[0])||!a[1]||a[1].length>100||!['online','offline','unknown'].includes(a[2])){rejected++;continue;}const parse=(s,min,max)=>{if(!s)return null;if(!/^-?\d+(?:[.,]\d+)?$/.test(s))return NaN;const n=Number(s.replace(',','.'));return n>=min&&n<=max?n:NaN;};const battery=parse(a[3],0,100),signal=parse(a[4],-200,0);if(Number.isNaN(battery)||Number.isNaN(signal)){rejected++;continue;}rows.push({protocol:a[0],name:a[1],status:a[2],battery,signal});}
 return {rows,rejected};}
function report(h,p){const status={online:0,offline:0,unknown:0,missing:0};for(const x of h.items)status[x.status]++;return {schema:1,source:'hardware-observation-summary',verifiedScan:h.verified,scanCount:h.scanCount,scanTimestamp:h.timestamp,coverage:h.source,ambiguous:h.ambiguous,status,offlineTransitions:h.items.reduce((n,x)=>n+x.transitions,0),recoveries:h.items.reduce((n,x)=>n+x.recoveries,0),protocolSource:p.source,protocols:p.rows,notice:'No names or identities. Historical observations, not uptime, physical topology or verified fault causes.'};}
return {validScan,entries,history,protocolEvidence,manual,report,knx,contextualize,usageFor,withUsage};
});
