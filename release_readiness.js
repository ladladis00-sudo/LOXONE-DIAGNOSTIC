(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxReadiness=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';function checklist(x){const bool=v=>v===true;return [
{id:'identity',title:'Overená lokálna identita',state:bool(x?.identity)?'observed':'open'},
{id:'firmware',title:'Zistená verzia firmvéru',state:bool(x?.firmware)?'observed':'open'},
{id:'log',title:'Log rovnakej inštalácie',state:bool(x?.log)?'observed':'open'},
{id:'inventory',title:'Dostupný inventár API',state:bool(x?.inventory)?'observed':'open'},
{id:'hardware',title:'Úplný fyzický inventár a overenie na Gen. 1 / Gen. 2',state:'manual'},
{id:'tv',title:'Test reálneho TV ovládača',state:'manual'},
{id:'audit',title:'Nezávislý bezpečnostný audit',state:'manual'},
{id:'build',title:'Potvrdenie konkrétneho CI buildu',state:'external'},
{id:'release',title:'Produkčné podpisovanie a distribúcia',state:'external'}];}
function report(x){return {schema:1,source:'release-readiness-local-observations',checks:checklist(x),notice:'Observed is not certified. Manual/external gates require independent evidence.'};}return {checklist,report};});