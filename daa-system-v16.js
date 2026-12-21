/* DAA v16 — session persistence: backup mirror + storage-op tracing + late authoritative restore
   Symptoms: refresh logs the user out though localStorage works (offer timer persists).
   Hardening: (1) mirror daa_session_v1 to daa_session_bak_v1 on every DB.write('session');
   (2) trace SET/REMOVE on daa_session keys into window.__DAA_DIAG (finds any deleter);
   (3) authoritative restore (primary then backup, case-insensitive user match) at
       parse + DOMContentLoaded + after v11's 600ms guest wipe + late timers + pageshow. */
(function(){
'use strict';
var SKEY='daa_session_v1', BAK='daa_session_bak_v1', UKEY='daa_users_v2';
var DIAG=[];
function log(m){ try{ DIAG.push(new Date().toISOString().slice(11,19)+' '+m); if(DIAG.length>150) DIAG.shift(); }catch(e){} try{ console.log('[DAA16]', m); }catch(e){} }
window.__DAA_DIAG=function(){ return DIAG.slice(); };
function normE(e){ return String(e||'').trim().toLowerCase(); }
/* 1) trace session-key storage ops to catch any deleter */
try{
  var _set=Storage.prototype.setItem, _rem=Storage.prototype.removeItem;
  Storage.prototype.setItem=function(k,v){
    try{ if(String(k).indexOf('daa_session')===0) log('SET '+k+' = '+String(v).slice(0,90)); }catch(e){}
    return _set.apply(this, arguments);
  };
  Storage.prototype.removeItem=function(k){
    try{ if(String(k).indexOf('daa_session')===0){ var st=''; try{ st=String(new Error().stack||'').slice(0,300); }catch(e){} log('REMOVE '+k+' | '+st); } }catch(e){}
    return _rem.apply(this, arguments);
  };
}catch(e){ log('storage-hook failed'); }
/* 2) mirror session writes to backup key */
try{
  var _DB=null; try{ _DB=DB; }catch(e){ _DB=null; }
  if(_DB && _DB.write && !_DB.write.__v16){
    var _w=_DB.write.bind(_DB);
    _DB.write=function(k,v){
      var r=_w(k,v);
      try{
        if(k==='session'){
          if(v) { try{ localStorage.setItem(BAK, JSON.stringify(v)); }catch(e){} }
          else { try{ localStorage.removeItem(BAK); }catch(e){} }
        }
      }catch(e){}
      return r;
    };
    _DB.write.__v16=true; log('session mirror armed');
  }
}catch(e){ log('mirror failed'); }
function readKey(k){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):null; }catch(e){ return null; } }
function findUser(em){
  try{
    var us=JSON.parse(localStorage.getItem(UKEY)||'[]');
    for(var i=0;i<us.length;i++){ if(normE(us[i].email)===em) return us[i]; }
  }catch(e){}
  return null;
}
function authRestore(reason){
  try{
    var sess=readKey(SKEY), via='primary';
    if(!sess||!sess.email){ sess=readKey(BAK); via='backup'; }
    if(!sess||!sess.email){ log('restore('+reason+') no session key'); return false; }
    var em=normE(sess.email), u=findUser(em);
    if(!u){ log('restore('+reason+') user not found: '+em); return false; }
    var st=null; try{ st=state; }catch(e){ try{ st=window.state; }catch(e2){} }
    if(!st){ log('restore('+reason+') no state'); return false; }
    st.user={name:u.name, email:u.email, provider:u.provider||'email', verified:u.verified!==false};
    st.isAdmin=(u.role==='admin');
    try{ if(typeof loadProgressNow==='function') loadProgressNow(); }catch(e){}
    try{ if(window.DAA_restore) window.DAA_restore(); }catch(e){}
    try{ if(typeof refreshAuthUI==='function') refreshAuthUI(); }catch(e){}
    try{ if(typeof renderSyllabus==='function') renderSyllabus(); }catch(e){}
    try{ if(window.DAA_paint) window.DAA_paint(); }catch(e){}
    try{ if(typeof updateDash==='function') updateDash(); }catch(e){}
    log('restore('+reason+') OK via '+via+' as '+em);
    return true;
  }catch(e){ log('restore('+reason+') threw'); return false; }
}
function maybe(reason){
  try{
    var st=null; try{ st=state; }catch(e){ try{ st=window.state; }catch(e2){} }
    var sess=readKey(SKEY); if(!sess||!sess.email) sess=readKey(BAK);
    if(sess&&sess.email){
      var em=normE(sess.email);
      if(!st||!st.user||normE(st.user.email)!==em) authRestore(reason);
    }
  }catch(e){}
}
window.__authRestore=authRestore;
maybe('parse');
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',function(){
    setTimeout(function(){ maybe('dom'); },80);
    setTimeout(function(){ maybe('post-v11'); },750);
    setTimeout(function(){ maybe('late1'); },1400);
    setTimeout(function(){ maybe('late2'); },2600);
  });
}else{
  setTimeout(function(){ maybe('now'); },80);
  setTimeout(function(){ maybe('late1'); },700);
  setTimeout(function(){ maybe('late2'); },1800);
}
try{ window.addEventListener('load',function(){ setTimeout(function(){ maybe('load'); },350); }); }catch(e){}
try{ window.addEventListener('pageshow',function(){ setTimeout(function(){ maybe('pageshow'); },120); }); }catch(e){}
log('v16 armed');
})();
