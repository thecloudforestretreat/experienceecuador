import {text} from '../../lib/referrals.mjs';
import {receipt,mirrorRegional} from '../../lib/regional-referrals.mjs';
const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function onRequest({request,env}){
 const u=new URL(request.url);if(request.method!=='POST')return reply(405,{ok:false});if(request.headers.get('Origin')!==u.origin)return reply(403,{ok:false});
 try{const raw=await request.text();if(raw.length>24000)return reply(413,{ok:false});const p=JSON.parse(raw),id=text(p.client_submission_id,100);if(!/^[a-z0-9-]{20,100}$/i.test(id))return reply(400,{ok:false});
 if(request.headers.get('Sec-GPC')==='1')p.analytics_status='privacy_signal';
 const result=await receipt(id);if(!result.ready||result.ok!==true)return reply(409,{ok:false});
 const record=await mirrorRegional(env,p);
 return reply(200,{ok:true,reference:record.reference});
 }catch{return reply(503,{ok:false,error:'referral_capture_unavailable'});}
}
