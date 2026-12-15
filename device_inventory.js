/* Physical observations and PLC enumeration are separate evidence sets. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./hardware_doctor'):root.LoxHardware,typeof module==='object'&&module.exports?require('./onewire_config'):root.LoxWireConfig);if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxDevices=api;})(typeof globalThis!=='undefined'?globalThis:this,function(H,C){
'use strict';
const arr=x=>Array.isArray(x)?x:[],text=(x,n=160)=>typeof x==='string'?x.slice(0,n):'',normalize=x=>text(x,1000).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function model(scan,device,now=Date.now()){
 const verified=H.validScan(scan,device,now),at=verified?scan.timestamp:null;
 if(!verified)return {verified:false,at:null,items:[],plc:[],sources:[],counts:{total:0,online:0,offline:0,unknown:0},notice:'Najskôr skontrolujte vybraný Miniserver.'};
 const checks=arr(scan.checks),items=checks.filter(r=>r?.deviceKind||/^Extension:/.test(r?.name||'')).slice(0,600).map((r,i)=>({
  id:text(r.inventoryId||r.key)||'unidentified-'+i,name:text(r.name).replace(/^Extension:\s*/, '')||'Bez názvu',type:text(r.deviceType)|| (r.interfaceFamily==='knx'?'KNX/EIB':r.deviceKind==='device'?'Zariadenie':'Extension / rozhranie'),
  parent:text(r.parentName),bus:text(r.bus),version:/^0(?:\.0)*$/.test(r.reportedVersion||'')?'':text(r.reportedVersion),
  state:r.identityAmbiguous||r.observationConflict?'unknown':r.knxUsage==='unused'?'unused':r.status==='ok'?'online':r.status==='fault'?'offline':r.status==='review'?'review':'unknown',
  reported:text(r.reportedState),detail:text(r.value,700),sources:arr(r.sources).filter(x=>['/status','/data/status'].includes(x)),ambiguous:r.identityAmbiguous===true,conflict:r.observationConflict===true
 }));
 const enums=checks.filter(r=>r?.key==='device-enumeration'),plc=enums.length===1?arr(enums[0].inventoryRows).slice(0,300).map(r=>({name:text(r.name),id:text(r.id),ambiguous:r.identityAmbiguous===true})):[];
 const source=checks.filter(r=>r?.key==='extensions'),sources=source.length===1?arr(source[0].inventorySources).slice(0,2).map(r=>({path:text(r.path),status:text(r.status),count:Number.isSafeInteger(r.count)&&r.count>=0?r.count:0})):[];
 sources.push({path:'/dev/sps/enumdev',status:enums.length===1?enums[0].status:'not-read',count:plc.length});
 const counts={total:items.length,online:items.filter(x=>x.state==='online').length,offline:items.filter(x=>x.state==='offline').length,unknown:items.filter(x=>!['online','offline','unused'].includes(x.state)).length};
 return {verified,at,items,plc,sources,counts,notice:'Rozpoznaný rozsah API. Air, Tree a 1-Wire môžu chýbať; neprítomná položka nie je potvrdená porucha.'};
}
function filter(items,query='',state='all'){const words=normalize(query).trim().split(/\s+/).filter(Boolean);return arr(items).filter(r=>(state==='all'||state==='attention'&&['offline','review','unknown'].includes(r.state)||r.state===state)&&words.every(w=>normalize([r.name,r.type,r.parent,r.bus].join(' ')).includes(w)));}
function parseStatus(raw,Parser=globalThis.DOMParser){
 if(typeof raw!=='string'||raw.length>1024*1024||new TextEncoder().encode(raw).length>1024*1024||/<!\s*(?:DOCTYPE|ENTITY)/i.test(raw))throw Error('Nepovolený alebo príliš veľký XML vstup.');
 const doc=new Parser().parseFromString(raw.replace(/^\uFEFF/,''),'application/xml'),root=doc.documentElement;
 if(doc.doctype||doc.getElementsByTagName('parsererror').length||root?.localName.toLowerCase()!=='status')throw Error('Očakáva sa dokumentovaný koreň Status.');
 const all=[...doc.getElementsByTagName('*')],servers=all.filter(n=>n.localName.toLowerCase()==='miniserver');
 if(all.length>15000||servers.length!==1||servers[0].parentElement!==root)throw Error('Očakáva sa jeden Miniserver.');
 const attr=(n,k)=>[...n.attributes].find(a=>a.name.toLowerCase()===k)?.value.slice(0,160)||'',canonical=s=>s.trim().replace(/[:.\- ]/g,'').toUpperCase(),rows=[],ids=new Map();
 function walk(n,depth,parent='',bus='',blocked=false){
  if(depth>32||n.namespaceURI||n.attributes.length>100)throw Error('Nepodporovaná zložitosť XML.');
  const tag=n.localName.toLowerCase();blocked=blocked||['input','output','inputs','outputs','control','controls'].includes(tag);
  if(['link','air','tree','onewire','1wire'].includes(tag))bus=n.localName;
  if(depth>2&&!blocked&&(tag==='extension'||attr(n,'serial')&&(attr(n,'online')||['device','airdevice','treedevice','onewiredevice'].includes(tag)))){
   if(rows.length>=300)throw Error('Príliš veľa zariadení.');
   const name=attr(n,'name')||'Bez názvu',online=attr(n,'online').trim().toLowerCase(),state=['true','1'].includes(online)?'ok':['false','0'].includes(online)?'fault':'unverified',row={name:'Extension: '+name,status:state,deviceKind:tag==='extension'?'extension':'device',deviceType:attr(n,'type'),parentName:parent,bus,reportedVersion:attr(n,'version'),reportedState:{ok:'online',fault:'offline',unverified:'unknown'}[state],value:{ok:'Podľa XML online',fault:'Podľa XML offline',unverified:'Stav neposkytnutý'}[state]};
   const serial=canonical(attr(n,'serial'));if(serial){if(!ids.has(serial))ids.set(serial,[]);ids.get(serial).push(row);}rows.push(row);parent=name;
  }
  for(const c of n.children)walk(c,depth+1,parent,bus,blocked);
 }
 walk(servers[0],2);for(const n of all)if(n.namespaceURI)throw Error('XML menné priestory nie sú podporované.');
 for(const group of ids.values())if(group.length>1)for(const r of group){r.identityAmbiguous=true;r.status='unverified';r.value='Duplicitná identita v XML; stav konkrétneho zariadenia neoverený.';}
 return H.contextualize(rows);
}
// Types/fields observed in local ControlList schemas 156, 248 and 250.
// Air IP, serials, UUIDs, addresses and credential fields are never retained.
function project(raw,Parser=globalThis.DOMParser){
 const wire=C.parse(raw,Parser),doc=new Parser().parseFromString(raw,'application/xml'),types={LoxLIVE:['Miniserver','miniserver'],EIBline:['KNX/EIB','interface'],Comm1wire:['1-Wire Extension','extension'],LoxMORE:['Extension','extension'],CommDMX:['DMX Extension','extension'],LoxAIR:['Air Base Extension','extension'],LoxAIRDevice:['Air zariadenie','air'],Lox1wireDevice:['1-Wire čidlo','wire'],LoxDMXdevice:['DMX definícia','dmx']},items=[];let unrecognized=0;
 function walk(n,parent='',server=0){
  if(n.tagName==='C'){
   const type=n.getAttribute('Type'),spec=types[type];
   if(type==='LoxLIVE')server++;
   if(spec&&server){const name=(n.getAttribute('Title')||spec[0]).slice(0,160);if(items.length>=1000)throw Error('Priveľa zariadení v projekte.');items.push({name,type:spec[0],kind:spec[1],parent,state:'configured'});parent=name;}
   else if(server&&n.hasAttribute('Serial'))unrecognized++;
  }
  for(const child of n.children)walk(child,parent,server);
 }
 walk(doc.documentElement);const counts={};for(const r of items)counts[r.kind]=(counts[r.kind]||0)+1;
 return {items,counts,serverCount:wire.serverCount,unrecognized,notice:'Uložený projekt · online stav neoverený. Údaje sú iba v tejto relácii. Projekt sa automaticky nepriraďuje k vybranému Miniserveru.'};
}
return {model,filter,parseStatus,project};
});
