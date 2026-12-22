"use strict";
document.getElementById("print-report")?.addEventListener("click",()=>window.print());
document.getElementById("brand-filter")?.addEventListener("change",e=>{document.querySelectorAll("[data-brand]").forEach(card=>{card.hidden=e.target.value!=="all"&&e.target.value!==card.dataset.brand;});});
// Public reporting shares only aggregate, frozen evidence; no private endpoint is fetched.
document.querySelectorAll("[data-audience-cta]").forEach(a=>a.addEventListener("click",()=>{window.dataLayer=window.dataLayer||[];window.dataLayer.push({...((window.EEAttribution?.getEventParameters?.())||{}),event:"primary_cta_click",page_type:"audience_report",page_language:document.documentElement.lang,page_path:location.pathname,cta_label:"partner_join",cta_location:"audience_report"});}));
(function(){
 const root=document.querySelector('.geography');if(!root)return;
 const es=document.documentElement.lang==='es',names=new Intl.DisplayNames([es?'es':'en'],{type:'region'}),source=[...document.querySelectorAll('[data-map-brand]')].map(el=>({domain:el.dataset.mapBrand,name:el.dataset.mapName,data:JSON.parse(el.dataset.geography)}));
 function displayName(code,fallback){try{return names.of(code)||fallback;}catch(_){return fallback;}}
 let features=[];const status=document.getElementById('map-status'),map=document.getElementById('audience-map'),list=document.getElementById('map-countries'),coverage=document.getElementById('map-coverage');
 function render(){const w=document.getElementById('map-window').value,b=document.getElementById('map-brand').value,selected=source.filter(x=>b==='all'||x.domain===b),countries=new Map(),dates=[];
  selected.forEach(s=>{const d=s.data.windows?.[w];if(!d)return;dates.push({name:s.name,start:d.start,end:d.end,stale:s.data.stale,captured:s.data.capturedAt});d.countries.forEach(c=>countries.set(c.code,displayName(c.code,c.name)));});
  const starts=dates.map(x=>x.start).sort(),ends=dates.map(x=>x.end).sort();
  status.textContent=(w==='history'?(es?'Historial disponible':'Available history'):(es?'Período reciente':'Recent window'))+(dates.length?' · '+starts[0]+' → '+ends.at(-1):'')+' · '+(es?`${countries.size} países y territorios · ${dates.length}/${selected.length} marcas con datos para este período`:`${countries.size} countries and territories · ${dates.length}/${selected.length} brands with data for this window`)+(dates.some(x=>x.stale)?(es?' · Datos anteriores: actualización pendiente':' · Last-good evidence: refresh pending'):'');
  list.replaceChildren();[...countries].sort((a,b)=>a[1].localeCompare(b[1],es?'es':'en')).forEach(([code,name])=>{const p=document.createElement('p');p.textContent=name;list.appendChild(p);});
  coverage.replaceChildren();dates.forEach(d=>{const li=document.createElement('li');li.textContent=`${d.name}: ${d.start} → ${d.end} · ${es?'captura':'captured'} ${d.captured?.slice(0,10)||'—'}`;coverage.appendChild(li);});
  map.replaceChildren();if(!features.length){map.textContent=es?'El mapa no está disponible; consulta la lista completa.':'Map unavailable; the complete list remains available.';return;}
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 900 440');svg.setAttribute('role','img');svg.setAttribute('aria-label',es?'Países con actividad web registrada':'Countries with recorded website activity');svg.classList.add('audience-world');features.forEach(f=>{const p=document.createElementNS(ns,'path');p.setAttribute('d',f.path);if(countries.has(f.id))p.classList.add('recorded');const title=document.createElementNS(ns,'title');title.textContent=`${displayName(f.id,f.name)}: ${countries.has(f.id)?(es?'actividad registrada':'recorded activity'):(es?'sin fila registrada':'no returned row')}`;p.appendChild(title);svg.appendChild(p);});map.appendChild(svg);
 }
 document.getElementById('map-window').addEventListener('change',render);document.getElementById('map-brand').addEventListener('change',render);render();fetch(root.dataset.assetBase+'/world.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{features=d;render();}).catch(render);
})();
