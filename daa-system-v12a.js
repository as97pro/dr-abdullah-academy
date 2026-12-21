/* DAA v12a — Google vault + per-account login (part 1 of 3) */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
function normE(e){ return (e||'').trim().toLowerCase(); }
var VKEY='daa_google_vault_v1';
function vaultRead(){
  try{ var v=JSON.parse(localStorage.getItem(VKEY)||'[]'); return Array.isArray(v)?v:[]; }catch(e){ return []; }
}
function vaultWrite(v){ try{ localStorage.setItem(VKEY,JSON.stringify(v)); }catch(e){} }
function vaultUpsert(name,email){
  var v=vaultRead(), em=normE(email), found=null, i;
  for(i=0;i<v.length;i++){ if(normE(v[i].email)===em){ found=v[i]; break; } }
  if(found){ found.name=name; found.lastAt=Date.now(); found.uses=(found.uses||1)+1; }
  else { found={name:name,email:em,provider:'google',firstAt:Date.now(),lastAt:Date.now(),uses:1}; v.push(found); }
  v.sort(function(a,b){ return (b.lastAt||0)-(a.lastAt||0); });
  vaultWrite(v); return found;
}
function ensureGoogleUser(name,email){
  email=normE(email);
  var u=null;
  try{ u=DB.one('users',function(x){ return normE(x.email)===email; }); }catch(e){}
  if(!u){
    u={id:'u'+Date.now()+Math.floor(Math.random()*999),name:name,email:email,
       role:'student',provider:'google',verified:true,joined:Date.now()};
    try{ DB.insert('users',u); }catch(e){}
  } else {
    try{ DB.update('users',u.id,{name:name,verified:true,provider:'google'}); u.name=name; u.verified=true; }catch(e){}
  }
  vaultUpsert(name,email);
  return u;
}
function loginGoogleUser(u){
  state.user={name:u.name,email:u.email,provider:'google',verified:true};
  state.isAdmin=false;
  try{ DB.write('session',{email:u.email,provider:'google',at:Date.now()}); }catch(e){}
  /* v12f-fix: DO NOT delete daa_session_v1 here — it is the persisted login */
  safe(function(){ state.doneLessons=new Set([]); state.quizAnswers={}; state.myEnrollments=[]; state.enrolled=false; })();
  safe(function(){ if(typeof loadProgressNow==='function') loadProgressNow(); })();
  safe(function(){ if(window.DAA_restore) window.DAA_restore(); })();
  safe(function(){ if(window.DAA7&&window.DAA7.load) window.DAA7.load(); })();
  try{ closeAuth(); }catch(e){}
  try{ var gm=document.getElementById('google-modal'); if(gm) gm.classList.add('hidden'); }catch(e){}
  try{ refreshAuthUI(); }catch(e){}
  safe(function(){ if(typeof renderSyllabus==='function') renderSyllabus(); })();
  safe(function(){ if(window.DAA_paint) window.DAA_paint(); })();
  try{ updateDash(); }catch(e){}
  try{ toast('تم الدخول عبر Google — أهلاً '+String(u.name).split(' ').slice(0,2).join(' ')+'!'); }catch(e){}
}
window.__vaultRead=vaultRead;
window.__ensureGoogleUser=ensureGoogleUser;
window.__loginGoogleUser=loginGoogleUser;
window.__normE12=normE;
console.log('DAA v12a loaded');
})();
