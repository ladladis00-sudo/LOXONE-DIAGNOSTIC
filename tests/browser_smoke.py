"""Offline browser integration test for the actual generated HTML.

No credentials, LAN requests or customer data. A temporary synthetic fixture is
injected only in the test copy; the APK asset remains unchanged.
"""
from pathlib import Path
import html as html_escape
import json
import os
import re
import shutil
import subprocess
import tempfile

root=Path(__file__).resolve().parents[1]
browser=next((x for name in ("google-chrome","google-chrome-stable","chromium","chromium-browser") if (x:=shutil.which(name))),None)
if not browser:
    browser=next((str(p) for base in (os.environ.get('PROGRAMFILES'),os.environ.get('PROGRAMFILES(X86)'),os.environ.get('LOCALAPPDATA')) if base for p in (Path(base)/'Google/Chrome/Application/chrome.exe',) if p.is_file()),None)
if not browser:
    raise SystemExit("Browser smoke requires Chrome/Chromium; none found.")
html=(root/"app/src/main/assets/index.html").read_text(encoding="utf-8")
html=html.replace("<script>","<script>window.__smokeErrors=[];window.addEventListener('error',e=>window.__smokeErrors.push(e.message));window.addEventListener('unhandledrejection',e=>window.__smokeErrors.push(String(e.reason)));</script><script>",1)
probe=r"""
<script>
(()=>{let output='PASS';try{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const get=id=>document.getElementById(id);
 check(!get('ownerWorkspace').hidden&&get('overview').classList.contains('owner-mode'),'Mobile owner workspace is default');window.ownerOpenTool('quido');
 check(!get('quidoPanel').hidden&&!get('communication').hidden,'Quido owner tool opens');
 check(get('quidoResult').textContent.includes('Chýbajú záznamy'),'Quido no invented measurements');
 const qLine=(seq,phase,cfg)=>'2026-01-03 20:00:00;QDIAG/1 b=1 run=123456 seq='+seq+' phase='+phase+' reason=0 cfg='+cfg+' rx=10 input=5 notify='+seq+' writes='+(12+seq)+' bad=0 ignored=0 timeout=0 openerr=0 writeerr=0 reconnect=1 recovered=1 age=0 wait=4 ack=0';
 get('quidoPaste').value=qLine(1,5,1)+'\n'+qLine(2,5,1);get('quidoAnalyze').click();
 check(get('quidoResult').textContent.includes('prijímal dáta')&&get('quidoResult').textContent.includes('1 notifikácií, 1 zápisov'),'Quido telemetry and deltas');
 check(get('quidoResult').textContent.includes('nie o aktuálne živé meranie')&&get('quidoResult').textContent.includes('Nemerané'),'Quido boundaries');
 get('quidoPaste').value=qLine(3,4,0);get('quidoAnalyze').click();check(get('quidoResult').dataset.state==='pending','Quido first snapshot not successful prematurely');
 logAnalyze(qLine(4,5,1),'Synthetic QDIAG log');check(get('quidoResult').dataset.state==='observed','System log integration');
 clearLog();check(get('quidoExport').disabled,'Quido log lifecycle invalidates stale export');
 window.quidoObserveDebugRows([{text:qLine(5,5,1)}],'udp');get('quidoUseDebug').click();check(get('quidoResult').textContent.includes('nie je autentifikovaný'),'UDP origin caveat');
 get('ip').dispatchEvent(new Event('input'));check(get('quidoExport').disabled,'Quido target change invalidates data');
 check(document.documentElement.scrollWidth<=window.innerWidth+2,'Quido width at '+innerWidth);
 window.ownerMode('expert');
 check(document.querySelector('nav .ui-icon'),'Navigation icon initialization');
 check(get('studioBottom').children.length===5,'Five destination navigation');check(get('smartFull')&&get('smartFind')&&get('smartBox'),'Three diagnostic actions');get('smartFind').click();check(!get('triage').hidden&&get('smartFindings').textContent.includes('Identita'),'Guided diagnosis without fake data');get('smartBox').click();check(!get('history').hidden,'Black Box navigation');tab('overview');check(get('v250Profile')&&get('v250Connect').disabled,'No automatic connection without saved profile');check(get('v250BackupChoices').querySelectorAll('input').length===8,'Explicit record export choices');check(get('forgetLogins')&&get('remoteCredentialSettings'),'Remembered-login controls');check(get('projectDiffFilter')&&get('logProtocolFilter'),'Inspection controls exist');get('nextCustomize').click();check(!get('nextFavoriteEditor').hidden,'Customize workspace');const fav=get('nextFavoriteOptions').querySelector('input:checked');fav.click();check(get('proModules').children.length===8,'Remove favorite');get('nextFavoriteReset').click();check(get('proModules').children.length===9,'Restore favorites');get('nextCustomize').click();
 check(get('studioCpuValue').textContent==='—','No fabricated dashboard data');check(get('v230HomeTrend').textContent.includes('Bez uložených'),'No invented historical samples');
 get('studioCatalogToggle').click();check(!get('studioCatalog').hidden,'All modules accessible');get('studioSearch').value='Audit';get('studioSearch').dispatchEvent(new Event('input'));check([...get('studioAllModules').children].filter(x=>!x.hidden).length===1,'Module search');get('studioSearch').value='';get('studioSearch').dispatchEvent(new Event('input'));get('studioCatalogToggle').click();
 get('demoBtn').click();
 check(get('metrics').children.length>=5,'Demo audit metrics');
 const changed=JSON.parse(JSON.stringify(demo));changed.controls.a.name='Fixture renamed';changed.controls.zz={name:'Fixture added',type:'InfoOnlyAnalog'};delete changed.controls.f;compare(JSON.stringify(changed));check(!get('projectDiffExport').disabled&&get('diff').textContent.includes('Fixture added'),'Project diff renders and exports');get('projectDiffFilter').value='changed';get('projectDiffFilter').dispatchEvent(new Event('change'));check(get('diff').querySelectorAll('.v220-diff-row').length===1,'Project diff filter');get('demoBtn').click();check(get('projectDiffExport').disabled,'New base invalidates old project diff');

 document.querySelector('[data-tab=audit]').click();
 check(!get('audit').hidden && get('auditSummary').children.length===6,'Audit navigation and summary');
 document.querySelector('[data-tab=energy]').click();
 for(const [id,val] of [['energyPv','3.8'],['energyLoad','2.4'],['energyGrid','-0.4'],['energyBattery','-1']])get(id).value=val;
 get('energyCheck').click();
 check(get('energyBalance').textContent.includes('0.000 kW'),'Energy balance calculation');
 check(!get('energyExport').disabled,'Energy export enabled');
 get('energyPv').dispatchEvent(new Event('input'));
 check(get('energyExport').disabled,'Stale energy export invalidated');
 get('energyCheck').click();
 window.receiveHealth([{key:'identity',name:'Synthetic API',status:'ok',value:'Synthetic version'},{key:'/jdev/sys/cpu',name:'CPU',status:'ok',value:'48%'},{key:'/jdev/sys/heap',name:'Heap',status:'ok',value:'16103/45439kB'},{key:'/jdev/sps/state',name:'PLC',status:'ok',value:'PLC beží'},{key:'extensions',name:'Extensions',status:'unverified',value:'Unknown'}],'Synthetic test result','a'.repeat(64),27);
 check(get('healthResults').textContent.includes('48 %'),'Measured performance widget');
 check(get('studioCpuValue').textContent==='48'&&get('studioLatencyValue').textContent==='27','Studio instruments receive actual measurements');
 check(get('healthResults').textContent.includes('Kontrola nie je úplná'),'Unknown status caveat');
 document.querySelector('[data-tab=report]').click();get('reportEnergy').checked=true;get('reportGenerate').click();
 check(!get('reportDocument').hidden && !get('reportJson').disabled&&!get('reportSummary').disabled,'Service report generation');
 check(get('reportDocument').textContent.includes('Ručné odpočty'),'Report source');
 check(get('reportDocument').textContent.includes('DEMO'),'Synthetic audit source labeled');
 get('reportChecklist').checked=true;get('serviceCheck-backup').value='done';get('reportGenerate').click();check(get('reportDocument').textContent.includes('Servisný checklist')&&get('reportDocument').textContent.includes('Vykonané – ručne označené'),'Manual checklist report');get('reportChecklist').checked=false;get('reportEnergy').dispatchEvent(new Event('change'));
 check(get('reportJson').disabled,'Report invalidation');
 document.querySelector('[data-tab=tasks]').click();
 window.receiveTask(0,[{field:'name',status:'ok',value:'Synthetic task'},{field:'stack',status:'auth'}],'Synthetic test');
 check(get('taskResults').textContent.includes('Synthetic task'),'Task output');
 check(get('taskResults').textContent.includes('Chránené'),'Task status');
 document.querySelector('[data-tab=remote]').click();
 check(!get('remote').hidden,'Remote navigation');
 document.querySelector('[data-mode=vpn]').click();
 check(!get('remotePortBox').hidden,'VPN port field');
 document.querySelector('[data-mode=https]').click();
 check(get('remotePortBox').hidden,'HTTPS mode');
 window.receiveRemote('verified','Synthetic TLS test',true,[]);
 check(!get('remoteLogin').disabled,'Verified remote login enabled');
 get('remoteAddress').dispatchEvent(new Event('input'));
 check(get('remoteLogin').disabled,'Edited destination invalidates login');
 window.receiveRemote('done','Synthetic remote result',true,[{name:'Synthetic CPU',status:'ok',value:'48%'}]);
 check(get('remoteResults').textContent.includes('Synthetic CPU'),'Remote result rendering');
 check(!get('remoteExport').disabled,'Remote export enabled');
 document.querySelector('[data-tab=triage]').click();
 check(get('triageList').textContent.includes('Neúplná diagnostika'),'Evidence-based recommendations');check(get('ultraCoverage').textContent.includes('4 / 5'),'Coverage distinguishes unknowns');
 check(!get('triage').hidden,'Recommendation navigation');
 document.querySelector('[data-tab=sensors]').click();
 window.receiveSensor({name:'Synthetic sensor',type:'InfoOnlyAnalog',status:'ok',value:'21.5',timestamp:Date.now()},'Synthetic reading');
 check(get('sensorResult').textContent.includes('21.5'),'Sensor result rendering');
 document.querySelector('[data-tab=energy]').click();
 check(get('energyBalance').querySelector('.studio-energy-flow svg'),'Energy flow graphic');
 document.querySelector('[data-tab=profiles]').click();
 check(!get('profiles').hidden,'Profile navigation');
 document.querySelector('[data-group=diag]').click();
 check(!get('audit').hidden,'Grouped navigation');
 check(document.querySelector('[data-tab=remote]').hidden,'Inactive group hidden');
 document.querySelector('[data-tab=overview]').click();
 check(get('radarReading').textContent==='4/5','Actual scan coverage');
 check(document.documentElement.scrollWidth<=window.innerWidth+2,'Overview horizontal overflow at '+innerWidth);if(innerWidth>=768){const hero=document.querySelector('.studio-hero').getBoundingClientRect(),inst=document.querySelector('.studio-instruments').getBoundingClientRect();check(Math.abs(hero.top-inst.top)<2&&hero.right<=inst.left+2,'Wide layout aligns hero and instruments');}
 document.querySelector('[data-tab=inventory]').click();
 check(get('inventoryGroups').querySelector('.room-card'),'Room inventory cards');check(get('inventoryTypeChart').children.length>0&&!get('inventoryExport').disabled,'Inventory chart and export');
 get('inventoryTable').click();
 check(!get('inventoryTableWrap').hidden,'Inventory table mode');
 get('search').value='impossible-fixture';get('search').dispatchEvent(new Event('input'));
 check(get('inventoryCount').textContent.startsWith('0 z'),'Inventory search');
 get('search').value='';get('inventoryCards').click();
 document.querySelector('[data-tab=history]').click();
 check(get('historyDevice').options.length>=2,'History device selector');
 check(get('historyTrends').querySelector('.history-chart'),'History trend chart');
 document.querySelector('[data-tab=sensors]').click();
 get('telemetryHex').value='78563412341234121234567890abcdef0000000000803540';
 get('telemetryDecode').click();
 check(get('telemetryResult').textContent.includes('21.5'),'Binary telemetry decoding');
 document.querySelector('[data-tab=communication]').click();
 logAnalyze('Tree device timeout\nModbus TCP timeout\nModbus TCP timeout','Synthetic log');check(get('logProtocolChart').children.length===2,'Protocol chart');get('v230LogPin').click();check(get('v230LogDiff').textContent.includes('Základ:'),'Log baseline');get('v230LogUnpin').click();get('logProtocolFilter').value='Tree';get('logProtocolFilter').dispatchEvent(new Event('change'));check(get('logResults').textContent.includes('Tree')&&!get('logResults').textContent.includes('Modbus TCP'),'Protocol filter');clearLog();check(!get('logProtocolChart').children.length,'Clear stale log chart');logAnalyze('2021-02-19 21:54:37.967;Warning 503, Loxone Miniserver - Neustart des Systems, admins, PRIVATE\n2021-02-19 21:55:37.968;Warning 503 QUITTED, PRIVATE','Synthetic wall-clock log');check(get('defLogSummary').textContent.includes('Čas bez pásma: 2')&&get('defLogEvents').textContent.includes('Kód 503')&&!get('defLogEvents').textContent.includes('PRIVATE'),'Def.log wall time and redaction');check(get('logFullSummary').textContent.includes('Výsledok analýzy celého logu')&&get('logFullSummary').textContent.includes('Potvrdenia hlásení'),'Full log overview');clearLog();check(get('defLogExport').disabled&&!get('defLogEvents').children.length,'Def.log clear removes stale evidence');const chunkFixture='Tree device timeout\n'+('ordinary log line\n'.repeat(35000))+'Modbus TCP timeout';let readAt=0;window.NativeDiagnostic={takeLogChunk:(ticket,offset)=>{if(ticket!=='fixture-ticket'||offset!==readAt)throw Error('wrong chunk offset');const p=chunkFixture.slice(offset,offset+32768);readAt+=p.length;return p;},discardLogTransfer:()=>{}};window.receiveLogBuffer('fixture-ticket','Synthetic full log',chunkFixture.length,'');check(readAt===chunkFixture.length&&logReport.matched===2&&logReport.lineCount===35002,'Full chunk transfer preserves first and last indicators');delete window.NativeDiagnostic;clearLog();check(get('bgStart')&&get('bgStop')&&get('bgSummary')&&get('bgDevice'),'Background monitor controls');check(get('bgStart').disabled,'Browser cannot start native service');
 get('extensionXml').value='<Status><Miniserver><Extension Name="Fixture extension" Online="0" Version="1"/></Miniserver></Status>';
 get('extensionParse').click();
 check(get('extensionImported').textContent.includes('Fixture extension'),'Extension XML rendering');
 check(get('extensionImported').textContent.includes('Podľa XML offline'),'Explicit offline flag');
 get('extensionXml').value='<!DOCTYPE Status><Status/>';
 get('extensionParse').click();
 check(get('extensionImported').textContent.includes('Nepovolený'),'DTD rejected');
 get('uiLanguage').value='en';get('uiLanguage').dispatchEvent(new Event('change'));
 check(document.querySelector('[data-tab=overview]').textContent.includes('Overview'),'English navigation');
 get('uiLanguage').value='sk';get('uiLanguage').dispatchEvent(new Event('change'));
 document.querySelector('[data-tab=report]').click();
 get('reportReference').value='TEST-030';get('reportGenerate').click();
 check(get('reportDocument').textContent.includes('TEST-030'),'Report metadata rendering');
 document.querySelector('[data-tab=remote]').click();
 check(!get('legacyExperiment').checked,'Experimental remote off by default');
 document.querySelector('[data-tab=overview]').click();
 get('releaseDetails').click();check(!get('releasePanel').hidden,'Release info expandable');
 get('themeToggle').click();check(document.documentElement.classList.contains('light'),'Light theme');{const st=getComputedStyle(get('studioQuickScan')),nums=s=>s.match(/[\d.]+/g)?.slice(0,3).map(Number)||[],lum=a=>a.length===3?a.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0):0,fg=lum(nums(st.color)),bg=lum(nums(st.backgroundColor));check((Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)>=4.5,'Light quick actions contrast: '+st.color+' on '+st.backgroundColor);}
 get('themeToggle').click();check(!document.documentElement.classList.contains('light'),'Dark theme');
 document.querySelector('[data-tab=sensors]').click();
 window.receiveLiveStatus('streaming','Synthetic WSS UI fixture',true);
 const ids=['pv','load','grid','battery','soc'];
 window.receiveLiveInventory(ids.map(k=>({uuid:k,name:'Fixture '+k,state:'value',type:'InfoOnlyAnalog',ambiguous:false})));
 const now=Date.now();window.receiveLiveValues([{uuid:'pv',value:3800,receivedAt:now},{uuid:'load',value:2400,receivedAt:now},{uuid:'grid',value:-400,receivedAt:now},{uuid:'battery',value:-1000,receivedAt:now},{uuid:'soc',value:70,receivedAt:now}]);
 check(get('liveCards').textContent.includes('3800'),'WSS value UI');get('nextLiveFilter').value='fresh';get('nextLiveFilter').dispatchEvent(new Event('change'));check(get('liveCards').querySelectorAll('[data-quality=fresh]').length===5,'Fresh state filter');get('nextLiveFilter').value='all';get('nextLiveFilter').dispatchEvent(new Event('change'));
 get('proLiveSelect').value='pv';get('proLiveSelect').dispatchEvent(new Event('change'));get('multiLivePanel').open=true;check(get('multiLiveSlots').children.length===6,'Six live channels');get('multiSelect0').value='pv';get('multiSelect0').dispatchEvent(new Event('change'));
 window.receiveLiveValues([{uuid:'pv',value:3900,receivedAt:now}]);
 document.querySelector('[data-tab=overview]').click();
 check(get('proModules').children.length===9&&get('studioAllModules').children.length===16&&[...get('studioAllModules').children].some(x=>x.textContent.includes('Servisné centrum')),'Studio module launcher');
 get('proDemoToggle').click();check(!get('proDemo').hidden&&get('proDemo').textContent.includes('syntetické'),'Isolated demo');
 get('proDemoToggle').click();
 document.querySelector('[data-tab=sensors]').click();
 check(get('proLiveGraph').textContent.includes('3900'),'Professional live graph');check(get('multiGraph0').textContent.includes('3900'),'Multi-channel graph');check(get('proLiveGraph').querySelector('input[type=range]'),'Chart sample inspector');get('liveRuleLimit').value='3800';get('liveRuleApply').click();window.receiveLiveValues([{uuid:'pv',value:4000,receivedAt:now}]);check(get('liveRuleStatus').textContent.includes('prekročený'),'Local threshold rule');get('liveRuleStop').click();
 get('proLivePause').click();check(get('proLivePause').getAttribute('aria-pressed')==='true','Chart pause');
 get('proLivePause').click();
 window.receiveLiveValues([{uuid:'pv',value:3800,receivedAt:now}]);

 check(get('connectionStrip').classList.contains('streaming'),'Active WSS strip');
 document.querySelector('[data-tab=energy]').click();
 for(const k of ids){get('map-'+k).value=k;if(k!=='soc')get('unit-'+k).value='W';}
 get('liveEnergyConfirm').checked=true;get('liveEnergyApply').click();
 check(get('liveEnergyResult').querySelector('.live-flow-map'),'Live power diagram');
 check(get('liveEnergyResult').textContent.includes('0.000 kW'),'Live mapped energy balance');
 window.receiveLiveValues([{uuid:'pv',value:3800,receivedAt:now}]);
 document.querySelector('[data-tab=sensors]').click();document.querySelector('[data-tab=energy]').click();
 check(get('proEnergyGraph').textContent.includes('3.8'),'Professional energy graph');
 get('proEnergySave').click();check(get('proArchiveStatus').textContent.includes('overte WSS'),'Archive rejects unverified synthetic identity');

 window.receiveLiveStatus('closed','Synthetic closed fixture',false);
 check(!get('connectionStrip').classList.contains('streaming'),'Closed WSS strip');
 check(!get('liveEnergyResult').textContent.includes('0.000 kW'),'Disconnected balance invalidated');
 document.querySelector('[data-tab=profiles]').click();
 get('proJob').value='TEST-JOB';get('proInstallation').value='Fixture site';get('v230JobFindings').value='Fixture findings';get('v230JobCheck-backup').value='done';get('proJobOpen').click();check(get('reportNotes').value.includes('Fixture findings')&&get('serviceCheck-backup').value==='done','Job detail and checklist handoff');
 check(get('reportReference').value==='TEST-JOB'&&get('reportInstallation').value==='Fixture site','Service job handoff');

 document.querySelector('[data-tab=report]').click();get('reportGenerate').click();check(!get('reportCsv').disabled,'CSV available');get('smartRecordEvents').checked=true;window.receiveHealth([{key:'identity',name:'Fixture',status:'ok',value:'Synthetic'},{key:'ext-fixture',name:'Extension: fixture',status:'fault',value:'offline'}],'Synthetic fixture','a'.repeat(64),15);get('smartFind').click();check(get('smartFindings').textContent.includes('Extension: fixture'),'Smart finding includes reported evidence');check(get('incidentConnection').textContent.includes('Connection Doctor'),'Connection doctor rendered');check(get('serviceHome').textContent.includes('Hlásené poruchy'),'Observed home summary');const duplicateXml='<Status><Miniserver><Extension Name="A" Online="1" Serial="50:4f:00:ab:cd:ef"/><Extension Name="B" Online="0" Serial="504F00ABCDEF"/></Miniserver></Status>';check(parseExtensionXml(duplicateXml).every(x=>x.status==='unverified'),'Duplicate XML identities remain unknown');check(get('serviceInsights')&&get('serviceInsightExport'),'Service correlation controls');check(get('fieldCapability').textContent.includes('Identita API'),'Observed capability matrix');get('smartBox').click();get('agentRaw').value=JSON.stringify({schema:1,source:'manual-local-agent-export',device:'a'.repeat(64),observations:[{session:'b'.repeat(32),t:1,state:'start',latency:null},{session:'b'.repeat(32),t:2,state:'response',latency:12}]});get('agentRead').click();check(get('agentResult').textContent.includes('odpovede: 1'),'Agent import UI');get('agentClear').click();check(!get('agentResult').children.length,'Agent import cleared');get('smartFind').click();get('smartSymptom').value='lighting';get('smartSymptom').dispatchEvent(new Event('change'));check(get('incidentGuidance').children.length===3,'Guided lighting workflow');get('smartSymptom').value='all';get('smartSymptom').dispatchEvent(new Event('change'));get('smartReport').click();check(get('reportDocument').textContent.includes('Inteligentné diagnostické nálezy'),'Smart report section');get('smartBox').click();check(get('smartEvents').textContent.includes('Kontrola s hlásenými poruchami'),'Black Box recorded scan');get('smartRecordEvents').checked=false;
 document.querySelector('[data-tab=overview]').click();
 const mockDevice='c'.repeat(64);let scanned=0,logged=0;window.NativeDiagnostic={inspect:(ip,port)=>{scanned++;window.receiveHealth([{key:'identity',name:'Fixture',status:'ok',value:'Synthetic'},{key:'configuration',name:'Export',status:'auth',value:'Protected'}],'Synthetic full scan',mockDevice,11,ip,port);},fetchSmartLog:(ip,port,device)=>{if(device!==mockDevice)throw Error('wrong full scan identity');logged++;window.receiveLog('ok','Synthetic log','2026-12-09T08:00:00Z Modbus TCP timeout',mockDevice);},writeHistory:()=>true,writeWorkspace:()=>true,readSmartEvents:()=>'[]',writeSmartEvents:()=>true,savedLoginCount:()=>0,localStorageCounts:()=>'{}'};get('ip').value='192.168.1.50';get('port').value='80';get('smartFull').click();check(scanned===1&&logged===1&&!get('triage').hidden,'One-tap full scan chains verified log and opens results');check(get('smartFindings').textContent.includes('Modbus TCP'),'Bound log evidence displayed');check(logDevice===mockDevice,'Verified log identity');window.receiveLog('ok','Other installation','Tree device timeout','d'.repeat(64));get('reportHealth').checked=true;get('reportLog').checked=true;get('reportGenerate').click();check(get('reportStatus').textContent.includes('rôznym Miniserverom')&&get('reportJson').disabled,'Mixed report blocked');window.receiveLog('ok','Bound again','2026-12-09T08:00:00Z Modbus TCP timeout',mockDevice);get('v230LogPin').click();logAnalyze('Tree device timeout','Manual log');check(logDevice===''&&get('v230LogDiff').textContent.includes('Porovnanie zablokované'),'Manual log cannot inherit verified identity');get('smartFind').click();check(!get('smartFindings').textContent.includes('Tree · Časový limit'),'Unbound log not merged into smart findings');get('v230LogUnpin').click();clearLog();delete window.NativeDiagnostic;tab('overview');
 get('svc996Open').click();check(!get('communication').hidden,'Debug toolbox navigation');get('svc996Paste').value='AIR timeout\nAIR timeout\nLINK retry';get('svc996Import').click();check(get('svc997Protocols').children.length===15,'Protocol cards');check(get('svc997Summary').textContent.includes('3'),'Debug import summary');get('svc996Protocol').value='AIR';get('svc996Protocol').dispatchEvent(new Event('input'));get('svc997Repeat').click();check(!get('svc997RepeatPanel').hidden&&get('svc997Repeats').textContent.includes('2×'),'Scoped repeated messages');get('svc997Time').click();check(get('svc997Chart').hidden&&get('svc997TimeNote').textContent.includes('nie je dostupný'),'No invented import timestamps');get('svc996Clear').click();check(get('svc996Retained').textContent==='0','Clear debug');tab('overview');
 get('rcOpenSystem').click();check(!get('tasks').hidden,'System Explorer navigation');document.querySelector('[data-rc-group=tasks]').click();check(!get('rcTaskPage').hidden,'Task page');get('rcTaskNext').click();check(get('rcTaskStart').value==='8','Task pagination');get('rcTaskDetail').click();check(get('taskIndex').value==='8','Task detail link');document.querySelector('[data-rc-group=files]').click();check(!get('rcFilePage').hidden,'SD directory controls');get('rcDirectory').value='log/archive';get('rcDirUp').click();check(get('rcDirectory').value==='log','Parent directory');document.querySelector('[data-rc-group=statseries]').click();check(!get('rcStatsPage').hidden&&!get('rcPeriodLabel').hidden,'Historical statistics controls');tab('overview');get('rcOpenReady').click();check(!get('report').hidden,'Field service navigation');get('rcFieldCheck0').click();check(get('rcCheckStatus').textContent.includes('1 / 8'),'Manual checklist');get('rcChecklistReset').click();check(get('rcCheckStatus').textContent.includes('0 / 8'),'Checklist reset');tab('overview');
 tab('tasks');get('rc3Xml').value='<Statistics><S t="2026-12-10 10:00" v="0"/><S t="2026-12-10 10:01" v="4"/></Statistics>';get('rc3Import').click();check(!get('rc3Mapping').hidden,'History XML mapping');get('rc3Time').value='t';get('rc3Value').value='v';get('rc3Mode').value='local';get('rc3Analyze').click();check(!get('rc3Result').hidden&&get('rc3Chart').querySelector('svg'),'History chart');get('rc3HideZero').checked=true;get('rc3HideZero').dispatchEvent(new Event('change'));check(get('rc3RangeLabel').textContent.includes('1 bodov'),'Zero filter');get('rc3Clear').click();check(get('rc3Result').hidden,'History cleared');tab('overview');
 tab('overview');get('hw4Open').click();check(!get('communication').hidden,'Hardware doctor navigation');const hwDevice='e'.repeat(64),hwKey='extension:'+'f'.repeat(64);window.receiveHealth([{key:'identity',name:'Fixture',status:'ok',value:'Synthetic'},{key:'extensions',name:'Extensions',status:'ok',value:'Fixture'},{key:hwKey,name:'Extension: Hardware fixture',status:'fault',value:'Fixture offline'}],'Synthetic hardware',hwDevice,12);check(get('hw4Devices').textContent.includes('Hardware fixture'),'Identified hardware card');get('hw4Devices').querySelector('button').click();check(!get('hw4Detail').hidden&&get('hw4Detail').textContent.includes('Offline 1'),'Hardware observations');get('hw4Manual').value='Air;Touch;online;75;-66';get('hw4ManualApply').click();check(get('hw4ManualRows').textContent.includes('-66 dBm'),'Manual signal separate');get('hw4ManualClear').click();check(!get('hw4ManualRows').children.length,'Clear manual observations');tab('overview');
 tab('overview');get('rc5QuickHardware').click();check(!get('communication').hidden&&get('hw4Panel').dataset.rc5Off==='false'&&get('svc996Panel').dataset.rc5Off==='true','Hardware topic navigation');get('rc5Topics').querySelector('[data-topic=led]').click();get('rc5LedType').value='extension';get('rc5LedType').dispatchEvent(new Event('change'));get('rc5LedPattern').value='red';get('rc5LedPattern').dispatchEvent(new Event('change'));check(get('rc5LedResult').textContent.includes('nekomunikuje'),'LED guide');get('rc5Topics').querySelector('[data-topic=logs]').click();check(get('hw4Panel').dataset.rc5Off==='true','Log topic hides hardware');tab('overview');document.querySelector('#overview .studio-instruments .rc5-help').click();check(get('rc5HelpDialog').open&&get('rc5HelpText').textContent.includes('CPU'),'Contextual help');get('rc5HelpClose').click();check(!get('rc5HelpDialog').open,'Close help');
 tab('energy');rc6Energy('manual');check(!get('energyBalance').closest('.panel').classList.contains('rc6-off'),'Energy manual tab');rc6Energy('live');check(!get('rc6EnergyLivePanel').classList.contains('rc6-off'),'Energy live tab');rc6Energy('audit');tab('sensors');rc6Live('stream');check(!get('liveStart').closest('.live-panel').classList.contains('rc6-off'),'Live tab');rc6Live('single');check(get('liveStart').closest('.live-panel').classList.contains('rc6-off'),'Simple sensor mode');tab('communication');rc5Topic('logs');logAnalyze('2026-12-09 12:00:00;Warning 1045, PRIVATE first\n2026-12-10 12:00:00;Warning 1045, PRIVATE last','Synthetic log');const sample=[...get('logRepeatRows').querySelectorAll('button')].find(x=>x.textContent==='Pôvodné hlásenie');check(sample,'Code excerpt action');sample.click();check(get('rc6SampleDialog').open&&get('rc6SampleRows').textContent.includes('PRIVATE first'),'Explicit code sample');get('rc6SampleClose').click();clearLog();check(!get('rc6SampleRows').children.length,'Code snippets cleared');tab('overview');
 tab('history');rc7History('compare');check(!get('rc7ComparePanel').classList.contains('rc7-historyoff')&&get('historyTrends').classList.contains('rc7-historyoff'),'History compare topic');rc7History('watch');check(!get('bgStart').closest('.smart-result').classList.contains('rc7-historyoff'),'Monitoring topic');rc7History('checks');check(!get('historyTrends').classList.contains('rc7-historyoff'),'History checks topic');tab('overview');
 logAnalyze('2026-12-11 06:00:00;Important 1045, Fixture temperature - Nevrací žádné hodnoty, admins, DS2438 (26) Smart Battery Monitor (Room,12345678-1234-1234-1234567890123456)','Synthetic 1-Wire log');check(get('logFullSummary').textContent.includes('Fixture temperature')&&get('logFullSummary').textContent.includes('1 z 1'),'1-Wire source summary');clearLog();check(!get('logFullSummary').textContent.includes('Fixture temperature'),'Transient source clear');
 tab('tasks');document.querySelector('[data-rc-group=onewire]').click();check(!get('rc9Inventory').hidden,'1-Wire inventory tab');rc9RenderInventory([{status:'raw',document:'<Inputs><Input type="DS2438" name="Fixture temperature"/></Inputs>'}]);check(get('rc9InventoryResult').textContent.includes('Fixture temperature')&&get('rc9InventoryResult').textContent.includes('neoverený'),'Unknown physical count');tab('overview');
 tab('tasks');document.querySelector('[data-rc-group=onewire]').click();rc9RenderInventory([{path:'/data/status',status:'raw',http:200,document:'<Status><Miniserver><Extension Name="1-Wire Extension" Serial="123456789ABC" Online="1"/></Miniserver></Status>'}]);check(get('rc11Coverage').textContent.includes('HTTP 200')&&get('rc9InventoryResult').textContent.includes('1-Wire Extensiony'),'Status inventory evidence');tab('overview');
 logAnalyze('2026-12-11 06:00:00;Important 1045, Fixture temperature - Nevrací žádné hodnoty, admins, DS2438 (26) Smart Battery Monitor (Room,12345678-1234-1234-1234567890123456)','Synthetic periods');const period=get('logFullSummary').querySelector('.rc12-period');check(period&&period.textContent.includes('Fixture temperature'),'Period ranking');const pick=period.querySelector('select');pick.value='prev24';pick.dispatchEvent(new Event('change'));check(!period.textContent.includes('Fixture temperature')&&period.textContent.includes('Bez priradených hlásení'),'Period filter');clearLog();
 tab('tasks');document.querySelector('[data-rc-group=onewire]').click();get('rc13Prepare').click();check(get('rc13Status').textContent.length>0&&get('rc13Read').disabled,'Batch no verified project');get('rc13Help').click();check(get('rc5HelpDialog').open,'Batch help');get('rc5HelpClose').click();tab('overview');
 tab('overview');get('rc16Home').click();check(!get('tasks').hidden&&!get('rc9Inventory').hidden&&!get('rc16GuideTab').hidden,'One-wire home navigation');rc16Mode('compare');check(!get('rc16CompareTab').hidden&&get('rc13Panel').hidden,'Service tab isolation');check(get('rc14Export').disabled,'Missing comparable evidence');rc16Mode('values');check(!get('rc13Panel').hidden&&get('rc16CompareTab').hidden,'Values tab isolation');rc16Mode('inventory');tab('overview');
 tab('overview');get('rc16Home').click();check(get('rc17Steps').children.length===3&&get('rc17Export').disabled,'Guided diagnostic steps');get('rc17Help').click();check(get('rc5HelpDialog').open,'Guided help');get('rc5HelpClose').click();get('rc17Start').click();check(get('rc17Status').textContent.length>0&&get('rc17Stop').disabled,'Guided safe refusal without fresh LAN target');tab('overview');
 tab('overview');get('rc23Home').click();check(!get('service23').hidden&&get('rc23Metrics').children.length===6,'Service center overview');rc23Mode('hardware');check(!get('rc23Hardware').hidden&&get('rc23Summary').hidden&&get('rc23Buses').textContent.includes('1-Wire'),'Bus inventory');rc23Mode('correlation');check(get('rc23Pairs').textContent.length>0,'Correlation coverage');rc23Mode('tv');check(!get('rc23TV').hidden&&get('rc23TVMetrics').children.length===6,'TV dashboard');get('rc23TVExit').click();check(!get('rc23Summary').hidden,'TV exit');rc23Mode('report');check(get('rc23ReportDoc').children.length>0,'Service report');tab('overview');
 tab('overview');get('rc24FinderOpen').click();check(get('rc24Finder').open,'Global tool finder');get('rc24Query').value='DS2438';get('rc24Query').dispatchEvent(new Event('input'));check(get('rc24Results').querySelector('[data-tool=wire]'),'Find sensor tool');get('rc24Results').querySelector('[data-tool=wire]').click();check(!get('tasks').hidden&&!get('rc9Inventory').hidden&&!get('rc24Finder').open,'Finder navigation only');tab('service23');check(get('rc24CoverageRows').children.length===4,'Source coverage cards');tab('overview');
 tab('service23');rc23Mode('summary');check(get('rc23Metrics').querySelectorAll('[data-source]').length===6,'Status provenance cards');check(get('rc23Metrics').querySelector('[data-metric=cpu]').tagName==='BUTTON','Metric navigation');rc23Mode('hardware');get('rc25DeviceSearch').value='fixture';get('rc25DeviceSearch').dispatchEvent(new Event('input'));check(get('rc25DeviceCount').textContent.includes('pozorovaných zariadení'),'Hardware filters');get('rc25DeviceSearch').value='';rc23Mode('summary');check(document.documentElement.scrollWidth<=innerWidth+2,'Service center horizontal overflow');tab('overview');
 tab('service23');rc23Mode('summary');check(get('rc26Rows').children.length===15,'Firmware capability matrix');rc23Mode('report');check(get('rc28HistoryRows').children.length>0,'Scoped history');check(get('rc30GateRows').children.length===9&&get('rc30GateRows').textContent.includes('Vyžaduje test'),'Release gates remain open');tab('overview');
 tab('service23');rc23Mode('summary');check(get('rc40Metrics').children.length===4&&get('rc40Actions').children.length>0,'RC40 stability cards and actions');get('rc40Refresh').click();rc23Mode('correlation');check(get('rc40Correlation').children.length>0,'RC40 scoped correlation');rc23Mode('report');check(get('rc40ReportSummary').textContent.length>0,'RC40 report');rc23Mode('tv');check(get('rc40TVStatus').textContent.length>0,'RC40 TV snapshot');get('rc40TVRefresh').click();tab('overview');
 tab('service23');rc23Mode('hardware');check(get('rc50Coverage').children.length>0,'RC50 evidence coverage');get('rc50Kind').value='inputs';get('rc50Kind').dispatchEvent(new Event('change'));check(get('rc50Rows').children.length>0,'RC50 input view');get('rc50Search').value='nonexistent-fixture';get('rc50Search').dispatchEvent(new Event('input'));check(get('rc50Count').textContent.includes('0 výsledkov'),'RC50 search');get('rc50Search').value='';get('rc50Refresh').click();check(document.documentElement.scrollWidth<=innerWidth+2,'RC50 responsive layout');tab('overview');
 tab('service23');rc23Mode('correlation');check(get('rc60BusRows').children.length>0&&get('rc60Timeline').children.length>0,'RC60 communication and timeline');get('rc60Clock').value='zoned';get('rc60Clock').dispatchEvent(new Event('change'));get('rc60Refresh').click();tab('sd');check(get('rc60SDQuick').textContent.length>0,'RC60 SD source');get('rc60Open').click();check(!get('rc23Correlation').hidden,'RC60 SD shortcut');check(document.documentElement.scrollWidth<=innerWidth+2,'RC60 responsive layout');tab('overview');
 tab('overview');get('rc70Home').click();check(!get('energy').hidden&&get('rc70Metrics').children.length===4,'RC70 energy workspace');get('energyPv').value='4';get('energyLoad').value='2';get('energyGrid').value='-1';get('energyBattery').value='-1';get('energyCheck').click();check(get('rc70Status').textContent.includes('tolerancie')&&!get('rc70Export').disabled,'RC70 manual balance');get('rc70Mode').value='wss';get('rc70Mode').dispatchEvent(new Event('change'));get('rc70Refresh').click();check(get('rc70Quality').children.length>0,'RC70 live quality');get('rc70Mode').value='manual';get('energyReset').click();check(document.documentElement.scrollWidth<=innerWidth+2,'RC70 responsive layout');tab('overview');
 tab('overview');check(get('rc80HomeStatus').textContent.length>0,'RC80 home status');get('rc80Home').click();check(!get('service23').hidden&&get('rc80Panel').querySelectorAll('[data-rc80-tool]').length===14,'RC80 mobile workspace');get('rc80Panel').querySelector('[data-rc80-tool=system]').click();check(!get('tasks').hidden&&document.querySelector('[data-rc-group=system]').getAttribute('aria-pressed')==='true','RC80 system navigation');get('rc80Home').click();get('rc80Refresh').click();check(get('rc80Latency').children.length>0,'RC80 latency');get('rc80IOKind').value='output';get('rc80IOKind').dispatchEvent(new Event('change'));check(get('rc80IORows').children.length>0,'RC80 I/O state');check(document.documentElement.scrollWidth<=innerWidth+2,'RC80 responsive layout');tab('overview');
 tab('overview');get('rc90HomeLive').click();check(!get('sensors').hidden&&get('rc90LiveStatus').textContent.length>0,'RC90 watchboard');get('rc90Gen1').click();check(!get('tasks').hidden&&!get('rc13Panel').hidden,'RC90 Gen1 shortcut');tab('service23');rc23Mode('summary');check(get('rc90Guide').children.length>0,'RC90 guide');rc23Mode('hardware');check(get('rc90Bus').children.length>0,'RC90 Tree Air evidence');get('rc90ManualText').value=JSON.stringify({schema:1,source:'manual-config-observations',devices:[{family:'Air',label:'Fixture',state:'unknown'}]});get('rc90ManualImport').click();check(get('rc90ManualRows').textContent.includes('Fixture'),'RC90 manual observation');get('rc90ManualClear').click();check(get('rc90ExportManual').disabled,'RC90 clear');check(document.documentElement.scrollWidth<=innerWidth+2,'RC90 responsive layout');tab('overview');
 check(window.__smokeErrors.length===0,'Runtime errors: '+window.__smokeErrors.join('; '));
 }catch(e){output='FAIL: '+e.message+' '+String(e.stack||'').replaceAll('<','').slice(0,800);if(document.documentElement.scrollWidth>innerWidth+2)output+='; overflow='+[...document.body.querySelectorAll('*')].filter(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().right>innerWidth+2).slice(-8).map(n=>n.tagName+'#'+n.id+'.'+n.className+'='+Math.round(n.getBoundingClientRect().width)).join(',');}const p=document.createElement('pre');p.id='browserSmoke';p.textContent=output+'; viewport='+innerWidth;document.body.append(p);if(parent!==window)parent.postMessage({browserSmoke:p.textContent},'*');})();
</script>
"""
config_probe=(root/'tests/onewire_config_browser.js').read_text(encoding='utf-8').replace('/*CONFIG_XML_FIXTURE*/',json.dumps((root/'fixtures/onewire-config.synthetic.xml').read_text(encoding='utf-8')))
outage_probe=(root/'tests/outage_browser.js').read_text(encoding='utf-8')
owner_probe=(root/'tests/owner_browser.js').read_text(encoding='utf-8')
signal_probe=(root/'tests/signal_check_browser.js').read_text(encoding='utf-8')
owner_journeys=(root/'tests/owner_journeys_browser.js').read_text(encoding='utf-8')
devices=(root/'tests/device_inventory_browser.js').read_text(encoding='utf-8')
owner_knx=(root/'tests/owner_knx_browser.js').read_text(encoding='utf-8')
probe=probe.replace(" check(window.__smokeErrors.length===0",config_probe+'\n'+outage_probe+'\n'+owner_probe+'\n'+signal_probe+'\n'+owner_journeys+'\n'+owner_knx+'\n'+devices+"\n check(window.__smokeErrors.length===0")
html=html.replace("</body></html>",probe+"</body></html>")
with tempfile.TemporaryDirectory() as tmp:
    path=Path(tmp)/"smoke.html"
    path.write_text(html,encoding="utf-8")
    for width,height in ((320,700),(390,844),(430,932),(768,1024),(1280,720),(1920,1080)):
        # Current Chrome may clamp the outer window on both Windows and Linux.
        # The inherited-origin frame is the actual CSS viewport under test.
        page=Path(tmp)/f'viewport-{width}.html'
        wrapper='<script>addEventListener("message",e=>{if(e.source===document.querySelector("iframe").contentWindow&&typeof e.data?.browserSmoke==="string")document.getElementById("browserSmoke").textContent=e.data.browserSmoke;});</script>'
        wrapper+=f'<iframe style="border:0;width:{width}px;height:{height}px" srcdoc="{html_escape.escape(html,quote=True)}"></iframe><pre id="browserSmoke"></pre>'
        page.write_text(wrapper,encoding='utf-8')
        profile=Path(tmp)/f"profile-{width}"
        args=[browser,"--headless","--no-sandbox","--disable-gpu","--disable-dev-shm-usage","--disable-background-networking","--no-first-run","--no-default-browser-check",f"--user-data-dir={profile}",f"--window-size={width},{height}","--virtual-time-budget=3000","--dump-dom",page.as_uri()]
        result=subprocess.run(args,capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=60)
        match=re.search(r'<pre id="browserSmoke">([^<]+)</pre>',result.stdout)
        if result.returncode or not match or not match.group(1).startswith("PASS;") or not match.group(1).endswith('viewport='+str(width)):
            raise SystemExit(f"Browser smoke {width}: {match.group(1) if match else 'no result'}; exit {result.returncode}\n{result.stderr[-1800:]}")
        print(f"Browser smoke {width}: {match.group(1)}")
