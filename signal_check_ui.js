(function(){
'use strict';
const $=id=>document.getElementById(id),S=LoxSignalCheck;
let before=null,held=null,released=null,pending=null;
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;}
const workspace=node('div');workspace.id='signalWorkspace';workspace.hidden=true;
workspace.innerHTML=`<div class="signal-heading"><div><span class="studio-eyebrow">VSTUP → VÝSTUP / IBA ČÍTANIE</span><h2>Skúška vstupného signálu</h2></div><button id="signalBack">Ďalšie servisné nástroje</button></div>
<p class="signal-intro">Porovnajte tri samostatné odčítania: pred stlačením, pri podržaní a po uvoľnení. Vyberte vstup, ktorý poznáte zo zapojenia.</p>
<p class="signal-intro">Vnútorné značky a výstupy skriptov PicoC, napríklad dekodéra Quido, nemusia byť v zozname API. Pri ich výpadku zachovajte aj systémový log.</p>
<ol class="signal-steps"><li id="signalStepBefore">1. Pred stlačením<small>Čaká</small></li><li id="signalStepHeld">2. Pri podržaní<small>Čaká</small></li><li id="signalStepReleased">3. Po uvoľnení<small>Čaká</small></li></ol>
<div class="signal-layout"><div class="signal-inputs"><button id="signalBefore" class="primary owner-primary">Načítať stav pred skúškou</button><div id="signalCoverage" class="signal-coverage"></div>
<label for="signalInput">Vstup, ktorý chcete sledovať</label><select id="signalInput"><option value="">Najskôr načítajte snímku</option></select>
<label for="signalOutput">Sledovaný výstup (voliteľné)</label><select id="signalOutput"><option value="">Bez výstupu</option></select>
<label class="signal-confirm"><input id="signalKnowInput" type="checkbox" disabled> Poznám vybraný vstup a viem, ktorému tlačidlu alebo signálu zodpovedá.</label>
<p>Aplikácia nepovažuje názov Quido ani hodnotu 0/1 za dôkaz konkrétneho zapojenia. Tlačidlo stláčate vy; aplikácia odosiela iba čítania.</p>
<div class="signal-actions"><button id="signalHeld" disabled>Načítať pri podržanom tlačidle</button><button id="signalReleased" disabled>Načítať po uvoľnení</button></div>
<p id="signalStatus" role="status">Overte lokálny Miniserver a načítajte prvú snímku.</p><div class="signal-tools"><button id="signalConnect">Overiť pripojenie</button><button id="signalLog">Quido a systémový log</button><button id="signalCancel" hidden>Zrušiť čakanie</button><button id="signalReset">Nová skúška</button></div></div>
<div class="signal-result"><h3 id="signalTitle">Dokončite tri odčítania</h3><div id="signalReadings"></div><p id="signalConclusion"></p><div id="signalNotes"></div><button id="signalExport" disabled>Exportovať súhrn bez názvov a hodnôt</button></div></div>`;
$('tasks').prepend(workspace);
const launcher=node('button','Skúška tlačidla a signálu');launcher.id='ownerSignals';$('ownerWorkspace').querySelector('.owner-tools')?.prepend(launcher);
function scope(){
 if(profiles.some(p=>profileKey(p)===$('v250Profile').value&&p.mode!=='lan'))return null;
 const device=window.rc17LocalIdentity?.(),ip=$('ip').value.trim(),port=Number($('port').value),t=Date.parse(lastHealth?.timestamp),now=Date.now();
 return device&&privateIP(ip)&&Number.isInteger(port)&&port>0&&port<=65535&&Number.isFinite(t)&&t<=now&&now-t<=300000?{device,target:JSON.stringify([ip,port])}:null;
}
const same=(a,b)=>a&&b&&a.device===b.device&&a.target===b.target;
function message(text){$('signalStatus').textContent=text;}
function data(){return S.model({before,held,released,input:$('signalInput').value,output:$('signalOutput').value,confirmed:$('signalKnowInput').checked});}
function choices(){
 for(const [id,kind] of [['signalInput','input'],['signalOutput','output']]){
  const select=$(id);select.replaceChildren();const blank=node('option',kind==='input'?'Vyberte známy vstup':'Bez výstupu');blank.value='';select.append(blank);
  for(const row of before?.[kind].rows||[]){const o=node('option',row.name+(row.value===null?' · bez čitateľnej hodnoty':''));o.value=row.key;select.append(o);}
 }
 $('signalKnowInput').checked=false;
}
function draw(){
 const current=scope(),m=data(),busy=!!pending,oldBase=before&&Date.now()-before.at>300000,expired=oldBase&&!released,ready=!!before&&same(before,current)&&!oldBase&&!!$('signalInput').value&&$('signalKnowInput').checked;
 $('signalBefore').disabled=busy||!current||!nativeAvailable();$('signalHeld').disabled=busy||!ready;$('signalReleased').disabled=busy||!ready||!held;
 for(const id of ['signalInput','signalOutput'])$(id).disabled=busy||!before;
 $('signalKnowInput').disabled=busy||!$('signalInput').value;$('signalCancel').hidden=!busy;$('signalExport').disabled=!before;
 for(const [id,s] of [['signalStepBefore',before],['signalStepHeld',held],['signalStepReleased',released]]){$(id).dataset.done=String(!!s);$(id).querySelector('small').textContent=s?'Načítané':'Čaká';}
 const coverage=$('signalCoverage');coverage.replaceChildren();
 if(before){coverage.append(node('b','Prvá snímka · '+new Date(before.at).toLocaleString('sk-SK')));for(const [kind,label] of [['input','Vstupy'],['output','Výstupy']]){const group=before[kind];coverage.append(node('p',label+': '+group.rows.filter(r=>r.value!==null).length+' čitateľných hodnôt / '+group.rows.length+' rozpoznaných kanálov · '+({ok:'načítané',raw:'neoverený formát',auth:'chránený prístup',unsupported:'nepodporované','service-error':'chyba služby',unverified:'neoverené'})[group.status]));}if(!before.input.rows.some(r=>r.value!==null))coverage.append(node('p','Chýbajú čitateľné hodnoty vstupov. Zoznam alebo prístup môže byť obmedzený; nejde o dôkaz chybných tlačidiel.'));}
 $('signalTitle').textContent=m.title;$('signalConclusion').textContent=m.conclusion;
 const root=$('signalReadings');root.replaceChildren();const table=node('table',undefined,'signal-values');table.append(node('caption','Hodnoty zo samostatných odčítaní'));
 const head=node('tr');for(const text of ['','Pred','Podržané','Uvoľnené'])head.append(node('th',text));const thead=node('thead');thead.append(head);table.append(thead);const body=node('tbody');
 for(const [key,title] of [['input','Vstup'],['output','Výstup']]){const row=node('tr');row.append(node('th',title));for(const p of m.phases)row.append(node('td',p[key]===null?'—':p[key]));body.append(row);}table.append(body);root.append(table);
 const notes=$('signalNotes');notes.replaceChildren();for(const note of m.notes)notes.append(node('p',note));
 if(expired&&!busy)message('Prvá snímka je staršia ako 5 minút. Overte pripojenie a začnite novú skúšku.');
}
function clear(text){before=held=released=null;pending=null;choices();if(text)message(text);draw();}
function read(phase){
 const context=scope();if(!context||busyConnection()||window.rc17ServiceBusy?.()||window.smartRunState?.()?.active){message('Overte lokálny Miniserver a dokončite ostatné čítania.');return;}
 if(!nativeAvailable()||typeof NativeDiagnostic.readServiceRC!=='function'){message('Čítanie je dostupné v Android APK.');return;}
 if(phase!=='before'&&(!before||!same(before,context)||Date.now()-before.at>300000||!$('signalInput').value||!$('signalKnowInput').checked||phase==='released'&&!held)){message('Vyberte známy vstup a zopakujte predchádzajúce kroky.');return;}
 if(phase==='before'){before=held=released=null;choices();}else if(phase==='held'){held=released=null;}else released=null;
 document.querySelector('[data-rc-group=devices]').click();$('rcTaskStart').value='0';pending={phase,context,started:Date.now()};draw();message('Overujem identitu a čítam inventár I/O…');
 try{$('rcRead').click();if(pending&&!window.rc17ServiceBusy?.()){pending=null;message('Čítanie sa nespustilo. Skontrolujte pripojenie a oprávnenia.');draw();}}catch{pending=null;message('Čítanie sa nepodarilo spustiť.');draw();}
}
window.signalObserve=capture=>{
 if(!pending)return;const job=pending;pending=null;
 if(!same(job.context,scope())||capture.at<job.started){clear('Zdroj alebo cieľ sa zmenil. Skúška bola vymazaná.');return;}
 try{const s=S.snapshot(capture,job.context);if(job.phase==='before'){before=s;choices();}else if(job.phase==='held')held=s;else released=s;message(job.phase==='before'&&!s.input.rows.some(r=>r.value!==null)?'Odpoveď nemá čitateľné hodnoty vstupov. Skontrolujte pokrytie a prístup.':'Snímka načítaná. '+(job.phase==='before'?'Vyberte známy vstup.':job.phase==='held'?'Uvoľnite tlačidlo a načítajte posledný stav.':'Porovnajte výsledky a ich obmedzenia.'));}catch{message('Odpoveď sa nepodarilo priradiť k tejto skúške.');}draw();if(!workspace.hidden)(job.phase==='before'?$('signalInput'):job.phase==='held'?$('signalReleased'):$('signalTitle')).scrollIntoView({block:'center'});
};
function open(){tab('tasks');workspace.hidden=false;$('tasks').classList.add('signal-mode');draw();if(!scope())message('Najskôr overte lokálny Miniserver kontrolou z posledných 5 minút.');else if(!nativeAvailable())message('Pripravené rozhranie. Čítanie Miniservera je dostupné v Android APK.');window.scrollTo(0,0);}
window.openSignalCheck=open;launcher.onclick=open;
$('signalBefore').onclick=()=>read('before');$('signalHeld').onclick=()=>read('held');$('signalReleased').onclick=()=>read('released');
for(const id of ['signalInput','signalOutput','signalKnowInput'])$(id).addEventListener('change',()=>{held=released=null;if(id==='signalInput')$('signalKnowInput').checked=false;draw();});
$('signalReset').onclick=()=>clear('Začnite novou snímkou. Už spustené čítanie môže dobehnúť.');$('signalCancel').onclick=()=>{pending=null;message('Čakanie zrušené; už spustené čítanie môže dobehnúť.');draw();};
$('signalConnect').onclick=()=>{tab('connection');window.scrollTo(0,0);};$('signalBack').onclick=()=>{$('tasks').classList.remove('signal-mode');workspace.hidden=true;window.scrollTo(0,0);};
$('signalLog').onclick=()=>{tab('communication');window.rc5Topic?.('logs');window.scrollTo(0,0);};
$('signalExport').onclick=()=>{if(!before)return;const raw=JSON.stringify(S.report(data()),null,2);if(nativeAvailable())NativeDiagnostic.saveReport(raw);else{const a=node('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='loxone-signal-check.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}};
const oldService=window.receiveServiceRC;window.receiveServiceRC=(group,...args)=>{const requested=group==='devices'&&!!pending;oldService(group,...args);if(requested&&!pending&&Array.isArray(args[0])&&args[0].some(r=>r?.status==='auth'))message('Prístup je chránený. Otvorte Overiť pripojenie a prihláste sa.');if(group==='devices'&&pending){pending=null;message('Výsledok nebol overený alebo priradený k tejto skúške.');draw();}};
const oldHealth=window.receiveHealth;window.receiveHealth=(...args)=>{oldHealth(...args);if(before&&!same(before,scope())||pending&&!same(pending.context,scope()))clear('Overenie cieľa sa zmenilo. Začnite novú skúšku.');else draw();};
for(const id of ['ip','port','v250Profile'])$(id).addEventListener(id==='v250Profile'?'change':'input',()=>{if(before||pending)clear('Cieľ sa zmenil. Začnite novú skúšku.');});
const oldTab=tab;tab=function(id){$('tasks').classList.remove('signal-mode');workspace.hidden=true;oldTab(id);};
setInterval(()=>{if(pending&&Date.now()-pending.started>45000){pending=null;message('Čas čakania vypršal. Už spustené čítanie môže dobehnúť.');}if(!workspace.hidden)draw();},5000);
draw();
})();
