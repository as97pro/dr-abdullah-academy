/* DAA v17 — REFRESH-PROOF SESSION: null-safe write + heroic restore + watchdog
   WHY refresh logs out:
   - v9/v11 logout writes `null` => localStorage holds the 4-char STRING "null".
   - restoreSession checks only `s && s.email` => "null" string is truthy until
     parsed; a failed parse leaves state.user null => guest UI.
   - v11 guest-wipe repaints at 600ms and can run between restore & paint.
   FIX: DB.write('session') wraps null/undefined into REMOVE (never stores
   the literal "null"); restoreUser() reads primary + backup with robust JSON;
   watchdog re-restores if session key exists but state.user is empty. */
(function(){
'use strict';
var SKEY='daa_session_v1', BAK='daa_session_bak_v1', UKEY='daa_users_v2';
function normE(e){ return String(e||'').trim().toLowerCase(); }
function log(m){ try{ console.log('[DAA17]', m); }catch(e){} }
/* 1) harden DB.write BEFORE anything else uses it */
try{
  var D=null; try{ D=DB; }catch(e){ D=null; }
  if(D && !D.write.__v17){
    D.write=function(k, v){
      try{
        var key=(typeof TBL!=='undefined' && TBL[k]) ? TBL[k] : k;
        if(k==='session' && (v===null || v===undefined)){
          try{ localStorage.removeItem(key); }catch(e){}
          try{ localStorage.removeItem(BAK); }catch(e){}
          return;
        }
        localStorage.setItem(key, JSON.stringify(v));
        if(k==='session' && v && v.email){
          try{ localStorage.setItem(BAK, JSON.stringify(v)); }catch(e){}
        }
      }catch(e){}
    };
    D.write.__v17=true; log('DB.write hardened (no more "null" strings)');
  }
}catch(e){}
/* also expose to later files that grab window.DB */
try{ if(typeof DB!=='undefined') window.DB=DB; }catch(e){}
function jread(k){
  try{
    var v=localStorage.getItem(k);
    if(!v || v==='null' || v==='undefined') return null;
    return JSON.parse(v);
  }catch(e){ return null; }
}
function findUser(em){
  try{
    var us=JSON.parse(localStorage.getItem(UKEY)||'[]')||[];
    for(var i=0;i<us.length;i++){ if(normE(us[i] && us[i].email)===em) return us[i]; }
  }catch(e){}
  return null;
}
window.__restoreUser=function(reason){
  try{
    var sess=jread(SKEY); var via='primary';
    if(!sess || !sess.email){ sess=jread(BAK); via='backup'; }
    if(!sess || !sess.email){ log('restore('+reason+') empty'); return false; }
    var u=findUser(normE(sess.email));
    if(!u){ log('restore('+reason+') user-missing '+sess.email); return false; }
    var st=null; try{ st=state; }catch(e){ try{ st=window.state; }catch(e2){} }
    if(!st){ log('restore('+reason+') no-state'); return false; }
    st.user={name:u.name,email:u.email,provider:u.provider||'email',verified:u.verified!==false};
    st.isAdmin=(u.role==='admin');
    try{ if(typeof loadProgressNow==='function') loadProgressNow(); }catch(e){}
    try{ if(window.DAA_restore) window.DAA_restore(); }catch(e){}
    try{ if(typeof refreshAuthUI==='function') refreshAuthUI(); }catch(e){}
    try{ if(typeof renderSyllabus==='function') renderSyllabus(); }catch(e){}
    try{ if(window.DAA_paint) window.DAA_paint(); }catch(e){}
    try{ if(typeof updateDash==='function') updateDash(); }catch(e){}
    log('restore('+reason+') OK via '+via+' as '+u.email);
    return true;
  }catch(e){ return false; }
};
function watchdog(reason){
  try{
    var sess=jread(SKEY); if(!sess||!sess.email) sess=jread(BAK);
    if(!sess||!sess.email) return;
    var st=null; try{ st=state; }catch(e){ try{ st=window.state; }catch(e2){} }
    if(st && (!st.user || normE(st.user.email)!==normE(sess.email))){
      window.__restoreUser('watchdog:'+reason);
    }
  }catch(e){}
}
/* run EARLY (before v11's 600ms guest-wipe) and LATE (after it) */
try{ window.__restoreUser('parse-v17'); }catch(e){}
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',function(){
    setTimeout(function(){ try{ window.__restoreUser('dom'); }catch(e){} },30);
    setTimeout(function(){ watchdog('post-v11'); },800);
    setTimeout(function(){ watchdog('late'); },2000);
  });
}else{
  setTimeout(function(){ try{ window.__restoreUser('now'); }catch(e){} },30);
  setTimeout(function(){ watchdog('late'); },900);
}
try{ window.addEventListener('load',function(){ setTimeout(function(){ watchdog('load'); },400); }); }catch(e){}
try{ window.addEventListener('pageshow',function(){ setTimeout(function(){ watchdog('pageshow'); },150); }); }catch(e){}
})();
