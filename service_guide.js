(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxGuide=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const led={
 miniserver:[
 ['green-off','Ľavá bliká zeleno, pravá nesvieti','Miniserver beží.','Ak sa nedá pripojiť, overte sieť, IP adresu a oprávnenia.'],
 ['green-status','Ľavá bliká zeleno, pravá svieti zeleno/oranžovo/červeno','Aktívne hlásenie System Status.','Otvorte Stav systému v oficiálnej aplikácii alebo Configu.'],
 ['boot-sd','Ľavá bliká červeno/oranžovo, pravá bliká zeleno','Miniserver nevie načítať SD kartu.','Overte stav SD podľa dokumentácie výrobcu. Pred servisom zabezpečte zálohu; neformátujte kartu naslepo.'],
 ['both-off','Obe LED nesvietia','Možný problém s napájaním.','Nechajte kvalifikovanú osobu overiť napájanie.']]
 ,extension:[
 ['green','Zelená bliká','Extension komunikuje s Miniserverom.','Ak funkcia nepracuje, overte konfiguráciu a vstupy/výstupy.'],
 ['orange','Oranžová bliká','Komunikácia funguje, Extension nie je priradený do programu.','Overte priradenie v Configu.'],
 ['red','Červená bliká','Extension nekomunikuje s Miniserverom.','Overte Link a napájanie; elektrické práce zverte odborníkovi.'],
 ['identify','Rýchlo bliká červeno/zeleno','Identifikácia zariadenia z Configu.','Nie je to samo osebe porucha.'],
 ['update','Bliká oranžovo/červeno','Prenos aktualizácie.','Neprerušujte napájanie počas aktualizácie.'],
 ['off','Nesvieti','Treba preveriť napájanie.','Nechajte kvalifikovanú osobu skontrolovať napájanie.']]
 ,tree:[
 ['green','Zelená bliká po pripojení/reštarte','Tree zariadenie je po priradení alebo reštarte online.','Pri ďalšej poruche skontrolujte stav v Configu.'],
 ['orange','Oranžová bliká','Tree komunikácia funguje, zariadenie nie je priradené.','Overte priradenie zariadenia v Configu.'],
 ['red','Červená bliká','Zariadenie sa nevie pripojiť cez Tree.','Overte Tree Extension a kabeláž prostredníctvom kvalifikovanej osoby.'],
 ['identify','Rýchlo bliká červeno/zeleno','Identifikácia zariadenia.','Nie je to samo osebe porucha.']]
};
function observation(device,key){return (led[device]||[]).find(x=>x[0]===key)||null;}
function logExplanation(x){const hints={1045:'V publikovaných logoch starších firmvérov: zdroj neposkytuje hodnoty (napr. Modbus alebo virtuálny HTTP vstup).',503:'V publikovanom logu staršieho firmvéru: reštart systému.',1030:'V publikovaných logoch starších firmvérov: nedostupnosť internetu.'};if(Number.isSafeInteger(x.code)&&hints[x.code])return {title:'Systémové hlásenie · '+x.code,text:hints[x.code]+' Ide o komunitný príklad, nie potvrdený význam pre váš firmvér. Počet opakovaní nie je počet unikátnych porúch.',next:'Otvorte Pôvodné hlásenie a overte presný text, zdroj a typ objektu. Pri chýbajúcich hodnotách skontrolujte dostupnosť zdroja, časový limit a interval čítania.'};if(x.type==='system'||Number.isSafeInteger(x.code))return {title:'Systémové hlásenie'+(Number.isSafeInteger(x.code)?' · '+x.code:''),text:'Kód je identifikátor v historickom logu. Bez overeného katalógu pre konkrétny firmvér nepoznáme jeho presný význam. Počet opakovaní nie je počet unikátnych porúch.',next:'V oficiálnej aplikácii alebo Configu otvorte Stav systému a porovnajte aktívne hlásenia. Ak treba, poskytnite anonymizovaný výrez pôvodného logu.'};return {title:x.label||'Historická udalosť',text:'Záznam označuje historickú udalosť. Spustenie alebo zmena programu sama osebe nemusí byť porucha.',next:'Porovnajte čas so známou údržbou, zmenami programu alebo výpadkami.'};}
return {led,observation,logExplanation};
});