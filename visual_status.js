/* Presentation only: provenance and missing data remain explicit. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxVisualStatus=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const numeric=x=>Number.isFinite(x)&&x>=0;
function card(id,title,value,unit,source,detail,action,review=false){const known=numeric(value);return {id,title,value:known?Math.round(value*10)/10:null,unit:known?unit:'',source:known?source:'unknown',detail:known?detail:'Údaj neoverený alebo nenačítaný',action,review:known&&review};}
function cards(m){const scan=m?.verified===true,log=scan&&!!m.log,s=scan?'scan':'unknown';return [
card('cpu','CPU',scan?m.cpu:null,'%',s,'Vzorka zaťaženia','monitor',m?.cpu>=85),
card('heap','Heap pomer',scan?m.heapRatio:null,'%',s,'Nie obsadenosť RAM','monitor'),
card('fault','Hlásené poruchy',scan?m.checks?.fault:null,'',s,'Položky poslednej kontroly','hardware',m?.checks?.fault>0),
card('unknown','Neoverené údaje',scan?m.checks?.unknown:null,'',s,'Prístup alebo podpora','connection',m?.checks?.unknown>0),
card('code','Kód 1045',log?m.log.code1045:null,'','log','Historické riadky','wire',m?.log?.code1045>0),
card('comm','Komunikačné indikácie',log?m.log.indicators:null,'','log','Textové indikácie, nie poruchy','logs',m?.log?.indicators>0)];}
const normalize=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function filterDevices(items,query='',state='all',family='all',classify=()=> 'Ostatné'){const q=normalize(query);return (Array.isArray(items)?items:[]).filter(x=>x&&['online','offline','unknown','missing'].includes(x.status)&&(state==='all'||x.status===state)&&(family==='all'||classify(x.name)===family)&&(!q||normalize(x.name+' '+classify(x.name)).includes(q))).slice(0,150);}
return {cards,filterDevices};});