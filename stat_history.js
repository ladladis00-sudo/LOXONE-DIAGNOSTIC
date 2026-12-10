(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoxStatHistory=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const LIMIT=10000,MAX=128*1024;
function number(raw,decimal='dot'){if(typeof raw!=='string')return null;let s=raw.trim();if(decimal==='comma')s=s.replace(',','.');if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s))return null;const n=Number(s);return Number.isFinite(n)&&Math.abs(n)<=1e100?n:null;}
function stamp(raw,mode){if(typeof raw!=='string')return null;const s=raw.trim();let t;
 if(mode==='unix'||mode==='loxlocal'){if(!/^\d{1,12}$/.test(s))return null;const sec=Number(s);t=sec*1000+(mode==='loxlocal'?Date.UTC(2009,0,1):0);}
 else if(mode==='local'||mode==='utc'){const m=/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(Z)?$/.exec(s);if(!m||(mode==='local'&&m[7])||(mode==='utc'&&!m[7]))return null;const a=m.slice(1,7).map(x=>Number(x||0));t=Date.UTC(a[0],a[1]-1,a[2],a[3],a[4],a[5]);const d=new Date(t);if(d.getUTCFullYear()!==a[0]||d.getUTCMonth()!==a[1]-1||d.getUTCDate()!==a[2]||d.getUTCHours()!==a[3]||d.getUTCMinutes()!==a[4]||d.getUTCSeconds()!==a[5])return null;}
 else return null;
 return Number.isSafeInteger(t)&&t>=Date.UTC(2009,0,1)&&t<Date.UTC(2101,0,1)?t:null;
}
function normalize(rows,timeKey,valueKey,mode,decimal){
 if(!Array.isArray(rows)||rows.length>LIMIT||!timeKey||!valueKey||timeKey===valueKey)throw Error('mapping');
 const by=new Map(),conflicts=new Set();let invalid=0,duplicate=0;
 for(const r of rows){const t=stamp(r[timeKey],mode),v=number(r[valueKey],decimal);if(t===null||v===null){invalid++;continue;}if(conflicts.has(t)){duplicate++;continue;}if(by.has(t)){duplicate++;if(by.get(t)!==v){by.delete(t);conflicts.add(t);}continue;}by.set(t,v);}
 const points=[...by].sort((a,b)=>a[0]-b[0]).map(([t,v])=>({t,v}));return {points,invalid,duplicate,conflicts:conflicts.size,mode,sourceRows:rows.length};
}
function summary(points){if(!points.length)return null;let min=Infinity,max=-Infinity,sum=0;for(const p of points){min=Math.min(min,p.v);max=Math.max(max,p.v);sum+=p.v;}return {count:points.length,min,max,mean:sum/points.length,first:points[0].v,last:points[points.length-1].v};}
function subset(points,start,end,hideZero){const a=Math.max(0,Math.min(points.length-1,Math.floor(start))),b=Math.max(a,Math.min(points.length-1,Math.floor(end)));return points.slice(a,b+1).filter(p=>!hideZero||p.v!==0);}
function preview(points,max=240){if(points.length<=max)return points;const result=[];const step=Math.ceil(points.length/(max/2));for(let i=0;i<points.length;i+=step){const chunk=points.slice(i,i+step);let lo=chunk[0],hi=lo;for(const p of chunk){if(p.v<lo.v)lo=p;if(p.v>hi.v)hi=p;}if(lo===hi)result.push(lo);else result.push(...[lo,hi].sort((a,b)=>a.t-b.t));}return result;}
function label(t,mode){const s=new Date(t).toISOString().slice(0,19);return (mode==='utc'||mode==='unix')?s+'Z':s.replace('T',' ');}
function csv(points,mode){return 'timestamp,value\n'+points.map(p=>label(p.t,mode)+','+String(p.v)).join('\n')+'\n';}
return {LIMIT,MAX,number,stamp,normalize,summary,subset,preview,label,csv};
});