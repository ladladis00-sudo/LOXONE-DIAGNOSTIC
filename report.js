/* Report sections retain provenance; no raw project or raw logs. */
(function(root){
'use strict';
const text=(v,max=500)=>typeof v==='string'?v.slice(0,max):'';
const finite=v=>Number.isFinite(v)?v:null;
const status=new Set(['ok','fault','review','auth','unsupported','unverified','service-error']);
// Scope contains no device IDs in its returned object. Missing identity is not proof of a match.
const scopeKeys=['health','audit','log','remote','smart','monitor','sensor','energy','sd','checklist'];
function scope(sources,options={}){const bound=new Set(),sections=[];for(const key of scopeKeys){if(!options[key]||!sources?.[key]?.available)continue;const id=sources[key].device,verified=typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);if(verified)bound.add(id);sections.push({id:key,identity:verified?'verified':'unbound'});}return {conflict:bound.size>1,verifiedInstallations:bound.size,sections,unbound:sections.filter(s=>s.identity==='unbound').length};}
function create(input,options={},now=new Date().toISOString()){
 const sections=[];const provenance=input.sourceScope?scope(input.sourceScope,options):null;
 const add=(id,title,source,timestamp,rows,notes=[])=>sections.push({id,title,source:text(source),timestamp:text(timestamp,40)||null,rows,notes});
 const h=input.health;
 if(options.health&&h&&Array.isArray(h.checks)){
  const rows=h.checks.slice(0,320).filter(c=>c&&status.has(c.status)).map(c=>({name:text(c.name,160),status:c.status,value:text(c.value),advice:text(input.advice?.(c))}));
  add('health','Diagnostika Miniservera','Lokálny API scan',h.timestamp,rows,['Načítané údaje nie sú dôkazom bezchybného hardvéru.',text(h.note)]);
 }
 const a=input.audit;
 if(options.audit&&a&&Array.isArray(a.findings)){
  const rows=a.findings.slice(0,500).map(x=>({name:text(x.title,160),status:text(x.severity,20),value:text(x.detail,1000),advice:options.names&&Array.isArray(x.items)?x.items.slice(0,50).map(y=>text(y,100)).join(' · '):''}));
  add('audit','Audit konfigurácie',input.auditSource||'Import vizualizácie',input.auditTimestamp,rows,[Object.entries(a.summary||{}).filter(([k,v])=>Number.isFinite(v)).map(([k,v])=>k+': '+v).join(' · '),'LoxAPP3.json nie je kompletný projekt ani dôkaz poruchy.']);
 }
 const m=input.monitor;
 if(options.monitor&&m&&m.summary&&m.summary.count){
  const rows=[];for(const [k,n,unit] of [['cpu','CPU','%'],['heap','Heap – pomer','%'],['latency','Odozva API','ms']]){const v=m.summary[k];if(v&&Number.isFinite(v.avg))rows.push({name:n,status:'measured',value:'Min. '+v.min.toFixed(1)+' / priemer '+v.avg.toFixed(1)+' / max. '+v.max.toFixed(1)+' '+unit+'; '+v.n+' vzoriek',advice:''});}
  add('monitor','Meranie výkonu','Lokálne vzorkovanie; '+m.summary.count+' vzoriek',m.timestamp,rows,[text(m.summary.note),m.summary.highCpu?'Opakovane vysoké CPU podľa pracovného prahu.':'','Heap pomer nie je potvrdená obsadenosť pamäte.']);
 }
 const l=input.log;
 if(options.log&&l&&Array.isArray(l.groups)){
  const rows=l.groups.slice(0,100).map(g=>({name:text(g.protocol)+' · '+text(g.label),status:'review',value:String(g.count)+' riadkov; '+(g.lines||[]).slice(0,12).join(', '),advice:text(g.advice)}));
  const d=input.deflog;if(d&&Number.isSafeInteger(d.recognized)){rows.push({name:'Systémové hlásenia def.log',status:'info',value:d.recognized+' rozpoznaných záznamov; '+d.acknowledged+' potvrdení hlásení',advice:'Historické záznamy, nie aktuálny stav.'});for(const g of (d.groups||[]).slice(0,30)){if(!Number.isSafeInteger(g.reported)||g.reported<=0)continue;rows.push({name:text(g.label,160)+(Number.isSafeInteger(g.code)?' · '+g.code:''),status:'info',value:g.reported+' hlásení; '+g.acknowledged+' potvrdení'+(g.reportDays>=2?'; '+(g.daysCapped?'najmenej ':'')+g.reportDays+' rôznych dátumov':''),advice:'Čas podľa Miniservera, bez overeného pásma.'});}}
  add('log','Komunikačné a systémové udalosti',input.logSource||'Textový log',input.logTimestamp,rows,[text(l.note),input.logIdentityVerified?'Identita zdroja overená pri načítaní.':'Identita zdroja neoverená; nepriraďujte k inštalácii bez kontroly.',d&&d.first?'Prvý a posledný čas v súbore (bez pásma): '+text(d.first,40)+' → '+text(d.last,40):'']);
 }
 const e=input.energy;
 if(options.energy&&e&&e.power){
  const rows=Object.entries(e.power).map(([k,v])=>({name:({pv:'FVE',load:'Domácnosť',grid:'Sieť',battery:'Batéria'})[k]||k,status:'manual',value:finite(v)===null?'Neznáme':v+' kW',advice:''}));
  rows.push({name:'Rozdiel bilancie',status:e.complete?'manual':'unverified',value:finite(e.delta)===null?'Neznáme':e.delta.toFixed(3)+' kW',advice:''});
  for(const x of e.issues||[])rows.push({name:text(x.title),status:'review',value:text(x.detail),advice:''});
  add('energy','Energetická bilancia','Ručné odpočty',e.timestamp,rows,[text(e.note)]);
 }
 const remote=input.remote;
 if(options.remote&&remote&&Array.isArray(remote.checks)&&remote.checks.length){const rows=remote.checks.slice(0,100).filter(c=>c&&status.has(c.status)).map(c=>({name:text(c.name,160),status:c.status,value:text(c.value),advice:text(input.advice?.(c))}));add('remote','Vzdialená diagnostika',text(remote.source),remote.timestamp,rows,[text(remote.note),'Samostatný vzdialený zdroj; overte príslušnosť k servisnej zákazke.']);}
 const sensor=input.sensor;
 if(options.sensor&&sensor&&status.has(sensor.status)){add('sensor','Hodnota senzora','Jednorazové lokálne čítanie',Number.isFinite(sensor.timestamp)?new Date(sensor.timestamp).toISOString():null,[{name:text(sensor.name,160),status:sensor.status,value:sensor.status==='ok'?text(sensor.value,160):'Neoverené',advice:'Jednotka a význam závisia od konfigurácie.'}],[]);}
 const sd=input.sd;
 if(options.sd&&sd){add('sd','SD karta','Manuálny výsledok kontroly',input.sdTimestamp,[{name:'Obsadenosť podľa textu',status:'manual',value:finite(sd.usage)===null?'Neznáme':sd.usage+' %',advice:'Obsadenosť sama neurčuje kondíciu karty.'},...(sd.flags||[]).map(x=>({name:text(x),status:'review',value:'Textová indikácia',advice:'Overte v Loxone Config.'}))],['Test SD karty aplikácia nespúšťa.']);}
 if(options.checklist&&Array.isArray(input.checklist)){const labels={backup:'Záloha projektu',identity:'Overená identita inštalácie',network:'Kontrola sieťového pripojenia',logs:'Kontrola systémových hlásení',storage:'Kontrola dostupných údajov SD',comparison:'Porovnanie pred a po servise',handover:'Odovzdanie nálezov zákazníkovi'},seen=new Set(),rows=[];for(const x of input.checklist){if(!x||!Object.hasOwn(labels,x.id)||seen.has(x.id)||!['pending','done','na'].includes(x.state))continue;seen.add(x.id);rows.push({name:labels[x.id],status:'manual',value:({pending:'Neoverené',done:'Vykonané – ručne označené',na:'Nevzťahuje sa'})[x.state],advice:''});}if(rows.length)add('checklist','Servisný checklist','Ručné označenie technikom',now,rows,['Nie je automatické potvrdenie vykonania, revízie alebo bezpečnosti.']);}
 if(options.smart&&Array.isArray(input.smart?.findings)){const rows=input.smart.findings.slice(0,80).map(x=>({name:text(x.title,160),status:({reported:'fault',suspected:'review',historical:'info',unknown:'unverified'})[x.level]||'unverified',value:(x.evidence||[]).slice(0,4).map(e=>text(e.source,100)+' · '+text(e.value,300)+(e.timestamp?' · '+text(e.timestamp,40):'')).join(' | ').slice(0,1000)||text(x.cause,500),advice:text(x.cause,500)+' '+text(x.action,500)}));add('smart','Inteligentné diagnostické nálezy','Lokálne pravidlá; oddelené zdroje, bez automatickej opravy',now,rows,[text(input.smart.notice),'Identita výsledku: '+(input.smart.device?input.smart.device.slice(0,8):'neoverená')]);}
 const meta={reference:text(input.meta?.reference,80),installation:text(input.meta?.installation,120),technician:text(input.meta?.technician,120),notes:text(input.meta?.notes,1000)};
 return {schema:1,meta,provenance,version:'0.995.0-alpha',createdAt:now,title:'Servisný protokol – LOXONE DIAGNOSTIC',sections,notice:'Sekcie môžu pochádzať z rôznych časov, importov alebo zariadení. Pred odovzdaním overte ich príslušnosť. Nejde o revíziu ani potvrdenie bezpečnosti.'};
}
function csv(report){const safe=v=>{let s=String(v??'');if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};const rows=[['section','source','timestamp','name','status','value','advice']];for(const s of report?.sections||[])for(const x of s.rows||[])rows.push([s.title,s.source,s.timestamp,x.name,x.status,x.value,x.advice]);return '\uFEFF'+rows.map(r=>r.map(safe).join(';')).join('\r\n');}
function aggregate(report){const allowed=new Set(['health','audit','monitor','log','energy','sd','remote','sensor','checklist','smart']),statuses=new Set(['ok','fault','review','auth','unsupported','unverified','service-error','warning','info','manual','measured']);const sections=[];for(const s of Array.isArray(report?.sections)?report.sections:[]){if(!allowed.has(s.id))continue;const counts={};for(const row of Array.isArray(s.rows)?s.rows:[]){const k=statuses.has(row.status)?row.status:'unverified';counts[k]=(counts[k]||0)+1;}sections.push({id:s.id,counts});}return {schema:1,version:'0.995.0',source:'aggregate-report',sections};}
const api={aggregate,create,csv,scope};if(typeof module!=='undefined')module.exports=api;else root.LoxReport=api;
})(typeof globalThis!=='undefined'?globalThis:this);