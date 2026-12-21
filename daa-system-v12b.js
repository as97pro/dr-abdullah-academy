/* DAA v12b — Google account chooser (Udemy style, part 2 of 3) */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
function normE(e){ return window.__normE12?window.__normE12(e):(e||'').trim().toLowerCase(); }
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function paintGoogleAccounts(){
  var box=document.getElementById('google-accounts'); if(!box) return;
  var v=window.__vaultRead?window.__vaultRead():[];
  var h='';
  if(v.length){
    h+='<div class="text-xs font-black text-slate-500 mb-1">اختر حساباً للمتابعة</div>';
    for(var i=0;i<v.length;i++){
      var a=v[i], nm=esc(a.name), em=esc(a.email);
      var ch=esc(String(a.name||'ط').trim().charAt(0)||'ط');
      h+='<button onclick="pickGoogleAccount(\''+em+'\')" class="w-full border-2 border-slate-200 rounded-2xl px-4 py-3 flex items-center gap-3 hover:border-blue-500 text-right">'
        +'<span class="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-lg">'+ch+'</span>'
        +'<span class="flex-1"><span class="block font-black">'+nm+'</span>'
        +'<span class="block text-xs text-slate-500" dir="ltr" style="text-align:right">'+em+'</span></span></button>';
    }
    h+='<button onclick="googleUseAnother()" class="w-full border-2 border-dashed border-slate-300 rounded-2xl px-4 py-3 mt-2 font-black text-slate-600">+ استخدام حساب آخر</button>';
  } else {
    h+='<p class="text-xs font-bold text-slate-400 text-center bg-slate-50 rounded-2xl py-3">لا حسابات محفوظة — أدخل Gmail بالأسفل</p>';
  }
  box.innerHTML=h;
  var inp=document.getElementById('google-email'); if(inp) inp.value='';
  var row=document.getElementById('google-new-row');
  if(row) row.classList.toggle('hidden',v.length>0);
}
function confirmGoogleEmail(rawEmail,rawName){
  var e=normE(rawEmail||'');
  if(!/^[a-zA-Z0-9._%+\-]+@gmail\.com$/.test(e)){ try{ toast('أدخل بريد Gmail صحيح.'); }catch(x){} return false; }
  var nm=String(rawName||'').trim();
  if(nm.length<3){
    nm=e.split('@')[0].replace(/[._\-+]+/g,' ');
    if(nm.length<3) nm='طالب جوجل';
  }
  nm=nm.replace(/[<>"']/g,'').slice(0,60);
  window.__loginGoogleUser(window.__ensureGoogleUser(nm,e));
  return true;
}
window.googleAuth=function(){
  var m=document.getElementById('google-modal');
  if(!m){ var e=prompt('أدخل بريد Gmail:',''); if(e) confirmGoogleEmail(e,''); return; }
  paintGoogleAccounts();
  m.classList.remove('hidden');
};
window.googleSignup=window.googleAuth;
window.pickGoogleAccount=function(email){
  var v=window.__vaultRead?window.__vaultRead():[];
  var em=normE(email), acc=null;
  for(var i=0;i<v.length;i++){ if(normE(v[i].email)===em){ acc=v[i]; break; } }
  if(!acc){ try{ toast('الحساب غير موجود.'); }catch(e){} return; }
  window.__loginGoogleUser(window.__ensureGoogleUser(acc.name,acc.email));
};
window.googleUseAnother=function(){
  var row=document.getElementById('google-new-row');
  if(row) row.classList.remove('hidden');
  var inp=document.getElementById('google-email');
  if(inp){ inp.value=''; inp.focus(); }
  try{ toast('أدخل اسمك وبريد Gmail الجديد.'); }catch(e){}
};
window.confirmGoogle=function(){
  var inp=document.getElementById('google-email');
  var nm=document.getElementById('google-new-name');
  confirmGoogleEmail(inp?inp.value:'',nm?nm.value:'');
};
function enhance(){
  safe(function(){
    if(document.getElementById('google-new-row')) return;
    var inp=document.getElementById('google-email');
    if(!inp||!inp.parentNode) return;
    var row=document.createElement('div');
    row.id='google-new-row'; row.className='mt-3 hidden';
    row.innerHTML='<input id="google-new-name" class="w-full border-2 border-slate-200 rounded-xl px-4 py-3 font-bold" placeholder="الاسم الكامل (للحساب الجديد)">';
    inp.parentNode.parentNode.insertBefore(row,inp.parentNode.nextSibling);
  })();
}
document.addEventListener('DOMContentLoaded',function(){ setTimeout(enhance,300); });
enhance();
console.log('DAA v12b loaded');
})();
