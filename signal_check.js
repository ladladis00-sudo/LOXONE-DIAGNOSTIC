/* Three explicit I/O observations inspired by Config monitoring. No device control. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxSignalCheck=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const arr=x=>Array.isArray(x)?x:[],id=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{16}$/i.test(x);
const statuses=['ok','raw','auth','unsupported','service-error','unverified'];
function number(value){if(typeof value!=='string'||value.length>100||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(value.trim()))return null;const n=Number(value);return Number.isFinite(n)?n:null;}
function channels(data){
 const status=statuses.includes(data?.status)?data.status:'unverified',seen=new Set(),duplicates=new Set(),rows=[];
 if(status==='ok')for(const r of arr(data?.rows).slice(0,1000)){
  if(!uuid(r?.key)||typeof r.name!=='string'||!r.name.trim())continue;const key=r.key.toLowerCase();if(seen.has(key)){duplicates.add(key);continue;}seen.add(key);
  rows.push({key,name:r.name.slice(0,160),value:number(r.value)});
 }
 return {status,rows:rows.filter(r=>!duplicates.has(r.key)),ambiguous:duplicates.size+(Number.isInteger(data?.duplicates)&&data.duplicates>=0&&data.duplicates<=1000?data.duplicates:0)};
}
function snapshot(data,scope,now=Date.now()){
 if(!id(scope?.device)||typeof scope.target!=='string'||!scope.target||data?.device!==scope.device||data?.target!==scope.target||!Number.isSafeInteger(data.at)||data.at<0||data.at>now)throw Error('Zdroj alebo čas snímky sa nepodarilo overiť.');
 return {device:scope.device,target:scope.target,at:data.at,input:channels(data.input),output:channels(data.output)};
}
function comparable(a,b){return !!a&&!!b&&a.device===b.device&&a.target===b.target&&b.at>a.at&&b.at-a.at<=300000;}
function difference(a,b,kind){
 if(!comparable(a,b)||a[kind]?.status!=='ok'||b[kind]?.status!=='ok')return {comparable:false,changed:0,unchanged:0,unknown:0,definitions:0};
 const before=new Map(a[kind].rows.map(r=>[r.key,r])),after=new Map(b[kind].rows.map(r=>[r.key,r]));const result={comparable:true,changed:0,unchanged:0,unknown:0,definitions:0};
 for(const key of new Set([...before.keys(),...after.keys()])){const x=before.get(key),y=after.get(key);if(!x||!y||x.name!==y.name){result.definitions++;continue;}if(x.value===null||y.value===null){result.unknown++;continue;}if(x.value!==y.value)result.changed++;else result.unchanged++;}
 return result;
}
const titles={incomplete:'Dokončite tri odčítania',selection:'Vyberte vstup, ktorý poznáte',unverified:'Zmenu vybraného vstupu nemožno overiť',expired:'Snímky už nie sú porovnateľné',returned:'Vstup zmenil hodnotu a vrátil sa',changed:'Vo vzorkách je zmena vstupu',unchanged:'Snímky zachytili rovnakú hodnotu vstupu'};
function model(x={},now=Date.now()){
 const samples=[x.before,x.held,x.released],base=x.before,available=samples.filter(Boolean),selected=uuid(x.input)?x.input.toLowerCase():null,output=uuid(x.output)?x.output.toLowerCase():null;
 const get=(s,kind,key)=>s?.[kind]?.status==='ok'?s[kind].rows.find(r=>r.key===key)||null:null;
 const inputs=samples.map(s=>get(s,'input',selected)),outputs=samples.map(s=>get(s,'output',output));
 let state='incomplete';
 if(base&&available.some(s=>s.at>now||s.device!==base.device||s.target!==base.target)||available.length>1&&!comparable(base,available.at(-1))||base&&!x.released&&now-base.at>300000)state='expired';
 else if(!selected||x.confirmed!==true)state='selection';
 else if(samples.every(Boolean)){
  if(!comparable(x.before,x.held)||!comparable(x.held,x.released))state='expired';
  else if(inputs.some(r=>!r||r.value===null)||inputs.some(r=>r?.name!==inputs[0]?.name))state='unverified';
  else{const [a,b,c]=inputs.map(r=>r.value);state=a===b&&b===c?'unchanged':a===c&&a!==b?'returned':'changed';}
 }
 const notes=['Samostatné odčítania nemusia zachytiť krátky impulz. Nejde o súvislý LiveView ani meranie reakčného času.','Čas snímky označuje prijatie odpovede v telefóne, nie overený okamih fyzického merania.','Zmena v API sama nepotvrdzuje vykonanie programu, fyzického relé alebo svetla. Vstup a výstup sú čítané postupne.'];
 if(state==='unchanged')notes.unshift('Rovnaké hodnoty nie sú dôkaz nefunkčného tlačidla. Skontrolujte vybraný vstup a podľa možností podržte tlačidlo pri čítaní.');
 if(state==='unverified')notes.unshift('Chýba hodnota, jednoznačná identita alebo zhodná definícia vybraného vstupu. Príčina tým nie je určená.');
 const outputComplete=state!=='expired'&&!!output&&outputs.every(r=>r&&r.value!==null)&&outputs.every(r=>r.name===outputs[0].name)&&samples.every(Boolean)&&comparable(x.before,x.held)&&comparable(x.held,x.released)&&comparable(x.before,x.released);
 return {state,title:titles[state],confirmed:x.confirmed===true,inputSelected:!!selected,outputSelected:!!output,
  phases:samples.map((s,i)=>({phase:['before','held','released'][i],at:s?new Date(s.at).toISOString():null,input:inputs[i]?.value??null,output:outputs[i]?.value??null})),
  coverage:available.map(s=>({at:new Date(s.at).toISOString(),input:{status:s.input.status,channels:s.input.rows.length,readable:s.input.rows.filter(r=>r.value!==null).length,ambiguous:s.input.ambiguous},output:{status:s.output.status,channels:s.output.rows.length,readable:s.output.rows.filter(r=>r.value!==null).length,ambiguous:s.output.ambiguous}})),
  comparisons:{held:{input:difference(x.before,x.held,'input'),output:difference(x.before,x.held,'output')},released:{input:difference(x.before,x.released,'input'),output:difference(x.before,x.released,'output')}},
  outputChanged:outputComplete?new Set(outputs.map(r=>r.value)).size>1:null,notes,conclusion:'Príčina prípadnej poruchy ani správne fyzické zapojenie nie sú týmto potvrdené.'};
}
function report(m){return {schema:1,source:'signal-snapshot-check',clock:'phone-utc-receipt',state:m.state,inputMappingReportedByUser:m.confirmed,outputSelected:m.outputSelected,phases:m.phases.map(p=>({phase:p.phase,at:p.at})),coverage:m.coverage,comparisons:m.comparisons,outputObservedChanged:m.outputChanged,conclusion:m.conclusion,notice:'Bez názvov, adries, UUID a hodnôt I/O. Historické odčítania, nie súvislý záznam ani potvrdenie funkčného tlačidla.'};}
return {number,channels,snapshot,comparable,difference,model,report};
});
