/* Pure incident synthesis. No network or repair commands. */
(function(root){'use strict';
const valid=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const arr=x=>Array.isArray(x)?x:[];
const time=x=>typeof x==='number'?x:Date.parse(x);
const ts=(t,now)=>Number.isFinite(t)&&t>=0&&t<=now;
function incidents(history,device,now=Date.now()){
 if(!valid(device))return [];
 const map=new Map();
 for(const s of arr(history).slice(0,40)){const t=time(s?.timestamp);if(s?.device!==device||!ts(t,now)||!arr(s.checks).some(c=>c?.key==='identity'&&c.status==='ok'))continue;
 if(map.has(t)){map.set(t,null);continue;}
 const rows=new Map(),dupes=new Set();for(const c of arr(s.checks).slice(0,310)){if(!c||!c.key||c.key==='identity')continue;if(rows.has(c.key))dupes.add(c.key);rows.set(c.key,c);}for(const k of dupes)rows.delete(k);map.set(t,rows);}
 const active=new Map(),out=[];
 for(const [t,rows] of [...map].filter(([,v])=>v).sort((a,b)=>a[0]-b[0])){
 for(const [k,e] of active){const c=rows.get(k);if(c?.status==='ok'){e.recoveredAt=t;e.state='recovered';active.delete(k);}else if(c?.status!=='fault'){e.gaps++;e.state='unknown';}}
 for(const [k,c] of rows){if(c.status!=='fault')continue;let e=active.get(k);if(!e){e={key:String(k).slice(0,100),name:String(c.name||k).slice(0,160),first:t,last:t,observations:0,gaps:0,state:'reported',recoveredAt:null};active.set(k,e);out.push(e);}e.last=t;e.observations++;e.state='reported';}}
 const count=new Map();for(const e of out)count.set(e.key,(count.get(e.key)||0)+1);
 return out.map(e=>({...e,episodes:count.get(e.key)})).sort((a,b)=>b.last-a.last).slice(0,100);
}
function availability(events,device,now=Date.now()){
 if(!valid(device))return [];
 const a=arr(events).filter(x=>x?.device===device&&ts(x.t,now)&&['watch-start','watch-stop','watch-ok','watch-unknown'].includes(x.kind)).sort((a,b)=>a.t-b.t);
 let e=null,previous=null,session=false;const out=[];
 for(const x of a){if(x.kind==='watch-start'||x.kind==='watch-stop'){if(e)e.state='unknown';e=null;previous=null;session=x.kind==='watch-start';continue;}
 if(!session||(previous!==null&&(x.t-previous>90000||x.t===previous))){if(e)e.state='unknown';e=null;session=false;previous=x.t;continue;}
 if(x.kind==='watch-unknown'){if(!e){e={first:x.t,last:x.t,observations:0,recoveredAt:null,state:'unverified'};out.push(e);}e.last=x.t;e.observations++;}
 else if(e){e.recoveredAt=x.t;e.state='response-observed';e=null;}previous=x.t;}
 return out.reverse().slice(0,100);
}
const labels={auth:'Chýbajú oprávnenia',unsupported:'Rozhranie nepodporované',unverified:'Výsledok neoverený','service-error':'Chyba služby'};
function connection(scan,now=Date.now()){
 const checks=arr(scan?.checks),t=time(scan?.timestamp),identity=valid(scan?.device)&&checks.some(c=>c?.key==='identity'&&c.status==='ok'),fresh=identity&&ts(t,now)&&now-t<=300000;
 const counts={};for(const k of Object.keys(labels))counts[k]=checks.filter(c=>c?.status===k).length;
 return {identity,fresh,source:scan?.source==='remote'?'remote':scan?.source==='local'?'local':'unknown',timestamp:ts(t,now)?t:null,counts,stage:!identity?'unverified':!fresh?'historical':counts.auth?'permissions':counts['service-error']?'service':counts.unsupported||counts.unverified?'partial':'verified',notice:'Dostupnosť API nie je dôkaz bezchybnosti hardvéru.'};
}
const plans={lighting:[['Porovnať vizualizáciu so skutočným stavom svetla.','inventory'],['Overiť dostupné stavy vstupu a spätnej väzby.','sensors'],['Porovnať systémové hlásenia a dostupnosť rozšírení.','communication']],heating:[['Porovnať skutočnú a požadovanú teplotu v dostupných stavoch.','sensors'],['Overiť časové režimy a blokovania v Configu.','audit'],['Pri elektrickom alebo hydraulickom probléme kontaktovať technika.','report']],shading:[['Overiť dostupný stav žalúzie, ochranné blokovania a vietor; nevynucovať pohyb.','sensors'],['Skontrolovať konfiguráciu a historické hlásenia.','communication']],ventilation:[['Porovnať požadovaný a skutočný stav ventilácie.','sensors'],['Skontrolovať dostupné komunikačné a energetické hlásenia.','communication']]};
function handoff(device,history,events,scan,symptom,now=Date.now()){if(!valid(device)||device!==scan?.device||!connection(scan,now).identity)return null;return {schema:1,createdAt:new Date(now).toISOString(),source:'local-observations',symptom:Object.hasOwn(plans,symptom)?symptom:'general',connection:connection(scan,now),incidents:incidents(history,device,now).map(({key,name,...rest})=>rest),availability:availability(events,device,now),notice:'Bez mien, identifikátora inštalácie a surových údajov. Časy sú pozorovania, nie presné hranice poruchy.'};}
const api={incidents,availability,connection,plans,handoff,labels};if(typeof module!=='undefined')module.exports=api;else root.LoxIncident=api;})(typeof globalThis!=='undefined'?globalThis:this);
