(function(){
 'use strict';if(window.EEReferrals)return;
 const production=['experienceecuador.com','www.experienceecuador.com'].includes(location.hostname),privateMode=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';
 const cleanURL=value=>{try{const u=new URL(value,location.origin);return u.origin+u.pathname;}catch{return '';}};
 let partners=[],lastContext=null;const ready=fetch('/assets/data/referral-partners.json',{cache:'no-cache',signal:AbortSignal.timeout(1500)}).then(r=>r.ok?r.json():[]).then(p=>{partners=p;return p;}).catch(()=>[]);
 const ref=()=>`EE-${crypto.randomUUID()}`;
 const formAttempts=new WeakMap();
 const ignoredField=k=>/^(?:first_touch_|last_touch_|first_landing_|last_landing_|first_referrer|last_referrer|first_(?:gclid|gbraid|wbraid|fbclid|msclkid|ttclid)|last_(?:gclid|gbraid|wbraid|fbclid|msclkid|ttclid)|ga_|partner_|referral_)/.test(k)||['reference','client_submission_id','submission_id','turnstile_token','cf-turnstile-response','full_submission_json','region_answers_json','current_page','analytics_status'].includes(k);
 function prepareForm(form,payload){const fingerprint=JSON.stringify(Object.keys(payload).filter(k=>!ignoredField(k)).sort().map(k=>[k,payload[k]]));let attempt=formAttempts.get(form);if(!attempt||attempt.fingerprint!==fingerprint){attempt={fingerprint,reference:ref(),client_submission_id:crypto.randomUUID()};formAttempts.set(form,attempt);}return Object.assign(payload,formContext(),{reference:attempt.reference,client_submission_id:attempt.client_submission_id});}
 function resetForm(form){formAttempts.delete(form);}

 function ctx(link){
  const params=new URLSearchParams(location.search),page=cleanURL(location.href),id=link?.dataset.id||document.body?.dataset.listingId;
  const paramProfile=params.get('ee_profile');let partner=partners.find(p=>p.id===id||p.profiles.includes(page)||(p.slug===params.get('ee_partner')&&p.profiles.includes(location.origin+paramProfile)));
  if(partner){lastContext={partner_id:partner.id,partner_slug:partner.slug,partner_name:partner.name,referral_profile:partner.profiles.includes(page)?page:partner.profiles.includes(location.origin+paramProfile)?location.origin+paramProfile:partner.profiles[document.documentElement.lang==='es'?1:0]||partner.profiles[0],region:partner.region};try{sessionStorage.setItem('ee_referral_context_v2',JSON.stringify({...lastContext,at:Date.now()}));}catch{}}
  if(!lastContext)try{const s=JSON.parse(sessionStorage.getItem('ee_referral_context_v2')||'null');if(s&&Date.now()-s.at<30*60*1000&&partners.some(p=>p.id===s.partner_id&&p.profiles.includes(s.referral_profile)))lastContext=s;}catch{}
  return {...(lastContext||{}),language:document.documentElement.lang==='es'?'es':'en',current_page:page,cta_location:link?.dataset.analyticsLocation||(link?'page':'form'),message_key:link?.dataset.messageKey||'',cta:(link?.dataset.analyticsLabel||link?.textContent||'Form inquiry').trim().slice(0,160)};
 }
 function gaIds(){const data={analytics_status:privateMode?'privacy_signal':'unavailable'};if(privateMode)return data;try{for(const c of document.cookie.split(';')){const [key,value]=c.trim().split('=');if(key==='_ga'){const m=value.match(/^GA\d\.\d\.(\d+\.\d+)$/);if(m){data.ga_client_id=m[1];data.analytics_status='available';}}if(key==='_ga_3EDLVGV2HD'){const m=value.match(/^(?:GS1\.\d\.(\d+)|GS2\.\d\.s(\d+))/);if(m)data.ga_session_id=m[1]||m[2];}}}catch{}return data;}
 function formContext(){const c=ctx();if(c.region){c.partner_region=c.region;delete c.region;}return {...c,...gaIds(),reference:ref()};}
 async function store(p){if(!production)return false;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1800);try{const r=await fetch('/api/referrals/contact-intent',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p),keepalive:true,signal:controller.signal});const d=await r.json();return r.ok&&d.ok===true;}catch{return false;}finally{clearTimeout(timer);}}
 async function confirmForm(payload){try{const r=await fetch('/api/referrals/confirmed-form',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(Object.entries(payload).filter(([k])=>!['full_submission_json','region_answers_json','turnstile_token','cf-turnstile-response'].includes(k)))),signal:AbortSignal.timeout(12000)});const d=await r.json();if(!r.ok||!d.ok)throw Error();return d;}catch{console.warn('Experience Ecuador form received; referral capture needs review.');return {ok:false};}}
 document.addEventListener('click',async event=>{
  const link=event.target.closest?.('a[href]');if(!link)return;
  let url;try{url=new URL(link.href,location.href);}catch{return;}
  if(url.protocol==='mailto:'&&production){
   const p={...(window.EEAttribution?.getPayload?.()||{}),...ctx(link),...gaIds(),reference:ref(),channel:'email',recipient:url.pathname};
   const body=(url.searchParams.get('body')||'').replace(/\n\n(?:Reference|Referencia): EE-[a-f0-9-]+/gi,'');
   url.searchParams.set('body',body+'\n\n'+(p.language==='es'?'Referencia: ':'Reference: ')+p.reference+'\n'+p.current_page);link.href=url.href;
   store(p).then(saved=>{if(!privateMode&&window.EE_ENV?.analyticsEnabled)window.gtag?.('event','ee_contact_attempt',{send_to:'G-3EDLVGV2HD',contact_channel:'email',partner_id:p.partner_id||'unassigned',page_language:p.language,capture_status:saved?'saved':'unavailable'});});return;
  }
  const isWA=url.hostname==='wa.me'||(url.hostname==='api.whatsapp.com'&&url.pathname==='/send');
  if(!isWA){if(url.origin===location.origin&&/\/(?:plan-your-trip|planifica-tu-viaje|contact|contacto)\//.test(url.pathname)){const c=ctx(link);if(c.partner_slug&&!url.searchParams.has('ee_partner')){url.searchParams.set('ee_partner',c.partner_slug);url.searchParams.set('ee_profile',new URL(c.referral_profile).pathname);url.searchParams.set('ee_language',c.language);link.href=url.href;}}return;}
  if(!production||event.button!==0||event.defaultPrevented)return;
  // Open synchronously so a network failure never traps the guest or blocks the popup.
  event.preventDefault();const target=window.open('about:blank','_blank');if(target)target.opener=null;
  const original=url.href;await ready;
  const p={...(window.EEAttribution?.getPayload?.()||{}),...ctx(link),...gaIds(),reference:ref(),channel:'whatsapp',recipient:url.hostname==='wa.me'?url.pathname.replace(/\D/g,''):url.searchParams.get('phone')||''};
  const saved=await store(p);url.searchParams.set('text',(url.searchParams.get('text')||'')+'\n\n'+(p.language==='es'?'Referencia: ':'Reference: ')+p.reference);
  if(target)target.location.href=url.href;else location.href=url.href;
  if(!privateMode&&window.EE_ENV?.analyticsEnabled){window.gtag?.('event','ee_contact_attempt',{send_to:'G-3EDLVGV2HD',contact_channel:'whatsapp',partner_id:p.partner_id||'unassigned',partner_slug:p.partner_slug||'unassigned',page_language:p.language,page_path:location.pathname,cta_location:p.cta_location,message_key:p.message_key,capture_status:saved?'saved':'unavailable'});}
 },true);
 ready.then(()=>ctx());
 window.EEReferrals={formContext,prepareForm,resetForm,confirmForm,ready};
})();
