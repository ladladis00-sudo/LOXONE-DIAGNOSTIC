/* Bounded resource sampling: missing values remain missing. */
(function(root){
'use strict';
const dash=typeof module!=='undefined'?require('./dashboard.js'):root.LoxDashboard;
function normalize(s){if(!s||!Number.isFinite(s.timestamp))return null;const cpu=s.cpu?.status==='ok'?dash.percent(s.cpu.value):null;const heap=s.heap?.status==='ok'?dash.heap(s.heap.value):null;return {timestamp:s.timestamp,cpu,heap:heap?heap.ratio:null,latency:Number.isFinite(s.latency)&&s.latency>=0?s.latency:null};}
function stats(values){const a=values.filter(Number.isFinite);if(!a.length)return null;return {n:a.length,min:Math.min(...a),max:Math.max(...a),avg:a.reduce((x,y)=>x+y,0)/a.length,last:a[a.length-1]};}
function summarize(samples){const a=Array.isArray(samples)?samples.slice(0,12):[];let streak=0,maxStreak=0;for(const s of a){streak=Number.isFinite(s.cpu)&&s.cpu>=85?streak+1:0;maxStreak=Math.max(streak,maxStreak);}return {count:a.length,cpu:stats(a.map(x=>x.cpu)),heap:stats(a.map(x=>x.heap)),latency:stats(a.map(x=>x.latency)),highCpu:maxStreak>=3,note:'Pracovný prah 85 % počas troch po sebe idúcich vzoriek je orientačný podnet na kontrolu, nie limit výrobcu ani potvrdená porucha.'};}
function segments(samples,key,min=0,max=100){const out=[];let seg=[];const a=samples.slice(0,12);const t0=a[0]?.timestamp,t1=a[a.length-1]?.timestamp;for(let i=0;i<a.length;i++){const v=a[i][key];if(!Number.isFinite(v)){if(seg.length)out.push(seg);seg=[];continue;}const x=t1>t0?8+284*(a[i].timestamp-t0)/(t1-t0):8+284*i/Math.max(1,a.length-1),y=8+84*(1-Math.min(1,Math.max(0,(v-min)/(max-min||1))));seg.push([x,y]);}if(seg.length)out.push(seg);return out;}
const api={normalize,stats,summarize,segments};if(typeof module!=='undefined')module.exports=api;else root.LoxMonitor=api;
})(typeof globalThis!=='undefined'?globalThis:this);
