/* Local command index: navigation only, no automatic requests. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxToolFinder=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const entries=[
['service','Servisné centrum','Celá inštalácia','service23','summary','diagnostika stav poruchy prehlad'],
['outage','Vyšetriť výpadok','Tlačidlá, zamrznutie a reštart','triage','outage','incident nereaguju tlacidla vypadok zamrznutie restart napajanie vcera historia'],
['signal','Skúška vstupného signálu','Tri odčítania vstupu a výstupu','tasks','signal','liveview quido tlacidlo tlacidla vstup vystup podrzanie signal snimky'],
['wire','1-Wire Doctor','Inventár čidiel a servis','tasks','wire','1045 ds2438 ds18b20 cidla senzory zbernica teplota vlhkost'],
['logs','Systémové hlásenia','Log a pôvodný text','communication','logs','1045 503 1030 def.log chyby udalosti'],
['hardware','Hardware Doctor','Extensiony a stav zariadení','communication','hardware','knx eib modbus tree air link offline'],
['cpu','Monitor výkonu','CPU, heap, odozva','monitor','','procesor ram zatazenie vykon'],
['sd','SD Card Doctor','SD karta a historické indikácie','sd','','pamat karta zapis opotrebenie'],
['connect','Lokálne pripojenie','Overenie Miniservera','connection','','lan ip heslo prihlasenie siet'],
['debug','Live Debug','Pasívny príjem UDP','communication','debug','7777 pakety protokol'],
['led','LED poradca','Vysvetlenie signalizácie','communication','led','blikaju kontrolky farby'],
['energy','Energia','FVE a bilancia','energy','audit','huawei fronius fotovoltika baterie soc modbus'],
['sensor','Senzory','Jednorazové čítanie','sensors','single','teplota vlhkost hodnoty'],
['live','Live hodnoty','WSS relácia','sensors','stream','websocket zive grafy'],
['history','História kontrol','Predchádzajúce merania','history','checks','black box archiv'],
['compare','Porovnať kontroly','Servisné zmeny','history','compare','pred po oprava'],
['watch','Monitoring dostupnosti','Black Box','history','watch','vypadok dostupnost pozadie'],
['audit','Audit projektu','Konfigurácia vizualizácie','audit','','loxapp3 json chyby duplicity'],
['inventory','Inventár projektu','Miestnosti a objekty','inventory','','bloky miestnosti'],
['projectdiff','Porovnanie projektov','Zmeny konfigurácie','compare','','diff verzia'],
['tasks','System Explorer','PLC, sieť, súbory a štatistiky','tasks','explorer','enumdev enumin sd fslist ulohy'],
['stats','Historické merania','XML štatistiky','tasks','stats','graf historia hodnoty'],
['report','Servisný protokol','PDF, JSON, CSV','report','','export dokument tlac'],
['remote','Vzdialené pripojenie','HTTPS / VPN','remote','','cloud dns'],
['profiles','Profily inštalácií','Uložené pripojenia','profiles','','adresy'],
['tv','TV dashboard','Veľkoplošný stavový prehľad','service23','tv','android tv televizor'],
['triage','Diagnostické odporúčania','Ďalší krok','triage','','smart doctor asistent']
].map(([id,title,detail,tab,topic,keywords])=>({id,title,detail,tab,topic,keywords}));
const normalize=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function find(query){const q=normalize(query).slice(0,160),tokens=q.split(' ').filter(Boolean);if(!tokens.length)return entries.slice(0,8);return entries.map(e=>{const title=normalize(e.title),hay=normalize([e.title,e.detail,e.keywords].join(' '));if(!tokens.every(t=>hay.includes(t)))return null;const rank=(title===q?100:0)+(title.startsWith(q)?30:0)+tokens.reduce((n,t)=>n+(title.includes(t)?5:1),0);return {e,rank};}).filter(Boolean).sort((a,b)=>b.rank-a.rank).map(x=>x.e);}
function coverage(x,now=Date.now()){const valid=t=>Number.isFinite(Date.parse(t))&&Date.parse(t)<=now;return ['scan','log','project','monitor'].map(id=>{const v=x?.[id];if(!v?.available)return {id,state:'missing',timestamp:null};if(!v.same)return {id,state:'unbound',timestamp:null};if(!valid(v.timestamp))return {id,state:'unknown-time',timestamp:null};return {id,state:id==='scan'&&now-Date.parse(v.timestamp)<=300000?'recent':'historical',timestamp:v.timestamp};});}
return {entries,normalize,find,coverage};});
