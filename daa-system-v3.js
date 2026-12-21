/* DAA SYSTEM v3 (clean) - market additions over stable v2 */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
var T3 = { wishlist:'daa_wishlist_v1', reviews:'daa_reviews_v1', coupons:'daa_coupons_v1', announce:'daa_announce_v1', discuss:'daa_discuss_v1', bundles:'daa_bundles_v1', notif:'daa_notif_v1' };
DB.all3 = function(k){ try{ var v = localStorage.getItem(T3[k]); return v ? JSON.parse(v) : []; }catch(e){ return []; } };
DB.save3 = function(k, a){ try{ localStorage.setItem(T3[k], JSON.stringify(a)); }catch(e){} };
function seedV3(){
  if(!DB.all3('coupons').length) DB.save3('coupons', [
    {id:'cp-welcome', code:'WELCOME20', pct:20, max:100, used:0, active:true},
    {id:'cp-elec', code:'ELEC15', pct:15, max:50, used:0, active:true}
  ]);
  if(!DB.all3('bundles').length) DB.save3('bundles', [
    {id:'bd-power', title:'باقة مهندس القوى الشامل', desc:'3 دورات بسعر مخفض', courseIds:['circuits','machines','power'], price:5500, old:7300, published:true}
  ]);
  if(!DB.all3('reviews').length) DB.save3('reviews', [
    {id:'rv1', courseId:'circuits', email:'demo@student.com', name:'م. سارة', stars:5, text:'شرح يخلي المعقد بديهي.', approved:true, at:Date.now()-86400000},
    {id:'rv2', courseId:'circuits', email:'demo2@student.com', name:'م. يوسف', stars:5, text:'الاختبارات كشفت نقاط ضعفي.', approved:true, at:Date.now()-43200000}
  ]);
  if(!DB.all3('announce').length) DB.save3('announce', [
    {id:'an1', title:'لقاء مباشر شهري', body:'لقاء الأسئلة المفتوحة — الجمعة 8 مساء بتوقيت القاهرة.', at:Date.now()-7200000}
  ]);
}
function inWish(cid){ if(!state.user) return false; return DB.all3('wishlist').some(function(w){ return w.email===state.user.email && w.courseId===cid; }); }
function courseAvg(cid){
  var rs = DB.all3('reviews').filter(function(r){ return r.courseId===cid && r.approved; });
  if(!rs.length) return {avg:'4.8', count:0};
  var s = 0; rs.forEach(function(r){ s += r.stars; });
  return {avg:(s/rs.length).toFixed(1), count:rs.length};
}
window.toggleWish = function(cid){
  if(!state.user){ toast('سجل الدخول لحفظ المفضلة.'); openAuth(); return; }
  var a = DB.all3('wishlist'), i = -1;
  for(var k=0;k<a.length;k++){ if(a[k].email===state.user.email && a[k].courseId===cid) i = k; }
  if(i>=0){ a.splice(i,1); toast('ازيلت من المفضلة.'); }
  else { a.push({id:'w'+Date.now(), email:state.user.email, courseId:cid, at:Date.now()}); toast('اضيفت الى المفضلة'); }
  DB.save3('wishlist', a);
  safe(function(){ renderCourses(state.courseFilter, true); });
};
window.openReview = function(cid){
  if(!state.user){ toast('سجل الدخول لتقييم الدورة.'); openAuth(); return; }
  var s = prompt('قيم الدورة من 1 الى 5 نجوم:', '5'); if(!s) return;
  var st = Math.max(1, Math.min(5, parseInt(s,10)||5));
  var tx = prompt('اكتب مراجعتك (اختياري):', '')||'';
  var a = DB.all3('reviews');
  a.push({id:'rv'+Date.now(), courseId:cid, email:state.user.email, name:state.user.name, stars:st, text:tx, approved:false, at:Date.now()});
  DB.save3('reviews', a);
  toast('شكرا! تقييمك قيد اعتماد الدكتور.');
};
function notifyAdmin(msg){ var a = DB.all3('notif'); a.push({id:'n'+Date.now(), to:'admin', msg:msg, read:false, at:Date.now()}); DB.save3('notif', a); }
function notifyUser(email, msg){ var a = DB.all3('notif'); a.push({id:'n'+Date.now(), to:email, msg:msg, read:false, at:Date.now()}); DB.save3('notif', a); }
function unreadCount(){
  if(!state.user) return 0;
  var n = 0;
  DB.all3('notif').forEach(function(x){ if(!x.read && (x.to===state.user.email || (state.isAdmin && x.to==='admin'))) n++; });
  return n;
}
function renderBell(){
  var area = document.getElementById('auth-area'); if(!area || !state.user) return;
  if(document.getElementById('notif-bell')) return;
  var d = document.createElement('button');
  d.id = 'notif-bell'; d.className = 'relative w-9 h-9 rounded-full bg-slate-100 font-black text-sm';
  d.setAttribute('onclick','openNotif()'); d.title = 'الاشعارات';
  d.innerHTML = 'N<span id="notif-count" class="absolute -top-1 -left-1 bg-red-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center">'+unreadCount()+'</span>';
  area.insertBefore(d, area.firstChild);
}
window.openNotif = function(){
  var list = DB.all3('notif').filter(function(x){ return state.user && (x.to===state.user.email || (state.isAdmin && x.to==='admin')); }).slice().reverse().slice(0,10);
  var msg = list.length ? list.map(function(x){ return '- '+x.msg; }).join('\n') : 'لا اشعارات جديدة.';
  alert('الاشعارات:\n\n'+msg);
  var a = DB.all3('notif');
  for(var i=0;i<a.length;i++){ if(state.user && (a[i].to===state.user.email || (state.isAdmin && a[i].to==='admin'))) a[i].read = true; }
  DB.save3('notif', a);
  safe(function(){ refreshAuthUI(); });
};

