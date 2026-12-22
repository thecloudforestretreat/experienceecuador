/* Aggregate only compatible website metrics; social audiences and ratings stay per account. */
(function(scope){
 'use strict';
 const valid=v=>Number.isSafeInteger(v)&&v>=0;
 function summary(brands){const values={};for(const key of ['impressions','clicks','sessions']){const rows=brands.filter(b=>valid(b.metrics[key]));const paired=rows.filter(b=>valid(b.prior[key]));values[key]={current:rows.length?rows.reduce((s,b)=>s+b.metrics[key],0):null,coverage:rows.length,total:brands.length,prior:paired.length===rows.length&&rows.length?paired.reduce((s,b)=>s+b.prior[key],0):null};}return values;}
 function countries(brands,window){const rows=new Map(),coverage=[];for(const b of brands){const g=b.geography,d=g.windows?.[window];if(!d)continue;coverage.push({name:b.name,start:d.start,end:d.end,captured:g.capturedAt,stale:g.stale,thresholded:d.thresholded});for(const c of d.countries){let r=rows.get(c.code);if(!r){r={code:c.code,name:c.name,sessions:0,partial:false,brands:[]};rows.set(c.code,r);}if(valid(c.sessions))r.sessions+=c.sessions;else r.partial=true;r.brands.push({name:b.name,sessions:valid(c.sessions)?c.sessions:null});}}return {rows:[...rows.values()],coverage};}
 scope.AudienceModel={summary,countries};if(typeof module!=='undefined')module.exports=scope.AudienceModel;
})(typeof window==='undefined'?globalThis:window);
