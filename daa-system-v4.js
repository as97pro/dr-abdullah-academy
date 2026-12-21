/* DAA SYSTEM v4 - الشهادات والتوثيق والادارة المتقدمة (فوق v2+v3 المستقر) */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
var T4 = { certs:'daa_certs_v1', verify:'daa_verify_v1' };
DB.all4 = function(k){ try{ var v = localStorage.getItem(T4[k]); return v ? JSON.parse(v) : []; }catch(e){ return []; } };
DB.save4 = function(k, a){ try{ localStorage.setItem(T4[k], JSON.stringify(a)); }catch(e){} };
function certCode(){ return 'ABD-2026-'+Math.floor(100000+Math.random()*899999); }
/* عند اعتماد الدكتور: توليد شهادة + رقم توثيق + اشعار */
var _rev = window.reviewCert;
window.reviewCert = function(idx, ok){
  _rev(idx, ok);
  safe(function(){
    var r = certRequests[idx]; if(!r) return;
    if(ok){
      var cs = DB.all4('certs');
      var ex = null;
      for(var i=0;i<cs.length;i++){ if(cs[i].email===r.email) ex = cs[i]; }
      if(!ex){
        var c = {id:'ct'+Date.now(), name:r.name, email:r.email, code:certCode(), progress:r.progress, quiz:r.quizScore, at:Date.now()};
        cs.unshift(c); DB.save4('certs', cs);
        notifyUserV4(r.email, 'تم اعتماد شهادتك! رقم التوثيق: '+c.code);
      }
    } else {
      notifyUserV4(r.email, 'تم رفض طلب الشهادة - حسن مستواك واعد الطلب.');
    }
  });
};
function notifyUserV4(email, msg){
  safe(function(){
    var a = DB.all3 ? DB.all3('notif') : [];
    a.push({id:'n'+Date.now(), to:email, msg:msg, read:false, at:Date.now()});
    DB.save3('notif', a);
  });
}
/* صفحة شهاداتي: عرض الشهادة + تحميل + تحقق */
var _mc = window.renderMyCerts;
window.renderMyCerts = function(){
  _mc();
  safe(function(){
    if(!state.user) return;
    var box = document.getElementById('my-certs-content'); if(!box) return;
    var cs = DB.all4('certs'), mine = null;
    for(var i=0;i<cs.length;i++){ if(cs[i].email===state.user.email) mine = cs[i]; }
    if(!mine) return;
    var d = document.createElement('div');
    d.className = 'max-w-2xl mx-auto mt-6 bg-white rounded-3xl border p-8 text-center';
    d.innerHTML = '<div class="font-black text-lg">شهادتك المعتمدة</div>'
      + '<div class="cert-paper rounded-2xl p-6 mt-4"><div class="font-black text-xl">'+mine.name+'</div>'
      + '<div class="text-sm font-bold text-slate-500 mt-1">الدورة الشاملة في تحليل الدوائر (AC/DC)</div>'
      + '<div class="font-black mt-2" dir="ltr">'+mine.code+'</div></div>'
      + '<div class="flex gap-2 justify-center mt-4 flex-wrap">'
      + '<button onclick="go(\'cert\')" class="btn-gold font-black px-6 py-3 rounded-full">فتح الشهادة</button>'
      + '<button onclick="printCert()" class="bg-navy-900 text-white font-black px-6 py-3 rounded-full">طباعة / PDF</button>'
      + '<button onclick="verifyCert(\''+mine.code+'\')" class="bg-slate-100 font-black px-6 py-3 rounded-full">تحقق من الرقم</button></div>';
    box.appendChild(d);
  });
};
window.printCert = function(){ window.print(); };
window.verifyCert = function(code){
  var cs = DB.all4('certs'), f = null;
  for(var i=0;i<cs.length;i++){ if(cs[i].code===code) f = cs[i]; }
  if(f) alert('شهادة صالحة ومعتمدة\n\nالاسم: '+f.name+'\nالرقم: '+f.code+'\nالتاريخ: '+new Date(f.at).toLocaleDateString('ar-EG'));
  else alert('الرقم غير موجود في سجلات الاكاديمية.');
};
/* تحقق علني برقم: حقل في صفحة الشهادات للزوار */
setTimeout(function(){
  safe(function(){
    var box = document.getElementById('my-certs-content');
    if(box && !document.getElementById('pub-verify')){
      var d = document.createElement('div');
      d.id = 'pub-verify';
      d.className = 'max-w-2xl mx-auto mt-6 bg-slate-50 border-2 border-dashed border-slate-300 rounded-3xl p-6 text-center';
      d.innerHTML = '<div class="font-black">تحقق علني من شهادة (لاصحاب العمل)</div>'
        + '<div class="flex gap-2 mt-3"><input id="verify-input" dir="ltr" class="flex-1 border-2 border-slate-200 rounded-xl px-4 py-2.5 font-black text-left" placeholder="ABD-2026-XXXXXX">'
        + '<button onclick="verifyCert(document.getElementById(\'verify-input\').value.trim())" class="bg-navy-900 text-white font-black px-6 py-2.5 rounded-xl">تحقق</button></div>';
      box.parentNode.insertBefore(d, box.nextSibling);
    }
  });
}, 1500);
console.log('%cDAA v4 certs loaded', 'font-weight:bold;color:purple');
})();
