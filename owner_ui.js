(function(){
'use strict';
const $=id=>document.getElementById(id),O=LoxOwner,H=LoxHardware,key='lox-owner-incidents-v1',usageKey='lox-hardware-usage-v1';
let job=null,records=[],unsavedRecord=null,recordSignature='',homeSignature='',page='home',returnPage='tools',tool=null,trail=[];
const titles={home:'Domov',problem:'Problém',records:'História',tools:'Nástroje'};
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;}
const workspace=node('div');workspace.id='ownerWorkspace';
workspace.innerHTML=`
<section data-owner-page="home" aria-labelledby="ownerHeading">
 <div class="owner-heading"><h2 id="ownerHeading">Stav domu</h2></div>
 <button id="ownerCheck" class="primary owner-primary">Skontrolovať dom</button>
 <div id="ownerProgress" class="owner-progress" role="status" hidden><b id="ownerProgressText"></b><p>1. Overenie Miniservera · 2. Stav systému · 3. Dostupný log</p><button id="ownerStop">Zastaviť ďalšie kroky</button></div>
 <section id="ownerState" class="owner-status" aria-live="polite"><div class="owner-result-label"><small>VÝSLEDOK KONTROLY</small><small id="ownerAge"></small></div><h3 id="ownerTitle"></h3><p id="ownerDetail"></p></section>
 <div id="ownerFindings" class="owner-findings"></div>
 <details id="ownerMeasurements" class="owner-disclosure"><summary>Čo bolo overené</summary><div id="ownerValues" class="owner-values"></div><p class="owner-note">Ide o odpovede pri poslednej kontrole. Funkčnosť každého tlačidla ani príčina staršieho výpadku tým nie sú potvrdené.</p><div id="ownerCheckRows"></div></details>
 <div class="owner-home-next"><button id="ownerCaptureJump"><span><b>Niečo nefunguje?</b><small>Zachytiť stav alebo vyšetriť minulý výpadok</small></span><span aria-hidden="true">→</span></button><button id="ownerExpert"><span><b>Hľadáte konkrétny test?</b><small>Senzory, zariadenia, zaťaženie a ďalšie nástroje</small></span><span aria-hidden="true">→</span></button></div>
 <p id="ownerConnectionNote" class="owner-note"></p><button id="ownerConnect" class="owner-text-button">Zmeniť pripojenie</button>
</section>
<section data-owner-page="problem" hidden aria-labelledby="ownerProblemHeading">
 <div class="owner-heading"><h2 id="ownerProblemHeading">Čo sa deje?</h2><p>Vyberte postup podľa toho, či problém ešte trvá.</p></div>
 <details id="ownerCapturePanel" class="owner-capture"><summary><b>Problém trvá teraz</b><span>Zachytiť dostupný stav pred reštartom</span></summary><p>Uložíme vaše pozorovanie a nové odpovede Miniservera, ktoré sa podarí načítať.</p><label for="ownerSymptom">Čo nefunguje?</label><select id="ownerSymptom"></select><button id="ownerCapture" class="primary owner-primary">Skontrolovať a uložiť záznam</button><button id="ownerManual">Uložiť iba moje pozorovanie</button><p class="owner-note">Pozorovanie môžete uložiť aj bez spojenia. Surový log sa do histórie záznamu neukladá.</p></details>
 <button id="ownerPast" class="owner-choice"><span><b>Výpadok už skončil</b><small>Vybrať čas a preveriť dostupný systémový log</small></span><span aria-hidden="true">→</span></button>
 <button id="ownerMonitor" class="owner-choice"><span><b>Chcem zachytiť ďalší výpadok</b><small>Nastaviť sledovanie dostupnosti v Androide</small></span><span aria-hidden="true">→</span></button>
 <p class="owner-note">Obnovenie po reštarte samo neurčuje príčinu poruchy. Vyšetrenie potrebuje záznamy z času výpadku.</p>
</section>
<section data-owner-page="records" hidden aria-labelledby="ownerRecordsHeading"><div class="owner-heading"><h2 id="ownerRecordsHeading">Uložené záznamy</h2><p>Vaše zachytené problémy, oddelené od dnešnej kontroly.</p></div><p id="ownerRecordsStatus" role="status"></p><div id="ownerRecords"></div><details class="owner-disclosure"><summary>Čo sa ukladá a kde</summary><p>Najviac 12 súhrnov v tomto zariadení. Obsahujú čas, príznak a dostupné výsledky, bez surového logu a identifikátorov. Každý môžete exportovať alebo odstrániť.</p><button id="ownerScanHistory">Otvoriť staršie kontroly Miniservera</button></details></section>
<section data-owner-page="tools" hidden aria-labelledby="ownerToolsHeading"><div class="owner-heading"><h2 id="ownerToolsHeading">Diagnostické nástroje</h2><p>Vyberte, čo chcete zistiť. Otvorí sa jeden konkrétny nástroj.</p></div><label class="owner-search-label" for="ownerToolSearch">Nájsť podľa problému alebo zariadenia</label><input id="ownerToolSearch" type="search" placeholder="Napr. Quido, tlačidlo, CPU, 1-Wire" autocomplete="off"><div id="ownerToolList"></div><p id="ownerToolEmpty" hidden>Nenašiel sa žiadny nástroj. Skúste kratší názov.</p></section>`;
$('overview').prepend(workspace);
$('ownerFindings').before($('ownerValues'));
const knxContext=node('details',undefined,'owner-disclosure owner-knx-context');knxContext.id='ownerKnxContext';knxContext.hidden=true;knxContext.innerHTML='<summary id="ownerKnxSummary">Používanie KNX/EIB</summary><label for="ownerKnxUsage">Používa vaša inštalácia KNX/EIB zariadenia?</label><select id="ownerKnxUsage"><option value="unknown">Neviem / nepotvrdené</option><option value="unused">KNX/EIB nepoužívam</option><option value="used">Áno, KNX/EIB používam</option></select><p class="owner-note">Toto je vaše lokálne nastavenie pre vybraný Miniserver. Nemení jeho program ani pôvodnú odpoveď rozhrania.</p><p id="ownerKnxStatus" role="status"></p>';$('ownerFindings').before(knxContext);
let knxContextDevice=null;
const expertBack=node('button','Domov');expertBack.id='ownerBack';expertBack.onclick=()=>navigate('home');workspace.after(expertBack);expertBack.hidden=true;
const toolHead=node('div',undefined,'owner-tool-head');toolHead.id='ownerToolHead';toolHead.hidden=true;toolHead.innerHTML='<button id="ownerToolBack">← Späť na nástroje</button><h2 id="ownerToolTitle"></h2><p id="ownerToolPurpose"></p>';
$('smartProgressBar').after(toolHead);
const nav=node('nav');nav.id='ownerNav';nav.setAttribute('aria-label','Hlavná navigácia');
for(const [id,icon] of [['home','overview'],['problem','warning'],['records','history'],['tools','tasks']]){const b=node('button');b.type='button';b.dataset.ownerNav=id;b.append(ico(icon),node('span',titles[id]));b.onclick=()=>navigate(id);nav.append(b);}document.querySelector('main').append(nav);
const catalog=[
 {id:'findings',group:'Systém a výpadky',title:'Podrobný rozbor zistení',why:'Prezrieť súvislosti overenej kontroly a dostupných podkladov.',words:'odporucania diagnostika porucha pricina',tab:'triage'},
 {id:'quido',group:'Tlačidlá a zariadenia',title:'Quido: spojenie a tlačidlá',why:'Zistiť, v ktorom kroku stojí obnova, príjem správ alebo zápis do dekodéra.',words:'quido spinel udp powerline obnova notifikacie',tab:'communication',open:()=>window.openQuidoDiagnostics()},
 {id:'signal',group:'Tlačidlá a zariadenia',title:'Skúška tlačidla alebo vstupu',why:'Porovnať hodnotu pred stlačením, pri podržaní a po uvoľnení.',words:'quido spinel rele signal vstup vystup',tab:'tasks',open:()=>window.openSignalCheck()},
 {id:'hardware',group:'Tlačidlá a zariadenia',title:'Zariadenia',why:'Prehľad dostupnosti, typu, firmvéru a rozsahu načítania.',words:'extension link tree air offline zariadenia inventar',tab:'communication',open:()=>window.openDeviceInventory?.()},
 {id:'hardware-evidence',group:'Tlačidlá a zariadenia',title:'História dostupnosti',why:'Staršie kontroly a servisné podklady k zariadeniam.',words:'extension historia log dostupnost',tab:'communication',open:()=>rc5Topic('hardware')},
 {id:'wire',group:'Tlačidlá a zariadenia',title:'1-Wire a čidlá',why:'Preveriť dostupný inventár a porovnať uložený projekt Configu.',words:'senzor teplota ds2438 ds18b20',tab:'tasks',open:()=>{$('rc16Home').click();rc16Mode('inventory');}},
 {id:'sensors',group:'Tlačidlá a zariadenia',title:'Načítať hodnotu senzora',why:'Jednorazovo prečítať podporovaný informačný blok. Aj pre Gen. 1.',words:'hodnota teplota vlhkost gen1',tab:'sensors',open:()=>rc6Live('single')},
 {id:'performance',group:'Systém a výpadky',title:'Zaťaženie a odozva',why:'Sledovať, či vysoké zaťaženie procesora pretrváva.',words:'cpu pomaly zamrza vykon heap',tab:'monitor'},
 {id:'logs',group:'Systém a výpadky',title:'Systémový log',why:'Načítať alebo vložiť hlásenia. Prezrieť ich pôvodný text.',words:'quido spinel komunikacia chyby restart def.log',tab:'communication',open:()=>rc5Topic('logs')},
 {id:'outage',group:'Systém a výpadky',title:'Vyšetriť minulý výpadok',why:'Preveriť udalosti vo vybranom čase. Dnešný stav nenahrádza starý log.',words:'vcera tlacidla nesvietilo napajanie restart',tab:'triage',open:()=>window.openOutage()},
 {id:'watch',group:'Systém a výpadky',title:'Strážiť dostupnosť',why:'Nastaviť záznam odpovedí Miniservera na pozadí v Androide.',words:'cierna skrinka black box vypadok sledovanie',tab:'history',open:()=>rc7History('watch')},
 {id:'sd',group:'Systém a výpadky',title:'Hlásenia SD karty',why:'Posúdiť dostupné hlásenia a ručne zadané výsledky.',words:'pamat karta ukladanie',tab:'sd'},
 {id:'live',group:'Ďalšie možnosti',title:'Živé hodnoty a grafy',why:'Živá relácia pre podporovaný Miniserver so zabezpečeným pripojením.',words:'liveview wss stream gen2',tab:'sensors',open:()=>{rc6Live('stream');liveGate();}},
 {id:'audit',group:'Ďalšie možnosti',title:'Kontrola projektu',why:'Skontrolovať štruktúru načítanej konfigurácie a kandidátov na úpravu.',words:'audit config blok program',tab:'audit'},
 {id:'energy',group:'Ďalšie možnosti',title:'Energia a FVE',why:'Prezrieť dostupné energetické údaje a ručne zadanú bilanciu.',words:'huawei menic bateria fotovoltika',tab:'energy'},
 {id:'debug',group:'Ďalšie možnosti',title:'Príjem diagnostických správ',why:'Pasívny príjem UDP správ alebo import textu pre podrobnejšie skúmanie.',words:'debug quido spinel udp',tab:'communication',open:()=>rc5Topic('debug')},
 {id:'connection',group:'Pripojenie a podklady',title:'Pripojenie k Miniserveru',why:'Vyhľadať lokálny Miniserver, vybrať adresu a prihlásiť sa.',words:'wifi ip heslo opravnenia',tab:'connection'},
 {id:'remote',group:'Pripojenie a podklady',title:'Vzdialené pripojenie',why:'Pripraviť podporované pripojenie cez HTTPS alebo vlastnú VPN.',words:'internet cloud dns tls',tab:'remote'},
 {id:'profiles',group:'Pripojenie a podklady',title:'Uložené pripojenia a záloha',why:'Spravovať ciele pripojenia a lokálne zálohy aplikácie.',words:'profil backup obnova',tab:'profiles'},
 {id:'report',group:'Pripojenie a podklady',title:'Servisný protokol',why:'Vybrať dostupné podklady a pripraviť ich na export.',words:'export pdf sprava technik',tab:'report'},
 {id:'inventory',group:'Pripojenie a podklady',title:'Objekty v konfigurácii',why:'Hľadať názvy a miestnosti v načítanej vizualizácii.',words:'mapa inventar',tab:'inventory'},
 {id:'compare',group:'Pripojenie a podklady',title:'Porovnanie konfigurácií',why:'Porovnať dva uložené exporty vizualizácie.',words:'zmena rozdiel export',tab:'compare'},
 {id:'tasks',group:'Ďalšie možnosti',title:'Podrobné systémové údaje',why:'Vybrať samostatné čítanie úloh, siete a podporovaných rozhraní.',words:'system explorer task plc siet',tab:'tasks'}
];
for(const [value,title] of Object.entries(O.symptoms)){const option=node('option',title);option.value=value;$('ownerSymptom').append(option);}
const target=()=>JSON.stringify([$('ip').value.trim(),Number($('port').value),$('v250Profile').value]);
const remoteProfile=()=>profiles.some(p=>profileKey(p)===$('v250Profile').value&&p.mode!=='lan');
const identity=()=>remoteProfile()?null:window.rc17LocalIdentity?.()||null;
function usageFor(device=identity()){try{return H.usageFor(localStorage.getItem(usageKey),device);}catch{return 'unknown';}}
window.ownerLocalIdentity=identity;
const localTime=t=>new Date(t).toLocaleString('sk-SK');
const labels={ok:'Podľa odpovede v poriadku',fault:'Hlásená porucha',review:'Na preverenie',auth:'Vyžaduje prihlásenie',unsupported:'Nepodporované','service-error':'Chyba služby',unverified:'Neoverené'};
function value(root,name,text){const row=node('div',undefined,'owner-value');row.append(node('span',name),node('b',text));root.append(row);}
function syncNav(){for(const b of nav.children){b.hidden=false;b.removeAttribute('aria-selected');const active=b.dataset.ownerNav===(tool?returnPage:page);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}}
function navigate(next){page=Object.hasOwn(titles,next)?next:'home';tool=null;trail=[];gate.hidden=true;document.body.classList.remove('owner-live-unavailable');document.body.classList.add('owner-app');document.body.removeAttribute('data-owner-tool');workspace.hidden=false;expertBack.hidden=true;$('overview').classList.add('owner-mode');tab('overview');for(const s of workspace.querySelectorAll('[data-owner-page]'))s.hidden=s.dataset.ownerPage!==page;toolHead.hidden=true;syncNav();refresh();window.scrollTo(0,0);}
function mode(value){if(value==='expert'){document.body.classList.remove('owner-app');workspace.hidden=true;expertBack.hidden=false;$('overview').classList.remove('owner-mode');toolHead.hidden=true;tab('overview');}else navigate('home');}
window.ownerMode=mode;window.ownerNavigate=navigate;
function drawCatalog(){const q=LoxToolFinder.normalize($('ownerToolSearch').value),out=$('ownerToolList'),groups=['Tlačidlá a zariadenia','Systém a výpadky','Ďalšie možnosti','Pripojenie a podklady'];out.replaceChildren();let group='',count=0;for(const e of [...catalog].sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group))){if(q&&!q.split(' ').every(t=>LoxToolFinder.normalize(e.title+' '+e.why+' '+e.words).includes(t)))continue;if(e.group!==group){group=e.group;out.append(node('h3',group));}const b=node('button',undefined,'owner-tool-row'),copy=node('span');b.dataset.ownerTool=e.id;copy.append(node('b',e.title),node('small',e.why));b.append(copy,node('span','→'));b.onclick=()=>openTool(e.id);out.append(b);count++;}$('ownerToolEmpty').hidden=count>0;}
function describeTool(e){toolHead.hidden=false;$('ownerToolTitle').textContent=e.title;$('ownerToolPurpose').textContent=e.why;const parent=trail.at(-1);$('ownerToolBack').textContent='← '+(parent?parent.id==='outage'?'Späť na vyšetrenie výpadku':parent.id==='signal'?'Späť na skúšku tlačidla':'Späť: '+parent.title:returnPage==='home'?'Späť na výsledok':returnPage==='problem'?'Späť na problém':returnPage==='records'?'Späť na históriu':'Späť na nástroje');document.body.dataset.ownerTool=e.id;syncNav();}
function openTool(id){const e=catalog.find(e=>e.id===id);if(!e)return;returnPage=tool?returnPage:page;if(tool&&tool.id!==id)trail.push(tool);document.body.classList.add('owner-app');if(id!=='live'){gate.hidden=true;document.body.classList.remove('owner-live-unavailable');}tool=e;tab(e.tab);e.open?.();describeTool(e);window.scrollTo(0,0);}
window.ownerOpenTool=openTool;
$('ownerToolBack').onclick=()=>{const parent=trail.pop();if(!parent){navigate(returnPage);return;}tool=parent;if(parent.id!=='live'){gate.hidden=true;document.body.classList.remove('owner-live-unavailable');}tab(parent.tab);parent.open?.();describeTool(parent);window.scrollTo(0,0);};
const gate=node('section',undefined,'owner-live-gate');gate.id='ownerLiveGate';gate.hidden=true;gate.innerHTML='<h3>Najskôr pripojte živé hodnoty</h3><p>Táto funkcia potrebuje zabezpečenú živú reláciu. Dokončená jednorazová kontrola ju automaticky nevytvára.</p><button id="ownerLivePrepare" class="primary">Pripraviť živé pripojenie</button><button id="ownerLiveSingle">Mám Gen. 1 – načítať jednu hodnotu</button>';$('sensors').prepend(gate);
function liveGate(){gate.hidden=liveRunning&&livePhase==='streaming';document.body.classList.toggle('owner-live-unavailable',!gate.hidden);}
$('ownerLivePrepare').onclick=()=>{document.body.classList.remove('owner-live-unavailable');gate.hidden=true;rc6Live('single');document.querySelector('#sensors .live-panel')?.scrollIntoView({block:'start'});};
$('ownerLiveSingle').onclick=()=>openTool('sensors');
function store(record){try{const next=O.append(localStorage.getItem(key)||'[]',record);localStorage.setItem(key,JSON.stringify(next));records=next;unsavedRecord=null;$('ownerRecordsStatus').textContent='Záznam je uložený v tomto zariadení.';renderRecords(true);return true;}catch{unsavedRecord=record;$('ownerRecordsStatus').textContent='Záznam sa nepodarilo uložiť. Exportujte ho teraz.';renderRecords(true);return false;}}
function save(record){const raw=JSON.stringify(O.canonical(record),null,2);if(nativeAvailable())NativeDiagnostic.saveReport(raw);else{const a=node('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='loxone-servisny-zaznam.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}}
function renderRecords(force=false,unsaved=unsavedRecord){
 const signature=JSON.stringify([records,unsaved]);if(!force&&signature===recordSignature)return;recordSignature=signature;
 const out=$('ownerRecords');out.replaceChildren();if(!records.length&&!unsaved){out.append(node('h3','Zatiaľ nemáte uložený problém.'),node('p','Keď niečo nefunguje, otvorte Problém a zachyťte stav. Nájdete ho potom na tomto mieste.','owner-note'));return;}
 for(const [i,r] of (unsaved?[unsaved,...records]:records).entries()){
  const box=node('details',undefined,'owner-record');box.append(node('summary',(unsaved&&i===0?'Neuložené · ':'')+O.symptoms[r.symptom]),node('p',localTime(r.startedAt)+' · '+({manual:'Vaše pozorovanie',completed:'Kontrola dokončená',cancelled:'Kontrola zastavená',expired:'Čas kontroly vypršal',unavailable:'Kontrolu nebolo možné spustiť','target-changed':'Počas kontroly sa zmenil Miniserver'})[r.outcome]));
  value(box,'Odpoveď Miniservera',r.scan.verified?'Overená počas tohto záznamu':'Nepodarilo sa overiť');value(box,'Program Miniservera',labels[r.scan.checks.find(x=>x.key==='/jdev/sps/state')?.status||'unverified']);value(box,'Procesor',r.scan.cpu===null?'Neoverené':r.scan.cpu+' %');value(box,'Hlásené problémy',r.scan.verified?r.scan.counts.fault:'Neoverené');value(box,'Systémový log',r.log.bound?r.log.lines+' riadkov načítaných pri zachytení':'Nezachytený / nepriradený');
  box.append(node('p',r.conclusion));const actions=node('div',undefined,'owner-record-actions'),exp=node('button','Exportovať záznam');exp.onclick=()=>save(r);actions.append(exp);
  if(!(unsaved&&i===0)){const del=node('button','Odstrániť');del.onclick=()=>{if(!confirm('Odstrániť tento lokálny servisný záznam?'))return;try{const next=records.filter((_,index)=>index!==i-(unsaved?1:0));localStorage.setItem(key,JSON.stringify(next));records=next;renderRecords(true);}catch{$('ownerRecordsStatus').textContent='Záznam sa nepodarilo odstrániť.';}};actions.append(del);}box.append(actions);out.append(box);
 }
}
function refresh(){
 if($('overview').hidden&&!job)return;
 const device=identity(),usage=usageFor(device),viewScan=lastHealth&&device===lastHealth.device?{...lastHealth,checks:H.contextualize(lastHealth.checks,usage)}:lastHealth;
 const m=O.home(viewScan,device),signature=JSON.stringify([m,usage]);
 if(signature!==homeSignature){homeSignature=signature;$('ownerState').dataset.state=m.state;$('ownerTitle').textContent=m.title;$('ownerDetail').textContent=m.detail;
  const readings=O.measurements(viewScan,device),program=readings.find(r=>r.key==='/jdev/sps/state'),out=$('ownerValues');out.replaceChildren();value(out,'Program',program?.value==='Program beží'?'Beží':labels[program?.status||'unverified']);value(out,'Procesor',m.cpu===null?'Neoverené':m.cpu+' %');value(out,'Odozva',m.latency===null?'Neoverené':m.latency+' ms');out.dataset.cpu=m.cpu!==null&&m.cpu>=90?'high':'observed';
  const f=$('ownerFindings');f.replaceChildren();for(const item of m.findings.slice(0,8)){const a=node('article',undefined,'owner-finding');a.dataset.level=item.level;a.append(node('small',m.fresh?({fault:'HLÁSENIE MINISERVERA',review:'NA PREVERENIE',unknown:'CHÝBAJÚCE ÚDAJE'})[item.level]:'STARŠIE POZOROVANIE'),node('h4',item.title),node('p',item.evidence),node('p',item.meaning,'owner-meaning'));const b=node('button',item.actionLabel);b.onclick=()=>openTool(item.action);a.append(b);f.append(a);}if(m.findings.length>8)f.append(node('p','Ďalšie hlásenia sú v podrobnostiach kontroly.','owner-note'));
  const details=$('ownerCheckRows');details.replaceChildren();for(const r of readings.slice(0,100)){const d=node('details',undefined,'owner-check-row'),summary=node('summary');summary.append(node('span',r.title),node('b',r.value));d.append(summary,node('p',r.detail));details.append(d);}
 }
 const hasKnx=m.verified&&viewScan.checks.some(H.knx);knxContext.hidden=!hasKnx;$('ownerKnxUsage').value=usage;$('ownerKnxSummary').textContent='KNX/EIB · '+({unknown:'používanie nepotvrdené',unused:'nepoužívané',used:'používané'})[usage];if(hasKnx&&knxContextDevice!==device){knxContextDevice=device;knxContext.open=usage==='unknown';}
 $('ownerAge').textContent=m.at?localTime(m.at)+(m.fresh?'':' · staršia kontrola'):'Zatiaľ bez výsledku';
 $('ownerConnectionNote').textContent=remoteProfile()?'Je vybraný vzdialený profil. Zachytenie stavu s logom zatiaľ vyžaduje lokálne pripojenie.':nativeAvailable()?'Kontrola číta dostupné údaje. Nemení program ani výstupy.':'Pripojenie k Miniserveru je dostupné v Android aplikácii. V prehliadači môžete pracovať s importovanými podkladmi.';
 const state=window.smartRunState?.(),active=!!job||state?.active===true||window.rc17ServiceBusy?.()===true;
 $('ownerKnxUsage').disabled=active;
 $('ownerCheck').disabled=active;$('ownerCheck').textContent=active?'Prebieha kontrola…':remoteProfile()?'Otvoriť vzdialenú kontrolu':m.verified?'Zopakovať kontrolu':'Skontrolovať dom';$('ownerCapture').disabled=active||remoteProfile();$('ownerProgress').hidden=!job;
 if(job)$('ownerProgressText').textContent=state?.phase==='log'?'Načítavam dostupné systémové hlásenia…':'Overujem Miniserver a stav systému…';
 $('ownerMeasurements').hidden=!m.verified;$('ownerValues').hidden=!m.verified;renderRecords();updateSessionStrip();
}
function complete(outcome){
 if(!job)return;const j=job;job=null;
 if(j.capture)try{const same=j.target!==null&&j.target===target(),record=O.capture({symptom:j.symptom,startedAt:j.startedAt,outcome:j.target!==null&&!same?'target-changed':outcome,sameTarget:same,scan:lastHealth,device:identity(),log:logReport,logDevice,logAt:logTimestamp,deflog:defLogReport});store(record);}catch{$('ownerRecordsStatus').textContent='Čas alebo údaje sa nepodarilo overiť. Uložte samostatné pozorovanie.';}
 navigate(j.capture?'records':'home');
}
function reconcile(){if(job&&job.runStarted!==null){const state=window.smartRunState?.();if(job.target===null&&identity()&&Date.parse(lastHealth?.timestamp)>=Date.parse(job.startedAt))job.target=target();if(state?.started===job.runStarted&&!state.active)complete(state.phase==='cancelled'?'cancelled':state.phase==='expired'?'expired':'completed');}refresh();}
function run(capture){
 if(job||window.smartRunState?.()?.active||window.rc17ServiceBusy?.()||busyConnection()){$('ownerRecordsStatus').textContent='Najskôr dokončite prebiehajúcu kontrolu.';return;}
 if(remoteProfile()){if(!capture)$('smartFull').click();return;}
 if(!nativeAvailable()){if(capture){store(O.capture({symptom:$('ownerSymptom').value,startedAt:new Date().toISOString(),outcome:'unavailable',sameTarget:false}));navigate('records');}else openTool('connection');return;}
 job={capture,symptom:$('ownerSymptom').value,target:target(),startedAt:new Date().toISOString(),runStarted:null};
 try{$('smartFull').click();const state=window.smartRunState?.();if(!state||state.started<Date.parse(job.startedAt)){complete('unavailable');return;}job.target=privateIP($('ip').value.trim())?target():null;job.runStarted=state.started;navigate('home');reconcile();}catch{complete('unavailable');}
}
$('ownerCheck').onclick=()=>run(false);$('ownerCapture').onclick=()=>run(true);
$('ownerCaptureJump').onclick=()=>navigate('problem');
$('ownerManual').onclick=()=>{store(O.capture({symptom:$('ownerSymptom').value,startedAt:new Date().toISOString(),outcome:'manual',sameTarget:false}));navigate('records');};
$('ownerStop').onclick=()=>{if(!job)return;$('smartRunCancel').click();reconcile();};
$('ownerExpert').onclick=()=>navigate('tools');$('ownerConnect').onclick=()=>openTool('connection');
$('ownerPast').onclick=()=>openTool('outage');$('ownerMonitor').onclick=()=>openTool('watch');$('ownerScanHistory').onclick=()=>{returnPage='records';tool={id:'checks',title:'Staršie kontroly',why:'Predchádzajúce odpovede vybraného Miniservera.',tab:'history'};tab('history');rc7History('checks');describeTool(tool);window.scrollTo(0,0);};
$('outageReadLog').onclick=()=>{openTool('logs');$('logFetch').click();};$('outageImportLog').onclick=()=>{openTool('logs');$('logPick').click();};
$('ownerToolSearch').oninput=drawCatalog;
$('ownerKnxUsage').onchange=()=>{const device=identity();if(!O.snapshot(lastHealth,device).verified||job||window.smartRunState?.()?.active){$('ownerKnxStatus').textContent='Najskôr overte vybraný Miniserver a dokončite kontrolu.';refresh();return;}try{const choice=$('ownerKnxUsage').value;localStorage.setItem(usageKey,H.withUsage(localStorage.getItem(usageKey),device,choice));lastHealth={...lastHealth,checks:H.contextualize(lastHealth.checks,choice)};window.smartContextChanged?.();renderDashboard(lastHealth.checks,lastHealth.latency);renderExtensionLive();$('ownerKnxStatus').textContent='Nastavenie je uložené pre tento Miniserver.';knxContext.open=false;homeSignature='';refresh();}catch{$('ownerKnxStatus').textContent='Nastavenie sa nepodarilo uložiť.';refresh();}};
for(const name of ['receiveHealth','receiveLog','receiveDiscovery','authCancelled','receiveRemote','remoteCancelled','logCancelled']){const old=window[name];if(typeof old==='function')window[name]=(...args)=>{if(name==='receiveHealth')args[0]=H.contextualize(args[0],usageFor(args[2]));if(name==='receiveRemote'&&Array.isArray(args[3]))args[3]=H.contextualize(args[3],usageFor(args[4]));const result=old(...args);reconcile();if(name==='receiveDiscovery'&&job&&Array.isArray(args[0])&&args[0].length>1)openTool('connection');return result;};}
const oldLive=window.receiveLiveStatus;window.receiveLiveStatus=(...args)=>{oldLive(...args);if(tool?.id==='live')liveGate();updateSessionStrip();};
const oldClear=clearLog;clearLog=function(...args){const result=oldClear(...args);refresh();return result;};
for(const id of ['ip','port','v250Profile'])$(id).addEventListener(id==='v250Profile'?'change':'input',()=>{if(job&&job.runStarted!==null&&job.target!==null){$('smartRunCancel').click();complete('target-changed');}homeSignature='';refresh();updateSessionStrip();});
const oldTab=tab;tab=function(id){oldTab(id);if(document.body.classList.contains('owner-app')){if(id==='overview'){toolHead.hidden=true;syncNav();}else{if(!tool||tool.tab!==id){returnPage=tool?returnPage:page;const prior=tool;if(prior)trail.push(prior);tool=(id==='communication'&&['outage','signal'].includes(prior?.id)?catalog.find(e=>e.id==='logs'):catalog.find(e=>e.tab===id))||{id,title:'Diagnostika',why:'Podrobné dostupné údaje Miniservera.',tab:id};}describeTool(tool);}}if(id==='overview')refresh();};
const oldFinder=$('rc24FinderOpen').onclick;$('rc24FinderOpen').onclick=()=>{if(document.body.classList.contains('owner-app')){navigate('tools');$('ownerToolSearch').focus();}else oldFinder?.();};
try{records=O.read(localStorage.getItem(key)||'[]');}catch{}
setInterval(()=>{if(job)reconcile();else if(!$('overview').hidden&&!workspace.hidden)refresh();if(document.body.classList.contains('owner-app'))syncNav();},3000);
drawCatalog();navigate('home');
})();
