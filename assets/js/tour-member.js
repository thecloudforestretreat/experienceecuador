/* Tour-company profiles: manual gallery and partner-report-compatible events. */
(function(){
  'use strict';
  var body=document.body;
  var spanish=document.documentElement.lang==='es';
  var production=['experienceecuador.com','www.experienceecuador.com'].indexOf(location.hostname.toLowerCase())!==-1;
  function track(event,extra){
    var debug=false;
    try{debug=new URLSearchParams(location.search).get('ee_analytics_debug')==='1'||sessionStorage.getItem('ee_analytics_debug')==='1';}catch(error){}
    if(!production&&!debug)return;
    var payload=Object.assign({partner_slug:body.dataset.partnerSlug,partner_name:body.dataset.memberName,listing_id:body.dataset.listingId,listing_title:body.dataset.memberName,listing_region:body.dataset.region,listing_location:body.dataset.memberLocation,listing_category:'services',destination:body.dataset.memberLocation,page_path:location.pathname,page_language:document.documentElement.lang},extra||{});
    if(!production)payload.debug_mode=true;
    window.dataLayer=window.dataLayer||[];
    window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
    window.gtag('event',event,payload);
  }
  track('listing_detail_view');
  document.addEventListener('click',function(event){
    var link=event.target.closest('[data-profile-action]');
    if(!link)return;
    var action=link.dataset.profileAction;
    track(action==='whatsapp'?'partner_whatsapp_click':'partner_website_click',{cta_type:action,cta_location:link.dataset.analyticsLocation});
  });
  document.querySelectorAll('[data-tour-carousel]').forEach(function(carousel){
    var slides=Array.from(carousel.querySelectorAll('.carouselSlide'));
    var trackElement=carousel.querySelector('.carouselTrack');
    var dotsElement=carousel.querySelector('.dots');
    var current=0;
    var dots=[];
    function show(index){
      current=(index+slides.length)%slides.length;
      trackElement.style.transform='translateX('+(-100*current)+'%)';
      dots.forEach(function(dot,i){dot.classList.toggle('active',i===current);dot.setAttribute('aria-current',i===current?'true':'false');});
    }
    slides.forEach(function(slide,index){
      var dot=document.createElement('button');dot.type='button';dot.className='dot';dot.setAttribute('aria-label',(spanish?'Ver foto ':'View photo ')+(index+1));dot.addEventListener('click',function(){show(index);track('member_gallery_click',{image_index:index+1});});dotsElement.appendChild(dot);dots.push(dot);
    });
    carousel.querySelector('[data-carousel-prev]').addEventListener('click',function(){show(current-1);track('member_gallery_click',{image_index:current+1});});
    carousel.querySelector('[data-carousel-next]').addEventListener('click',function(){show(current+1);track('member_gallery_click',{image_index:current+1});});
    carousel.addEventListener('keydown',function(event){if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();show(current+(event.key==='ArrowRight'?1:-1));}});
    show(0);
  });
})();
