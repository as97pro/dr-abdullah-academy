/* DAA v12e — bridge: expose DB/state + robust pickGoogleAccount (fix saved-card click) */
(function(){
'use strict';
function normE(e){ try{ return window.__normE12?window.__normE12(e):String(e||'').trim().toLowerCase(); }catch(x){ return String(e||'').trim().toLowerCase(); } }
// 1) expose inline-script bindings onto window for external files
try{ if(typeof DB!=='undefined' && !window.DB) window.DB=DB; }catch(e){}
try{ if(typeof state!=='undefined' && !window.state) window.state=state; }catch(e){}
try{ if(typeof TBL!=='undefined' && !window.TBL) window.TBL=TBL; }catch(e){}
try{ if(typeof closeAuth==='function' && !window.closeAuth) window.closeAuth=closeAuth; }catch(e){}
try{ if(typeof refreshAuthUI==='function' && !window.refreshAuthUI) window.refreshAuthUI=refreshAuthUI; }catch(e){}
try{ if(typeof updateDash==='function' && !window.updateDash) window.updateDash=updateDash; }catch(e){}
try{ if(typeof toast==='function' && !window.toast) window.toast=toast; }catch(e){}
function okToast(m){ try{ if(typeof toast==='function'){ toast(m); return; } if(window.toast){ window.toast(m); return; } }catch(e){} try{ alert(m); }catch(x){} }
function getVault(){ try{ if(window.__vaultRead) return window.__vaultRead(); }catch(e){} try{ var v=JSON.parse(localStorage.getItem('daa_google_vault_v1')||'[]'); return Array.isArray(v)?v:[]; }catch(x){ return []; } }
function getDB(){ try{ if(window.DB) return window.DB; }catch(e){} try{ if(typeof DB!=='undefined') return DB; }catch(x){} return null; }
function getState(){ try{ if(window.state) return window.state; }catch(e){} try{ if(typeof state!=='undefined') return state; }catch(x){} return null; }
window.pickGoogleAccount=function(email){
  try{
    var em=normE(email), acc=null, v=getVault();
    for(var i=0;i<v.length;i++){ if(normE(v[i].email)===em){ acc=v[i]; break; } }
    if(!acc){ okToast('الحساب غير موجود — أدخل بريداً جديداً بالأسفل.'); return false; }
    var u=null;
    try{ if(window.__ensureGoogleUser) u=window.__ensureGoogleUser(acc.name,acc.email); }catch(x){ u=null; }
    var D=getDB();
    if(!u && D){
      try{ u=D.one('users',function(x){ return normE(x.email)===em; }); }catch(x){ u=null; }
      if(!u){ u={id:'u'+Date.now(),name:acc.name,email:em,role:'student',provider:'google',verified:true,joined:Date.now()}; try{ D.insert('users',u); }catch(x){} }
    }
    if(!u) u={id:'u'+Date.now(),name:acc.name,email:em,role:'student',provider:'google',verified:true,joined:Date.now()};
    // login (same path as fresh google login)
    try{ if(window.__loginGoogleUser){ window.__loginGoogleUser(u); return true; } }catch(x){}
    var st=getState();
    try{ if(st){ st.user={name:u.name,email:u.email,provider:'google',verified:true}; st.isAdmin=false; } }catch(x){}
    try{ if(D) D.write('session',{email:u.email,provider:'google',at:Date.now()}); }catch(x){}
    /* v12f-fix: keep daa_session_v1 — deleting it logs the user out on refresh */
    try{ if(typeof loadProgressNow==='function') loadProgressNow(); }catch(x){}
    try{ if(window.DAA_restore) window.DAA_restore(); }catch(x){}
    try{ if(window.DAA7&&window.DAA7.load) window.DAA7.load(); }catch(x){}
    try{ if(typeof closeAuth==='function') closeAuth(); else if(window.closeAuth) window.closeAuth(); }catch(x){}
    try{ var gm=document.getElementById('google-modal'); if(gm) gm.classList.add('hidden'); }catch(x){}
    try{ var am=document.getElementById('auth-modal'); if(am) am.classList.add('hidden'); }catch(x){}
    try{ if(typeof refreshAuthUI==='function') refreshAuthUI(); else if(window.refreshAuthUI) window.refreshAuthUI(); }catch(x){}
    try{ if(typeof renderSyllabus==='function') renderSyllabus(); }catch(x){}
    try{ if(typeof updateDash==='function') updateDash(); else if(window.updateDash) window.updateDash(); }catch(x){}
    okToast('تم الدخول عبر Google — أهلاً '+String(u.name||'').split(' ').slice(0,2).join(' ')+'!');
    return true;
  }catch(err){ okToast('تعذر فتح الحساب — حدّث الصفحة وحاول مجدداً.'); return false; }
};
console.log('DAA v12e loaded');
})();