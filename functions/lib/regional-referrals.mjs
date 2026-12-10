import {schema,createLead} from './referrals.mjs';
export const ENDPOINT='https://script.google.com/macros/s/AKfycbw3VE2lIwy5cg_XqZmVVFBsA-dkXlLcDDiIRiPi6sW_8PWnP7yVdLLbh0xiV7I9tQXkqg/exec';
export async function receipt(id,timeout=8000){
 const response=await fetch(ENDPOINT+'?action=status&id='+encodeURIComponent(id)+'&prefix=eeReferralProof',{signal:AbortSignal.timeout(timeout)});
 const body=await response.text(),match=body.match(/^\s*(?:eeReferralProof\s*\(\s*)?(\{[\s\S]*\})\s*\)?;?\s*$/);
 if(!response.ok||!match)throw Error('Receipt unavailable');
 return JSON.parse(match[1]);
}
export async function mirrorRegional(env,p){
 await schema(env.EE_REFERRALS_DB);
 return createLead(env.EE_REFERRALS_DB,{...p,name:[p.first_name,p.last_name].filter(Boolean).join(' ')||p.group_name,email:p.email,phone:p.whatsapp||p.phone,request:[p.region?'Region: '+p.region:'',p.specific_species,p.special_requests,p.region_route_notes,...Object.keys(p).filter(k=>/^region_[a-z_]+_focus$/.test(k)).map(k=>p[k]),p.notes,p.interests,p.message,p.specific_interests].filter(Boolean).join(' · ')||'Regional trip profile received. See original regional intake for complete answers.',travel_dates:[p.start_date,p.end_date].filter(Boolean).join(' to '),guest_count:[p.adults?`${p.adults} adults`:'',p.children?`${p.children} children`:''].filter(Boolean).join(', ')||String(p.guests||''),channel:'website_form',language:p.language||p.form_language||'',source_page:p.current_page},'website','regional:'+p.client_submission_id);
}
// Runs after the original intake accepts the submission, independent of the browser staying open.
export async function confirmInBackground(env,p){
 const deadline=Date.now()+24000;
 for(let attempt=0;attempt<8&&Date.now()<deadline;attempt++){
  try{const result=await receipt(p.client_submission_id,Math.max(1,Math.min(5000,deadline-Date.now())));if(result.ready){if(result.ok===true)return await mirrorRegional(env,p);return null;}}catch{}
  if(attempt<7)await new Promise(resolve=>setTimeout(resolve,1000));
 }
 console.warn('EE regional receipt pending; browser confirmation can reconcile by submission ID.');
 return null;
}
