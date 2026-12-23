/* Aggregate only compatible website metrics; social audiences and ratings stay per account. */
(function(scope){
 'use strict';
 const valid=v=>Number.isSafeInteger(v)&&v>=0;
 function summary(brands){const values={};for(const key of ['impressions','clicks','sessions']){const rows=brands.filter(b=>valid(b.metrics[key]));const paired=rows.filter(b=>valid(b.prior[key]));values[key]={current:rows.length?rows.reduce((s,b)=>s+b.metrics[key],0):null,coverage:rows.length,total:brands.length,prior:paired.length===rows.length&&rows.length?paired.reduce((s,b)=>s+b.prior[key],0):null};}return values;}
 function movement(current,prior){
  if(!valid(current)||!valid(prior))return {tone:'unavailable',level:0,percent:null,reason:'unavailable'};
  if(prior<20)return {tone:'neutral',level:0,percent:null,reason:'early'};
  const percent=(current-prior)/prior*100;
  const level=percent<0?(percent<=-50?4:percent<=-25?3:percent<=-10?2:1):percent>0?(percent>=100?4:percent>=25?3:percent>=10?2:1):0;
  return {tone:percent<0?'negative':percent>0?'positive':'neutral',level,percent,reason:'comparable'};
 }
 function movementClass(change){
  if(change.percent===null)return 'change-neutral';
  if(change.percent===0)return 'change-track';
  const state=change.percent<0?(change.percent<=-25?'critical':'behind'):(change.percent>=25?'strong':'ahead');
  return 'change-'+state+(Math.abs(change.percent)>100?' change-large':'');
 }
 function countries(brands,window,metric='sessions'){const rows=new Map(),coverage=[];metric=metric==='engagedSessions'?metric:'sessions';for(const b of brands){const g=b.geography,d=g.windows?.[window];if(!d)continue;coverage.push({name:b.name,start:d.start,end:d.end,captured:g.capturedAt,stale:g.stale,thresholded:d.thresholded});for(const c of d.countries){let r=rows.get(c.code);if(!r){r={code:c.code,name:c.name,sessions:0,partial:false,engagedSessions:0,engagementPartial:false,brands:[]};rows.set(c.code,r);}if(valid(c[metric]))r.sessions+=c[metric];else r.partial=true;if(valid(c.engagedSessions))r.engagedSessions+=c.engagedSessions;else r.engagementPartial=true;r.brands.push({name:b.name,sessions:valid(c[metric])?c[metric]:null});}}return {rows:[...rows.values()],coverage};}

 scope.AudienceModel={summary,countries,movement,movementClass};if(typeof module!=='undefined')module.exports=scope.AudienceModel;
})(typeof window==='undefined'?globalThis:window);
