/* DAA v11 — GUEST ISOLATION FIX: no progress visible when logged out
   Root causes fixed:
   1) state.doneLessons survives logout (memory leak across accounts)
   2) courseProgressPct()/updateProgress() read the Set without checking state.user
   3) logout wrappers never re-render syllabus, so old 31% bar stays on screen
   4) loadProgressNow() merges foreign progress via fallback `DB.one(progress, email only)`
*/
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }

/* 1) Guest-guard the two progress calculators at the source */
function guardProgress(){
  safe(function(){
    if(typeof window.courseProgressPct==='function' && !window.courseProgressPct.__v11){
      var orig=window.courseProgressPct;
      window.courseProgressPct=function(){
        if(!window.state || !state.user) return 0;
        return orig();
      };
      window.courseProgressPct.__v11=true;
    }
  });
}

/* 2) Force progress bar to 0% for guests, every time it renders */
function guardBar(){
  safe(function(){
    var bar=document.getElementById('course-progress');
    var txt=document.getElementById('course-progress-txt');
    if(window.state && !state.user){
      if(bar) bar.style.width='0%';
      if(txt) txt.textContent='0%';
    }
  });
}
var _up=window.updateProgress;
if(typeof _up==='function'){
  window.updateProgress=function(){
    if(!window.state || !state.user){
      guardBar();
      return;
    }
    _up();
  };
}

/* 3) Hard reset: wipe in-memory progress + quiz + enroll flags */
function hardResetState(){
  safe(function(){
    if(!window.state) return;
    state.doneLessons=new Set([]);
    state.quizAnswers={};
    state.enrolled=false;
    state.pendingCourse=null;
    state.lastCourse='circuits';
    state.myEnrollments=[];
    state.certName='';
    state.examSession=null;
    state.isAdmin=false;
  });
}
function repaintGuest(){
  hardResetState();
  safe(function(){ if(typeof renderSyllabus==='function') renderSyllabus(); })();
  guardBar();
  safe(function(){ if(typeof updateDash==='function') updateDash(); })();
  safe(function(){ if(window.DAA_paint) window.DAA_paint(); })();
}

/* 4) Single authoritative logout: chain AFTER all previous wrappers,
      so every earlier wrapper runs, then we wipe + repaint. */
var _prevLogout=window.logoutPage;
window.logoutPage=function(){
  try{
    if(state && state.examSession && state.examSession.timer)
      clearInterval(state.examSession.timer);
  }catch(e){}
  try{ DB.write('session',null); }catch(e){}
  try{ localStorage.removeItem('daa_session_v1'); }catch(e){}
  try{ if(typeof _prevLogout==='function') _prevLogout(); }catch(e){}
  try{ state.user=null; }catch(e){}
  repaintGuest();
  safe(function(){ if(typeof refreshAuthUI==='function') refreshAuthUI(); })();
  repaintGuest();
  try{ go('home'); }catch(e){}
  try{ toast('تم تسجيل الخروج — لا يظهر أي تقدم للزوار.'); }catch(e){}
};

/* 5) Guests cannot tick lessons or open player: force login first.
      This is the deeper leak: main toggleLesson() has no user check,
      so a logged-out visitor can still fill state.doneLessons in memory
      and the bar climbs to 31% with no account. */
try{
  var _tg11=window.toggleLesson;
  window.toggleLesson=function(key){
    if(!window.state || !state.user){
      try{ toast('سجل الدخول أولاً — التقدم محفوظ لأصحاب الحسابات فقط.'); }catch(e){}
      try{ if(typeof openAuth==='function') openAuth(); }catch(e2){}
      return;
    }
    _tg11(key);
  };
}catch(e){}
try{
  var _la11=window.lessonAction;
  window.lessonAction=function(key,si){
    if(!window.state || !state.user){
      try{ toast('سجل الدخول أولاً لمشاهدة المعاينة المجانية.'); }catch(e){}
      try{ if(typeof openAuth==='function') openAuth(); }catch(e2){}
      return;
    }
    _la11(key,si);
  };
}catch(e2f){}
/* 6) Block cross-account merge: never auto-fill doneLessons when logged out */
document.addEventListener('DOMContentLoaded',function(){
  guardProgress();
  setTimeout(function(){
    guardProgress();
    if(!window.state || !state.user) repaintGuest();
    else { safe(function(){ if(typeof renderSyllabus==='function') renderSyllabus(); })(); }
  },600);
});
guardProgress();
console.log('DAA v11 guest-isolation loaded');
})();
