/* DAA v18b — checkout+detail repaint per course */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
function allC(){ try{ if(typeof allCoursesAdmin==='function') return allCoursesAdmin(); }catch(e){} try{ if(typeof COURSES!=='undefined') return COURSES; }catch(e){} return []; }
function findC(id){ var l=allC(); for(var i=0;i<l.length;i++){ if(l[i].id===id) return l[i]; } return l[0]||null; }
function curId(){ try{ if(state.pendingCourse) return state.pendingCourse; if(state.lastCourse) return state.lastCourse; }catch(e){} return 'circuits'; }
window.refreshCheckout=function(){
  var c=findC(curId()); if(!c) return;
  safe(function(){
    var cards=document.querySelectorAll('#view-checkout .bg-navy-900');
    cards.forEach(function(card){
      if(card.textContent.indexOf('ملخص الطلب')<0) return;
      var box=card.querySelector('div[class*="rounded-2xl"]');
      if(box) box.innerHTML=c.title+'<div class="text-white/50 text-xs mt-1">وصول مدى الحياة + شهادة معتمدة</div>';
      card.querySelectorAll('.price-val').forEach(function(el){ el.setAttribute('data-egp',c.price); try{ el.textContent=(typeof fmt==='function'?fmt(c.price):c.price); }catch(e){} });
      card.querySelectorAll('.price-old').forEach(function(el){ try{ el.textContent=(typeof fmt==='function'?fmt(c.old):c.old); }catch(e){} });
    });
  });
};
window.refreshDetail=function(){
  var id=curId(), c=findC(id); if(!c) return;
  safe(function(){ var h=document.querySelector('#view-detail h1'); if(h) h.textContent=c.title; });
  safe(function(){ var t=document.getElementById('player-lesson-title'); if(t) t.textContent='الدرس الحالي: '+c.title; });
  safe(function(){
    var hero=document.querySelector('#view-detail .bg-navy-900');
    if(!hero) return;
    var p=hero.querySelector('.price-val'); if(p){ p.setAttribute('data-egp',c.price); try{ p.textContent=(typeof fmt==='function'?fmt(c.price):c.price); }catch(e){} }
  });
};
try{
  var _gc=window.goCheckout;
  window.goCheckout=function(id){
    if(id){ try{ state.pendingCourse=id; state.lastCourse=id; }catch(e){} }
    if(!state.user){ try{ toast('انشئ حسابك اولا'); }catch(e){} try{ openAuth(); }catch(e){} return; }
    try{ refreshCheckout(); }catch(e){}
    try{ go('checkout'); }catch(e){}
  };
}catch(e){}
try{
  var _cp=window.completePayment;
  window.completePayment=function(){
    if(!state.user){ try{ toast('انشئ حسابك اولا'); }catch(e){} try{ openAuth(); }catch(e){} return; }
    var cid=state.pendingCourse||state.lastCourse||'circuits';
    state.pendingCourse=cid; state.lastCourse=cid;
    try{ _cp(); }catch(e){}
    setTimeout(function(){
      safe(function(){
        var em=(state.user&&state.user.email?state.user.email:'').toLowerCase();
        if(em&&!DB.one('enroll',function(x){ return (x.email||'').toLowerCase()===em&&(x.courseId===cid||x.course_id===cid); })){
          DB.insert('enroll',{email:em,courseId:cid,course_id:cid,at:Date.now(),via:'fix18'});
        }
        try{ state.pendingCourse=null; state.lastCourse=cid; }catch(e2){}
        try{ renderCourses(state.courseFilter,true); }catch(e3){}
        try{ updateDash(); }catch(e4){}
      });
    },2600);
  };
}catch(e){}
try{
  var _go=window.go;
  window.go=function(v){
    try{ _go(v); }catch(e){}
    if(v==='detail'){ safe(function(){ refreshDetail(); }); }
    if(v==='checkout'){ safe(function(){ refreshCheckout(); }); }
  };
}catch(e){}
})();
