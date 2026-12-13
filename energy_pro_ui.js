
(function(){
const $=id=>document.getElementById(id),E=LoxEnergyPro;
let rows=[],sessionKey='',lastSignature='',lastCapture=0,display=null;
const names={pv:'FVE',load:'Domácnosť',grid:'Sieť',battery:'Batéria',soc:'SOC',dailyPv:'Výroba dnes',dailyLoad:'Spotreba dnes'};
const state={fresh:'Čerstvá',stale:'Staršia',missing:'Bez hodnoty',unmapped:'Nepriradená'};
function n(tag,t,c){const x=document.createElement(tag);if(t!==undefined)x.textContent=String(t);if(c)x.className=c;return x;}
function fmt(x,unit=''){return x==null?'—':Number(x.toFixed(3))+' '+unit;}
function line(a,b){const x=n('div',undefined,'rc50-line');x.append(n('span',a),n('b',b));return x;}
function capture(){
 const now=Date.now(),ev=window.smartEnergyEvidence?.(),active=!!ev?.device&&liveRunning&&livePhase==='streaming'&&!!liveEnergyMapping&&$('liveEnergyConfirm').checked;
 if(!active){rows=[];sessionKey='';lastSignature='';lastCapture=0;return {active:false,result:null,quality:[],trend:E.series([],now),archive:null,bus:null};}
 const mapping=liveEnergyMapping,signature=JSON.stringify([ev.device,mapping]);
 if(signature!==sessionKey){rows=[];sessionKey=signature;lastSignature='';lastCapture=0;}
 const snap=LoxLiveEnergy.snapshot(mapping,liveValues,liveInventory,now,true),result=E.snapshot(snap.values,{source:'wss',comparable:snap.complete}),quality=E.quality(mapping,liveValues,now);
 const frame=JSON.stringify(['pv','load','grid','battery'].map(k=>[liveValues.get(mapping[k]?.uuid)?.receivedAt,snap.values[k]]));
 if(result.complete&&frame!==lastSignature&&now-lastCapture>=5000){rows.push({t:now,result});rows=rows.slice(-180);lastSignature=frame;lastCapture=now;}
 return {active:true,result,quality,trend:E.series(rows,now),device:ev.device,mapping,bus:E.modbus(logReport,logDevice===ev.device)};
}
function readArchive(m){if(!m.active||!nativeAvailable()||typeof NativeDiagnostic.readEnergyArchive!=='function')return null;try{return E.archive(JSON.parse(NativeDiagnostic.readEnergyArchive()),m.device,m.mapping,Date.now());}catch{return null;}}
function chart(root,points){root.replaceChildren();if(!points.length){root.append(n('p','Bez porovnateľných živých vzoriek.'));return;}const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 320 115');svg.setAttribute('role','img');svg.setAttribute('aria-label','Rozdiel AC bilancie v prijatých vzorkách');const max=Math.max(.15,...points.map(x=>Math.abs(x.delta))),first=points[0].t,last=points.at(-1).t;const path=(d,c)=>{const a=document.createElementNS(ns,'path');a.setAttribute('d',d);a.setAttribute('class',c);svg.append(a);};path('M12 57 H308','rc70-zero');let segment='',prev=null;for(const p of points){const x=12+296*(p.t-first)/Math.max(1,last-first),y=57-45*p.delta/max;if(prev!==null&&p.t-prev>30000){if(segment)path(segment,'rc70-trend');segment='';}segment+=(segment?' L':'M')+x+' '+y;prev=p.t;}if(segment)path(segment,'rc70-trend');root.append(svg,n('small','Rozsah ±'+fmt(max,'kW')+' · medzery sa neprepájajú.'));}
function draw(force=false){if($('energy').hidden)return;const m=capture(),manual=energyReport?E.snapshot({...energyReport.power,soc:energyReport.soc},{source:'manual',comparable:energyReport.complete}):null,mode=$('rc70Mode').value,r=mode==='manual'?manual:m.result;display=r;
 const metrics=$('rc70Metrics');metrics.replaceChildren();for(const [a,b] of [['Rozdiel bilancie',fmt(r?.delta,'kW')],['Tolerancia',fmt(r?.tolerance,'kW')],['Odber / dodávka',fmt(r?.gridImport,'kW')+' / '+fmt(r?.gridExport,'kW')],['Nabíjanie / vybíjanie',fmt(r?.batteryCharge,'kW')+' / '+fmt(r?.batteryDischarge,'kW')]]){const x=n('div',undefined,'rc40-metric');x.append(n('small',a),n('strong',b));metrics.append(x);}
 $('rc70Status').textContent=!r?'Bez výsledku zo zvoleného zdroja.':r.state==='review'?'Nesúlad na preverenie':r.state==='within-tolerance'?'V rámci pracovnej tolerancie':'Neúplné alebo neporovnateľné údaje';
 const hints=$('rc70Hints');hints.replaceChildren();if(r?.hypotheses.length)for(const h of r.hypotheses)hints.append(n('p',names[h.role]+': '+(h.kind==='sign'?'možné opačné znamienko':'možná jednotka × '+h.scale)+' · hypotetický zvyšok '+fmt(h.residual,'kW')));else hints.append(n('p','Bez jednoznačného matematického kandidáta. Overte zdroje, jednotky a AC hranicu.'));hints.append(n('small','Hypotéza nie je potvrdená chyba. Nastavenia sa nemenia.'));
 const q=$('rc70Quality');q.replaceChildren();for(const x of m.quality)q.append(line(names[x.role],state[x.state]+(x.age==null?'':' · '+x.age+' s')));if(!m.active)q.append(n('p','Vyžaduje overenú živú WSS reláciu a potvrdené mapovanie.'));
 const trend=$('rc70Trend');chart(trend,m.trend.points);$('rc70TrendInfo').textContent=m.trend.count+' vzoriek · '+m.trend.review+' mimo tolerancie · max. séria '+m.trend.maxStreak;
 const bus=$('rc70Bus');bus.replaceChildren();if(m.bus)for(const x of m.bus)bus.append(line(x.protocol,x.records+' historických indikácií'));else bus.append(n('p','Bez logu rovnakej overenej WSS inštalácie.'));bus.append(n('small','Záznamy nepreukazujú, že konkrétny merač alebo menič zlyhal.'));
 if(force){const ar=readArchive(m),a=$('rc70Archive');a.replaceChildren();if(ar){a.append(n('p',ar.coverage+' / 7 dní s odpočtom · '+ar.paired+' časovo blízkych párov'));for(const d of ar.days)a.append(line(d.day,fmt(d.pv,'kWh')+' / '+fmt(d.load,'kWh')+(d.paired?' · pár':'')));a.append(n('small',ar.notice));}else a.append(n('p','Archív vyžaduje aktívne mapovanie a lokálne uložené odpočty.'));}
 if(!m.active)$('rc70Archive').replaceChildren(n('p','Bez aktívneho mapovania.'));$('rc70Export').disabled=!r;
}
$('rc70Mode').onchange=()=>draw(true);$('rc70Refresh').onclick=()=>draw(true);$('rc70Clear').onclick=()=>{rows=[];lastSignature='';lastCapture=Date.now();draw(true);};$('rc70Home').onclick=()=>{tab('energy');$('rc70Panel').scrollIntoView({block:'start'});};
$('rc70Export').onclick=()=>{draw();if(!display)return;const data={schema:1,source:'energy-doctor-rc70',snapshot:display,trend:$('rc70Mode').value==='wss'?E.series(rows,Date.now()):null,notice:'Bez identifikátorov, mien alebo surových údajov. Výkony a časy môžu byť citlivé.'};if(!confirm('Exportovať energetické hodnoty a časy bez identifikátorov?'))return;const raw=JSON.stringify(data,null,2);if(nativeAvailable())NativeDiagnostic.saveReport(raw);else{const a=n('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='lox-energy-rc70.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}};
const oldTab=tab;tab=function(id){oldTab(id);if(id==='energy')draw(true);};for(const id of ['energyCheck','energyReset','liveEnergyApply','liveEnergyStop','proEnergySave'])$(id).addEventListener('click',()=>draw(true));for(const id of Object.values(energyFields))$(id).addEventListener('input',()=>draw());$('liveEnergyConfirm').addEventListener('change',()=>draw(true));
const oldRender=renderLiveEnergy;renderLiveEnergy=function(...a){oldRender(...a);if(!$('energy').hidden)draw();else if(!liveRunning||!liveEnergyMapping||!$('liveEnergyConfirm').checked){rows=[];sessionKey='';lastSignature='';lastCapture=0;}};
})();
