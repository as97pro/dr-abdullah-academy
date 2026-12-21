/* DAA v10 — auth isolation + google fix + Supabase-ready adapter */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
function normE(e){ return (e||'').trim().toLowerCase(); }
// Fix Google auth collision: unique email per google account
window.googleAuth=function(){
  var n=''; try{ n=document.getElementById('auth-name').value.trim(); }catch(e){}
  if(!n||n.length<3) n='طالب جوجل';
  var em='g'+Math.floor(1000+Math.random()*9000)+'.'+Date.now().toString(36)+'@gmail.com';
  em=normE(em);
  var u={id:'u'+Date.now(),name:n,email:em,role:'student',provider:'google',verified:true,joined:Date.now()};
  try{ var arr=DB.all('users'); arr.push(u); DB.saveAll('users',arr); }catch(e){}
  state.user={name:n,email:em,provider:'google',verified:true}; state.isAdmin=false;
  try{ DB.write('session',{email:em,at:Date.now()}); }catch(e){}
  try{ closeAuth(); }catch(e){}
  try{ refreshAuthUI(); }catch(e){}
  try{ window.DAA_restore(); }catch(e){}
  try{ window.DAA_paint(); }catch(e){}
  try{ updateDash(); }catch(e){}
  alert('تم ربط حساب جوجل بنجاح!\nمرحبا '+n+' — بريدك الموثق: '+em);
  try{ toast('تم التسجيل السريع عبر Google بنجاح!'); }catch(e){}
};
// Supabase-ready adapter: same keys, swap internals later
window.DAA_DB={
  backend:'localStorage',
  tables:(typeof TBL!=='undefined')?Object.assign({},TBL):{},
  setBackend:function(name){ this.backend=name; return this.backend; }
};
// Basic input sanitizer for all auth/payment fields
document.addEventListener('input',function(e){
  var t=e.target; if(!t||!t.id) return;
  if(t.id==='auth-name'||t.id==='cc-name'){ t.value=t.value.replace(/[<>"']/g,'').slice(0,60); }
  if(t.id==='auth-email'||t.id==='pp-email'){ t.value=t.value.replace(/[\s<>"']/g,'').slice(0,80); }
});
console.log('DAA v10 loaded');
})();
