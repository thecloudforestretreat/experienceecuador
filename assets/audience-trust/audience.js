"use strict";
document.getElementById("print-report")?.addEventListener("click",()=>window.print());
document.getElementById("brand-filter")?.addEventListener("change",e=>{document.querySelectorAll("[data-brand]").forEach(card=>{card.hidden=e.target.value!=="all"&&e.target.value!==card.dataset.brand;});});
// Public reporting shares only aggregate, frozen evidence; no private endpoint is fetched.
document.querySelectorAll("[data-audience-cta]").forEach(a=>a.addEventListener("click",()=>{window.dataLayer=window.dataLayer||[];window.dataLayer.push({...((window.EEAttribution?.getEventParameters?.())||{}),event:"primary_cta_click",page_type:"audience_report",page_language:document.documentElement.lang,page_path:location.pathname,cta_label:"partner_join",cta_location:"audience_report"});}));
