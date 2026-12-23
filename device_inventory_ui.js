(function(){
'use strict';
const $=id=>document.getElementById(id),D=LoxDevices;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const panel=el('section');panel.id='deviceWorkspace';panel.hidden=true;
panel.innerHTML='<div class="device-toolbar"><input id="deviceSearch" type="search" aria-label="Hľadať zariadenie" placeholder="Názov, typ alebo zbernica"><select id="deviceFilter" aria-label="Filtrovať stav"><option value="all">Všetky stavy</option><option value="attention">Na preverenie</option><option value="online">Online</option><option value="offline">Offline</option><option value="unknown">Neoverené</option></select></div><p id="deviceCount" role="status"></p><div id="deviceRows"></div><details class="owner-disclosure"><summary id="devicePlcTitle">PLC zoznam zariadení</summary><p>Zariadenia uvedené v programe Miniservera. Tento zoznam sám nepotvrdzuje ich dostupnosť.</p><div id="devicePlcRows"></div></details><details class="owner-disclosure"><summary>Rozsah načítania a zdroje</summary><div id="deviceSources"></div><p id="deviceScope"></p><button id="deviceWire">1-Wire inventár a projekt Configu</button><button id="deviceEvidence">História dostupnosti a podklady</button></details><p id="deviceAt" class="owner-note"></p><button id="deviceRefresh" class="primary">Zopakovať kontrolu zariadení</button>';
$('communication').prepend(panel);
const quick=el('button',undefined,'owner-device-jump');quick.id='ownerDevices';quick.innerHTML='<span><b>Zariadenia</b><small id="ownerDeviceSummary">Najskôr spustite kontrolu</small></span><span aria-hidden="true">→</span>';$('ownerValues').after(quick);
const labels={online:'Online',offline:'Offline',unknown:'Neoverené',unused:'Nepoužívané',review:'Na preverenie'};
const config=el('details',undefined,'owner-disclosure');config.id='deviceProject';config.innerHTML='<summary id="deviceProjectTitle">Zariadenia z projektu Configu</summary><p>Otvorte uložený XML projekt .Loxone. Zobrazíme nakonfigurované moduly a čidlá; ich dostupnosť určí až aktuálna kontrola.</p><input id="deviceProjectFile" type="file" accept=".Loxone,.xml" hidden><button id="deviceProjectPick">Otvoriť projekt Configu</button><button id="deviceProjectClear" hidden>Vymazať import</button><p id="deviceProjectStatus" role="status"></p><div id="deviceProjectRows"></div>';
$('deviceWorkspace').insertBefore(config,$('deviceAt'));
let project=null,projectEpoch=0,projectPending=null,signature='';
function drawProject(){
 const out=$('deviceProjectRows');out.replaceChildren();$('deviceProjectClear').hidden=!project;
 $('deviceProjectTitle').textContent='Zariadenia z projektu Configu'+(project?' · '+project.items.length+' definícií':'');
 if(!project)return;
 $('deviceProjectStatus').textContent='Extensiony: '+(project.counts.extension||0)+' · Air: '+(project.counts.air||0)+' · 1-Wire: '+(project.counts.wire||0)+' · DMX definície: '+(project.counts.dmx||0)+'. '+project.notice+(project.unrecognized?' Nerozpoznané typy so sériovým poľom: '+project.unrecognized+'.':'');
 for(const r of project.items){const d=el('details',undefined,'device-row'),summary=el('summary'),copy=el('span');copy.append(el('b',r.name),el('small',r.type));summary.append(copy,el('b','V projekte','device-state'));d.append(summary,el('p',(r.parent?'Pripojenie v projekte: '+r.parent+'. ':'')+'Aktuálny stav neoverený.'));out.append(d);}
}
function loadProject(raw){projectPending=null;project=null;try{project=D.project(raw);$('deviceProjectStatus').textContent=project.notice;}catch(e){$('deviceProjectStatus').textContent=e.message;}drawProject();}
$('deviceProjectPick').onclick=()=>{if(projectPending)return;const ticket='devices-'+(++projectEpoch);if(nativeAvailable()&&typeof NativeDiagnostic.pickWireConfig==='function'){projectPending=ticket;NativeDiagnostic.pickWireConfig(ticket);}else $('deviceProjectFile').click();};
$('deviceProjectFile').onchange=async()=>{const file=$('deviceProjectFile').files[0],epoch=++projectEpoch;if(!file)return;try{if(file.size>2*1024*1024)throw Error('Projekt môže mať najviac 2 MiB.');const raw=await file.text();if(epoch===projectEpoch)loadProject(raw);}catch(e){if(epoch===projectEpoch){project=null;drawProject();$('deviceProjectStatus').textContent=e.message;}}finally{if(epoch===projectEpoch)$('deviceProjectFile').value='';}};
$('deviceProjectClear').onclick=()=>{projectEpoch++;projectPending=null;project=null;drawProject();$('deviceProjectStatus').textContent='Import vymazaný.';};
const oldProject=window.receiveWireConfig;window.receiveWireConfig=(ticket,raw)=>{if(String(ticket).startsWith('devices-')){if(ticket!==projectPending)return;projectPending=null;if(typeof raw==='string')loadProject(raw);else $('deviceProjectStatus').textContent='Výber zrušený alebo súbor nečitateľný.';}else oldProject?.(ticket,raw);};

function draw(){
 const m=D.model(lastHealth,window.ownerLocalIdentity?.()),key=JSON.stringify([m,$('deviceSearch').value,$('deviceFilter').value]);
 $('ownerDeviceSummary').textContent=m.verified?m.counts.total+' stavových záznamov · '+m.counts.offline+' offline · PLC zoznam '+m.plc.length:'Najskôr spustite kontrolu';
 if(key===signature)return;signature=key;const rows=D.filter(m.items,$('deviceSearch').value,$('deviceFilter').value),out=$('deviceRows');out.replaceChildren();
 $('deviceCount').textContent=m.verified?rows.length+' / '+m.items.length+' stavových záznamov · '+m.counts.offline+' offline · '+m.counts.unknown+' na preverenie':m.notice;
 if(!rows.length)out.append(el('p',m.verified&&m.items.length?'Žiadna zhoda. Zmeňte filter alebo hľadaný názov.':'Stavové zdroje neposkytli rozpoznané zariadenia. Pozrite PLC zoznam a rozsah načítania.','owner-note'));
 // Group by explicit XML parent/bus. No topology is inferred from names.
 const groups=new Map();for(const r of rows){const group=r.parent||r.bus||'Miniserver · pripojené rozhrania';if(!groups.has(group))groups.set(group,[]);groups.get(group).push(r);}
 for(const [name,list] of groups){out.append(el('h3',name,'device-group'));for(const r of list){const d=el('details',undefined,'device-row');d.dataset.state=r.state;const s=el('summary'),copy=el('span'),state=el('b',labels[r.state],'device-state');copy.append(el('b',r.name),el('small',r.type+(r.version?' · FW '+r.version:'')));s.append(copy,state);d.append(s,el('p',r.detail||'Online stav nebol poskytnutý.'));if(r.parent)d.append(el('p','Pripojenie v XML: '+r.parent));if(r.sources.length)d.append(el('p','Zdroj: '+r.sources.join(' + ')));if(r.conflict)d.append(el('p','Dve odpovede hlásia odlišný stav. Zopakujte kontrolu.'));if(r.ambiguous)d.append(el('p','Opakovaná identita; konkrétne zariadenie nemožno jednoznačne určiť.'));out.append(d);}}
 $('devicePlcTitle').textContent='PLC zoznam · '+m.plc.length+' položiek';const plc=$('devicePlcRows');plc.replaceChildren();for(const r of m.plc){const row=el('div',undefined,'owner-value');row.append(el('span',r.name),el('b',r.ambiguous?'Opakovaná identita':'Stav neposkytnutý'));plc.append(row);}if(!m.plc.length)plc.append(el('p','Zoznam nie je načítaný alebo nemá rozpoznaný formát.'));
 const sources=$('deviceSources');sources.replaceChildren();for(const r of m.sources){const row=el('div',undefined,'owner-value');row.append(el('span',r.path),el('b',({ok:'Načítané',auth:'Prihlásenie',unsupported:'Nepodporované','service-error':'Chyba služby',unverified:'Nerozpoznané','not-read':'Nečítané'})[r.status]||'Neoverené'));sources.append(row);} $('deviceScope').textContent=m.notice;$('deviceAt').textContent=m.at?'Kontrola: '+new Date(m.at).toLocaleString('sk-SK'):'Bez overenej kontroly';
 $('deviceRefresh').disabled=!!window.smartRunState?.()?.active||!!window.rc17ServiceBusy?.();
}
window.openDeviceInventory=()=>{document.body.classList.add('owner-devices');panel.hidden=false;draw();};
quick.onclick=()=>window.ownerOpenTool('hardware');$('deviceWire').onclick=()=>window.ownerOpenTool('wire');$('deviceEvidence').onclick=()=>window.ownerOpenTool('hardware-evidence');
$('deviceSearch').oninput=draw;$('deviceFilter').onchange=draw;
$('deviceRefresh').onclick=()=>{window.ownerNavigate('home');$('ownerCheck').click();};
for(const name of ['receiveHealth','receiveRemote','receiveDiscovery']){const old=window[name];if(typeof old==='function')window[name]=(...args)=>{const result=old(...args);draw();return result;};}
for(const id of ['ip','port','v250Profile'])$(id).addEventListener(id==='v250Profile'?'change':'input',draw);
const oldTab=tab;tab=function(id){document.body.classList.remove('owner-devices');panel.hidden=true;oldTab(id);draw();};
setInterval(draw,3000);draw();
})();