window.renderWishlistPage = function(){
  var box = document.getElementById('exams-content'); if(!box) return;
  if(!state.user){ box.innerHTML = '<div class="bg-white rounded-3xl border p-10 text-center"><div class="font-black text-xl">سجل الدخول اولا</div></div>'; return; }
  var ids = DB.all3('wishlist').filter(function(w){ return w.email===state.user.email; }).map(function(w){ return w.courseId; });
  if(!ids.length){ box.innerHTML = '<div class="bg-white rounded-3xl border p-10 text-center"><div class="font-black text-xl mt-3">قائمتك فارغة</div></div>'; return; }
  var list = allCoursesAdmin().filter(function(c){ return ids.indexOf(c.id)>-1; });
  var h = '<h2 class="font-black text-xl mb-4">مفضلاتي ('+list.length+')</h2><div class="grid md:grid-cols-2 gap-4">';
  list.forEach(function(c){ h += '<div class="bg-white rounded-3xl border p-6"><h3 class="font-black">'+c.title+'</h3><div class="flex gap-2 mt-3"><button onclick="go(\'detail\')" class="btn-gold font-black text-xs px-5 py-2 rounded-full">عرض</button><button onclick="toggleWish(\''+c.id+'\')" class="bg-slate-100 font-black text-xs px-5 py-2 rounded-full">ازالة</button></div></div>'; });
  box.innerHTML = h + '</div>';
};
window.renderMyCoursesPage = function(){
  var box = document.getElementById('exams-content'); if(!box) return;
  if(!state.user){ box.innerHTML = '<div class="bg-white rounded-3xl border p-10 text-center"><div class="font-black text-xl">سجل الدخول اولا</div></div>'; return; }
  var en = DB.find('enroll', function(e){ return e.email===state.user.email; });
  var ann = DB.all3('announce').slice(-3).reverse();
  var h = '<h2 class="font-black text-xl mb-4">دوراتي ('+en.length+')</h2>';
  if(ann.length){
    h += '<div class="bg-gold-400/10 border-2 border-gold-400 rounded-3xl p-5 mb-4"><h3 class="font-black">اعلانات الدكتور</h3>';
    ann.forEach(function(a){ h += '<div class="mt-2 text-sm font-bold">'+a.title+': '+a.body+'</div>'; });
    h += '</div>';
  }
  if(!en.length){ box.innerHTML = h + '<div class="bg-white rounded-3xl border p-10 text-center"><div class="font-black text-xl mt-3">لم تشترك بعد</div></div>'; return; }
  h += '<div class="grid md:grid-cols-2 gap-4">';
  en.forEach(function(e){
    var c = allCoursesAdmin().filter(function(x){ return x.id===e.courseId; })[0];
    if(!c) return;
    h += '<div class="bg-white rounded-3xl border p-6"><h3 class="font-black">'+c.title+'</h3>'
      + '<div class="flex gap-2 mt-4"><button onclick="go(\'detail\')" class="bg-green-600 text-white font-black text-xs px-5 py-2.5 rounded-full">اكمل التعلم</button>'
      + '<button onclick="go(\'exams\')" class="bg-navy-900 text-white font-black text-xs px-5 py-2.5 rounded-full">الامتحانات</button></div></div>';
  });
  box.innerHTML = h + '</div>';
};


