/* DAA v5 - cert delivery fix + pro course builder + advanced admin */
(function(){
'use strict';
function safe(fn){ try{ fn(); }catch(e){} }
var T5 = { analytics:'daa_analytics_v1' };
/* 1) تسليم الشهادة برقم التوثيق المخزن (لا رقم عشوائي) */
function myCert(){
  if(!state.user) return null;
  var cs = DB.all4 ? DB.all4('certs') : [];
  for(var i=0;i<cs.length;i++){ if(cs[i].email===state.user.email) return cs[i]; }
  return null;
}
function fillCertView(){
  var c = myCert(); if(!c) return;
  var n = document.getElementById('cert-name'); if(n) n.textContent = c.name;
  var cd = document.getElementById('cert-code'); if(cd) cd.textContent = 'رقم التوثيق: '+c.code;
}
var _go5 = window.go;
window.go = function(view){
  var r = _go5(view);
  if(view==='cert') setTimeout(function(){ safe(fillCertView); }, 80);
  if(view==='admin' && typeof renderAdminContent==='function') setTimeout(renderAdminContent, 80);
  return r;
};
/* 2) منشئ دورات احترافي: حقول كاملة + نشر + صورة */
window.renderAddTab = function(box){
  var editing = !!state.editingCourse;
  var c = editing ? allCoursesAdmin().filter(function(x){ return x.id===state.editingCourse; })[0] : null;
  var v = function(f, d){ return c ? (c[f]!=null?c[f]:d) : d; };
  var cats = [['circuits','دوائر كهربائية'],['machines','آلات كهربائية'],['power','أنظمة القوى']];
  var opts = cats.map(function(k){ return '<option value="'+k[0]+'"'+(v('cat','circuits')===k[0]?' selected':'')+'>'+k[1]+'</option>'; }).join('');
  box.innerHTML = '<div class="bg-white rounded-3xl border p-6 max-w-2xl">'
    + '<h3 class="font-black text-lg">'+(editing?'تعديل الدورة':'دورة جديدة')+'</h3>'
    + '<label class="block text-xs font-black mt-3">العنوان *</label><input id="nc-title" class="input-admin mt-1" value="'+v('title','')+'">'
    + '<label class="block text-xs font-black mt-2">الوصف</label><textarea id="nc-desc" class="input-admin mt-1" rows="3">'+v('desc','')+'</textarea>'
    + '<div class="grid grid-cols-2 gap-2 mt-2"><div><label class="block text-xs font-black">التصنيف</label><select id="nc-cat" class="input-admin mt-1">'+opts+'</select></div>'
    + '<div><label class="block text-xs font-black">الشارة</label><input id="nc-badge" class="input-admin mt-1" value="'+v('badge','جديد')+'"></div></div>'
    + '<div class="grid grid-cols-2 gap-2 mt-2"><div><label class="block text-xs font-black">السعر *</label><input id="nc-price" type="number" class="input-admin mt-1" value="'+v('price',0)+'"></div>'
    + '<div><label class="block text-xs font-black">السعر قبل الخصم</label><input id="nc-old" type="number" class="input-admin mt-1" value="'+v('old',0)+'"></div></div>'
    + '<div class="grid grid-cols-3 gap-2 mt-2"><div><label class="block text-xs font-black">الأيقونة</label><input id="nc-icon" class="input-admin mt-1" value="'+v('icon','X')+'"></div>'
    + '<div><label class="block text-xs font-black">إحصاء meta</label><input id="nc-meta" class="input-admin mt-1" value="'+v('meta','جديدة')+'"></div>'
    + '<div><label class="block text-xs font-black">رابط صورة</label><input id="nc-img" class="input-admin mt-1" value="'+v('img','')+'"></div></div>'
    + '<label class="flex items-center gap-2 mt-3 text-xs font-black"><input type="checkbox" id="nc-pub"'+(v('published',true)?' checked':'')+'> منشور (ظاهر للطلاب)</label>'
    + '<div class="flex gap-2 mt-4">'
    + '<button onclick="saveCourseAdmin()" class="btn-gold font-black px-6 py-2.5 rounded-xl">'+(editing?'حفظ التعديلات':'نشر الدورة')+'</button>'
    + (editing?' <button onclick="cancelEditCourse()" class="bg-slate-100 font-black px-6 py-2.5 rounded-xl">إلغاء</button>':'')
    + '</div></div>';
};
window.saveCourseAdmin = function(){
  var t = (document.getElementById('nc-title').value||'').trim();
  var d = (document.getElementById('nc-desc').value||'').trim();
  var cat = document.getElementById('nc-cat').value;
  var badge = (document.getElementById('nc-badge').value||'').trim()||'جديد';
  var p = parseInt(document.getElementById('nc-price').value, 10);
  var o = parseInt(document.getElementById('nc-old').value, 10) || 0;
  var icon = (document.getElementById('nc-icon').value||'').trim()||'X';
  var meta = (document.getElementById('nc-meta').value||'').trim()||'جديدة';
  var img = (document.getElementById('nc-img').value||'').trim();
  var pub = document.getElementById('nc-pub').checked;
  if(!t || !p){ toast('العنوان والسعر مطلوبان.'); return; }
  if(state.editingCourse){
    var id = state.editingCourse, isBase = false;
    if(typeof COURSES!=='undefined'){ for(var b=0;b<COURSES.length;b++){ if(COURSES[b].id===id) isBase = true; } }
    if(isBase){
      var ov = {}; try{ ov = JSON.parse(localStorage.getItem(TBL.overrides)||'{}'); }catch(e){}
      ov[id] = {title:t, desc:d, cat:cat, badge:badge, price:p, old:o, icon:icon, meta:meta, img:img, published:pub};
      try{ localStorage.setItem(TBL.overrides, JSON.stringify(ov)); }catch(e){}
    } else {
      var arr = DB.all('courses');
      for(var i=0;i<arr.length;i++){ if(arr[i].id===id){ arr[i].title=t; arr[i].desc=d; arr[i].cat=cat; arr[i].badge=badge; arr[i].price=p; arr[i].old=o; arr[i].icon=icon; arr[i].meta=meta; arr[i].img=img; arr[i].published=pub; } }
      DB.saveAll('courses', arr);
    }
    state.editingCourse = null;
  } else {
    var grads = {circuits:'linear-gradient(135deg,#0B1B33,#0891B2)', machines:'linear-gradient(135deg,#1e1b4b,#7c3aed)', power:'linear-gradient(135deg,#052e16,#16a34a)'};
    DB.insert('courses', {id:'c'+Date.now(), cat:cat, badge:badge, icon:icon, grad:grads[cat]||grads.circuits, title:t, desc:d, meta:meta, price:p, old:o||Math.round(p*1.6), img:img, published:pub, rating:'5.0 (0)'});
  }
  state.adminTab = 'courses'; renderAdminContent();
  safe(function(){ renderCourses('all', true); });
  toast('تم حفظ الدورة.');
};
window.cancelEditCourse = function(){ state.editingCourse = null; state.adminTab = 'courses'; renderAdminContent(); };
window.delCourse = function(id){
  if(!confirm('حذف هذه الدورة؟')) return;
  var arr = DB.all('courses').filter(function(x){ return x.id!==id; });
  DB.saveAll('courses', arr);
  var ov = {}; try{ ov = JSON.parse(localStorage.getItem(TBL.overrides)||'{}'); }catch(e){}
  if(ov[id]){ ov[id].published = false; ov[id].deleted = true; try{ localStorage.setItem(TBL.overrides, JSON.stringify(ov)); }catch(e){} }
  renderAdminContent();
  safe(function(){ renderCourses('all', true); });
};
var _rac5 = window.renderAdminContent;
window.renderAdminContent = function(){
  var box = document.getElementById('admin-content'); if(!box) return;
  safe(function(){ ensureV5Tabs(); });
  var tab = state.adminTab || 'requests';
  if(tab==='analytics') return renderAnalyticsTab(box);
  if(tab==='reviews') return renderReviewsTab(box);
  if(tab==='coupons') return renderCouponsTab(box);
  if(tab==='discuss') return renderDiscussTab(box);
  if(tab==='announce') return renderAnnounceTab(box);
  return _rac5();
};
function ensureV5Tabs(){
  var bar = document.getElementById('admin-tabs'); if(!bar) return;
  if(bar.querySelector('[data-at="analytics"]')) return;
  var defs = [['analytics','تحليلات'],['reviews','التقييمات'],['coupons','الكوبونات'],['discuss','اسئلة الطلاب'],['announce','اعلانات']];
  defs.forEach(function(d){
    var b = document.createElement('button');
    b.className = 'tab-btn'; b.setAttribute('data-at', d[0]);
    b.setAttribute('onclick', "adminTab('"+d[0]+"')");
    b.textContent = d[1]; bar.appendChild(b);
  });
}
function starTx(v){ v = Math.round(parseFloat(v)||5); var s=''; for(var i=1;i<=5;i++) s += (i<=v?'*':'o'); return s; }
function renderAnalyticsTab(box){
  var users = DB.all('users').filter(function(u){ return u.role!=='admin'; });
  var gr = DB.all('grades'), atts = DB.all('attempts');
  var sum = 0, pass = 0;
  gr.forEach(function(g){ var s = (g.adjusted!=null?g.adjusted:g.score); sum += s; if(s>=60) pass++; });
  var avg = gr.length ? Math.round(sum/gr.length) : 0;
  var h = '<div class="grid md:grid-cols-4 gap-3 mb-4">'
    + '<div class="bg-white rounded-3xl border p-5 text-center"><div class="font-black text-2xl">'+users.length+'</div><div class="text-xs font-bold text-slate-500">طالب</div></div>'
    + '<div class="bg-white rounded-3xl border p-5 text-center"><div class="font-black text-2xl">'+atts.length+'</div><div class="text-xs font-bold text-slate-500">محاولة امتحان</div></div>'
    + '<div class="bg-white rounded-3xl border p-5 text-center"><div class="font-black text-2xl">'+avg+'%</div><div class="text-xs font-bold text-slate-500">متوسط الدرجات</div></div>'
    + '<div class="bg-white rounded-3xl border p-5 text-center"><div class="font-black text-2xl">'+(gr.length?Math.round(pass/gr.length*100):0)+'%</div><div class="text-xs font-bold text-slate-500">نسبة النجاح</div></div></div>';
  h += '<div class="bg-white rounded-3xl border p-6"><h3 class="font-black">تقارير</h3>'
    + '<div class="flex gap-2 mt-3 flex-wrap"><button onclick="exportCSV5(\'grades\')" class="bg-navy-900 text-white font-black text-xs px-5 py-2.5 rounded-full">تصدير الدرجات CSV</button>'
    + '<button onclick="exportCSV5(\'users\')" class="bg-slate-100 font-black text-xs px-5 py-2.5 rounded-full">تصدير الطلاب CSV</button></div></div>';
  box.innerHTML = h;
}
window.exportCSV5 = function(kind){
  var rows = kind==='grades' ? DB.all('grades') : DB.all('users');
  try {
    if (!rows.length) { toast('لا بيانات للتصدير.'); return; }
    var keys = Object.keys(rows[0]);
    var csv = keys.join(',') + '\n' + rows.map(function(r){
      return keys.map(function(k){ return '"' + String(r[k]==null?'':r[k]).replace(/"/g,'""') + '"'; }).join(',');
    }).join('\n');
    var blob = new Blob(['﻿' + csv], {type:'text/csv;charset=utf-8;'});
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = kind + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    toast('تم تنزيل ملف ' + kind + '.csv');
  } catch(e) { toast('تعذر التصدير.'); }
};
function renderReviewsTab(box){
  var rs = DB.all3('reviews').slice().reverse();
  var h = '<div class="bg-white rounded-3xl border overflow-hidden"><table class="admin-table"><thead><tr><th>الطالب</th><th>النجوم</th><th>النص</th><th>الحالة</th><th>اجراء</th></tr></thead><tbody>';
  if(!rs.length) h += '<tr><td colspan="5" class="text-center font-black py-8">لا تقييمات بعد</td></tr>';
  rs.forEach(function(r){
    h += '<tr><td class="font-black">'+r.name+'</td><td>'+starTx(r.stars)+' '+r.stars+'</td><td class="text-xs font-bold">'+(r.text||'-')+'</td>'
      + '<td>'+(r.approved?'معتمد':'معلق')+'</td>'
      + '<td><button onclick="modReview5(\''+r.id+'\',true)" class="bg-green-600 text-white font-black text-xs px-3 py-2 rounded-full">اعتماد</button> '
      + '<button onclick="modReview5(\''+r.id+'\',false)" class="bg-slate-100 font-black text-xs px-3 py-2 rounded-full">اخفاء</button></td></tr>';
  });
  box.innerHTML = h + '</tbody></table></div>';
}
window.modReview5 = function(id, ok){
  var a = DB.all3('reviews');
  for(var i=0;i<a.length;i++){ if(a[i].id===id) a[i].approved = ok; }
  DB.save3('reviews', a); renderAdminContent();
  toast(ok?'تم اعتماد التقييم.':'تم اخفاء التقييم.');
};
function renderCouponsTab(box){
  var cs = DB.all3('coupons');
  var h = '<div class="bg-white rounded-3xl border p-6 max-w-2xl mb-4"><h3 class="font-black">كوبون جديد</h3>'
    + '<div class="grid grid-cols-3 gap-2 mt-2"><input id="cp-code" dir="ltr" class="input-admin text-left" placeholder="CODE20"><input id="cp-pct" type="number" class="input-admin" placeholder="%"><input id="cp-max" type="number" class="input-admin" placeholder="مرات"></div>'
    + '<button onclick="addCoupon5()" class="btn-gold font-black px-6 py-2.5 rounded-xl mt-3">اضافة</button></div>';
  h += '<div class="bg-white rounded-3xl border overflow-hidden"><table class="admin-table"><thead><tr><th>الكود</th><th>الخصم</th><th>الاستخدام</th><th>اجراء</th></tr></thead><tbody>';
  cs.forEach(function(c){
    h += '<tr><td class="font-black" dir="ltr">'+c.code+'</td><td class="font-black">'+c.pct+'%</td><td>'+(c.used||0)+'/'+c.max+'</td>'
      + '<td><button onclick="togCoupon5(\''+c.id+'\')" class="bg-slate-100 font-black text-xs px-3 py-2 rounded-full">تبديل</button></td></tr>';
  });
  box.innerHTML = h + '</tbody></table></div>';
}
window.addCoupon5 = function(){
  var code = (document.getElementById('cp-code').value||'').trim().toUpperCase();
  var pct = Math.max(1, Math.min(90, parseInt(document.getElementById('cp-pct').value,10)||10));
  var max = Math.max(1, parseInt(document.getElementById('cp-max').value,10)||50);
  if(!code){ toast('ادخل الكود.'); return; }
  var a = DB.all3('coupons');
  a.push({id:'cp'+Date.now(), code:code, pct:pct, max:max, used:0, active:true});
  DB.save3('coupons', a); renderAdminContent(); toast('تمت اضافة الكوبون.');
};
window.togCoupon5 = function(id){
  var a = DB.all3('coupons');
  for(var i=0;i<a.length;i++){ if(a[i].id===id) a[i].active = !a[i].active; }
  DB.save3('coupons', a); renderAdminContent();
};
function renderDiscussTab(box){
  var ds = DB.all3('discuss').slice().reverse();
  var h = '<div class="bg-white rounded-3xl border p-6">';
  if(!ds.length) h += '<div class="text-center font-black py-8">لا اسئلة بعد</div>';
  ds.forEach(function(d){
    h += '<div class="border-b py-4"><div class="font-black">'+d.name+'</div>'
      + '<div class="text-sm font-bold mt-1">'+d.q+'</div>'
      + (d.a ? '<div class="text-sm font-bold mt-1 text-green-700">'+d.a+'</div>' : '<div class="text-xs font-bold text-amber-600 mt-1">بانتظار الرد</div>')
      + '<button onclick="replyDiscuss5(\''+d.id+'\')" class="bg-navy-900 text-white font-black text-xs px-4 py-2 rounded-full mt-2">رد</button></div>';
  });
  box.innerHTML = h + '</div>';
}
window.replyDiscuss5 = function(id){
  var ans = prompt('اكتب رد الدكتور:', ''); if(!ans) return;
  var a = DB.all3('discuss');
  for(var i=0;i<a.length;i++){ if(a[i].id===id) a[i].a = ans; }
  DB.save3('discuss', a); renderAdminContent(); toast('تم ارسال الرد.');
};
function renderAnnounceTab(box){
  var an = DB.all3('announce').slice().reverse();
  var h = '<div class="bg-white rounded-3xl border p-6 max-w-2xl mb-4"><h3 class="font-black">اعلان جديد</h3>'
    + '<input id="an-title" class="input-admin mt-2" placeholder="العنوان"><textarea id="an-body" class="input-admin mt-2" rows="2" placeholder="النص"></textarea>'
    + '<button onclick="addAnnounce5()" class="btn-gold font-black px-6 py-2.5 rounded-xl mt-3">نشر للطلاب</button></div>';
  h += '<div class="bg-white rounded-3xl border p-6">';
  an.forEach(function(a){ h += '<div class="border-b py-3"><div class="font-black">'+a.title+'</div><div class="text-sm font-bold text-slate-500">'+a.body+'</div></div>'; });
  box.innerHTML = h + '</div>';
}
window.addAnnounce5 = function(){
  var t = (document.getElementById('an-title').value||'').trim();
  var b = (document.getElementById('an-body').value||'').trim();
  if(!t || !b){ toast('ادخل العنوان والنص.'); return; }
  var a = DB.all3('announce');
  a.push({id:'an'+Date.now(), title:t, body:b, at:Date.now()});
  DB.save3('announce', a);
  renderAdminContent(); toast('تم النشر للطلاب.');
};
})();
