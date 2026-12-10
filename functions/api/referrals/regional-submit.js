import {REF,newReference,text} from '../../lib/referrals.mjs';
import {ENDPOINT,receipt,mirrorRegional,confirmInBackground} from '../../lib/regional-referrals.mjs';
const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequest({request,env,waitUntil}){
 const u=new URL(request.url);
 if(request.method!=='POST')return reply(405,{ok:false});
 if(!['experienceecuador.com','www.experienceecuador.com','localhost','127.0.0.1'].includes(u.hostname)||request.headers.get('Origin')!==u.origin)return reply(403,{ok:false});
 try{
  const raw=await request.text();if(raw.length>64000)return reply(413,{ok:false});
  const p=JSON.parse(raw);if(!p||typeof p!=='object'||Array.isArray(p))return reply(400,{ok:false});
  const id=text(p.client_submission_id,100);if(!/^[a-z0-9-]{20,100}$/i.test(id))return reply(400,{ok:false});
  if(!text(p.turnstile_token||p['cf-turnstile-response'],2048))return reply(400,{ok:false,error:'verification_required'});
  if(!REF.test(p.reference||''))p.reference=newReference();
  if(request.headers.get('Sec-GPC')==='1')p.analytics_status='privacy_signal';
  // A lost response must not resend an already accepted intake or its notifications.
  let previous=null;try{previous=await receipt(id,3000);}catch{}
  if(previous?.ready){
   if(previous.ok===true){const record=await mirrorRegional(env,p);return reply(200,{ok:true,reference:record.reference});}
   return reply(202,{ok:true,reference:p.reference});
  }
  p.full_submission_json=JSON.stringify(Object.fromEntries(Object.entries(p).filter(([key])=>key!=='full_submission_json')));
  const forwarded=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(p),signal:AbortSignal.timeout(20000)});
  if(!forwarded.ok)return reply(502,{ok:false,error:'intake_unavailable'});
  const confirmation=confirmInBackground(env,p);
  if(typeof waitUntil==='function')waitUntil(confirmation);else await confirmation;
  return reply(202,{ok:true,reference:p.reference});
 }catch{return reply(502,{ok:false,error:'intake_unavailable'});}
}
