/* Manual local agent import, never blended with native verified history. */
(function(root){'use strict';
const kinds=new Set(['start','stop','response','auth','unverified','identity-mismatch']);
function parse(raw,now=Date.now()){if(typeof raw!=='string'||raw.length>1500000)throw Error('Import je príliš veľký.');const p=JSON.parse(raw);
 if(p?.schema!==1||p.source!=='manual-local-agent-export'||!(/^[a-f0-9]{64}$/).test(p.device||'')||!Array.isArray(p.observations)||p.observations.length>5000)throw Error('Neplatný formát exportu agenta.');
 const rows=[];for(const x of p.observations){if(!x||!(/^[a-f0-9]{32}$/).test(x.session||'')||!Number.isSafeInteger(x.t)||x.t<0||x.t>now+60000||!kinds.has(x.state)||!(x.latency===null||Number.isSafeInteger(x.latency)&&x.latency>=0&&x.latency<=60000)||x.state!=='response'&&x.latency!==null)throw Error('Neplatné pozorovanie.');rows.push({session:x.session,t:x.t,state:x.state,latency:x.latency});}
 return {device:p.device,rows,source:'manual-unverified'};}
function summarize(data){const sessions=new Map(),counts={response:0,auth:0,unverified:0,'identity-mismatch':0},latencies=[];
 for(const x of data?.rows||[]){if(!sessions.has(x.session))sessions.set(x.session,[]);sessions.get(x.session).push(x);if(Object.hasOwn(counts,x.state))counts[x.state]++;if(x.state==='response'&&Number.isFinite(x.latency))latencies.push(x.latency);}
 const episodes=[];for(const rows of sessions.values()){rows.sort((a,b)=>a.t-b.t);let active=null,started=false,last=null;for(const x of rows){if(x.state==='start'||x.state==='stop'||x.state==='identity-mismatch'){if(active)active.state='unknown';active=null;started=x.state==='start';last=null;continue;}if(!started)continue;
 // Gaps cannot be interpreted as measured outages. A 60-minute interval is allowed by the agent.
 if(last!==null&&(x.t<=last||x.t-last>3660000)){if(active)active.state='unknown';active=null;started=false;continue;}
 if(x.state==='unverified'||x.state==='auth'){if(!active){active={first:x.t,last:x.t,count:0,auth:0,state:'unverified',responseAt:null};episodes.push(active);}active.last=x.t;active.count++;if(x.state==='auth')active.auth++;}
 else if(x.state==='response'&&active){active.responseAt=x.t;active.state='response-observed';active=null;}last=x.t;}}
 return {counts,sessions:sessions.size,latency:latencies.length?{min:Math.min(...latencies),max:Math.max(...latencies),mean:latencies.reduce((s,x)=>s+x/latencies.length,0),n:latencies.length}:null,episodes:episodes.sort((a,b)=>b.last-a.last).slice(0,100),notice:'Ručný neoverený import. Počty odpovedí nevyjadrujú percentuálnu dostupnosť.'};}
const api={parse,summarize};if(typeof module!=='undefined')module.exports=api;else root.LoxAgent=api;})(typeof globalThis!=='undefined'?globalThis:this);
