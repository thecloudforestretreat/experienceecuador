import {schema,saveIntent,context,REF,captureAllowed} from '../../lib/referrals.mjs';
import {PARTNERS} from '../../lib/partners.mjs';
const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequest({request,env}){
 if(request.method!=='POST')return reply(405,{ok:false});
 const u=new URL(request.url);if(!['experienceecuador.com','www.experienceecuador.com','localhost','127.0.0.1'].includes(u.hostname)||request.headers.get('Origin')!==u.origin)return reply(403,{ok:false});
 try{const raw=await request.text();if(raw.length>12000)return reply(413,{ok:false});const p=JSON.parse(raw);if(!p||typeof p!=='object'||Array.isArray(p))return reply(400,{ok:false});
 if(!REF.test(p.reference||''))return reply(400,{ok:false});const c=context(p),partner=PARTNERS.find(x=>x.id===c.partner_id||x.profiles.includes(c.referral_profile));
 if(partner)Object.assign(p,{partner_id:partner.id,partner_slug:partner.slug,partner_name:partner.name,region:partner.region,referral_profile:partner.profiles.includes(c.referral_profile)?c.referral_profile:''});else Object.assign(p,{partner_id:'',partner_slug:'',partner_name:'',referral_profile:''});
 if(request.headers.get('Sec-GPC')==='1'){for(const k of Object.keys(p))if(/^(first_|last_|ga_)/.test(k))delete p[k];p.analytics_status='privacy_signal';}
 await schema(env.EE_REFERRALS_DB);if(!await captureAllowed(env.EE_REFERRALS_DB,request))return reply(429,{ok:false,error:'reference_unavailable'});await saveIntent(env.EE_REFERRALS_DB,p);return reply(200,{ok:true,reference:p.reference});
 }catch{return reply(503,{ok:false,error:'reference_unavailable'});}
}