function findCoupon(code){
  code = (code||'').trim().toUpperCase();
  var cs = DB.all3('coupons');
  for(var i=0;i<cs.length;i++){ if(cs[i].code===code && cs[i].active && (cs[i].used||0)<cs[i].max) return cs[i]; }
  return null;
}
window.applyCoupon = function(){
  var inp = document.getElementById('coupon-code');
  var msg = document.getElementById('coupon-msg');
  var c = findCoupon(inp ? inp.value : '');
  if(!c){ if(msg){ msg.textContent = 'الكود غير صالح.'; } return; }
  state.coupon = c;
  if(msg){ msg.textContent = 'تم تطبيق خصم '+c.pct+'%'; }
  toast('تم تطبيق الكوبون: خصم '+c.pct+'%');
};
function ensureCouponBox(){
  var btn = document.getElementById('pay-btn'); if(!btn || document.getElementById('coupon-code')) return;
  var d = document.createElement('div');
  d.className = 'mt-4 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-4';
  d.innerHTML = '<label class="block text-sm font-black">كود الخصم (جرب WELCOME20)</label>'
    + '<div class="flex gap-2 mt-2"><input id="coupon-code" dir="ltr" class="flex-1 border-2 border-slate-200 rounded-xl px-4 py-2.5 font-black text-left" placeholder="WELCOME20">'
    + '<button onclick="applyCoupon()" class="bg-navy-900 text-white font-black px-5 py-2.5 rounded-xl text-sm">تطبيق</button></div>'
    + '<div id="coupon-msg" class="text-xs font-black mt-2"></div>';
  btn.parentNode.insertBefore(d, btn);
}

function ensureBundles(){
  /* [2025-11-11] الباقات أُزيلت من صفحة الدورات بقرار صاحب المنصة (تزحم ولا قيمة لها الآن).
     البيانات تبقى في DB (لا حذف بيانات) — لإعادتها مستقبلاً: عكّس هذه الدالة فقط. */
  var old = document.getElementById('bundle-box'); if (old) old.remove();
  return;
}
window.buyBundle = function(id){
  if(!state.user){ toast('سجل الدخول اولا.'); openAuth(); return; }
  var bs = DB.all3('bundles'), b = null;
  for(var i=0;i<bs.length;i++){ if(bs[i].id===id) b = bs[i]; }
  if(!b) return;
  b.courseIds.forEach(function(cid){
    if(!DB.one('enroll', function(e){ return e.email===state.user.email && e.courseId===cid; }))
      DB.insert('enroll', {email:state.user.email, courseId:cid, at:Date.now(), via:'bundle'});
  });
  state.enrolled = true; updateDash();
  toast('تم تفعيل الباقة!');
  go('courses');
};
var _go3 = window.go;
window.go = function(view){
  if(view==='wishlist' || view==='mycourses'){
    window.CURRENT_VIEW = view;
    document.querySelectorAll('.view').forEach(function(v){ v.classList.remove('active'); v.style.display='none'; });
    var el = document.getElementById('view-exams');
    if(el){ el.classList.add('active'); el.style.display='block'; }
    try{ if(('#'+view)!==location.hash) history.replaceState(null,'','#'+view); }catch(e){}
    window.scrollTo(0,0);
    setTimeout(function(){ safe(function(){ if(view==='wishlist') renderWishlistPage(); else renderMyCoursesPage(); }); }, 60);
    return;
  }
  return _go3(view);
};
seedV3();
var _ref3 = window.refreshAuthUI;
window.refreshAuthUI = function(){ _ref3(); safe(function(){ renderBell(); }); };
setTimeout(function(){ safe(function(){ ensureCouponBox(); }); safe(function(){ ensureBundles(); }); }, 1200);
document.addEventListener('DOMContentLoaded', function(){
  setTimeout(function(){ safe(function(){ ensureCouponBox(); }); safe(function(){ ensureBundles(); }); }, 800);
});
})();

