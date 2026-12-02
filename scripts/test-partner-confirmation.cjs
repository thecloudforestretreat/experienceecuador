const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
for(const file of ['partners/join/index.html','es/aliados/unirse/index.html']){
 const source=fs.readFileSync(file,'utf8');assert.match(source,/}, 45000\);/);
 const start=source.indexOf('        window.addEventListener("message"'),end=source.indexOf('        (async function init()',start);const order=[],events=[];let handler;
 const ctx={window:{__eeSubmitTimer:1,addEventListener:(type,fn)=>{handler=fn;},scrollTo:()=>{}},clearTimeout:()=>{},setSubmitting:()=>{},eePartnerJoinEmit:(n)=>events.push(n),resetForm:()=>order.push('reset'),showOk:()=>order.push('success'),showErr:()=>order.push('error'),STR:{success:'ok'}};vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
 handler({origin:'https://malicious.example',data:{type:'EE_ONBOARDING_RESULT',payload:{ok:true}}});assert.equal(order.length,0);
 handler({origin:'https://n-example-script.googleusercontent.com',data:{type:'EE_ONBOARDING_RESULT',payload:{ok:true}}});assert.deepEqual(order,['reset','success']);assert.deepEqual(events,['form_submit_success']);assert.equal(ctx.window.__eeSubmitTimer,null);
 for(const script of source.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!script[1].includes('application/ld+json'))new Function(script[2]);
}
console.log('PASS EN/ES: nested Google result accepted, unrelated origin ignored, timeout cleared, success remains visible after reset, inline scripts parse.');
