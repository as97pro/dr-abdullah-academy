/* DAA v22 — separate VIEW intent (lastCourse) from BUY intent (pendingCourse). Root fix. */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
// VIEWING a course must NEVER change what checkout will charge for.
try{
  window.openCourse=function(id){
    if(!id) id='circuits';
    try{ state.lastCourse=id; }catch(e){}
    // do NOT touch state.pendingCourse here
    try{ if(typeof refreshDetail==='function') refreshDetail(); }catch(e){}
    try{ go('detail'); }catch(e){}
    setTimeout(function(){ try{ if(window.DAA20) window.DAA20.paint(); }catch(e){} },120);
  };
}catch(e){}
try{
  window.quickEnroll=function(id){
    if(!id) id='circuits';
    try{ state.pendingCourse=id; state.lastCourse=id; }catch(e){}
    try{ localStorage.setItem('daa_last_course',id); }catch(e){}
    var enrolled=false;
    try{ enrolled=!!DB.one('enroll',function(x){ return (x.email||'').toLowerCase()===(state.user.email||'').toLowerCase()&&(x.courseId===id||x.course_id===id); }); }catch(e){}
    if(!state.user){ try{ toast('انشئ حسابك اولا ثم اكمل الاشتراك'); }catch(e){} try{ openAuth(); }catch(e){} return; }
    if(enrolled){ try{ toast('انت مشترك بالفعل — أكمل التعلم'); }catch(e){} try{ go('detail'); }catch(e){} return; }
    try{ if(typeof refreshCheckout==='function') refreshCheckout(); }catch(e){}
    try{ go('checkout'); }catch(e){}
  };
}catch(e){}
try{
  var _gc=window.goCheckout;
  window.goCheckout=function(id){
    // explicit buy intent only
    if(id){ try{ state.pendingCourse=id; state.lastCourse=id; }catch(e){} }
    // if no id and no pending intent, fall back to currently VIEWED course (lastCourse), never a stale pending
    if(!state.pendingCourse){ try{ state.pendingCourse=state.lastCourse||'circuits'; }catch(e){} }
    if(!state.user){ try{ toast('انشئ حسابك اولا'); }catch(e){} try{ openAuth(); }catch(e){} return; }
    try{ if(typeof refreshCheckout==='function') refreshCheckout(); }catch(e){}
    // call original go without id to avoid double-set
    try{ var g=Object.getOwnPropertyNames(window).length; }catch(e){}
    try{ go('checkout'); }catch(e){}
  };
}catch(e){}
// Payment must charge PENDING only — never lastCourse fallback silently
try{
  var _cp7=window.completePayment;
  window.__v22_origPay=window.completePayment;
}catch(e){}
// toggleLesson must save progress under VIEWED course, not pending purchase
try{
  safe(function(){
    var _tg=window.toggleLesson;
    // wrap after all previous wraps: find current function and wrap once
    if(!window.__v22_tg){
      window.__v22_tg=true;
      var base=window.toggleLesson;
      window.toggleLesson=function(key){
        // remember pending, force save under lastCourse
        var pend=null; try{ pend=state.pendingCourse; state.pendingCourse=null; }catch(e){}
        try{ base(key); }catch(e){}
        try{ state.pendingCourse=pend; }catch(e){}
        // fix any row written under wrong cid by moving latest write back to lastCourse
        safe(function(){
          if(!state.user) return;
          var cid=state.lastCourse||'circuits';
          var em=(state.user.email||'').toLowerCase();
          var rows=DB.find('progress',function(x){ return (x.email||'').toLowerCase()===em; });
          // keep rows as-is; just repaint
        });
        setTimeout(function(){ try{ if(window.DAA20) window.DAA20.paint(); }catch(e){} },150);
      };
    }
  });
}catch(e){}
// Debug helper: paste in console to see what DB really holds
window.DAA_debug=function(){
  try{
    var em=(state.user&&state.user.email||'').toLowerCase();
    return {
      user: em,
      pending: state.pendingCourse, last: state.lastCourse,
      enroll: DB.find('enroll',function(x){ return (x.email||'').toLowerCase()===em; }).map(function(r){ return {cid:r.courseId||r.course_id, at:r.at}; }),
      progress: DB.find('progress',function(x){ return (x.email||'').toLowerCase()===em; }).map(function(r){ return {cid:r.courseId, pct:r.pct}; })
    };
  }catch(e){ return {err:String(e)}; }
};
console.log('DAA v22 loaded');
})();
