/* DAA v12d — Google Continue button robust fix (part 4 of 3) */
(function(){
'use strict';
function normE(e){ try{ return window.__normE12?window.__normE12(e):(e||'').trim().toLowerCase(); }catch(x){ return (e||'').trim().toLowerCase(); } }
function showErr(msg){
  var box=document.getElementById('google-err');
  if(!box){
    var inp=document.getElementById('google-email');
    box=document.createElement('div');
    box.id='google-err';
    box.style.cssText='margin-top:8px;background:#FEF2F2;border:2px solid #FCA5A5;color:#B91C1C;font-weight:800;font-size:12px;border-radius:12px;padding:8px 12px;text-align:center';
    if(inp&&inp.parentNode) inp.parentNode.appendChild(box);
    else return;
  }
  box.textContent=msg; box.style.display='block';
  try{ var m=document.getElementById('google-modal'); if(m){ m.classList.remove('hidden'); } }catch(e){}
  try{ var inp2=document.getElementById('google-email'); if(inp2){ inp2.style.borderColor='#EF4444'; inp2.focus(); } }catch(e){}
}
function hideErr(){ try{ var b=document.getElementById('google-err'); if(b) b.style.display='none'; }catch(e){} }
function okToast(m){ try{ if(typeof toast==='function'){ toast(m); return; } }catch(e){} try{ alert(m); }catch(x){} }
// يقبل أي بريد صحيح (Gmail مفضل لكن ليس إجباري) — حتى لا يبدو الزر ميتاً
function robustConfirm(rawEmail,rawName){
  hideErr();
  var e=normE(rawEmail||'');
  if(!e){ showErr('اكتب بريدك الإلكتروني أولاً ثم اضغط متابعة.'); okToast('اكتب بريدك الإلكتروني أولاً.'); return false; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)){ showErr('صيغة البريد غير صحيحة — مثال: you@gmail.com'); okToast('صيغة البريد غير صحيحة.'); return false; }
  var nm=String(rawName||'').trim().replace(/[<>"']/g,'').slice(0,60);
  if(nm.length<2){
    try{ var a=document.getElementById('auth-name'); if(a&&a.value.trim().length>=2) nm=a.value.trim().slice(0,60); }catch(x){}
  }
  if(nm.length<2){ nm=e.split('@')[0].replace(/[._\-+]+/g,' ').trim()||'طالب جوجل'; }
  var u=null;
  try{ u=window.__ensureGoogleUser?window.__ensureGoogleUser(nm,e):null; }catch(x){ u=null; }
  if(!u){
    // fallback مباشر حتى لو DB غير جاهز
    u={id:'u'+Date.now(),name:nm,email:e,role:'student',provider:'google',verified:true,joined:Date.now()};
    try{ if(typeof DB!=='undefined'&&DB&&DB.insert) DB.insert('users',u); }catch(x){}
    try{ if(window.__vaultRead){} }catch(x){}
  }
  try{ if(window.__loginGoogleUser) window.__loginGoogleUser(u); else { state.user={name:u.name,email:u.email,provider:'google',verified:true}; try{closeAuth();}catch(x){} var gm=document.getElementById('google-modal'); if(gm) gm.classList.add('hidden'); try{refreshAuthUI();}catch(x){} try{updateDash();}catch(x){} } }catch(x){ showErr('تعذر الدخول — حدّث الصفحة وحاول مجدداً.'); return false; }
  okToast('تم الدخول عبر Google — أهلاً '+nm.split(' ').slice(0,2).join(' ')+'!');
  return true;
}
window.confirmGoogleEmail=robustConfirm;
window.confirmGoogle=function(){
  var inp=document.getElementById('google-email');
  var nm=document.getElementById('google-new-name');
  return robustConfirm(inp?inp.value:'',nm?nm.value:'');
};
// Enter في حقل البريد = متابعة
document.addEventListener('keydown',function(ev){
  try{
    if(ev.key!=='Enter') return;
    var m=document.getElementById('google-modal');
    if(!m||m.classList.contains('hidden')) return;
    var a=document.activeElement;
    if(a&&(a.id==='google-email'||a.id==='google-new-name')){ ev.preventDefault(); window.confirmGoogle(); }
  }catch(e){}
});
// مسح رسالة الخطأ عند الكتابة
document.addEventListener('input',function(ev){
  try{ if(ev.target&&(ev.target.id==='google-email'||ev.target.id==='google-new-name')) hideErr(); }catch(e){}
});
console.log('DAA v12d loaded');
})();
