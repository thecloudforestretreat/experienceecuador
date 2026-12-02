const qs=(s,p=document)=>p.querySelector(s),qsa=(s,p=document)=>[...p.querySelectorAll(s)];

const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target)}}),{threshold:.1});
qsa('.reveal:not(.visible)').forEach(el=>observer.observe(el));

const menuButton=qs('[data-menu-toggle]'),mobileNav=qs('[data-mobile-nav]');
menuButton.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';menuButton.setAttribute('aria-expanded',String(open));mobileNav.classList.toggle('open',open);document.body.style.overflow=open?'hidden':''});
qsa('a',mobileNav).forEach(link=>link.addEventListener('click',()=>{menuButton.setAttribute('aria-expanded','false');mobileNav.classList.remove('open');document.body.style.overflow=''}));

let language=document.documentElement.lang==='es'?'es':'en';
function setLanguage(lang){language=lang;document.documentElement.lang=lang;qsa('[data-en][data-es]').forEach(el=>{el.innerHTML=el.dataset[lang]});qsa('[data-placeholder-en]').forEach(el=>{el.placeholder=el.dataset[`placeholder${lang==='en'?'En':'Es'}`]});qsa('[data-lang]').forEach(link=>{const active=link.dataset.lang===lang;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')});renderCalendar()}

const galleryImages=['/proposals/mindoloft/assets/mindoloft_room_01.jpg','/proposals/mindoloft/assets/mindoloft_living_room_01.jpg','/proposals/mindoloft/assets/mindoloft_tub_01.jpg','/proposals/mindoloft/assets/mindoloft_breakfast_view_01.jpg','/proposals/mindoloft/assets/mindoloft_aerial_01.jpg'];
const galleryAlts=['Mindoloft bedroom overlooking the forest','Mindoloft living room and kitchen','Mindoloft forest-view soaking tub','Breakfast overlooking the forest','Mindoloft surrounded by forest'];
let galleryIndex=0;
function showGallery(index){galleryIndex=index;const image=qs('[data-gallery-image]');image.style.opacity='.15';setTimeout(()=>{image.src=galleryImages[index];image.alt=galleryAlts[index];image.style.opacity='.72'},120);qs('[data-gallery-index]').textContent=String(index+1).padStart(2,'0');qsa('[data-gallery-thumb]').forEach((button,i)=>button.classList.toggle('active',i===index))}
qsa('[data-gallery-thumb]').forEach(button=>button.addEventListener('click',()=>showGallery(Number(button.dataset.galleryThumb))));
qs('[data-gallery-next]').addEventListener('click',()=>showGallery((galleryIndex+1)%galleryImages.length));

const now=new Date(),calendarState={year:now.getFullYear(),month:now.getMonth()+1,selected:[]};
function formatDate(date){return new Intl.DateTimeFormat(language==='es'?'es-EC':'en-US',{month:'short',day:'numeric'}).format(date)}
function renderCalendar(){const first=new Date(calendarState.year,calendarState.month,1),days=new Date(calendarState.year,calendarState.month+1,0).getDate(),label=new Intl.DateTimeFormat(language==='es'?'es-EC':'en-US',{month:'long',year:'numeric'}).format(first);qs('[data-calendar-label]').textContent=label.charAt(0).toUpperCase()+label.slice(1);const container=qs('[data-calendar]');container.innerHTML='';for(let i=0;i<first.getDay();i++){container.append(document.createElement('span'))}for(let day=1;day<=days;day++){const button=document.createElement('button'),date=new Date(calendarState.year,calendarState.month,day);button.type='button';button.textContent=day;button.setAttribute('aria-label',date.toDateString());const time=date.getTime(),selectedTimes=calendarState.selected.map(d=>d.getTime());if(selectedTimes.includes(time))button.classList.add('selected');if(calendarState.selected.length===2&&time>selectedTimes[0]&&time<selectedTimes[1])button.classList.add('in-range');button.addEventListener('click',()=>selectDate(date));container.append(button)}}
function selectDate(date){if(calendarState.selected.length===2||!calendarState.selected.length){calendarState.selected=[date]}else if(date>calendarState.selected[0]){calendarState.selected.push(date)}else{calendarState.selected=[date]}const status=qs('[data-date-selection]');if(calendarState.selected.length===1){status.textContent=(language==='es'?'Llegada: ':'Arrival: ')+formatDate(date)}else{status.textContent=(language==='es'?'Vista de estadía: ':'Stay preview: ')+formatDate(calendarState.selected[0])+' — '+formatDate(calendarState.selected[1])+' · '+(language==='es'?'La disponibilidad real se conectaría al sistema elegido.':'Live availability would connect to the selected system.')}renderCalendar()}
qs('[data-prev-month]').addEventListener('click',()=>{calendarState.month--;if(calendarState.month<0){calendarState.month=11;calendarState.year--}calendarState.selected=[];renderCalendar()});
qs('[data-next-month]').addEventListener('click',()=>{calendarState.month++;if(calendarState.month>11){calendarState.month=0;calendarState.year++}calendarState.selected=[];renderCalendar()});
setLanguage(language);

const demoForm=qs('[data-demo-form]'),formStatus=qs('[data-form-status]');
demoForm.addEventListener('submit',event=>{event.preventDefault();formStatus.textContent=language==='es'?'Vista previa completa: no se envió ni guardó información.':'Preview complete: no information was sent or stored.';formStatus.classList.add('success')});

const sheet=qs('[data-contact-sheet]'),backdrop=qs('[data-sheet-backdrop]');
function toggleSheet(open){sheet.classList.toggle('open',open);backdrop.classList.toggle('open',open);sheet.setAttribute('aria-hidden',String(!open));document.body.classList.toggle('sheet-open',open);if(open)qs('[data-close-contact]').focus()}
qs('[data-whatsapp]').addEventListener('click',()=>toggleSheet(true));qs('[data-open-contact]').addEventListener('click',()=>toggleSheet(true));qs('[data-close-contact]').addEventListener('click',()=>toggleSheet(false));backdrop.addEventListener('click',()=>toggleSheet(false));document.addEventListener('keydown',event=>{if(event.key==='Escape')toggleSheet(false)});
qsa('[data-demo-action]').forEach(button=>button.addEventListener('click',()=>{qs('[data-sheet-status]').textContent=language==='es'?`${button.textContent}: el destino real se conectaría después de confirmarlo.`:`${button.textContent}: the live destination would be connected after confirmation.`}));
