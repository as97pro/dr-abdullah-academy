/* DAA v15 — PERSISTENT LOGIN FIX: survive refresh (file:// safe)
   Root cause: restoreSession() can run before DB/users ready, or state.user
   check in v11 (600ms guest wipe) repaints guest UI even though
   daa_session_v1 still holds a valid email. Result: refresh => logged out.
   Fix: authoritative boot-restore that reads daa_session_v1 DIRECTLY from
   localStorage (bypassing wrappers), matches user case-insensitively,
   sets state.user + enrollments + progress, repaints auth UI, and re-runs
   late (DOMContentLoaded + load + 900ms) so it wins the race. */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
function normE(e){ return String(e||'').trim().toLowerCase(); }
var SKEY='daa_session_v1', UKEY='daa_users_v2', EKEY='daa_enroll_v1';
function raw(k){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):null; }catch(e){ return null; } }
function bootRestore(reason){
  try{
    var s=raw(SKEY);
    if(!s||!s.email) return false;
    var em=normE(s.email);
    var users=raw(UKEY)||[];
    var u=null;
    for(var i=0;i<users.length;i++){ if(normE(users[i].email)===em){ u=users[i]; break; } }
    if(!u) return false;
    var st=null;
    try{ st=window.state||null; }catch(e){}
    if(!st){ try{ st=state; }catch(e2){} }
    if(!st) return false;
    if(!st.user || normE(st.user.email)!==em){
      st.user={name:u.name,email:u.email,provider:u.provider||'email',verified:u.verified!==false};
      st.isAdmin=(u.role==='admin');
    }
    // enrollments for this user
    try{
      var ens=raw(EKEY)||[];
      var mine=ens.filter(function(e){ return normE(e.email)===em; });
      st.myEnrollments=mine.map(function(e){ return e.course_id||e.courseId||'circuits'; });
      var hasMine=mine.length>0;
      if(typeof st.enrolled!=='undefined') st.enrolled=st.enrolled||hasMine;
    }catch(e){}
    safe(function(){ if(typeof loadProgressNow==='function') loadProgressNow(); })();
    safe(function(){ if(window.DAA_restore) window.DAA_restore(); })();
    safe(function(){ if(typeof refreshAuthUI==='function') refreshAuthUI(); else if(window.refreshAuthUI) window.refreshAuthUI(); })();
    safe(function(){ if(typeof renderSyllabus==='function') renderSyllabus(); })();
    safe(function(){ if(window.DAA_paint) window.DAA_paint(); })();
    safe(function(){ if(typeof updateDash==='function') updateDash(); })();
    return true;
  }catch(e){ return false; }
}
window.__bootRestore=bootRestore;
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',function(){ setTimeout(function(){ bootRestore('dom'); },50); });
}else{ setTimeout(function(){ bootRestore('now'); },50); }
window.addEventListener('load',function(){ setTimeout(function(){ bootRestore('load'); },300); setTimeout(function(){ bootRestore('late'); },1000); });
setTimeout(function(){ bootRestore('timer'); },1200);
console.log('DAA v15 persistent-login loaded');
})();
