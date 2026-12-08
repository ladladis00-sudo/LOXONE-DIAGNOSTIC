/* Evidence-based recommendations, never diagnoses from missing data. */
(function(root){'use strict';
function actions(health,audit,monitor){const out=[];const add=(source,priority,title,detail,tab)=>out.push({source,priority,title,detail,tab});const rows=Array.isArray(health?.checks)?health.checks:[];
 if(!rows.length)add('scan','next','Spustite diagnostiku','Nie sú dostupné overené výsledky aktuálnej lokálnej kontroly.','connection');
 else{
 for(const r of rows.filter(x=>x.status==='fault').slice(0,30))add('scan','fault',String(r.name||'Hlásená porucha'),String(r.value||'')+' · Overte príčinu v Loxone Config. Nevykonávajte reštart bez kontroly.','connection');
 const unknown=rows.filter(x=>!['ok','fault','review'].includes(x.status));if(unknown.length)add('scan','review','Neúplná diagnostika',unknown.length+' kontrol je chránených, nepodporovaných alebo neoverených. Doplňte prístup alebo overte podporu firmvéru.','connection');
 if(rows.some(x=>x.status==='review'))add('scan','review','Prechodné stavy systému','Skontrolujte, či prebieha zmena programu alebo aktualizácia. Opakujte kontrolu po dokončení.','connection');
 }
 if(audit?.findings){for(const x of audit.findings.filter(x=>['warning','review'].includes(x.severity)).slice(0,40))add('audit','review',String(x.title||'Nález auditu'),String(x.detail||'')+' · Overte v úplnom projekte pred zmenou.','audit');}
 else add('audit','next','Načítajte konfiguráciu','Štrukturálny audit pomôže nájsť neprehľadné a potenciálne duplicitné bloky.','overview');
 if(monitor?.highCpu)add('monitor','review','Opakovane zvýšené CPU','Pracovný prah 85 % v troch po sebe idúcich vzorkách. Nie je to limit výrobcu. Overte úlohy a štatistiky.','monitor');
 return out.sort((a,b)=>({fault:0,review:1,next:2})[a.priority]-({fault:0,review:1,next:2})[b.priority]);}
const api={actions};if(typeof module!=='undefined')module.exports=api;else root.LoxTriage=api;})(typeof globalThis!=='undefined'?globalThis:this);