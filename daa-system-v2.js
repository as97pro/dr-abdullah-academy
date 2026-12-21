/* ================================================================
   DAA SYSTEM v2 — نظام متكامل: مصادقة + امتحانات + درجات + إدارة
   يعمل فوق الملف الأصلي. التخزين عبر DB (localStorage) بنفس
   أسماء جداول Supabase — للتحويل لاحقاً بدّل دوال DB فقط.
   الجداول: users | session | enrollments | exams | attempts
            | grades | cert_requests | courses_custom |
            | course_overrides | audit_log | verify_codes
   ================================================================ */
(function(){
'use strict';
/* ---------- 1) توسيع التنقل ليشمل الامتحانات ---------- */
var _go = window.go;
window.go = function(view){
  var valid = ['home','courses','detail','about','contact','checkout','cert','admin','my-certs','exams'];
  if(valid.indexOf(view)===-1){ return _go(view); }
  if(view==='admin' && !(window.state&&window.state.isAdmin)){ try{toast('هذه الصفحة للدكتور فقط');}catch(e){} try{openAuth('admin');}catch(e2){} return; }
  window.CURRENT_VIEW = view;
  document.querySelectorAll('.view').forEach(function(v){ v.classList.remove('active'); v.style.display='none'; });
  var el = document.getElementById('view-'+view);
  if(el){ el.classList.add('active'); el.style.display='block'; }
  document.querySelectorAll('.nav-link').forEach(function(b){
    var key = b.getAttribute('data-nav');
    var on = key===view || ((view==='detail'||view==='checkout'||view==='cert'||view==='exams')&&key==='courses');
    b.className = 'nav-link px-5 py-2 rounded-full transition ' + (on?'bg-navy-900 text-white shadow':'text-navy-900 hover:bg-white');
  });
  var mm = document.getElementById('mobile-menu'); if(mm) mm.classList.add('hidden');
  try{ if(('#'+view)!==location.hash) history.replaceState(null,'','#'+view); }catch(e){}
  window.scrollTo(0,0);
  if(view==='exams') setTimeout(renderExamsPage, 60);
  if(view==='admin' && typeof renderAdminContent==='function') setTimeout(renderAdminContent, 60);
};
/* إضافة زر الامتحانات للقائمة */
function addExamsLink(){
  var nav = document.querySelector('header nav'); if(!nav) return;
  if(nav.querySelector('[data-nav="exams"]')) return; // nav is now fixed in HTML - do not duplicate
  var c = nav.querySelector('[data-nav="contact"]');
  var b = document.createElement('button');
  b.setAttribute('data-nav','exams'); b.setAttribute('onclick',"go('exams')");
  b.className = 'nav-link px-5 py-2 rounded-full text-navy-900 hover:bg-white transition';
  b.textContent = '📝 الامتحانات';
  if(c) nav.insertBefore(b, c); else nav.appendChild(b);
}
/* ---------- 2) المصادقة: إيميل + تحقق + جوجل ---------- */
function normEmail(e){ return (e||'').trim().toLowerCase(); }
function validEmail(e){ return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e); }
function setAuthMode(m){
  state.authMode = m;
  var r = document.getElementById('mode-register'), l = document.getElementById('mode-login');
  if(r) r.classList.toggle('active', m==='register');
  if(l) l.classList.toggle('active', m==='login');
  var fn = document.getElementById('fld-name'); if(fn) fn.classList.toggle('hidden', m!=='register');
  var btn = document.getElementById('auth-submit-btn');
  if(btn) btn.textContent = m==='register' ? 'إنشاء الحساب وإرسال رمز التحقق' : 'تسجيل الدخول';
  var vr = document.getElementById('verify-row'); if(vr) vr.classList.add('hidden');
}
window.setAuthMode = setAuthMode;
function persistSession(email){ DB.write('session', {email:normEmail(email), at:Date.now()}); }
function loginAs(u){
  state.user = {name:u.name, email:u.email, provider:u.provider||'email', verified:u.verified!==false};
  state.isAdmin = (u.role==='admin');
  persistSession(u.email);
  var en = DB.one('enroll', function(e){ return e.email===u.email; });
  state.enrolled = !!en;
  refreshAuthUI(); closeAuth(); updateDash();
}
window.submitAuth = function(){
  if(state.authRole==='admin'){
    var ae = document.getElementById('auth-admin-email');
    var em = ae ? normEmail(ae.value) : ADMIN_EMAIL;
    var p = document.getElementById('auth-admin-pass').value;
    if(em===ADMIN_EMAIL && p===ADMIN_PASSWORD){
      var adm = getUser(ADMIN_EMAIL);
      if(!adm){ adm = {id:'u-admin', name:'د. عبدالله', email:ADMIN_EMAIL, pass:hashPass(ADMIN_PASSWORD), role:'admin', provider:'email', verified:true, joined:Date.now()}; DB.insert('users', adm); }
      loginAs(adm); toast('مرحباً دكتور عبدالله'); go('admin');
    } else toast('بيانات الدكتور غير صحيحة');
    return;
  }
  var e = normEmail(document.getElementById('auth-email').value);
  var pw = document.getElementById('auth-pass').value;
  if(!validEmail(e)){ toast('يرجى إدخال بريد إلكتروني صحيح.'); return; }
  if(pw.length<8){ toast('كلمة المرور 8 أحرف على الأقل.'); return; }
  if(state.authMode==='login'){
    var u = getUser(e);
    if(!u){ toast('لا يوجد حساب بهذا البريد — أنشئ حساباً جديداً.'); setAuthMode('register'); return; }
    if(u.pass && u.pass!==hashPass(pw)){ toast('كلمة المرور غير صحيحة.'); return; }
    if(u.provider==='email' && u.verified===false){ sendVerifyCode(e); toast('حسابك غير مفعّل — أدخل رمز التحقق.'); return; }
    loginAs(u); toast('مرحباً بعودتك يا '+u.name.split(' ').slice(0,2).join(' ')+'!');
    updateDash(); return;
  }
  var n = document.getElementById('auth-name').value.trim();
  if(n.length<3){ toast('يرجى إدخال الاسم الكامل.'); return; }
  if(getUser(e)){ toast('هذا البريد مسجل — سجّل الدخول.'); setAuthMode('login'); return; }
  saveUserRecord({name:n, email:e, pass:hashPass(pw), role:'student', provider:'email', verified:false, joined:Date.now()});
  sendVerifyCode(e);
};
function sendVerifyCode(email){
  email = normEmail(email);
  var code = String(Math.floor(100000+Math.random()*900000));
  DB.write('verify', {email:email, code:code, at:Date.now()});
  var vr = document.getElementById('verify-row'); if(vr) vr.classList.remove('hidden');
  toast('تم إرسال رمز التحقق إلى '+email);
  setTimeout(function(){ alert('رمز التحقق لـ '+email+' هو:\n\n   '+code+'\n\n[وضع المعاينة — في Supabase يصل بريد حقيقي]'); }, 400);
}

window.resendCode = function(){
  var e = normEmail(document.getElementById('auth-email').value);
  if(!validEmail(e)){ toast('أدخل بريدك أولاً.'); return; }
  sendVerifyCode(e);
};
window.confirmVerifyCode = function(){
  var e = normEmail(document.getElementById('auth-email').value);
  var c = document.getElementById('auth-code').value.trim();
  var v = DB.read('verify', null);
  if(!v || v.email!==e){ toast('اطلب رمز التحقق أولاً.'); return; }
  if(Date.now()-v.at > 15*60*1000){ toast('انتهت صلاحية الرمز — أعد الإرسال.'); return; }
  if(c!==v.code){ toast('الرمز غير صحيح.'); return; }
  var u = getUser(e); if(!u){ toast('الحساب غير موجود.'); return; }
  u.verified = true; saveUserRecord(u);
  DB.write('verify', null);
  var vr = document.getElementById('verify-row'); if(vr) vr.classList.add('hidden');
  loginAs(u);
  alert('تم تفعيل حسابك يا '+u.name+'! أهلاً بك في الأكاديمية.');
  toast('تم التفعيل — أهلاً بك!');
  updateDash();
};
window.forgotPass = function(){
  var e = normEmail(document.getElementById('auth-email').value);
  if(!validEmail(e)){ toast('أدخل بريدك في الحقل أولاً.'); return; }
  var u = getUser(e);
  if(!u){ toast('لا يوجد حساب بهذا البريد.'); return; }
  var tmp = 'Temp'+Math.floor(1000+Math.random()*9000)+'!';
  u.pass = hashPass(tmp); saveUserRecord(u);
  alert('كلمة المرور المؤقتة لـ '+e+':\n\n   '+tmp+'\n\n[وضع المعاينة — في Supabase يصل بريد حقيقي]');
  toast('تم إرسال كلمة مرور مؤقتة.');
};
window.googleAuth = function(){
  var m = document.getElementById('google-modal');
  if(m){
    var acc = document.getElementById('google-accounts');
    if(acc){
      var gs = DB.all('users').filter(function(u){ return u.provider==='google'; }).slice(-3);
      acc.innerHTML = gs.length ? gs.map(function(u){ return '<button onclick="pickGoogleAccount(\''+u.email+'\')" class="w-full border-2 border-slate-200 rounded-2xl px-4 py-3 font-black flex items-center gap-3 hover:border-blue-400"><span class="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-black">'+u.name.trim().charAt(0)+'</span><span><span class="block">'+u.name+'</span><span class="block text-xs text-slate-500" dir="ltr">'+u.email+'</span></span></button>'; }).join('') : '<p class="text-xs font-bold text-slate-400 text-center">لا حسابات محفوظة — أدخل Gmail بالأسفل</p>';
    }
    m.classList.remove('hidden'); return;
  }
  var e = prompt('أدخل بريد Gmail:', 'student@gmail.com');
  if(!e) return; e = normEmail(e);
  if(!/^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(e)){ toast('بريد Gmail غير صحيح.'); return; }
  var u2 = getUser(e);
  if(!u2){ u2 = {name:'طالب جوجل', email:e, role:'student', provider:'google', verified:true, joined:Date.now()}; saveUserRecord(u2); }
  loginAs(u2); toast('تم الدخول عبر Google!'); updateDash();
};
window.pickGoogleAccount = function(email){
  var inp = document.getElementById('google-email'); if(inp) inp.value = email;
  confirmGoogle();
};
window.confirmGoogle = function(){
  var inp = document.getElementById('google-email');
  var e = normEmail(inp ? inp.value : '');
  if(!/^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(e)){ toast('أدخل بريد Gmail صحيح.'); return; }
  var u = getUser(e);
  if(!u){
    var nm = e.split('@')[0].replace(/[._-]+/g,' ').replace(/\b\w/g, function(c){ return c.toUpperCase(); });
    u = {name:nm, email:e, role:'student', provider:'google', verified:true, joined:Date.now()};
    saveUserRecord(u);
  }
  var gm = document.getElementById('google-modal'); if(gm) gm.classList.add('hidden');
  loginAs(u); toast('تم الدخول عبر Google — أهلاً '+u.name+'!'); updateDash();
};
window.googleSignup = window.googleAuth;
/* ---------- 3) الامتحانات: عرض + تقديم + تصحيح ---------- */
window.renderExamsPage = function(){
  var box = document.getElementById('exams-content'); if(!box) return;
  if(!state.user){ box.innerHTML = '<div class="bg-white rounded-3xl border p-10 text-center"><div class="font-black text-xl">سجّل الدخول أولاً لعرض امتحاناتك</div><button onclick="openAuth()" class="btn-gold font-black px-8 py-3 rounded-full mt-4">دخول</button></div>'; return; }
  var exams = DB.all('exams').filter(function(x){ return x.published!==false; });
  var myAtt = DB.find('attempts', function(a){ return a.email===state.user.email; });
  var myGr = DB.find('grades', function(g){ return g.email===state.user.email; });
  var h = '<div class="grid md:grid-cols-3 gap-4 mb-6">';
  h += statCard('📝', exams.length, 'امتحان متاح');
  h += statCard('✅', myAtt.length, 'محاولة مقدمة');
  h += statCard('🏆', bestAvg(myGr)+'%', 'متوسط أفضل الدرجات');
  h += '</div>';
  h += '<div class="grid md:grid-cols-2 gap-4">';
  exams.forEach(function(ex){
    var att = myAtt.filter(function(a){ return a.examId===ex.id; });
    var gr = null;
    myGr.forEach(function(g){ if(g.examId===ex.id && (!gr || g.score>gr.score)) gr = g; });
    var badge = gr ? (gr.score>=ex.pass ? '<span class="pill pill-approved">ناجح '+gr.score+'%</span>' : '<span class="pill pill-rejected">راسب '+gr.score+'%</span>') : '<span class="pill pill-locked">لم يُقدم بعد</span>';
    h += '<div class="bg-white rounded-3xl border p-6 card-hover">'
      + '<div class="flex items-start justify-between gap-2"><h3 class="font-black text-lg">'+ex.title+'</h3>'+badge+'</div>'
      + '<p class="text-sm font-bold text-slate-500 mt-1">'+(ex.desc||'')+'</p>'
      + '<div class="flex gap-2 text-xs font-black text-slate-500 mt-3"><span>❓ '+ex.questions.length+' أسئلة</span><span>⏱ '+ex.duration+' دقيقة</span><span>🎯 النجاح '+ex.pass+'%</span><span>🔁 المحاولات: '+att.length+'</span></div>'
      + '<button onclick="startExam(\''+ex.id+'\')" class="btn-gold w-full font-black text-navy-900 py-3 rounded-2xl mt-4">'+(att.length?'إعادة المحاولة':'ابدأ الامتحان')+'</button>'
      + '</div>';
  });
  h += '</div>';
  h += '<div class="bg-white rounded-3xl border p-6 mt-6"><h3 class="font-black text-lg mb-3">📊 سجل درجاتي</h3>'+gradesTable(myGr)+'</div>';
  box.innerHTML = h;
};
function statCard(ic, v, t){ return '<div class="bg-white rounded-3xl border p-5 text-center"><div class="text-3xl">'+ic+'</div><div class="text-3xl font-black mt-1">'+v+'</div><div class="text-xs font-black text-slate-500">'+t+'</div></div>'; }
function bestAvg(gr){ if(!gr.length) return 0; var by = {}; gr.forEach(function(g){ if(!by[g.examId]||g.score>by[g.examId]) by[g.examId]=g.score; }); var s=0,n=0; for(var k in by){ s+=by[k]; n++; } return n?Math.round(s/n):0; }
function gradesTable(gr){
  if(!gr.length) return '<p class="font-bold text-slate-400 text-sm">لا درجات بعد — قدّم امتحاناً لتظهر نتيجتك هنا.</p>';
  var h = '<div class="overflow-x-auto"><table class="admin-table"><thead><tr><th>الامتحان</th><th>الدرجة</th><th>الحالة</th><th>تصحيح الدكتور</th><th>التاريخ</th></tr></thead><tbody>';
  gr.slice().reverse().forEach(function(g){
    var ex = DB.one('exams', function(x){ return x.id===g.examId; });
    var st = g.score>=(ex?ex.pass:60) ? '<span class="pill pill-approved">ناجح</span>' : '<span class="pill pill-rejected">راسب</span>';
    h += '<tr><td class="font-black">'+(ex?ex.title:g.examId)+'</td><td class="font-black">'+g.score+'%</td><td>'+st+'</td><td class="text-xs font-bold">'+(g.doctorNote||'—')+(g.adjusted!=null?' (معدلة: '+g.adjusted+'%)':'')+'</td><td class="text-xs">'+new Date(g.at).toLocaleString('ar-EG')+'</td></tr>';
  });
  return h + '</tbody></table></div>';
}
window.startExam = function(examId){
  if(!state.user){ openAuth(); return; }
  var ex = DB.one('exams', function(x){ return x.id===examId; });
  if(!ex){ toast('الامتحان غير موجود.'); return; }
  state.examSession = {examId:examId, answers:{}, start:Date.now(), remain:ex.duration*60, timer:null};
  renderExamRunner(ex);
  state.examSession.timer = setInterval(tickExam, 1000);
};
function tickExam(){
  var s = state.examSession; if(!s) return;
  s.remain--;
  var el = document.getElementById('exam-timer');
  if(el){ var m = Math.floor(s.remain/60), ss = s.remain%60; el.textContent = (m<10?'0':'')+m+':'+(ss<10?'0':'')+ss; if(s.remain<60) el.classList.add('text-red-600'); }
  if(s.remain<=0){ submitExam(true); }
}
window.pickExamAnswer = function(qi, oi){
  var s = state.examSession; if(!s) return;
  s.answers[qi] = oi;
  var box = document.getElementById('exq-'+qi);
  if(box){ var btns = box.querySelectorAll('.quiz-opt'); for(var i=0;i<btns.length;i++) btns[i].classList.remove('selected'); if(btns[oi]) btns[oi].classList.add('selected'); }
  var n = Object.keys(s.answers).length;
  var pr = document.getElementById('exam-answered'); if(pr) pr.textContent = n;
};
window.submitExam = function(auto){
  var s = state.examSession; if(!s) return;
  if(s.timer) clearInterval(s.timer);
  var ex = DB.one('exams', function(x){ return x.id===s.examId; });
  var total = ex.questions.length, correct = 0, detail = [];
  ex.questions.forEach(function(q, i){
    var ok = (s.answers[i]===q.a); if(ok) correct++;
    detail.push({q:q.q, picked:(s.answers[i]!=null?s.answers[i]:-1), right:q.a, ok:ok});
  });
  var score = Math.round(correct/total*100);
  var att = DB.insert('attempts', {examId:ex.id, email:state.user.email, name:state.user.name, answers:s.answers, detail:detail, score:score, auto:auto===true, at:Date.now()});
  DB.insert('grades', {examId:ex.id, email:state.user.email, name:state.user.name, score:score, attemptId:att.id, reviewed:false, at:Date.now()});
  state.examSession = null;
  showExamResult(ex, score, correct, total, detail, auto===true);
  updateDash();
};
function renderExamRunner(ex){
  var box = document.getElementById('exams-content');
  var h = '<div class="bg-white rounded-3xl border p-6 max-w-3xl mx-auto">'
    + '<div class="flex items-center justify-between flex-wrap gap-2"><h2 class="font-black text-xl">'+ex.title+'</h2>'
    + '<div class="font-black bg-slate-100 px-4 py-2 rounded-full">⏱ <span id="exam-timer">'+ex.duration+':00</span></div></div>'
    + '<p class="text-sm font-bold text-slate-500 mt-1">'+(ex.desc||'')+' — أجبت: <span id="exam-answered">0</span> / '+ex.questions.length+'</p><div class="mt-4 space-y-5">';
  ex.questions.forEach(function(q, qi){
    h += '<div class="border-2 border-slate-100 rounded-2xl p-4" id="exq-'+qi+'"><div class="font-black text-sm leading-7">س'+(qi+1)+': '+q.q+'</div><div class="grid sm:grid-cols-2 gap-2 mt-3">'
      + q.opts.map(function(o, oi){ return '<button onclick="pickExamAnswer('+qi+','+oi+')" class="quiz-opt text-sm font-bold border-2 border-slate-200 rounded-xl px-4 py-2.5 text-right hover:border-electric-500 transition" dir="ltr">'+o+'</button>'; }).join('')
      + '</div></div>';
  });
  h += '</div><div class="flex gap-2 mt-5"><button onclick="submitExam(false)" class="btn-gold flex-1 font-black text-navy-900 py-3.5 rounded-2xl">تسليم الامتحان</button><button onclick="renderExamsPage()" class="bg-slate-100 font-black px-6 py-3 rounded-2xl">خروج</button></div></div>';
  box.innerHTML = h;
  window.scrollTo(0,0);
}
function showExamResult(ex, score, correct, total, detail, auto){
  var pass = score>=ex.pass;
  var box = document.getElementById('exams-content');
  var h = '<div class="bg-white rounded-3xl border p-8 max-w-3xl mx-auto text-center success-pop">'
    + '<div class="text-6xl">'+(pass?'🏆':'📚')+'</div>'
    + '<h2 class="text-2xl font-black mt-3">'+(auto?'انتهى الوقت — تم التسليم تلقائياً':'تم تسليم امتحانك!')+'</h2>'
    + '<div class="text-5xl font-black mt-3 '+(pass?'text-green-600':'text-orange-500')+'">'+score+'%</div>'
    + '<p class="font-bold text-slate-500 mt-1">'+correct+' إجابة صحيحة من '+total+(pass?' — أحسنت!':' — راجع الشرح وحاول مجدداً')+'</p>'
    + '<div class="flex gap-2 justify-center mt-5 flex-wrap"><button onclick="renderExamsPage()" class="btn-gold font-black px-8 py-3 rounded-full">عودة للامتحانات</button><button onclick="startExam(\''+ex.id+'\')" class="bg-slate-100 font-black px-8 py-3 rounded-full">إعادة المحاولة</button></div>'
    + '</div><div class="bg-white rounded-3xl border p-6 max-w-3xl mx-auto mt-4"><h3 class="font-black mb-3">مراجعة الإجابات</h3><div class="space-y-3">';
  detail.forEach(function(d, i){
    h += '<div class="border rounded-2xl p-3 text-sm font-bold '+(d.ok?'bg-green-50 border-green-200':'bg-red-50 border-red-200')+'"><div>'+(i+1)+'. '+d.q+'</div><div class="text-xs mt-1">'+(d.ok?'✓ إجابتك صحيحة':'✗ الإجابة الصحيحة هي الخيار رقم '+(d.right+1))+'</div></div>';
  });
  box.innerHTML = h + '</div></div>';
  window.scrollTo(0,0);
}
/* ---------- 4) لوحة الدكتور: تبويبات الدرجات + الامتحانات + النسخ ---------- */
var _rac = window.renderAdminContent;
window.renderAdminContent = function(){
  var box = document.getElementById('admin-content'); if(!box) return;
  ensureAdminTabs();
  var tab = state.adminTab || 'requests';
  var tabs = document.querySelectorAll('#admin-tabs .tab-btn');
  for(var i=0;i<tabs.length;i++) tabs[i].classList.remove('active');
  var map = {requests:0, courses:1, students:2, add:3, grades:4, exams:5, backup:6};
  if(tabs.length && map[tab]!=null && tabs[map[tab]]) tabs[map[tab]].classList.add('active');
  if(tab==='requests') return renderReqTab(box);
  if(tab==='courses') return renderCourseAdminTab(box);
  if(tab==='students') return renderStudentsTab(box);
  if(tab==='add') return renderAddTab(box);
  if(tab==='grades') return renderGradesTab(box);
  if(tab==='exams') return renderExamsAdminTab(box);
  if(tab==='backup') return renderBackupTab(box);
};
window.adminTab = function(t){ state.adminTab = t; renderAdminContent(); };
function ensureAdminTabs(){
  var bar = document.getElementById('admin-tabs'); if(!bar) return;
  if(bar.querySelector('[data-at="grades"]')) return;
  var defs = [['grades','📊 الدرجات والمراجعة'],['exams','📝 إدارة الامتحانات'],['backup','💾 النسخ والـ Supabase']];
  defs.forEach(function(d){
    var b = document.createElement('button');
    b.className = 'tab-btn'; b.setAttribute('data-at', d[0]);
    b.setAttribute('onclick', "adminTab('"+d[0]+"')");
    b.textContent = d[1]; bar.appendChild(b);
  });
}
function renderGradesTab(box){
  var gr = DB.all('grades').slice().reverse();
  var pend = certRequests.filter(function(r){ return r.status==='pending'; }).length;
  var h = '<div class="grid md:grid-cols-4 gap-3 mb-4">'
    + statCard('👥', DB.all('users').filter(function(u){return u.role!=='admin';}).length, 'طالب مسجل')
    + statCard('📝', DB.all('attempts').length, 'محاولة امتحان')
    + statCard('📊', gr.length, 'درجة مسجلة')
    + statCard('⏳', pend, 'طلب شهادة معلق') + '</div>';
  if(!gr.length){ box.innerHTML = h + '<div class="bg-white rounded-3xl border p-10 text-center font-black">لا درجات بعد — ستظهر هنا فور تقديم الطلاب للامتحانات</div>'; return; }
  h += '<div class="bg-white rounded-3xl border overflow-hidden"><div class="overflow-x-auto"><table class="admin-table"><thead><tr><th>الطالب</th><th>الامتحان</th><th>تلقائية</th><th>معدلة</th><th>مراجعة</th><th>إجراءات</th></tr></thead><tbody>';
  gr.forEach(function(g){
    var ex = DB.one('exams', function(x){ return x.id===g.examId; });
    h += '<tr><td class="font-black">'+g.name+'<div class="text-xs font-bold text-slate-400" dir="ltr">'+g.email+'</div></td>'
      + '<td class="font-bold text-xs">'+(ex?ex.title:g.examId)+'</td>'
      + '<td class="font-black">'+g.score+'%</td>'
      + '<td><input type="number" min="0" max="100" value="'+(g.adjusted!=null?g.adjusted:g.score)+'" id="adj-'+g.id+'" style="width:70px"></td>'
      + '<td>'+(g.reviewed?'<span class="pill pill-approved">رُوجعت</span>':'<span class="pill pill-pending">بانتظار</span>')+'<div class="text-xs font-bold text-slate-500 mt-1">'+(g.doctorNote||'')+'</div></td>'
      + '<td><button onclick="saveGradeReview(\''+g.id+'\')" class="bg-navy-900 text-white font-black text-xs px-4 py-2 rounded-full">حفظ المراجعة</button> '
      + '<button onclick="viewAttempt(\''+g.attemptId+'\')" class="bg-slate-100 font-black text-xs px-4 py-2 rounded-full">عرض الإجابات</button></td></tr>';
  });
  box.innerHTML = h + '</tbody></table></div></div>';
}
window.saveGradeReview = function(gid){
  var inp = document.getElementById('adj-'+gid);
  var adj = inp ? Math.max(0, Math.min(100, parseInt(inp.value,10)||0)) : null;
  var note = prompt('ملاحظة الدكتور للطالب (اختياري):', '');
  DB.update('grades', gid, {adjusted:adj, doctorNote:note||'', reviewed:true});
  toast('تم حفظ المراجعة'); renderAdminContent();
};
window.viewAttempt = function(attId){
  var a = DB.one('attempts', function(x){ return x.id===attId; });
  if(!a){ toast('المحاولة غير موجودة.'); return; }
  var h = 'إجابات '+a.name+' ('+a.score+'%)\n\n';
  (a.detail||[]).forEach(function(d, i){ h += (i+1)+'. '+(d.ok?'[صح]':'[خطأ]')+' '+d.q+'\n'; });
  alert(h);
};
function renderExamsAdminTab(box){
  var exams = DB.all('exams');
  var h = '<button onclick="editExam(\'NEW\')" class="btn-gold font-black px-6 py-3 rounded-2xl mb-4">امتحان جديد</button><div class="grid md:grid-cols-2 gap-4">';
  exams.forEach(function(ex){
    var n = DB.find('attempts', function(a){ return a.examId===ex.id; }).length;
    h += '<div class="bg-white rounded-3xl border p-5"><div class="flex items-center justify-between"><h3 class="font-black">'+ex.title+'</h3>'+(ex.published?'<span class="pill pill-approved">منشور</span>':'<span class="pill pill-locked">مخفي</span>')+'</div>'
      + '<p class="text-xs font-bold text-slate-500 mt-1">'+ex.questions.length+' اسئلة - '+ex.duration+' دقيقة - نجاح '+ex.pass+'% - '+n+' محاولة</p>'
      + '<div class="flex gap-2 mt-3 flex-wrap"><button onclick="editExam(\''+ex.id+'\')" class="bg-navy-900 text-white font-black text-xs px-4 py-2 rounded-full">تعديل</button>'
      + '<button onclick="toggleExam(\''+ex.id+'\')" class="bg-slate-100 font-black text-xs px-4 py-2 rounded-full">'+(ex.published?'اخفاء':'نشر')+'</button>'
      + '<button onclick="delExam(\''+ex.id+'\')" class="bg-red-100 font-black text-xs px-4 py-2 rounded-full">حذف</button></div></div>';
  });
  box.innerHTML = h + '</div>';
}
window.toggleExam = function(id){
  var ex = DB.one('exams', function(x){ return x.id===id; });
  if(ex){ DB.update('exams', id, {published:!ex.published}); renderAdminContent(); }
};
window.delExam = function(id){
  if(!confirm('حذف الامتحان وكل محاولاته؟')) return;
  DB.remove('exams', id);
  renderAdminContent(); toast('تم حذف الامتحان.');
};
window.editExam = function(id){
  var ex = (id==='NEW') ? {title:'', desc:'', duration:20, pass:60, questions:[{q:'',opts:['','','',''],a:0}]} : DB.one('exams', function(x){ return x.id===id; });
  if(!ex) return;
  var box = document.getElementById('admin-content');
  var h = '<div class="bg-white rounded-3xl border p-6 max-w-3xl"><h3 class="font-black text-lg">'+(id==='NEW'?'امتحان جديد':'تعديل الامتحان')+'</h3>'
    + '<input id="ex-title" class="input-admin mt-3" placeholder="عنوان الامتحان" value="'+ex.title+'">'
    + '<input id="ex-desc" class="input-admin mt-2" placeholder="وصف قصير" value="'+(ex.desc||'')+'">'
    + '<div class="grid grid-cols-2 gap-2 mt-2"><input id="ex-dur" type="number" class="input-admin" value="'+ex.duration+'"><input id="ex-pass" type="number" class="input-admin" value="'+ex.pass+'"></div>'
    + '<div id="ex-qs" class="mt-3 space-y-3">';
  ex.questions.forEach(function(q, i){ h += examQRow(q, i); });
  h += '</div><button onclick="addExamQ()" class="bg-slate-100 font-black text-sm px-5 py-2.5 rounded-xl mt-3">اضافة سؤال</button>'
    + '<div class="flex gap-2 mt-4"><button onclick="saveExam(\''+id+'\')" class="btn-gold font-black px-8 py-3 rounded-2xl">حفظ</button><button onclick="renderAdminContent()" class="bg-slate-100 font-black px-6 py-3 rounded-2xl">الغاء</button></div></div>';
  box.innerHTML = h;
  window.scrollTo(0,0);
};
function examQRow(q, i){
  var h = '<div class="border-2 border-slate-200 rounded-2xl p-3" data-q="'+i+'"><div class="font-black text-sm">سؤال '+(i+1)+'</div>'
    + '<input class="input-admin mt-2 ex-q" placeholder="نص السؤال" value="'+(q.q||'')+'"><div class="grid grid-cols-2 gap-2 mt-2">';
  for(var k=0;k<4;k++) h += '<input class="input-admin ex-o'+k+'" placeholder="خيار '+(k+1)+'" value="'+((q.opts&&q.opts[k])||'')+'">';
  h += '</div><label class="text-xs font-black mt-2 block">الاجابة الصحيحة (1-4): <input type="number" min="1" max="4" value="'+((q.a||0)+1)+'" class="ex-a border-2 rounded-lg px-2 py-1 w-16 font-black"></label></div>';
  return h;
}
window.addExamQ = function(){
  var wrap = document.getElementById('ex-qs');
  var d = document.createElement('div');
  d.innerHTML = examQRow({q:'',opts:['','','',''],a:0}, wrap.children.length);
  wrap.appendChild(d.firstChild);
};
window.saveExam = function(id){
  var t = document.getElementById('ex-title').value.trim();
  var d = document.getElementById('ex-desc').value.trim();
  var dur = Math.max(5, parseInt(document.getElementById('ex-dur').value,10)||20);
  var pass = Math.max(0, Math.min(100, parseInt(document.getElementById('ex-pass').value,10)||60));
  var qs = [];
  var rows = document.querySelectorAll('#ex-qs [data-q]');
  for(var r=0;r<rows.length;r++){
    var q = rows[r].querySelector('.ex-q').value.trim();
    var o0 = rows[r].querySelector('.ex-o0').value.trim()||'خيار 1';
    var o1 = rows[r].querySelector('.ex-o1').value.trim()||'خيار 2';
    var o2 = rows[r].querySelector('.ex-o2').value.trim()||'خيار 3';
    var o3 = rows[r].querySelector('.ex-o3').value.trim()||'خيار 4';
    var a = Math.max(0, Math.min(3, (parseInt(rows[r].querySelector('.ex-a').value,10)||1)-1));
    if(q) qs.push({q:q, opts:[o0,o1,o2,o3], a:a});
  }
  if(!t || !qs.length){ toast('ادخل العنوان وسؤالا واحدا على الاقل.'); return; }
  if(id==='NEW') DB.insert('exams', {title:t, desc:d, courseId:'circuits', duration:dur, pass:pass, published:true, questions:qs});
  else DB.update('exams', id, {title:t, desc:d, duration:dur, pass:pass, questions:qs});
  state.adminTab = 'exams'; renderAdminContent(); toast('تم حفظ الامتحان.');
};
/* ---------- 5) النسخ الاحتياطي + مخطط Supabase ---------- */
function renderBackupTab(box){
  var tables = ['users','session','enroll','exams','attempts','grades','reqs','courses','overrides','audit','verify'];
  var total = 0, rows = '';
  tables.forEach(function(k){
    var n = DB.all(k).length; total += n;
    rows += '<tr><td class="font-black">'+k+'</td><td dir="ltr" class="text-xs">'+TBL[k]+'</td><td class="font-black">'+n+'</td></tr>';
  });
  box.innerHTML = '<div class="grid md:grid-cols-2 gap-4">'
    + '<div class="bg-white rounded-3xl border p-6"><h3 class="font-black text-lg">جداول النظام ('+total+' سجل)</h3>'
    + '<div class="overflow-x-auto mt-3"><table class="admin-table"><thead><tr><th>الجدول</th><th>المفتاح</th><th>السجلات</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
    + '<div class="flex gap-2 mt-4 flex-wrap"><button onclick="exportBackup()" class="btn-gold font-black px-6 py-3 rounded-2xl">تحميل نسخة JSON</button>'
    + '<button onclick="document.getElementById(\'import-file\').click()" class="bg-navy-900 text-white font-black px-6 py-3 rounded-2xl">استيراد نسخة</button>'
    + '<input id="import-file" type="file" accept=".json" class="hidden" onchange="importBackup(this)">'
    + '<button onclick="resetDemo()" class="bg-red-100 font-black px-6 py-3 rounded-2xl">تصفير البيانات</button></div></div>'
    + '<div class="bg-navy-900 text-white rounded-3xl p-6"><h3 class="font-black text-lg text-gold-400">النقل إلى Supabase</h3>'
    + '<ol class="text-sm font-bold space-y-2 mt-3 list-decimal pr-5"><li>أنشئ مشروعاً في supabase.com وانسخ URL و ANON KEY.</li><li>نفّد سكربت SQL بالأسفل في SQL Editor.</li><li>الصق القيم في SUPABASE_URL و SUPABASE_ANON_KEY أعلى الملف وبدّل USE_REMOTE إلى true.</li><li>اربط تسجيل Google الحقيقي عبر Google Identity Services.</li></ol>'
    + '<button onclick="showSQL()" class="bg-gold-400 text-navy-900 font-black px-6 py-3 rounded-2xl mt-4">عرض سكربت SQL</button>'
    + '<div id="sql-box" class="hidden mt-3"><textarea id="sql-txt" rows="10" dir="ltr" class="w-full text-[11px] rounded-xl p-3 text-slate-800 font-mono"></textarea>'
    + '<button onclick="copySQL()" class="bg-white/10 border border-white/20 font-black px-5 py-2 rounded-xl mt-2 text-sm">نسخ السكربت</button></div></div></div>';
}
window.exportBackup = function(){
  var data = {};
  for(var k in TBL){ data[k] = DB.all(k); }
  data._meta = {app:'DAA', at:new Date().toISOString(), v:2};
  var blob = new Blob([JSON.stringify(data, null, 1)], {type:'application/json'});
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'daa-backup-'+Date.now()+'.json';
  a.click(); toast('تم تحميل النسخة الاحتياطية.');
};
window.importBackup = function(inp){
  var f = inp.files[0]; if(!f) return;
  var rd = new FileReader();
  rd.onload = function(){
    try{
      var data = JSON.parse(rd.result);
      for(var k in TBL){ if(data[k]) DB.saveAll(k, data[k]); }
      certRequests = DB.all('reqs');
      toast('تم استيراد النسخة بنجاح.'); renderAdminContent();
    }catch(e){ toast('ملف غير صالح.'); }
  };
  rd.readAsText(f);
};
window.resetDemo = function(){
  if(!confirm('حذف كل البيانات وإعادة البذر؟')) return;
  for(var k in TBL){ try{ localStorage.removeItem(TBL[k]); }catch(e){} }
  certRequests = [];
  seedExams();
  toast('تم التصفير.');
  renderAdminContent();
};
function supabaseSQL(){
  return '-- DAA Supabase schema v2\n'
  + 'create table if not exists users (id text primary key, name text, email text unique, pass text, role text default \'student\', provider text default \'email\', verified boolean default false, joined bigint);\n'
  + 'create table if not exists enrollments (id text primary key, email text, course_id text, at bigint);\n'
  + 'create table if not exists exams (id text primary key, course_id text, title text, description text, duration int, pass int, published boolean default true, questions jsonb);\n'
  + 'create table if not exists attempts (id text primary key, exam_id text, email text, name text, answers jsonb, detail jsonb, score int, auto boolean, at bigint);\n'
  + 'create table if not exists grades (id text primary key, exam_id text, email text, name text, score int, adjusted int, doctor_note text, reviewed boolean default false, attempt_id text, at bigint);\n'
  + 'create table if not exists cert_requests (id text primary key, name text, email text, progress int, quiz_score int, status text default \'pending\', date bigint);\n'
  + 'create table if not exists courses_custom (id text primary key, data jsonb);\n'
  + 'create table if not exists audit_log (id text primary key, action text, table_name text, ref text, by_email text, at bigint);\n'
  + 'alter table users enable row level security;\n'
  + 'create policy "open demo" on users for all using (true) with check (true);\n';
}
window.showSQL = function(){
  var b = document.getElementById('sql-box'); if(b) b.classList.remove('hidden');
  var t = document.getElementById('sql-txt'); if(t) t.value = supabaseSQL();
};
window.copySQL = function(){
  var t = document.getElementById('sql-txt'); if(!t) return;
  t.select(); try{ document.execCommand('copy'); }catch(e){}
  toast('تم نسخ سكربت SQL.');
};
/* ---------- 6) ربط الدفع بالتسجيل + تهيئة ---------- */
var _cp2 = window.completePayment;
window.completePayment = function(){
  if(!state.user){ toast('أنشئ حسابك أولاً.'); openAuth(); return; }
  _cp2();
  setTimeout(function(){
    try{
      if(!DB.one('enroll', function(e){ return e.email===state.user.email; }))
        DB.insert('enroll', {email:state.user.email, course_id:'circuits', at:Date.now()});
      state.enrolled = true; updateDash();
    }catch(e){}
  }, 2100);
};
var _lo = window.logoutPage;
window.logoutPage = function(){
  if(state.examSession && state.examSession.timer) clearInterval(state.examSession.timer);
  state.examSession = null;
  DB.write('session', null);
  _lo();
};
seedExams();
restoreSession();
addExamsLink();
try{ refreshAuthUI(); }catch(e){}
try{ updateDash(); }catch(e){}
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded', function(){ addExamsLink(); try{refreshAuthUI();}catch(e){} });
}
console.log('%cDAA System v2 loaded', 'font-weight:bold;color:green');
})();