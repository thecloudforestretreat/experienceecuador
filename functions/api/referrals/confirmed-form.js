import {schema,createLead,text} from '../../lib/referrals.mjs';
const ENDPOINT='https://script.google.com/macros/s/AKfycbw3VE2lIwy5cg_XqZmVVFBsA-dkXlLcDDiIRiPi6sW_8PWnP7yVdLLbh0xiV7I9tQXkqg/exec';
const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function onRequest({request,env}){
 const u=new URL(request.url);if(request.method!=='POST')return reply(405,{ok:false});if(request.headers.get('Origin')!==u.origin)return reply(403,{ok:false});
 try{const raw=await request.text();if(raw.length>24000)return reply(413,{ok:false});const p=JSON.parse(raw),id=text(p.client_submission_id,100);if(!/^[a-z0-9-]{20,100}$/i.test(id))return reply(400,{ok:false});
 const proof=await fetch(ENDPOINT+'?action=status&id='+encodeURIComponent(id)+'&prefix=eeReferralProof',{signal:AbortSignal.timeout(10000)});const body=await proof.text();const match=body.match(/^\s*(?:eeReferralProof\s*\(\s*)?(\{[\s\S]*\})\s*\)?;?\s*$/);if(!proof.ok||!match)return reply(409,{ok:false});const result=JSON.parse(match[1]);if(!result.ready||result.ok!==true)return reply(409,{ok:false});
 await schema(env.EE_REFERRALS_DB);const record=await createLead(env.EE_REFERRALS_DB,{...p,name:[p.first_name,p.last_name].filter(Boolean).join(' ')||p.group_name,email:p.email,phone:p.whatsapp||p.phone,request:[p.specific_species,p.special_requests,p.region_route_notes,...Object.keys(p).filter(k=>/^region_[a-z_]+_focus$/.test(k)).map(k=>p[k]),p.notes,p.interests,p.message,p.specific_interests].filter(Boolean).join(' · ')||'Regional trip profile received. See original regional intake for complete answers.',travel_dates:[p.start_date,p.end_date].filter(Boolean).join(' to '),guest_count:[p.adults?`${p.adults} adults`:'',p.children?`${p.children} children`:''].filter(Boolean).join(', ')||String(p.guests||''),channel:'website_form',language:p.language||p.form_language||'',source_page:p.current_page},'website','regional:'+id);
 return reply(200,{ok:true,reference:record.reference});
 }catch{return reply(503,{ok:false,error:'referral_capture_unavailable'});}
}
