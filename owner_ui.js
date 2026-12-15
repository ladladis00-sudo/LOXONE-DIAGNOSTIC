(function(){
'use strict';
const $=id=>document.getElementById(id),O=LoxOwner,key='lox-owner-incidents-v1';
let job=null,records=[],unsavedRecord=null,recordSignature='',homeSignature='';
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;}
const workspace=node('div');workspace.id='ownerWorkspace';
workspace.innerHTML=`<div class="owner-heading"><div><span class="studio-eyebrow">DOMÁCA DIAGNOSTIKA</span><h2>Môj Loxone</h2></div><button id="ownerExpert">Pokročilé nástroje</button></div>
<div class="owner-grid"><div><div class="owner-status" id="ownerState" aria-live="polite"><small>POSLEDNÁ KONTROLA</small><h3 id="ownerTitle"></h3><p id="ownerDetail"></p><small id="ownerAge"></small></div><div id="ownerValues" class="owner-values"></div>
<button id="ownerCheck" class="primary owner-primary">Skontrolovať dom</button><button id="ownerCaptureJump" class="owner-secondary">Práve niečo nefunguje</button><div class="owner-connect"><p id="ownerConnectionNote">Kontrola vybraných rozhraní Miniservera.</p><button id="ownerConnect">Vybrať Miniserver</button></div>
<div id="ownerProgress" class="owner-progress" role="status" hidden><span id="ownerProgressText"></span><br><button id="ownerStop">Zastaviť ďalšie kroky</button></div>
<div class="owner-tools"><button id="ownerPast">Vyšetriť minulý výpadok</button><button id="ownerSensors">Skontrolovať 1-Wire a senzory</button><button id="ownerMonitor">Strážiť ďalší výpadok</button><button id="ownerDetails">Otvoriť zistenia a odporúčania</button></div></div>
<div><details id="ownerCapturePanel" class="owner-capture"><summary>Zachytiť problém</summary><p>Zachovajte dostupný stav pred zásahom. Uloží sa čas telefónu a súhrn odpovedí; príčina môže zostať neznáma.</p><label for="ownerSymptom">Čo pozorujete</label><select id="ownerSymptom"></select><button id="ownerCapture" class="primary owner-primary">Zachytiť stav a uložiť</button><button id="ownerManual">Uložiť iba moje pozorovanie</button><p class="owner-note">Zachytenie spustí kontrolu Miniservera a načítanie dostupného logu. Pozorovanie môžete uložiť aj bez spojenia.</p></details>
<section class="owner-saved"><h3>Uložené servisné záznamy</h3><p class="owner-note">Najviac 12 samostatných súhrnov v tomto zariadení. Export spustíte sami. Surový log sa tu nearchivuje.</p><p id="ownerRecordsStatus" role="status"></p><div id="ownerRecords"></div></section></div></div>`;
$('overview').prepend(workspace);
const expertBack=node('button','Mobilný domov');expertBack.id='ownerBack';expertBack.onclick=()=>mode('owner');workspace.after(expertBack);
for(const [value,title] of Object.entries(O.symptoms)){const option=node('option',title);option.value=value;$('ownerSymptom').append(option);}
const target=()=>JSON.stringify([$('ip').value.trim(),Number($('port').value),$('v250Profile').value]);
const remoteProfile=()=>profiles.some(p=>profileKey(p)===$('v250Profile').value&&p.mode!=='lan');
const identity=()=>remoteProfile()?null:window.rc17LocalIdentity?.()||null;
const localTime=t=>new Date(t).toLocaleString('sk-SK');
const labels={ok:'Podľa odpovede v poriadku',fault:'Hlásená porucha',review:'Na preverenie',auth:'Vyžaduje prihlásenie',unsupported:'Nepodporované','service-error':'Chyba služby',unverified:'Neoverené'};
function value(root,name,text){const row=node('div',undefined,'owner-value');row.append(node('span',name),node('b',text));root.append(row);}
function mode(value){const owner=value!=='expert';workspace.hidden=!owner;expertBack.hidden=owner;$('overview').classList.toggle('owner-mode',owner);if(owner){tab('overview');refresh();}window.scrollTo(0,0);}
window.ownerMode=mode;
function store(record){
 try{const next=O.append(localStorage.getItem(key)||'[]',record);localStorage.setItem(key,JSON.stringify(next));records=next;unsavedRecord=null;$('ownerRecordsStatus').textContent='Servisný záznam uložený v tomto zariadení.';renderRecords(true);return true;}
 catch{unsavedRecord=record;$('ownerRecordsStatus').textContent='Záznam sa nepodarilo uložiť. Exportujte ho teraz.';renderRecords(true);return false;}
}
function save(record){const raw=JSON.stringify(O.canonical(record),null,2);if(nativeAvailable())NativeDiagnostic.saveReport(raw);else{const a=node('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='loxone-servisny-zaznam.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}}
function renderRecords(force=false,unsaved=unsavedRecord){
 const signature=JSON.stringify([records,unsaved]);if(!force&&signature===recordSignature)return;recordSignature=signature;
 const out=$('ownerRecords');out.replaceChildren();if(!records.length&&!unsaved){out.append(node('p','Zatiaľ nemáte uložený servisný záznam.','owner-note'));return;}
 for(const [i,r] of (unsaved?[unsaved,...records]:records).entries()){
  const box=node('details',undefined,'owner-record');box.append(node('summary',(unsaved&&i===0?'Neuložené · ':'')+localTime(r.startedAt)+' · '+O.symptoms[r.symptom]),node('p','Čas telefónu · '+({manual:'Iba pozorovanie používateľa',completed:'Postup dokončený',cancelled:'Postup zastavený',expired:'Čas postupu vypršal',unavailable:'Kontrolu nebolo možné spustiť','target-changed':'Počas zachytenia sa zmenil cieľ'})[r.outcome]));
  value(box,'Overenie API',r.scan.verified?'Zachytená overená odpoveď':'Bez overenej odpovede v tomto zázname');value(box,'Program PLC',labels[r.scan.checks.find(x=>x.key==='/jdev/sps/state')?.status||'unverified']);value(box,'CPU',r.scan.cpu===null?'Neoverené':r.scan.cpu+' %');value(box,'Hlásené poruchové položky',r.scan.verified?r.scan.counts.fault:'Neoverené');value(box,'Historický log',r.log.bound?r.log.lines+' riadkov · '+r.log.communicationRecords+' komunikačných indikácií':'Nezachytený / nepriradený');
  box.append(node('p',r.conclusion),node('p',r.notice));const actions=node('div',undefined,'owner-record-actions'),exp=node('button','Exportovať servisný súhrn');exp.onclick=()=>save(r);actions.append(exp);
  if(!(unsaved&&i===0)){const del=node('button','Odstrániť záznam');del.onclick=()=>{if(!confirm('Odstrániť tento lokálny servisný záznam?'))return;try{const next=records.filter((_,index)=>index!==i-(unsaved?1:0));localStorage.setItem(key,JSON.stringify(next));records=next;renderRecords(true);}catch{$('ownerRecordsStatus').textContent='Záznam sa nepodarilo odstrániť.';}};actions.append(del);}box.append(actions);out.append(box);
 }
}
function refresh(){
 if($('overview').hidden&& !job)return;
 const m=O.home(lastHealth,identity()),signature=JSON.stringify(m);
 if(signature!==homeSignature){homeSignature=signature;$('ownerState').dataset.state=m.state;$('ownerTitle').textContent=m.title;$('ownerDetail').textContent=m.detail;
  const out=$('ownerValues');out.replaceChildren();value(out,'Program PLC',labels[m.checks.find(x=>x.key==='/jdev/sps/state')?.status||'unverified']);value(out,'Zaťaženie CPU',m.cpu===null?'Neoverené':m.cpu+' %');value(out,'Odozva API',m.latency===null?'Neoverené':m.latency+' ms');value(out,'Neoverené položky',m.verified?m.counts.unknown:'—');
 }
 $('ownerAge').textContent=m.at?'Načítané '+localTime(m.at)+(m.fresh?' · posledných 5 minút':' · historické pozorovanie'):'Bez overeného času merania';
 $('ownerConnectionNote').textContent=remoteProfile()?'Je vybraný vzdialený profil. Kontrola sa otvorí vo vzdialenom pripojení; zachytenie stavu s logom zatiaľ vyžaduje lokálne pripojenie.':nativeAvailable()?'Kontrola vybraných rozhraní. Odpoveď API nepreukazuje funkčnosť každého tlačidla.':'Pripojenie k Miniserveru je dostupné v Android aplikácii. Pozorovanie si môžete uložiť aj tu.';
 const state=window.smartRunState?.(),active=!!job||state?.active===true||window.rc17ServiceBusy?.()===true;
 $('ownerCheck').disabled=active;$('ownerCheck').textContent=remoteProfile()?'Otvoriť vzdialenú kontrolu':'Skontrolovať dom';$('ownerCapture').disabled=active||remoteProfile();$('ownerProgress').hidden=!job;
 if(job)$('ownerProgressText').textContent=state?.phase==='log'?'Načítavam dostupný systémový log…':'Overujem dostupný stav Miniservera…';
 renderRecords();
}
function complete(outcome){
 if(!job)return;const j=job;job=null;
 if(j.capture)try{const same=j.target!==null&&j.target===target(),record=O.capture({symptom:j.symptom,startedAt:j.startedAt,outcome:j.target!==null&&!same?'target-changed':outcome,sameTarget:same,scan:lastHealth,device:identity(),log:logReport,logDevice,logAt:logTimestamp,deflog:defLogReport});store(record);}catch{$('ownerRecordsStatus').textContent='Čas alebo údaje zachytenia sa nepodarilo overiť. Uložte samostatné pozorovanie.';}
 mode('owner');refresh();
}
function reconcile(){
 if(job&&job.runStarted!==null){const state=window.smartRunState?.();if(job.target===null&&identity()&&Date.parse(lastHealth?.timestamp)>=Date.parse(job.startedAt))job.target=target();if(state?.started===job.runStarted&&!state.active)complete(state.phase==='cancelled'?'cancelled':state.phase==='expired'?'expired':'completed');}
 refresh();
}
function run(capture){
 if(job||window.smartRunState?.()?.active||window.rc17ServiceBusy?.()||busyConnection()){ $('ownerRecordsStatus').textContent='Najskôr dokončite prebiehajúcu kontrolu.';return;}
 if(remoteProfile()){if(!capture)$('smartFull').click();return;}
 if(!nativeAvailable()){if(capture){store(O.capture({symptom:$('ownerSymptom').value,startedAt:new Date().toISOString(),outcome:'unavailable',sameTarget:false}));}else{tab('connection');window.scrollTo(0,0);}return;}
 job={capture,symptom:$('ownerSymptom').value,target:target(),startedAt:new Date().toISOString(),runStarted:null};
 try{$('smartFull').click();const state=window.smartRunState?.();if(!state||state.started<Date.parse(job.startedAt)){complete('unavailable');return;}job.target=privateIP($('ip').value.trim())?target():null;job.runStarted=state.started;reconcile();}catch{complete('unavailable');}
}
$('ownerCheck').onclick=()=>run(false);$('ownerCapture').onclick=()=>run(true);
$('ownerCaptureJump').onclick=()=>{$('ownerCapturePanel').open=true;$('ownerCapturePanel').scrollIntoView({block:'start'});};
$('ownerManual').onclick=()=>store(O.capture({symptom:$('ownerSymptom').value,startedAt:new Date().toISOString(),outcome:'manual',sameTarget:false}));
$('ownerStop').onclick=()=>{if(!job)return;$('smartRunCancel').click();reconcile();};
$('ownerExpert').onclick=()=>mode('expert');$('ownerConnect').onclick=()=>{tab('connection');window.scrollTo(0,0);};
$('ownerPast').onclick=()=>window.openOutage();$('ownerSensors').onclick=()=>$('rc16Home').click();$('ownerMonitor').onclick=()=>{tab('history');window.rc7History?.('watch');$('bgHours').scrollIntoView({block:'center'});};$('ownerDetails').onclick=()=>$('smartFind').click();
for(const name of ['receiveHealth','receiveLog','receiveDiscovery','authCancelled','receiveRemote','remoteCancelled','logCancelled']){const old=window[name];if(typeof old==='function')window[name]=(...args)=>{const result=old(...args);reconcile();return result;};}
const oldClear=clearLog;clearLog=function(...args){const result=oldClear(...args);refresh();return result;};
for(const id of ['ip','port','v250Profile'])$(id).addEventListener(id==='v250Profile'?'change':'input',()=>{if(job&&job.runStarted!==null&&job.target!==null){$('smartRunCancel').click();complete('target-changed');}homeSignature='';refresh();});
const oldTab=tab;tab=function(id){oldTab(id);if(id==='overview')refresh();};
try{records=O.read(localStorage.getItem(key)||'[]');}catch{}
setInterval(()=>{if(job)reconcile();else if(!$('overview').hidden&&!workspace.hidden)refresh();},5000);
mode('owner');
})();
