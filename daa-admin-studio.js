/* ============================================================
   daa-admin-studio.js — لوحة تحكم صاحب الكورسات (هـ.1–هـ.13)
   بمعايير Udemy/Teachable: ركن جانبي داكن + محتوى فاتح، RTL
   كل البيانات عبر window.DAA_DB — ممنوع localStorage مباشرة
   ============================================================ */
(function () {
'use strict';
function safe(fn) { try { fn(); } catch (e) { } }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
function DBall(k) { return window.DAA_DB.all(k); }
function DBsave(k, a) { window.DAA_DB.saveAll(k, a); }
function normE(e) { return String(e || '').trim().toLowerCase(); }
function fmtN(n) { return Number(n || 0).toLocaleString('ar-EG'); }
function uid(p) { return (p || 'r') + Date.now() + Math.floor(Math.random() * 999); }
function toast2(m) { try { toast(m); } catch (e) { } }

var ADM = { screen: 'dashboard', courseId: null, tab: 'basics', statusFilter: 'all', qFilter: 'unanswered', subFilter: 'pending', expanded: {} };
window.ADM = ADM;

function guard() {
  if (!window.state || !state.isAdmin) {
    toast2('هذه الصفحة للدكتور فقط — سجل دخول الأدمن أولاً');
    try { go('home'); } catch (e) { }
    return false;
  }
  return true;
}
function allC() {
  try { if (typeof allCoursesAdmin === 'function') return allCoursesAdmin(); } catch (e) { }
  try { return COURSES; } catch (e) { return []; }
}
function findC(id) { var l = allC(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
function courseTitle(cid) { var c = findC(cid); return c ? c.title : cid; }
function syllabusOf(c) {
  if (!c) return [];
  var dbSecs = DBall('sections').filter(function (s) { return s.courseId === c.id; });
  if (dbSecs.length) {
    var dbLes = DBall('lessons').filter(function (l) { return l.courseId === c.id; });
    dbSecs.sort(function (a, b) { return (a.ord || 0) - (b.ord || 0); });
    return dbSecs.map(function (s) {
      return { id: s.id, t: s.title, d: s.desc || '', lessons: dbLes.filter(function (l) { return l.sectionId === s.id; }).sort(function (a, b) { return (a.ord || 0) - (b.ord || 0); }) };
    });
  }
  return (c.syllabus || []).map(function (s, si) {
    return { id: 'static-' + si, t: s.t, d: s.d || '', static: true, lessons: (s.lessons || []).map(function (l, li) { return { id: 'static-' + si + '-' + li, title: l.t, type: l.type, duration: l.dur, status: 'published', isPreview: !!l.free, static: true, ord: li }; }) };
  });
}
/* استيراد المنهج الثابت إلى جداول اللوحة عند أول تحرير */
function importCurriculum(cid) {
  var c = findC(cid); if (!c) return;
  if (DBall('sections').some(function (s) { return s.courseId === cid; })) return;
  var sy = syllabusOf(c);
  sy.forEach(function (s, si) {
    if (!s.id || s.id.indexOf('static-') !== 0) return;
    var sec = window.DAA_DB.insert('sections', { id: uid('s'), courseId: cid, title: s.t, desc: s.d || '', ord: si });
    (s.lessons || []).forEach(function (l, li) {
      window.DAA_DB.insert('lessons', {
        id: uid('l'), courseId: cid, sectionId: sec.id, title: l.t || l.title,
        type: l.type || 'video', body: '', url: '', files: [], duration: l.dur || l.duration || '',
        ord: l.ord != null ? l.ord : li, status: l.status || 'published', isPreview: !!(l.free || l.isPreview)
      });
    });
  });
}
window.importCurriculum = importCurriculum;

/* ===== الهيكل: ركن جانبي + منطقة محتوى ===== */
var NAV = [
  { k: 'dashboard', t: 'الرئيسية', i: 'fa-gauge-high' },
  { k: 'courses', t: 'الكورسات', i: 'fa-book-open' },
  { k: 'grading', t: 'التصحيح', i: 'fa-pen-to-square', badge: 'subs' },
  { k: 'qa', t: 'أسئلة الطلاب', i: 'fa-comments', badge: 'qa' },
  { k: 'quizzes', t: 'الاختبارات', i: 'fa-clipboard-question' },
  { k: 'coupons', t: 'الكوبونات', i: 'fa-ticket' },
  { k: 'students', t: 'الطلاب', i: 'fa-users' },
  { k: 'reports', t: 'التقارير', i: 'fa-chart-simple' },
  { k: 'settings', t: 'الإعدادات', i: 'fa-gear' }
];
function pendingSubs() { return DBall('submissions').filter(function (s) { return s.status === 'pending'; }).length; }
function unansweredQa() { return DBall('qa').filter(function (q) { return !q.answer && !q.hidden; }).length; }
function navBadge(k) {
  var n = 0;
  if (k === 'subs') n = pendingSubs();
  else if (k === 'qa') n = unansweredQa();
  return n ? '<span class="bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">' + n + '</span>' : '';
}
window.renderAdminStudio = function () {
  var view = document.getElementById('view-admin'); if (!view) return;
  if (!guard()) return;
  var nav = NAV.map(function (n) {
    var on = ADM.screen === n.k || (ADM.screen === 'editor' && n.k === 'courses');
    return '<button onclick="admGo(\'' + n.k + '\')" class="w-full text-right px-4 py-3 rounded-xl font-black text-sm flex items-center gap-3 transition ' + (on ? 'bg-gold-400 text-navy-900' : 'text-white/70 hover:bg-white/10') + '">'
      + '<i class="fa-solid ' + n.i + ' w-5"></i><span class="flex-1">' + n.t + '</span>' + navBadge(n.k === 'grading' ? 'subs' : n.k === 'qa' ? 'qa' : '') + '</button>';
  }).join('');
  view.innerHTML =
    '<div class="min-h-[70vh] flex flex-col md:flex-row" dir="rtl">'
    + '<aside class="md:w-60 bg-navy-900 md:rounded-3xl p-4 shrink-0">'
    + '<div class="text-white font-black text-lg mb-1">🛡️ استوديو الدورات</div>'
    + '<div class="text-white/50 text-[11px] font-bold mb-4">د. عبدالله — تحكم كامل بلا لمس HTML</div>'
    + '<nav class="flex md:flex-col gap-1 overflow-x-auto">' + nav + '</nav>'
    + '<button onclick="go(\'home\')" class="mt-4 w-full text-right text-white/60 hover:text-white text-xs font-black px-4 py-2">↩ العودة للموقع</button>'
    + '</aside>'
    + '<section id="adm-content" class="flex-1 bg-slate-50 md:rounded-3xl md:mr-4 p-5 md:p-7 min-h-[60vh]"></section>'
    + '</div>';
  renderScreen();
};
function renderScreen() {
  var box = document.getElementById('adm-content'); if (!box) return;
  switch (ADM.screen) {
    case 'dashboard': return renderDashboard(box);
    case 'courses': return renderCoursesScreen(box);
    case 'editor': return renderEditor(box);
    case 'grading': return renderGrading(box);
    case 'qa': return renderQA(box);
    case 'quizzes': return renderQuizzes(box);
    case 'coupons': return renderCoupons(box);
    case 'students': return renderStudents(box);
    case 'reports': return renderReports(box);
    case 'settings': return renderSettings(box);
    default: return renderDashboard(box);
  }
}
window.admGo = function (screen, opts) {
  if (!guard()) return;
  ADM.screen = screen;
  if (opts && opts.courseId !== undefined) ADM.courseId = opts.courseId;
  if (opts && opts.tab) ADM.tab = opts.tab;
  if (screen === 'editor' && ADM.courseId) safe(function () { importCurriculum(ADM.courseId); });
  renderAdminStudio();
};
window.admTab = function (t) { ADM.tab = t; renderScreen(); };
window.renderScreen = renderScreen;


/* ===== شاشة 1: الرئيسية — Dashboard (هـ.2) ===== */
function kpiCard(label, value, sub, color, icon) {
  return '<div class="bg-white rounded-3xl border shadow-card p-5">'
    + '<div class="flex items-center gap-3"><div class="w-11 h-11 rounded-2xl ' + color + ' flex items-center justify-center text-lg"><i class="fa-solid ' + icon + '"></i></div>'
    + '<div><div class="text-2xl font-black">' + value + '</div><div class="text-xs font-black text-slate-500">' + label + '</div></div></div>'
    + (sub ? '<div class="text-[11px] font-bold text-slate-400 mt-2">' + sub + '</div>' : '') + '</div>';
}
function renderDashboard(box) {
  safe(function () {
    var l = allC();
    var published = l.filter(function (c) { return c.status !== 'draft' && !c.archived; }).length;
    var drafts = l.length - published;
    var users = DBall('users').filter(function (u) { return u.role !== 'admin'; });
    var ens = DBall('enroll');
    var revenue = 0;
    ens.forEach(function (e) { var c = findC(e.courseId || e.course_id); revenue += (e.price != null ? e.price : (c ? c.price : 0)); });
    var prs = DBall('progress').filter(function (p) { return !p.archived; });
    var avg = prs.length ? Math.round(prs.reduce(function (s, p) { return s + (p.pct || 0); }, 0) / prs.length) : 0;
    var pendSubs = pendingSubs(), unAns = unansweredQa();
    var pendCert = DBall('reqs').filter(function (r) { return r.status === 'pending'; }).length;

    /* رسم بياني بسيط CSS لآخر 30 يوم: التسجيلات */
    var days = [], now = Date.now();
    for (var d = 29; d >= 0; d--) {
      var dayStart = now - (d * 86400000);
      var n = ens.filter(function (e) { return Math.abs(e.at - dayStart) < 43200000; }).length;
      days.push(n);
    }
    var maxN = Math.max.apply(null, days.concat([1]));
    var bars = days.map(function (n, i) {
      var h = Math.max(4, Math.round(n / maxN * 70));
      return '<div class="flex-1 flex flex-col justify-end items-center gap-1"><div class="w-full rounded-t bg-navy-900" style="height:' + h + 'px" title="' + n + '"></div><div class="text-[8px] text-slate-400 font-black">' + (30 - i) + '</div></div>';
    }).join('');

    /* آخر النشاطات */
    var acts = [];
    ens.slice(-5).reverse().forEach(function (e) { acts.push({ t: '🎓 اشتراك جديد: ' + (e.email || '') + ' في «' + courseTitle(e.courseId || e.course_id) + '»', at: e.at, go: 'students' }); });
    DBall('submissions').slice(-4).reverse().forEach(function (s) { acts.push({ t: '📝 تسليم من ' + (s.email || '') + ' — ' + courseTitle(s.courseId), at: s.submittedAt, go: 'grading' }); });
    DBall('qa').filter(function (q) { return !q.answer; }).slice(-3).reverse().forEach(function (q) { acts.push({ t: '💬 سؤال من ' + (q.name || q.email || '') + ' في «' + courseTitle(q.courseId) + '»', at: q.createdAt, go: 'qa' }); });
    acts.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });

    box.innerHTML = '<div class="flex items-center justify-between flex-wrap gap-3 mb-5">'
      + '<div><h1 class="text-2xl font-black">لوحة القيادة</h1><p class="text-xs font-bold text-slate-500">نظرة سريعة على أداء الأكاديمية</p></div>'
      + '<div class="flex gap-2 flex-wrap">'
      + '<button onclick="admGo(\'courses\',{tab:\'basics\'})" class="btn-gold font-black text-xs px-4 py-2 rounded-full">+ كورس جديد</button>'
      + '<button onclick="admGo(\'coupons\')" class="bg-navy-900 text-white font-black text-xs px-4 py-2 rounded-full">إدارة الكوبونات</button>'
      + '</div></div>'
      + '<div class="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mb-5">'
      + kpiCard('الكورسات', l.length, published + ' منشور • ' + drafts + ' مسودة', 'bg-gold-400/20 text-gold-600', 'fa-book')
      + kpiCard('الطلاب', users.length, ens.length + ' اشتراك', 'bg-blue-100 text-blue-600', 'fa-users')
      + kpiCard('الإيرادات', fmtN(revenue) + ' ج.م', 'من ' + ens.length + ' عملية شراء', 'bg-green-100 text-green-600', 'fa-sack-dollar')
      + kpiCard('متوسط الإكمال', avg + '%', prs.length + ' صف تقدم', 'bg-violet-100 text-violet-600', 'fa-chart-line')
      + kpiCard('بانتظار التصحيح', pendSubs, pendSubs ? 'أولوية قصوى' : 'الصندوق نظيف', 'bg-red-100 text-red-600', 'fa-pen')
      + kpiCard('طلبات الشهادات', pendCert, unAns + ' سؤال بلا إجابة', 'bg-orange-100 text-orange-600', 'fa-certificate')
      + '</div>'
      + '<div class="grid lg:grid-cols-3 gap-4">'
      + '<div class="lg:col-span-2 bg-white rounded-3xl border p-5"><h3 class="font-black mb-3">التسجيلات — آخر 30 يوماً</h3>'
      + '<div class="flex items-end gap-1 h-20">' + bars + '</div></div>'
      + '<div class="bg-white rounded-3xl border p-5"><h3 class="font-black mb-3">آخر النشاطات</h3>'
      + (acts.length ? acts.slice(0, 7).map(function (a) {
        return '<button onclick="admGo(\'' + a.go + '\')" class="w-full text-right text-xs font-bold text-slate-600 py-2 border-b border-slate-100 last:border-0 hover:text-navy-900">' + esc(a.t) + '</button>';
      }).join('') : '<div class="text-xs font-black text-slate-400 py-6 text-center">لا نشاط بعد</div>')
      + '</div></div>';
  });
}

/* ===== شاشة 2: قائمة الكورسات (هـ.3) ===== */
function statusPill(c) {
  if (c.archived) return '<span class="text-[10px] font-black bg-slate-200 text-slate-600 px-2 py-1 rounded-full">مؤرشف</span>';
  if (c.status === 'draft') return '<span class="text-[10px] font-black bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full">مسودة</span>';
  return '<span class="text-[10px] font-black bg-green-100 text-green-700 px-2 py-1 rounded-full">منشور</span>';
}
function courseStats(cid) {
  var ens = DBall('enroll').filter(function (e) { return (e.courseId || e.course_id) === cid; });
  var prs = DBall('progress').filter(function (p) { return p.courseId === cid && !p.archived; });
  var avg = prs.length ? Math.round(prs.reduce(function (s, p) { return s + (p.pct || 0); }, 0) / prs.length) : 0;
  var rev = 0; ens.forEach(function (e) { rev += (e.price != null ? e.price : 0); });
  return { students: ens.length, avg: avg, rev: rev };
}
function renderCoursesScreen(box) {
  safe(function () {
    var l = allC();
    var f = ADM.statusFilter || 'all';
    if (f === 'published') l = l.filter(function (c) { return c.status !== 'draft' && !c.archived; });
    if (f === 'draft') l = l.filter(function (c) { return c.status === 'draft'; });
    if (f === 'archived') l = l.filter(function (c) { return c.archived; });
    var rows = l.map(function (c) {
      var st = courseStats(c.id);
      var disc = (c.old && c.old > c.price) ? Math.round((c.old - c.price) / c.old * 100) : 0;
      return '<tr class="border-b border-slate-100 hover:bg-slate-50">'
        + '<td class="py-3 pl-3"><div class="flex items-center gap-2">'
        + '<div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0" style="background:' + (c.grad || 'linear-gradient(135deg,#0B1B33,#0891B2)') + '">' + (c.icon || '📘') + '</div>'
        + '<div><div class="font-black text-sm">' + esc(c.title) + '</div><div class="text-[10px] text-slate-400 font-bold">' + esc(c.cat || c.category || '') + ' • ' + esc(c.meta || '') + '</div></div></div></td>'
        + '<td>' + statusPill(c) + '</td>'
        + '<td class="font-black text-sm">' + fmtN(c.price) + ' ج.م ' + (disc ? '<span class="text-red-500 text-[10px]">-' + disc + '%</span>' : '') + '</td>'
        + '<td class="font-black text-sm">' + st.students + '</td>'
        + '<td class="font-black text-sm">' + st.avg + '%</td>'
        + '<td class="text-left whitespace-nowrap">'
        + '<button onclick="admGo(\'editor\',{courseId:\'' + c.id + '\',tab:\'basics\'})" class="bg-navy-900 text-white text-[11px] font-black px-3 py-1.5 rounded-full">تعديل</button> '
        + '<button onclick="openCourse(\'' + c.id + '\')" class="bg-slate-100 text-slate-700 text-[11px] font-black px-3 py-1.5 rounded-full">معاينة</button> '
        + '<button onclick="admCopyCourse(\'' + c.id + '\')" class="bg-slate-100 text-slate-700 text-[11px] font-black px-3 py-1.5 rounded-full">نسخ</button> '
        + '<button onclick="admTogglePublish(\'' + c.id + '\')" class="bg-blue-100 text-blue-700 text-[11px] font-black px-3 py-1.5 rounded-full">' + (c.status === 'draft' ? 'نشر' : 'مسودة') + '</button> '
        + '<button onclick="admArchive(\'' + c.id + '\')" class="bg-orange-100 text-orange-700 text-[11px] font-black px-3 py-1.5 rounded-full">' + (c.archived ? 'استرجاع' : 'أرشفة') + '</button> '
        + '<button onclick="admDeleteCourse(\'' + c.id + '\')" class="bg-red-100 text-red-700 text-[11px] font-black px-3 py-1.5 rounded-full">حذف</button>'
        + '</td></tr>';
    }).join('');
    box.innerHTML = '<div class="flex items-center justify-between flex-wrap gap-3 mb-5">'
      + '<div><h1 class="text-2xl font-black">إدارة الكورسات</h1><p class="text-xs font-bold text-slate-500">' + allC().length + ' كورساً — كل التعديلات من هنا بلا لمس HTML</p></div>'
      + '<div class="flex gap-2 flex-wrap">'
      + ['all:الكل', 'published:منشور', 'draft:مسودة', 'archived:مؤرشف'].map(function (x) { var p = x.split(':');
        return '<button onclick="ADM.statusFilter=\'' + p[0] + '\';renderScreen()" class="text-xs font-black px-4 py-2 rounded-full ' + (f === p[0] ? 'bg-navy-900 text-white' : 'bg-white border') + '">' + p[1] + '</button>'; }).join('')
      + '<button onclick="admNewCourse()" class="btn-gold font-black text-xs px-5 py-2 rounded-full">+ كورس جديد</button>'
      + '</div></div>'
      + '<div class="bg-white rounded-3xl border overflow-hidden p-4 mt-4 overflow-x-auto">'
      + (l.length ? '<table class="w-full text-right"><thead><tr class="text-[11px] font-black text-slate-400 border-b">'
        + '<th class="py-2">الكورس</th><th>الحالة</th><th>السعر</th><th>الطلاب</th><th>متوسط التقدم</th><th class="text-left">إجراءات</th></tr></thead><tbody>'
        + rows + '</tbody></table>'
        : '<div class="text-center py-12 font-black text-slate-400">لا كورسات في هذا الفلتر — أنشئ كورسك الأول الآن.</div>')
      + '</div>';
  });
}
window.admNewCourse = function () {
  if (!guard()) return;
  var t = prompt('عنوان الكورس الجديد:');
  if (!t || t.trim().length < 3) { toast2('العنوان قصير جداً.'); return; }
  var cat = prompt('التصنيف (circuits / machines / power):', 'circuits') || 'circuits';
  var price = parseInt(prompt('السعر بالجنيه:', '1500'), 10) || 1500;
  var id = 'c' + Date.now();
  window.DAA_DB.insert('courses', {
    id: id, cat: cat, badge: 'جديد', bc: 'bg-gold-400 text-navy-900', icon: '📘',
    grad: 'linear-gradient(135deg,#0B1B33,#0891B2)', title: t.trim(),
    desc: 'كورس جديد — أضف وصفاً من تبويب الأساسيات.', meta: '0 محاضرة • جديد',
    rating: 'جديد', price: price, old: Math.round(price * 1.6), status: 'draft', archived: false,
    sub: '', perks: [], syllabus: [], updatedAt: Date.now()
  });
  try { mergeStoredCourses(); } catch (e) { }
  toast2('تم إنشاء الكورس كمسودة — افتحه للتعديل.');
  admGo('editor', { courseId: id, tab: 'basics' });
};
window.admCopyCourse = function (id) {
  if (!guard()) return;
  var c = findC(id); if (!c) return;
  var copy = JSON.parse(JSON.stringify(c));
  copy.id = 'c' + Date.now();
  copy.title = c.title + ' — نسخة';
  copy.status = 'draft'; copy.archived = false; copy.updatedAt = Date.now();
  window.DAA_DB.insert('courses', copy);
  importCurriculum(id);
  var secs = DBall('sections').filter(function (s) { return s.courseId === id; });
  var les = DBall('lessons').filter(function (l) { return l.courseId === id; });
  var map = {};
  secs.forEach(function (s) { var n = JSON.parse(JSON.stringify(s)); n.id = uid('s'); n.courseId = copy.id; map[s.id] = n.id; window.DAA_DB.insert('sections', n); });
  les.forEach(function (l) { var n = JSON.parse(JSON.stringify(l)); n.id = uid('l'); n.courseId = copy.id; n.sectionId = map[l.sectionId] || null; window.DAA_DB.insert('lessons', n); });
  try { mergeStoredCourses(); } catch (e) { }
  toast2('تم نسخ الكورس بالكامل (منهج + دروس) كمسودة.');
  renderScreen();
};
window.admTogglePublish = function (id) {
  if (!guard()) return;
  var c = findC(id); if (!c) return;
  setCourseField(id, { status: (c.status === 'draft' ? 'published' : 'draft') });
  toast2('تم تحديث الحالة.');
  renderScreen();
};
window.admArchive = function (id) {
  if (!guard()) return;
  var c = findC(id); if (!c) return;
  setCourseField(id, { archived: !c.archived });
  toast2('تم تنفيذ الأرشفة/الاسترجاع.');
  renderScreen();
};
window.admDeleteCourse = function (id) {
  if (!guard()) return;
  var c = findC(id); if (!c) return;
  if (/^c\\d+$/.test(id)) {
    if (!confirm('حذف «' + c.title + '» نهائياً مع كل دروسه؟ لا يمكن التراجع.')) return;
    DBsave('courses', DBall('courses').filter(function (x) { return x.id !== id; }));
    DBsave('sections', DBall('sections').filter(function (x) { return x.courseId !== id; }));
    DBsave('lessons', DBall('lessons').filter(function (x) { return x.courseId !== id; }));
  } else {
    if (!confirm('أرشفة «' + c.title + '»؟ إخفاء عن المتجر دون حذف (الكورسات المدمجة لا تُحذف).')) return;
    setCourseField(id, { archived: true });
  }
  try { mergeStoredCourses(); } catch (e) { }
  toast2('تم الحذف/الأرشفة.');
  renderScreen();
};
/* كتابة حقل في كورس: مدمج ⇠ overrides | مُنشأ ⇠ جدول courses */
function setCourseField(id, patch) {
  var c = findC(id); if (!c) return null;
  patch.updatedAt = Date.now();
  if (/^c\\d+$/.test(id)) {
    var arr = DBall('courses');
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { for (var f in patch) arr[i][f] = patch[f]; }
    DBsave('courses', arr);
  } else {
    var ov = {};
    try { ov = JSON.parse(localStorage.getItem('daa_course_overrides_v1') || '{}'); } catch (e) { ov = {}; }
    ov[id] = Object.assign({}, ov[id] || {}, patch);
    try { localStorage.setItem('daa_course_overrides_v1', JSON.stringify(ov)); } catch (e) { }
  }
  try { mergeStoredCourses(); } catch (e) { }
  return findC(id);
}
window.setCourseField = setCourseField;

/* ===== شاشة 3: محرر الكورس — تبويبات (هـ.4) ===== */
var EDITOR_TABS = [
  { k: 'basics', t: 'الأساسيات' }, { k: 'curriculum', t: 'المنهج' },
  { k: 'pricing', t: 'التسعير' }, { k: 'landing', t: 'معاينة حية' },
  { k: 'students', t: 'الطلاب' }, { k: 'settings', t: 'الإعدادات' }
];
function renderEditor(box) {
  safe(function () {
    var c = findC(ADM.courseId);
    if (!c) { box.innerHTML = '<div class="text-center py-16 font-black text-slate-400">الكورس غير موجود — <button class="underline" onclick="admGo(\'courses\')">عودة للقائمة</button></div>'; return; }
    var tabs = EDITOR_TABS.map(function (t) {
      return '<button onclick="admTab(\'' + t.k + '\')" class="px-5 py-2.5 rounded-full font-black text-sm ' + (ADM.tab === t.k ? 'bg-navy-900 text-white' : 'bg-white border text-slate-600') + '">' + t.t + '</button>';
    }).join('');
    var body = '';
    if (ADM.tab === 'basics') body = editorBasics(c);
    else if (ADM.tab === 'curriculum') body = editorCurriculum(c);
    else if (ADM.tab === 'pricing') body = editorPricing(c);
    else if (ADM.tab === 'landing') body = editorLanding(c);
    else if (ADM.tab === 'students') body = editorStudents(c);
    else body = editorSettings(c);
    var tabName = EDITOR_TABS.filter(function (t) { return t.k === ADM.tab; })[0];
    box.innerHTML = '<div class="flex items-center justify-between flex-wrap gap-3 mb-4">'
      + '<div class="flex items-center gap-3">'
      + '<button onclick="admGo(\'courses\')" class="text-slate-400 hover:text-navy-900 font-black">→</button>'
      + '<div><h1 class="text-xl font-black">' + esc(c.title) + '</h1>'
      + '<div class="text-[11px] font-bold text-slate-400">مسار: الكورسات ⇠ ' + esc(tabName ? tabName.t : '') + ' ' + statusPill(c) + '</div></div></div>'
      + '<div class="flex gap-2 flex-wrap">' + tabs + '</div>'
      + '</div><div id="adm-editor-body">' + body + '</div>';
  });
}
function inp(label, id, val, ph, type) {
  return '<label class="block text-xs font-black text-slate-500 mt-4">' + label + '</label>'
    + '<input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '" placeholder="' + esc(ph || '') + '" class="w-full border-2 border-slate-200 rounded-xl px-4 py-2.5 mt-1 font-bold text-sm focus:border-navy-900 outline-none">';
}
function area(label, id, val, ph, rows) {
  return '<label class="block text-xs font-black text-slate-500 mt-4">' + label + '</label>'
    + '<textarea id="' + id + '" rows="' + (rows || 3) + '" placeholder="' + esc(ph || '') + '" class="w-full border-2 border-slate-200 rounded-xl px-4 py-2.5 mt-1 font-bold text-sm focus:border-navy-900 outline-none">' + esc(val || '') + '</textarea>';
}
function editorBasics(c) {
  return '<div class="bg-white rounded-3xl border p-6 max-w-3xl">'
    + inp('عنوان الكورس', 'eb-title', c.title, 'مثال: الدورة الشاملة في تحليل الدوائر')
    + inp('العنوان الفرعي (يظهر في صفحة التفاصيل)', 'eb-sub', c.sub || '', 'وصف قصير يقنع الطالب')
    + area('الوصف الكامل', 'eb-desc', c.desc, 'كل ما سيتعلمه الطالب…', 4)
    + '<div class="grid sm:grid-cols-3 gap-3">'
    + inp('التصنيف', 'eb-cat', c.cat || c.category || '', 'circuits')
    + inp('الشارة', 'eb-badge', c.badge || '', 'الأكثر مبيعاً')
    + inp('الأيقونة (إيموجي)', 'eb-icon', c.icon || '', '⚡')
    + '</div>'
    + area('مزايا الكورس (ميزة في كل سطر)', 'eb-perks', (c.perks || []).join('\n'), '24 ساعة فيديو بجودة 4K')
    + area('ماذا سيتعلم الطالب (بند في كل سطر)', 'eb-learn', (c.learn || []).join('\n'), 'حساب الدوائر باستخدام قوانين كيرشوف')
    + area('المتطلبات (بند في كل سطر)', 'eb-reqs', (c.reqs || []).join('\n'), 'أساسيات الرياضيات')
    + inp('الفئة المستهدفة', 'eb-audience', c.audience || '', 'طلبة الهندسة والمهندسون')
    + '<div class="flex gap-3 mt-5">'
    + '<button onclick="admSaveBasics()" class="btn-gold font-black px-7 py-3 rounded-2xl text-sm">حفظ التغييرات</button>'
    + '<button onclick="admTab(\'landing\')" class="bg-slate-100 font-black px-7 py-3 rounded-2xl text-sm">معاينة كطالب</button>'
    + '</div></div>';
}
window.admSaveBasics = function () {
  if (!guard()) return;
  var v = function (id) { var el = document.getElementById(id); return el ? el.value : ''; };
  var lines = function (id) { return v(id).split('\n').map(function (s) { return s.trim(); }).filter(Boolean); };
  setCourseField(ADM.courseId, {
    title: v('eb-title').trim() || 'بلا عنوان', sub: v('eb-sub').trim(), desc: v('eb-desc').trim(),
    cat: v('eb-cat').trim(), category: v('eb-cat').trim(), badge: v('eb-badge').trim(),
    icon: v('eb-icon').trim() || '📘', perks: lines('eb-perks'), learn: lines('eb-learn'),
    reqs: lines('eb-reqs'), audience: v('eb-audience').trim()
  });
  toast2('✅ تم حفظ الأساسيات — ظهرت فوراً في صفحة الطالب.');
  renderScreen();
};
function editorPricing(c) {
  var disc = (c.old && c.old > c.price) ? Math.round((c.old - c.price) / c.old * 100) : 0;
  return '<div class="grid lg:grid-cols-2 gap-4">'
    + '<div class="bg-white rounded-3xl border p-6">'
    + '<h3 class="font-black mb-1">التسعير</h3><p class="text-xs font-bold text-slate-400 mb-2">نسبة الخصم تُحسب تلقائياً من القيمتين وتظهر على كل البطاقات</p>'
    + '<div class="grid grid-cols-2 gap-3">'
    + inp('السعر الحالي (ج.م)', 'ep-price', c.price, '2400', 'number')
    + inp('السعر قبل الخصم (ج.م)', 'ep-old', c.old, '4000', 'number')
    + '</div>'
    + '<div class="mt-3 text-sm font-black">الخصم المحسوب: <span id="ep-disc" class="text-red-500">' + disc + '%</span></div>'
    + '<label class="flex items-center gap-2 mt-4 text-sm font-black"><input type="checkbox" id="ep-free" ' + (c.free ? 'checked' : '') + '> كورس مجاني</label>'
    + '<button onclick="admSavePricing()" class="btn-gold font-black px-7 py-3 rounded-2xl text-sm mt-4">حفظ التسعير</button>'
    + '</div>'
    + '<div class="bg-white rounded-3xl border p-6">'
    + '<h3 class="font-black mb-2">كوبونات الخصم (عام + لهذا الكورس)</h3>'
    + couponsTableHtml(c.id)
    + '</div></div>';
}
window.admSavePricing = function () {
  if (!guard()) return;
  var p = parseInt(document.getElementById('ep-price').value, 10) || 0;
  var o = parseInt(document.getElementById('ep-old').value, 10) || 0;
  var fr = document.getElementById('ep-free').checked;
  setCourseField(ADM.courseId, { price: p, old: o, free: fr });
  toast2('✅ تم حفظ السعر — انعكس فوراً على البطاقات وصفحة التفاصيل وcheckout.');
  renderScreen();
};
function editorLanding(c) {
  return '<div class="bg-white rounded-3xl border p-6">'
    + '<h3 class="font-black">معاينة حية (Landing Preview)</h3>'
    + '<p class="text-xs font-bold text-slate-400 mt-1">هكذا يرى الطالب الكورس بعد تعديلاتك — نفس صفحة التفاصيل الحقيقية</p>'
    + '<div class="mt-4 rounded-2xl border overflow-hidden">'
    + '<div class="p-5 text-white" style="background:' + (c.grad || '#0B1B33') + '">'
    + '<div class="text-xs font-black">' + esc(c.badge || '') + ' • ' + esc(c.rating || '') + '</div>'
    + '<div class="text-xl font-black mt-1">' + esc(c.title) + '</div>'
    + '<div class="text-white/70 text-sm mt-1">' + esc(c.sub || c.desc || '') + '</div></div>'
    + '<div class="p-5 flex items-center gap-4 flex-wrap">'
    + '<div><span class="text-2xl font-black">' + fmtN(c.price) + ' ج.م</span> <s class="text-slate-400">' + fmtN(c.old) + '</s></div>'
    + '<button onclick="openCourse(\'' + c.id + '\')" class="btn-gold font-black px-6 py-2.5 rounded-full text-sm mr-auto">فتح صفحة التفاصيل</button>'
    + '</div></div></div>';
}

/* ===== تبويب المنهج — Curriculum Builder (هـ.5) ===== */
function lessonTypeLabel(t) {
  return { video: '🎬 فيديو', pdf: '📄 PDF', quiz: '📝 اختبار', lab: '🧪 مختبر', project: '🛠 مشروع', article: '📃 مقالة' }[t] || '🎬 فيديو';
}
function editorCurriculum(c) {
  var sy = syllabusOf(c);
  var totalLes = 0; sy.forEach(function (s) { totalLes += s.lessons.length; });
  var h = '<div class="bg-white rounded-3xl border p-5">'
    + '<div class="flex items-center justify-between flex-wrap gap-3 mb-4">'
    + '<div><h3 class="font-black">محرر المنهج</h3><p class="text-[11px] font-bold text-slate-400">' + sy.length + ' أقسام • ' + totalLes + ' درساً — التغييرات تنعكس فوراً على الطلاب</p></div>'
    + '<div class="flex gap-2">'
    + '<button onclick="admAddSection(\'' + c.id + '\')" class="bg-navy-900 text-white font-black text-xs px-4 py-2 rounded-full">+ قسم</button>'
    + '<button onclick="admPreview(\'' + c.id + '\')" class="bg-slate-100 font-black text-xs px-4 py-2 rounded-full">فتح كمعاينة</button>'
    + '</div></div>';
  if (!sy.length) h += '<div class="text-center py-10 font-black text-slate-400">لا منهج بعد — أضف أول قسم ثم دروسه.</div>';
  sy.forEach(function (s) {
    var open = ADM.expanded[s.id] !== false;
    h += '<div class="border-2 border-slate-100 rounded-2xl mb-3 overflow-hidden">'
      + '<div class="flex items-center gap-2 p-3 bg-slate-50 flex-wrap">'
      + '<button onclick="ADM.expanded[\'' + s.id + '\']=' + (open ? 'false' : 'true') + ';renderScreen()" class="text-slate-400 font-black w-6">' + (open ? '▼' : '◀') + '</button>'
      + '<input value="' + esc(s.t) + '" onchange="admRenameSection(\'' + s.id + '\',this.value)" class="flex-1 bg-transparent font-black text-sm outline-none border-b border-transparent focus:border-navy-900 min-w-[140px]">'
      + '<span class="text-[10px] font-black text-slate-400">' + s.lessons.length + ' دروس</span>'
      + '<button onclick="admAddLesson(\'' + c.id + '\',\'' + s.id + '\')" class="text-[11px] font-black text-electric-600">+ درس</button>'
      + '<button onclick="admMoveSection(\'' + s.id + '\',-1)" class="text-slate-400 px-1">↑</button>'
      + '<button onclick="admMoveSection(\'' + s.id + '\',1)" class="text-slate-400 px-1">↓</button>'
      + '<button onclick="admDelSection(\'' + s.id + '\')" class="text-red-400 text-xs font-black">حذف</button>'
      + '</div>';
    if (open) {
      if (!s.lessons.length) h += '<div class="p-4 text-xs font-black text-slate-400">لا دروس — اضغط «+ درس».</div>';
      s.lessons.forEach(function (l) {
        var isDraft = l.status === 'draft';
        h += '<div class="flex items-center gap-2 px-4 py-2.5 border-t border-slate-100 hover:bg-slate-50 group flex-wrap">'
          + '<span class="text-xs shrink-0">' + lessonTypeLabel(l.type) + '</span>'
          + '<span class="flex-1 text-sm font-bold ' + (isDraft ? 'text-slate-400' : 'text-navy-900') + ' min-w-[120px]">' + esc(l.title) + '</span>'
          + (l.isPreview ? '<span class="text-[9px] font-black bg-green-100 text-green-700 px-1.5 py-0.5 rounded">معاينة</span>' : '')
          + (l.downloadable ? '<span class="text-[9px] font-black bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded" title="التحميل مسموح">⬇ تحميل</span>' : '<span class="text-[9px] font-black bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded" title="التحميل ممنوع — تشغيل MSE محمي">🔒 محمي</span>')
          + (isDraft ? '<span class="text-[9px] font-black bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded">مسودة</span>' : '')
          + '<span class="text-[10px] text-slate-400 font-bold">' + esc(l.duration || '') + '</span>'
          + '<button onclick="admMoveLesson(\'' + l.id + '\',-1)" class="text-slate-300 group-hover:text-slate-500 px-1">↑</button>'
          + '<button onclick="admMoveLesson(\'' + l.id + '\',1)" class="text-slate-300 group-hover:text-slate-500 px-1">↓</button>'
          + '<button onclick="admEditLesson(\'' + l.id + '\')" class="text-[11px] font-black text-electric-600">تحرير</button>'
          + '<button onclick="admToggleLessonPublish(\'' + l.id + '\')" class="text-[11px] font-black text-blue-600">' + (isDraft ? 'نشر' : 'إخفاء') + '</button>'
          + '<button onclick="admTogglePreview(\'' + l.id + '\')" class="text-[11px] font-black ' + (l.isPreview ? 'text-green-600' : 'text-slate-400') + '">معاينة</button>'
          + '<button onclick="admDelLesson(\'' + l.id + '\')" class="text-[11px] font-black text-red-400">حذف</button>'
          + '</div>';
      });
    }
    h += '</div>';
  });
  return h + '</div>';
}
window.admAddSection = function (cid) {
  if (!guard()) return;
  var t = prompt('عنوان القسم الجديد:', 'القسم: ');
  if (!t || t.trim().length < 2) return;
  var n = DBall('sections').filter(function (s) { return s.courseId === cid; }).length;
  window.DAA_DB.insert('sections', { id: uid('s'), courseId: cid, title: t.trim(), desc: '', ord: n });
  renderScreen();
};
window.admRenameSection = function (sid, val) {
  if (!guard()) return;
  window.DAA_DB.update('sections', sid, { title: val });
  toast2('تم حفظ اسم القسم.');
};
window.admMoveSection = function (sid, dir) {
  if (!guard()) return;
  var s = window.DAA_DB.one('sections', function (x) { return x.id === sid; }); if (!s) return;
  var sibs = DBall('sections').filter(function (x) { return x.courseId === s.courseId; }).sort(function (a, b) { return (a.ord || 0) - (b.ord || 0); });
  var i = -1; for (var k = 0; k < sibs.length; k++) if (sibs[k].id === sid) i = k;
  var j = i + dir; if (i < 0 || j < 0 || j >= sibs.length) return;
  var oi = sibs[i].ord != null ? sibs[i].ord : i, oj = sibs[j].ord != null ? sibs[j].ord : j;
  window.DAA_DB.update('sections', sibs[i].id, { ord: oj });
  window.DAA_DB.update('sections', sibs[j].id, { ord: oi });
  renderScreen();
};
window.admDelSection = function (sid) {
  if (!guard()) return;
  if (!confirm('حذف القسم مع كل دروسه؟')) return;
  DBsave('lessons', DBall('lessons').filter(function (l) { return l.sectionId !== sid; }));
  window.DAA_DB.remove('sections', sid);
  toast2('تم حذف القسم.');
  renderScreen();
};
window.admAddLesson = function (cid, sid) {
  if (!guard()) return;
  var t = prompt('عنوان الدرس:');
  if (!t || t.trim().length < 2) return;
  var n = DBall('lessons').filter(function (l) { return l.sectionId === sid; }).length;
  window.DAA_DB.insert('lessons', {
    id: uid('l'), courseId: cid, sectionId: sid, title: t.trim(), type: 'video',
    body: '', url: '', files: [], duration: '', ord: n, status: 'draft', isPreview: false
  });
  toast2('تمت إضافة الدرس كمسودة — افتح «تحرير» لإضافة الفيديو.');
  renderScreen();
};
window.admMoveLesson = function (lid, dir) {
  if (!guard()) return;
  var l = window.DAA_DB.one('lessons', function (x) { return x.id === lid; }); if (!l) return;
  var sibs = DBall('lessons').filter(function (x) { return x.sectionId === l.sectionId; }).sort(function (a, b) { return (a.ord || 0) - (b.ord || 0); });
  var i = -1; for (var k = 0; k < sibs.length; k++) if (sibs[k].id === lid) i = k;
  var j = i + dir; if (i < 0 || j < 0 || j >= sibs.length) return;
  var oi = sibs[i].ord != null ? sibs[i].ord : i, oj = sibs[j].ord != null ? sibs[j].ord : j;
  window.DAA_DB.update('lessons', sibs[i].id, { ord: oj });
  window.DAA_DB.update('lessons', sibs[j].id, { ord: oi });
  renderScreen();
};
window.admToggleLessonPublish = function (lid) {
  if (!guard()) return;
  var l = window.DAA_DB.one('lessons', function (x) { return x.id === lid; }); if (!l) return;
  var ns = l.status === 'draft' ? 'published' : 'draft';
  window.DAA_DB.update('lessons', lid, { status: ns });
  toast2(ns === 'published' ? 'تم النشر — الدرس ظهر للطلاب.' : 'أصبح الدرس مسودة (مخفي عن الطلاب).');
  renderScreen();
};
window.admTogglePreview = function (lid) {
  if (!guard()) return;
  var l = window.DAA_DB.one('lessons', function (x) { return x.id === lid; }); if (!l) return;
  window.DAA_DB.update('lessons', lid, { isPreview: !l.isPreview });
  renderScreen();
};
window.admDelLesson = function (lid) {
  if (!guard()) return;
  if (!confirm('حذف هذا الدرس نهائياً؟')) return;
  window.DAA_DB.remove('lessons', lid);
  toast2('تم حذف الدرس.');
  renderScreen();
};
window.admPreview = function (cid) { openCourse(cid); };

/* ===== محرر الدرس — Lesson Editor (هـ.6) ===== */
window.admEditLesson = function (lid) {
  if (!guard()) return;
  ADM.editingLesson = lid;
  var l = window.DAA_DB.one('lessons', function (x) { return x.id === lid; }); if (!l) return;
  var modal = document.getElementById('lesson-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'lesson-modal';
    modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4';
    modal.style.background = 'rgba(11,27,51,.6)';
    document.body.appendChild(modal);
  }
  var types = ['video', 'article', 'pdf', 'quiz', 'lab', 'project'];
  modal.innerHTML = '<div class="bg-white rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6" dir="rtl">'
    + '<div class="flex items-center justify-between mb-2"><h3 class="font-black text-lg">تحرير الدرس</h3>'
    + '<button onclick="document.getElementById(\'lesson-modal\').classList.add(\'hidden\')" class="text-slate-400 font-black text-xl">✕</button></div>'
    + inp('عنوان الدرس', 'el-title', l.title)
    + '<div class="grid sm:grid-cols-3 gap-3">'
    + '<div><label class="block text-xs font-black text-slate-500 mt-4">النوع</label>'
    + '<select id="el-type" class="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 mt-1 font-bold text-sm">'
    + types.map(function (t) { return '<option value="' + t + '" ' + (l.type === t ? 'selected' : '') + '>' + lessonTypeLabel(t) + '</option>'; }).join('')
    + '</select></div>'
    + inp('المدة التقديرية', 'el-dur', l.duration, '45 دقيقة')
    + '<div><label class="block text-xs font-black text-slate-500 mt-4">الحالة</label>'
    + '<select id="el-status" class="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 mt-1 font-bold text-sm">'
    + '<option value="published" ' + (l.status !== 'draft' ? 'selected' : '') + '>منشور (ظاهر للطلاب)</option>'
    + '<option value="draft" ' + (l.status === 'draft' ? 'selected' : '') + '>مسودة (مخفي)</option></select></div>'
    + '</div>'
    + '<label class="flex items-center gap-2 mt-4 text-sm font-black"><input type="checkbox" id="el-preview" ' + (l.isPreview ? 'checked' : '') + '> معاينة مجانية (يستطيع غير المشترك مشاهدته)</label>'
    + '<div class="mt-3 bg-amber-50 border-2 border-amber-200 rounded-2xl p-4">'
    + '<div class="text-xs font-black text-amber-800 mb-2">🛡️ حماية التحميل (Video Security)</div>'
    + '<label class="flex items-center gap-2 text-sm font-black text-amber-900"><input type="checkbox" id="el-dl" ' + (l.downloadable ? 'checked' : '') + '> السماح للطالب بتحميل هذا الدرس (زر «⬇ تحميل الدرس»)</label>'
    + '<div class="text-[11px] font-bold text-amber-700 mt-2 leading-5">عند إلغاء التحديد (الافتراضي): التشغيل عبر MSE بلا رابط مباشر + إخفاء زر التحميل + منع كليك-يمين — لا يلتقطه IDM ولا امتدادات التحميل. الحماية المطلقة (Widevine DRM) تُفعّل عند الإنتاج.</div>'
    + '</div>'
    + inp('رابط الفيديو (YouTube/Vimeo/رابط مباشر — أو اتركه فارغاً واستخدم الرفع)', 'el-url', l.url || '', 'https://youtube.com/watch?v=...')
    + '<div class="mt-3 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center">'
    + '<div class="text-xs font-black text-slate-500">رفع فيديو من جهازك — يُخزَّن فعلياً (IndexedDB) ويُشغَّل للطلاب بعد الحفظ</div>'
    + '<input type="file" id="el-file" accept="video/*,application/pdf" class="text-xs mt-2 w-full">'
    + '<div class="w-full h-2 bg-slate-200 rounded-full mt-2 overflow-hidden"><div id="el-progress" class="h-full bg-green-500 transition-all" style="width:0%"></div></div>'
    + '<div id="el-upload-msg" class="text-[11px] font-black text-slate-400 mt-1">' + (l.url && String(l.url).indexOf('"kind":"idb"') > -1 ? '📁 فيديو مرفوع محفوظ لهذا الدرس' : '') + '</div>'
    + '<button onclick="admUploadVideo()" class="mt-2 text-[11px] font-black text-electric-600">⬆ ابدأ الرفع الفعلي</button> '
    + '<button onclick="admClearVideo()" class="mt-2 text-[11px] font-black text-red-400">إزالة الفيديو المرفوع</button></div>'
    + area('محتوى الدرس (مقالة HTML آمنة — يظهر في تبويب محتوى الدرس)', 'el-body', l.body || '', 'اكتب متن الدرس، قوانين، أمثلة…', 5)
    + area('مرفقات (رابط + اسم في كل سطر: اسم | رابط)', 'el-files', (l.files || []).map(function (f) { return f.name + ' | ' + f.url; }).join('\n'), 'ملف القوانين.pdf | https://…')
    + '<div class="flex gap-2 mt-5">'
    + '<button onclick="admSaveLesson(\'' + lid + '\')" class="btn-gold font-black px-6 py-2.5 rounded-2xl text-sm">حفظ ونشر</button>'
    + '<button onclick="document.getElementById(\'lesson-modal\').classList.add(\'hidden\')" class="bg-slate-100 font-black px-6 py-2.5 rounded-2xl text-sm">إلغاء</button>'
    + '</div></div>';
  modal.classList.remove('hidden');
};
/* رفع فيديو حقيقي: الملف يُقرأ Blob ويُخزَّن في IndexedDB بمفتاح الدرس،
   ثم يُحفظ مرجع JSON في lesson.url عند الحفظ — المشغل يسترجعه ويشغّله فعلياً */
window.admUploadVideo = function () {
  safe(function () {
    if (!guard()) return;
    var lid = ADM.editingLesson || ADM.uploadTarget;
    var input = document.getElementById('el-file');
    var bar = document.getElementById('el-progress');
    var msg = document.getElementById('el-upload-msg');
    if (!lid) { toast2('افتح الدرس أولاً من محرر المنهج.'); return; }
    if (!input || !input.files || !input.files.length) { if (msg) { msg.textContent = 'اختر ملفاً أولاً.'; msg.className = 'text-[11px] font-black mt-1 text-red-500'; } return; }
    var file = input.files[0];
    var MAX = 300 * 1024 * 1024; /* 300MB حد أمان للمتصفح المحلي */
    if (file.size > MAX) { if (msg) { msg.textContent = 'الملف أكبر من 300MB — استخدم رابط YouTube/Vimeo للملفات الضخمة.'; msg.className = 'text-[11px] font-black mt-1 text-red-500'; } return; }
    ADM.uploadTarget = lid;
    if (bar) bar.style.width = '8%';
    if (msg) { msg.textContent = '⏳ جارٍ تخزين «' + file.name + '» (' + (file.size / 1048576).toFixed(1) + 'MB)…'; msg.className = 'text-[11px] font-black mt-1 text-slate-500'; }
    window.DAA_MEDIA.put(lid, file, { name: file.name, type: file.type }).then(function () {
      if (bar) bar.style.width = '100%';
      /* مرجع JSON في حقل url للدرس — يُحفظ فعلياً مع «حفظ ونشر» أو فوراً هنا */
      var ref = JSON.stringify({ kind: 'idb', lessonId: lid, name: file.name, type: file.type, size: file.size, at: Date.now() });
      window.DAA_DB.update('lessons', lid, { url: ref, type: (file.type && file.type.indexOf('pdf') > -1) ? 'pdf' : 'video' });
      var urlEl = document.getElementById('el-url');
      if (urlEl) urlEl.value = '';
      if (msg) { msg.textContent = '✅ رُفع «' + file.name + '» وحُفظ للدرس — سيشغَّل للطلاب مباشرة.'; msg.className = 'text-[11px] font-black mt-1 text-green-600'; }
      toast2('✅ اكتمل رفع الفيديو فعلياً وحُفظ للدرس.');
      setTimeout(function () { renderScreen(); }, 600);
    })['catch'](function (err) {
      if (bar) bar.style.width = '0%';
      if (msg) { msg.textContent = 'فشل التخزين: ' + (err && err.message ? err.message : 'خطأ') + ' — جرب رابط YouTube/Vimeo بدلاً منه.'; msg.className = 'text-[11px] font-black mt-1 text-red-500'; }
      toast2('فشل رفع الملف — استخدم رابطاً بدلاً منه.');
    });
  });
};
window.admClearVideo = function () {
  safe(function () {
    if (!guard()) return;
    var lid = ADM.editingLesson || ADM.uploadTarget;
    if (!lid) return;
    if (!confirm('إزالة الفيديو المرفوع من هذا الدرس؟')) return;
    window.DAA_MEDIA.del(lid);
    window.DAA_DB.update('lessons', lid, { url: '' });
    toast2('أُزيل الفيديو.');
    renderScreen();
  });
};
window.admSaveLesson = function (lid) {
  if (!guard()) return;
  var v = function (id) { var el = document.getElementById(id); return el ? el.value : ''; };
  var chk = function (id) { var el = document.getElementById(id); return el ? el.checked : false; };
  var files = v('el-files').split('\n').map(function (s) {
    var p = s.split('|');
    return p.length >= 2 ? { name: p[0].trim(), url: p.slice(1).join('|').trim() } : null;
  }).filter(Boolean);
  /* حافظ على مرجع الفيديو المرفوع (IndexedDB) إن كان حقل الرابط فارغاً */
  var urlVal = v('el-url').trim();
  if (!urlVal) {
    var ex = window.DAA_DB.one('lessons', function (x) { return x.id === lid; });
    if (ex && ex.url && String(ex.url).indexOf('"kind":"idb"') > -1) urlVal = ex.url;
  }
  window.DAA_DB.update('lessons', lid, {
    title: v('el-title').trim() || 'درس بلا عنوان', type: v('el-type'), duration: v('el-dur').trim(),
    status: v('el-status'), isPreview: chk('el-preview'), url: urlVal,
    downloadable: chk('el-dl'),
    body: v('el-body'), files: files
  });
  var m = document.getElementById('lesson-modal'); if (m) m.classList.add('hidden');
  toast2('✅ حُفظ الدرس.');
  renderScreen();
};

/* ===== تبويب الطلاب داخل المحرر + الإعدادات ===== */
function csvDownload(name, rows) {
  var csv = '﻿' + rows.map(function (r) {
    return r.map(function (cell) { return '"' + String(cell == null ? '' : cell).replace(/"/g, '""') + '"'; }).join(',');
  }).join('\n');
  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  toast2('تم تنزيل ملف CSV.');
}
window.csvDownload = csvDownload;
function editorStudents(c) {
  var ens = DBall('enroll').filter(function (e) { return (e.courseId || e.course_id) === c.id; });
  var rows = ens.map(function (e) {
    var p = window.DAA_DB.one('progress', function (x) { return x.email === e.email && x.courseId === (e.courseId || e.course_id); });
    var u = window.DAA_DB.one('users', function (x) { return x.email === e.email; });
    return '<tr class="border-b border-slate-100">'
      + '<td class="py-2.5 font-black text-sm">' + esc(u ? u.name : 'طالب') + '</td>'
      + '<td dir="ltr" class="text-xs font-bold text-slate-500">' + esc(e.email) + '</td>'
      + '<td class="font-black text-sm">' + (p ? p.pct : 0) + '%</td>'
      + '<td class="text-xs font-bold text-slate-400">' + (e.at ? new Date(e.at).toLocaleDateString('ar-EG') : '—') + '</td>'
      + '<td class="text-left"><button onclick="admResetProgress(\'' + e.email + '\',\'' + c.id + '\')" class="text-[11px] font-black text-orange-600">إعادة ضبط</button> '
      + '<button onclick="admUnenroll(\'' + e.email + '\',\'' + c.id + '\')" class="text-[11px] font-black text-red-500">إلغاء اشتراك</button></td></tr>';
  }).join('');
  return '<div class="bg-white rounded-3xl border p-5">'
    + '<div class="flex items-center justify-between mb-3 flex-wrap gap-2">'
    + '<div><h3 class="font-black">طلاب هذا الكورس (' + ens.length + ')</h3><p class="text-[11px] font-bold text-slate-400">نسبة كل طالب منفصلة لهذا الكورس فقط</p></div>'
    + '<button onclick="admExportCourseStudents(\'' + c.id + '\')" class="bg-slate-100 font-black text-xs px-4 py-2 rounded-full">⬇ تصدير CSV</button></div>'
    + (ens.length ? '<table class="w-full text-right"><thead><tr class="text-[11px] font-black text-slate-400 border-b"><th class="py-2">الطالب</th><th>البريد</th><th>التقدم</th><th>اشترك في</th><th class="text-left">إجراءات</th></tr></thead><tbody>' + rows + '</tbody></table>'
      : '<div class="text-center py-10 font-black text-slate-400">لا طلاب مشتركين في هذا الكورس بعد.</div>')
    + '</div>';
}
window.admExportCourseStudents = function (cid) {
  if (!guard()) return;
  var rows = [['الاسم', 'البريد', 'التقدم %', 'المدفوع', 'التاريخ']];
  DBall('enroll').filter(function (e) { return (e.courseId || e.course_id) === cid; }).forEach(function (e) {
    var p = window.DAA_DB.one('progress', function (x) { return x.email === e.email && x.courseId === cid; });
    var u = window.DAA_DB.one('users', function (x) { return x.email === e.email; });
    rows.push([u ? u.name : '', e.email, p ? p.pct : 0, e.price != null ? e.price : '', e.at ? new Date(e.at).toLocaleDateString('ar-EG') : '']);
  });
  csvDownload('course-' + cid + '-students.csv', rows);
};
window.admResetProgress = function (email, cid) {
  if (!guard()) return;
  if (!confirm('إعادة ضبط تقدم هذا الطالب في هذا الكورس إلى 0%؟')) return;
  var p = window.DAA_DB.one('progress', function (x) { return x.email === email && x.courseId === cid; });
  if (p) window.DAA_DB.update('progress', p.id, { done: [], pct: 0, at: Date.now() });
  toast2('تمت إعادة الضبط.');
  renderScreen();
};
window.admUnenroll = function (email, cid) {
  if (!guard()) return;
  if (!confirm('إلغاء اشتراك هذا الطالب في الكورس؟ (لن يُحذف تقدمه تلقائياً)')) return;
  DBsave('enroll', DBall('enroll').filter(function (e) { return !(e.email === email && (e.courseId || e.course_id) === cid); }));
  toast2('تم إلغاء الاشتراك.');
  renderScreen();
};
function editorSettings(c) {
  return '<div class="bg-white rounded-3xl border p-6 max-w-2xl">'
    + '<h3 class="font-black">إعدادات النشر</h3>'
    + '<div class="mt-4 space-y-3 text-sm font-black">'
    + '<div class="flex items-center justify-between border-b pb-3"><span>حالة الكورس</span>' + statusPill(c) + ' '
    + '<button onclick="admTogglePublish(\'' + c.id + '\')" class="bg-navy-900 text-white text-xs font-black px-4 py-1.5 rounded-full">' + (c.status === 'draft' ? 'نشر الآن' : 'تحويل لمسودة') + '</button></div>'
    + '<div class="flex items-center justify-between border-b pb-3"><span>الأرشفة (إخفاء عن المتجر)</span>'
    + '<button onclick="admArchive(\'' + c.id + '\')" class="bg-orange-100 text-orange-700 text-xs font-black px-4 py-1.5 rounded-full">' + (c.archived ? 'استرجاع' : 'أرشفة') + '</button></div>'
    + '<div class="flex items-center justify-between border-b pb-3"><span>نسخ الكورس كاملاً</span>'
    + '<button onclick="admCopyCourse(\'' + c.id + '\')" class="bg-slate-100 text-xs font-black px-4 py-1.5 rounded-full">نسخ</button></div>'
    + '<div class="flex items-center justify-between"><span class="text-red-600">حذف نهائي (للكورسات المُنشأة فقط)</span>'
    + '<button onclick="admDeleteCourse(\'' + c.id + '\')" class="bg-red-600 text-white text-xs font-black px-4 py-1.5 rounded-full">حذف</button></div>'
    + '</div></div>';
}

/* ===== شاشة 4: صندوق التصحيح — Submissions Inbox (هـ.9) ===== */
function renderGrading(box) {
  safe(function () {
    var subs = DBall('submissions');
    var f = ADM.subFilter || 'pending';
    if (f === 'pending') subs = subs.filter(function (s) { return s.status === 'pending'; });
    else if (f === 'graded') subs = subs.filter(function (s) { return s.status === 'graded'; });
    subs = subs.slice().sort(function (a, b) { return (a.submittedAt || 0) - (b.submittedAt || 0); });
    var attemptsOpen = DBall('attempts').filter(function (a) { return a.needsManual; });
    var cards = subs.map(function (s) {
      var ass = s.assignmentId ? window.DAA_DB.one('assignments', function (x) { return x.id === s.assignmentId; }) : null;
      var ans = (s.answers || []).map(function (a, i) {
        var qText = ass && ass.questions && ass.questions[i] ? ass.questions[i].text : 'سؤال ' + (i + 1);
        return '<div class="bg-slate-50 rounded-xl p-3 mt-2"><div class="text-[11px] font-black text-slate-400">' + esc(qText) + '</div>'
          + '<div class="text-sm font-bold mt-1 whitespace-pre-wrap">' + esc(typeof a === 'string' ? a : JSON.stringify(a)) + '</div></div>';
      }).join('');
      return '<div class="bg-white rounded-3xl border p-5 mb-3">'
        + '<div class="flex items-center justify-between flex-wrap gap-2">'
        + '<div><span class="font-black text-sm">' + esc(s.email) + '</span> '
        + '<span class="text-[11px] font-black text-slate-400">— ' + esc(courseTitle(s.courseId)) + (s.kind === 'quiz_open' ? ' — سؤال مفتوح' : ' — ' + esc(ass ? ass.title : 'واجب')) + '</span>'
        + '<div class="text-[10px] text-slate-400 font-bold">' + (s.submittedAt ? new Date(s.submittedAt).toLocaleString('ar-EG') : '') + '</div></div>'
        + (s.status === 'graded'
          ? '<span class="text-xs font-black bg-green-100 text-green-700 px-3 py-1 rounded-full">مُصحَّح — ' + (s.score != null ? s.score : '؟') + '</span>'
          : '<span class="text-xs font-black bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full">قيد المراجعة</span>')
        + '</div>'
        + ans
        + (s.status === 'graded' ? '<div class="bg-green-50 border rounded-xl p-3 mt-2 text-sm font-bold text-green-800">الدرجة: ' + (s.score != null ? s.score : '—') + (s.feedback ? ' — التعليق: ' + esc(s.feedback) : '') + '</div>' : '')
        + '<div class="flex gap-2 mt-3 flex-wrap items-end">'
        + '<div><label class="text-[11px] font-black text-slate-500">الدرجة (0–100)</label>'
        + '<input id="g-score-' + s.id + '" type="number" min="0" max="100" value="' + (s.score != null ? s.score : '') + '" class="w-24 border-2 rounded-lg px-3 py-1.5 text-sm font-black ms-2"></div>'
        + '<div class="flex-1 min-w-[200px]"><label class="text-[11px] font-black text-slate-500">التعليق (Feedback)</label>'
        + '<input id="g-fb-' + s.id + '" value="' + esc(s.feedback || '') + '" placeholder="ملاحظات للطالب…" class="w-full border-2 rounded-lg px-3 py-1.5 text-sm font-bold"></div>'
        + '<button onclick="admGrade(\'' + s.id + '\')" class="btn-gold font-black text-xs px-5 py-2 rounded-full">حفظ ونشر التقييم</button>'
        + '</div></div>';
    }).join('');
    box.innerHTML = '<div class="flex items-center justify-between flex-wrap gap-3 mb-4">'
      + '<div><h1 class="text-2xl font-black">صندوق التصحيح</h1><p class="text-xs font-bold text-slate-500">تسليمات الواجبات والأسئلة المفتوحة — بمسار Udemy: Communication ⇠ Assignments</p></div>'
      + '<div class="flex gap-2">'
      + ['pending:بانتظار التصحيح', 'graded:مُصحَّح', 'all:الكل'].map(function (x) { var p = x.split(':');
        return '<button onclick="ADM.subFilter=\'' + p[0] + '\';renderScreen()" class="text-xs font-black px-4 py-2 rounded-full ' + (f === p[0] ? 'bg-navy-900 text-white' : 'bg-white border') + '">' + p[1] + '</button>'; }).join('')
      + '</div></div>'
      + (subs.length ? cards : '<div class="bg-white rounded-3xl border p-12 text-center font-black text-slate-400">لا تسليمات في هذا الفلتر — الصندوق نظيف ✅</div>');
    if (attemptsOpen.length) {
      box.innerHTML += '<h3 class="font-black mt-6 mb-2">أسئلة مفتوحة بانتظار التصحيح اليدوي</h3>'
        + attemptsOpen.map(function (a) {
          return '<div class="bg-white rounded-3xl border p-4 mb-3">'
            + '<div class="font-black text-sm">' + esc(a.email) + ' — سؤال مفتوح في «' + esc(courseTitle(a.courseId)) + '»</div>'
            + '<div class="bg-slate-50 rounded-xl p-3 mt-2 text-sm font-bold">' + esc(JSON.stringify(a.answers || [])) + '</div>'
            + '<button onclick="admClearManual(\'' + a.id + '\')" class="mt-2 text-xs font-black text-slate-400">تمت مراجعته (إخفاء)</button></div>';
        }).join('');
    }
  });
}
window.admGrade = function (sid) {
  if (!guard()) return;
  var sc = document.getElementById('g-score-' + sid);
  var fb = document.getElementById('g-fb-' + sid);
  var score = sc ? parseInt(sc.value, 10) : null;
  if (score == null || isNaN(score) || score < 0 || score > 100) { toast2('أدخل درجة صحيحة من 0 إلى 100.'); return; }
  window.DAA_DB.update('submissions', sid, { score: score, feedback: fb ? fb.value : '', status: 'graded', gradedAt: Date.now() });
  var sub = window.DAA_DB.one('submissions', function (x) { return x.id === sid; });
  if (sub) {
    try { window.DAA_DB.insert('notif', { id: 'n' + Date.now(), to: sub.email, msg: '✅ صُحِّح تسليمك في «' + courseTitle(sub.courseId) + '» — الدرجة: ' + score, read: false, at: Date.now() }); } catch (e) { }
  }
  toast2('✅ نُشر التقييم — الطالب يرى الدرجة والتعليق فوراً.');
  renderScreen();
};
window.admClearManual = function (aid) {
  if (!guard()) return;
  window.DAA_DB.update('attempts', aid, { needsManual: false });
  renderScreen();
};

/* ===== شاشة 5: أسئلة الطلاب Q&A (هـ.10) ===== */
function renderQA(box) {
  safe(function () {
    var qs = DBall('qa');
    var f = ADM.qFilter || 'unanswered';
    if (f === 'unanswered') qs = qs.filter(function (q) { return !q.answer && !q.hidden; });
    else if (f === 'unread') qs = qs.filter(function (q) { return !q.read && !q.hidden; });
    else qs = qs.filter(function (q) { return !q.hidden; });
    qs = qs.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    var cards = qs.map(function (q) {
      return '<div class="bg-white rounded-3xl border p-5 mb-3">'
        + '<div class="flex items-start justify-between gap-3 flex-wrap">'
        + '<div><div class="font-black text-sm">' + esc(q.name || q.email) + ' <span class="text-[11px] text-slate-400 font-bold">— ' + esc(courseTitle(q.courseId)) + '</span></div>'
        + '<div class="text-[10px] text-slate-400 font-bold mb-2">' + (q.createdAt ? new Date(q.createdAt).toLocaleString('ar-EG') : '') + '</div>'
        + '<div class="text-sm font-bold bg-slate-50 rounded-xl p-3">' + esc(q.question) + '</div></div>'
        + (q.top ? '<span class="text-[10px] font-black bg-gold-400 text-navy-900 px-2 py-1 rounded-full">إجابة مميزة</span>' : '')
        + '</div>'
        + (q.answer
          ? '<div class="bg-green-50 border rounded-xl p-3 mt-3 text-sm font-bold text-green-800">🎓 رد الدكتور: ' + esc(q.answer) + '</div>'
          : '<div class="flex gap-2 mt-3"><input id="qa-ans-' + q.id + '" placeholder="اكتب ردك…" class="flex-1 border-2 rounded-xl px-4 py-2 text-sm font-bold">'
            + '<button onclick="admAnswerQa(\'' + q.id + '\')" class="btn-gold font-black text-xs px-5 py-2 rounded-full">نشر الرد</button></div>')
        + '<div class="flex gap-2 mt-2">'
        + (q.answer ? '<button onclick="admToggleTopQa(\'' + q.id + '\')" class="text-[11px] font-black text-gold-600">' + (q.top ? 'إلغاء التمييز' : 'تمييز كإجابة مميزة') + '</button>' : '')
        + '<button onclick="admHideQa(\'' + q.id + '\')" class="text-[11px] font-black text-red-400">إخفاء/حذف</button>'
        + '</div></div>';
    }).join('');
    box.innerHTML = '<div class="flex items-center justify-between flex-wrap gap-3 mb-4">'
      + '<div><h1 class="text-2xl font-black">أسئلة الطلاب</h1><p class="text-xs font-bold text-slate-500">عدّاد غير المُجابات يظهر في الركن الجانبي</p></div>'
      + '<div class="flex gap-2">'
      + ['unanswered:غير مُجاب', 'unread:غير مقروء', 'all:الكل'].map(function (x) { var p = x.split(':');
        return '<button onclick="ADM.qFilter=\'' + p[0] + '\';renderScreen()" class="text-xs font-black px-4 py-2 rounded-full ' + (f === p[0] ? 'bg-navy-900 text-white' : 'bg-white border') + '">' + p[1] + '</button>'; }).join('')
      + '</div></div>'
      + (qs.length ? cards : '<div class="bg-white rounded-3xl border p-12 text-center font-black text-slate-400">لا أسئلة في هذا الفلتر ✅</div>');
  });
}
window.admAnswerQa = function (qid) {
  if (!guard()) return;
  var el = document.getElementById('qa-ans-' + qid);
  if (!el || !el.value.trim()) { toast2('اكتب الرد أولاً.'); return; }
  window.DAA_DB.update('qa', qid, { answer: el.value.trim(), read: true });
  var q = window.DAA_DB.one('qa', function (x) { return x.id === qid; });
  if (q) {
    try { window.DAA_DB.insert('notif', { id: 'n' + Date.now(), to: q.email, msg: '🎓 أجاب الدكتور على سؤالك في «' + courseTitle(q.courseId) + '»', read: false, at: Date.now() }); } catch (e) { }
  }
  toast2('✅ نُشر الرد وأُبلغ الطالب.');
  renderScreen();
};
window.admToggleTopQa = function (qid) {
  if (!guard()) return;
  var q = window.DAA_DB.one('qa', function (x) { return x.id === qid; }); if (!q) return;
  window.DAA_DB.update('qa', qid, { top: !q.top });
  renderScreen();
};
window.admHideQa = function (qid) {
  if (!guard()) return;
  if (!confirm('إخفاء/حذف هذا السؤال؟')) return;
  window.DAA_DB.update('qa', qid, { hidden: true });
  toast2('تم الإخفاء.');
  renderScreen();
};

/* ===== شاشة 6: الاختبارات — Quiz & Exam Builder (هـ.8) ===== */
function renderQuizzes(box) {
  safe(function () {
    var qs = DBall('quizzes');
    var cards = qs.map(function (q) {
      var questions = DBall('questions').filter(function (x) { return x.quizId === q.id; });
      var attempts = DBall('attempts').filter(function (x) { return x.quizId === q.id; });
      var avg = attempts.length ? Math.round(attempts.reduce(function (s, a) { return s + (a.score || 0); }, 0) / attempts.length) : 0;
      return '<div class="bg-white rounded-3xl border p-5 mb-3">'
        + '<div class="flex items-center justify-between flex-wrap gap-2">'
        + '<div><div class="font-black">' + esc(q.title) + ' <span class="text-[11px] text-slate-400 font-bold">— ' + esc(courseTitle(q.courseId)) + '</span></div>'
        + '<div class="text-[11px] font-bold text-slate-400 mt-1">' + questions.length + ' أسئلة • نجاح ' + (q.passPct || 70) + '% • ' + (q.attemptsMax || 3) + ' محاولات • متوسط النتائج ' + avg + '%</div></div>'
        + '<div class="flex gap-2">'
        + (q.status === 'draft' ? '<span class="text-[10px] font-black bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full">مسودة</span>' : '<span class="text-[10px] font-black bg-green-100 text-green-700 px-2 py-1 rounded-full">منشور</span>')
        + '<button onclick="admEditQuiz(\'' + q.id + '\')" class="bg-slate-100 text-[11px] font-black px-3 py-1.5 rounded-full">الأسئلة</button>'
        + '<button onclick="admToggleQuiz(\'' + q.id + '\')" class="bg-blue-100 text-[11px] font-black px-3 py-1.5 rounded-full">' + (q.status === 'draft' ? 'نشر' : 'إخفاء') + '</button>'
        + '<button onclick="admDelQuiz(\'' + q.id + '\')" class="bg-red-100 text-[11px] font-black px-3 py-1.5 rounded-full">حذف</button>'
        + '</div></div>'
        + (ADM.quizId === q.id ? quizQuestionsHtml(q, questions) : '')
        + '</div>';
    }).join('');
    box.innerHTML = '<div class="flex items-center justify-between flex-wrap gap-3 mb-4">'
      + '<div><h1 class="text-2xl font-black">منشئ الاختبارات والامتحانات</h1>'
      + '<p class="text-xs font-bold text-slate-500">تصحيح آلي فوري بالنِسَب + الأسئلة المفتوحة تذهب لصندوق التصحيح</p></div>'
      + '<button onclick="admNewQuiz()" class="btn-gold font-black text-xs px-5 py-2 rounded-full">+ اختبار جديد</button></div>'
      + (qs.length ? cards : '<div class="bg-white rounded-3xl border p-12 text-center font-black text-slate-400">لا اختبارات بعد — أنشئ أول اختبار لكورسك.</div>');
  });
}
function quizQuestionsHtml(q, questions) {
  var rows = questions.map(function (x) {
    return '<div class="bg-slate-50 rounded-xl p-3 mt-2">'
      + '<div class="flex items-center gap-2 flex-wrap">'
      + '<span class="text-[10px] font-black bg-navy-900 text-white px-2 py-0.5 rounded">' + ({ mcq: 'اختيار من متعدد', multi: 'متعدد الاختيارات', tf: 'صح/خطأ', fill: 'إدخال نص', open: 'سؤال مفتوح (تصحيح يدوي)' }[x.type] || x.type) + '</span>'
      + '<span class="flex-1 text-sm font-black min-w-[150px]">' + esc(x.text) + '</span>'
      + (x.options && x.options.length ? '<span class="text-[10px] text-slate-400 font-bold">' + x.options.length + ' بدائل</span>' : '')
      + '<button onclick="admDelQuestion(\'' + x.id + '\')" class="text-[11px] font-black text-red-400">حذف</button>'
      + '</div>'
      + (x.explanation ? '<div class="text-[11px] text-slate-500 font-bold mt-1">الشرح: ' + esc(x.explanation) + '</div>' : '')
      + '</div>';
  }).join('');
  return '<div class="mt-3 border-t pt-3">'
    + (rows || '<div class="text-xs font-black text-slate-400 mt-2">لا أسئلة — اضغط «+ سؤال».</div>')
    + '<div class="flex gap-2 mt-3 flex-wrap">'
    + '<button onclick="admAddQuestion(\'' + q.id + '\',\'mcq\')" class="bg-navy-900 text-white text-[11px] font-black px-3 py-1.5 rounded-full">+ اختيار من متعدد</button>'
    + '<button onclick="admAddQuestion(\'' + q.id + '\',\'tf\')" class="bg-navy-900 text-white text-[11px] font-black px-3 py-1.5 rounded-full">+ صح/خطأ</button>'
    + '<button onclick="admAddQuestion(\'' + q.id + '\',\'fill\')" class="bg-navy-900 text-white text-[11px] font-black px-3 py-1.5 rounded-full">+ إدخال نص</button>'
    + '<button onclick="admAddQuestion(\'' + q.id + '\',\'open\')" class="bg-orange-500 text-white text-[11px] font-black px-3 py-1.5 rounded-full">+ سؤال مفتوح</button>'
    + '</div></div>';
}
window.admEditQuiz = function (qid) { ADM.quizId = (ADM.quizId === qid ? null : qid); renderScreen(); };
window.admNewQuiz = function () {
  if (!guard()) return;
  var cid = prompt('لأي كورس؟ (معرّف الكورس — مثال: circuits)', ADM.courseId || 'circuits');
  if (!cid) return;
  if (!findC(cid)) { toast2('لا يوجد كورس بهذا المعرّف.'); return; }
  var t = prompt('عنوان الاختبار:', 'اختبار القسم الأول');
  if (!t) return;
  var id = uid('q');
  window.DAA_DB.insert('quizzes', { id: id, courseId: cid, title: t, desc: '', passPct: 70, attemptsMax: 3, timeLimitMin: 0, shuffle: false, showAnswers: true, status: 'draft', isFinal: false });
  ADM.quizId = id;
  toast2('تم إنشاء الاختبار كمسودة — أضف أسئلته.');
  renderScreen();
};
window.admToggleQuiz = function (qid) {
  if (!guard()) return;
  var q = window.DAA_DB.one('quizzes', function (x) { return x.id === qid; }); if (!q) return;
  window.DAA_DB.update('quizzes', qid, { status: q.status === 'draft' ? 'published' : 'draft' });
  toast2(q.status === 'draft' ? 'نُشر الاختبار — يظهر للطلاب الآن.' : 'أصبح الاختبار مسودة.');
  renderScreen();
};
window.admDelQuiz = function (qid) {
  if (!guard()) return;
  if (!confirm('حذف الاختبار مع أسئلته؟')) return;
  DBsave('questions', DBall('questions').filter(function (x) { return x.quizId !== qid; }));
  window.DAA_DB.remove('quizzes', qid);
  renderScreen();
};
window.admAddQuestion = function (qid, type) {
  if (!guard()) return;
  var q = window.DAA_DB.one('quizzes', function (x) { return x.id === qid; }); if (!q) return;
  var text = prompt('نص السؤال:'); if (!text) return;
  var options = [], correct = [], explanation = '';
  if (type === 'mcq' || type === 'multi') {
    var o1 = prompt('البديل الأول (الصحيح):'); if (!o1) return;
    var o2 = prompt('البديل الثاني:'); var o3 = prompt('البديل الثالث (فارغ للتخطيط):'); var o4 = prompt('البديل الرابع (اختياري):');
    options = [o1, o2, o3, o4].filter(Boolean);
    correct = [0];
    explanation = prompt('الشرح بعد الإجابة (اختياري):') || '';
  } else if (type === 'tf') {
    var isT = confirm('الإجابة الصحيحة: OK = صح / Cancel = خطأ');
    options = ['صح', 'خطأ']; correct = [isT ? 0 : 1];
    explanation = prompt('الشرح (اختياري):') || '';
  } else if (type === 'fill') {
    var a = prompt('الإجابة النموذجية:'); if (!a) return;
    correct = [a]; explanation = prompt('الشرح (اختياري):') || '';
  }
  var n = DBall('questions').filter(function (x) { return x.quizId === qid; }).length;
  window.DAA_DB.insert('questions', {
    id: uid('qq'), quizId: qid, courseId: q.courseId, type: type, text: text,
    options: options, correct: correct, explanation: explanation, weight: 1, ord: n
  });
  toast2('تمت إضافة السؤال.');
  renderScreen();
};
window.admDelQuestion = function (qsid) {
  if (!guard()) return;
  window.DAA_DB.remove('questions', qsid);
  renderScreen();
};

/* ===== شاشة 7: الكوبونات (هـ.7) ===== */
function couponsTableHtml(courseIdFilter) {
  var cs = DBall('coupons');
  if (courseIdFilter) cs = cs.filter(function (c) { return !c.courseId || c.courseId === courseIdFilter; });
  var rows = cs.map(function (c) {
    var expired = c.endsAt && c.endsAt < Date.now();
    var exhausted = c.max && (c.used || 0) >= c.max;
    return '<tr class="border-b border-slate-100">'
      + '<td dir="ltr" class="py-2 font-black text-sm text-left">' + esc(c.code) + '</td>'
      + '<td class="font-black text-sm">' + (c.pct ? c.pct + '%' : fmtN(c.amount) + ' ج.م') + '</td>'
      + '<td class="text-xs font-bold text-slate-500">' + (c.courseId ? esc(courseTitle(c.courseId)) : 'عام') + '</td>'
      + '<td class="text-xs font-bold text-slate-500">' + (c.used || 0) + '/' + (c.max || '∞') + '</td>'
      + '<td>' + (expired ? '<span class="text-[10px] font-black text-red-500">منتهي</span>'
        : exhausted ? '<span class="text-[10px] font-black text-orange-500">مُستنفد</span>'
        : c.active === false ? '<span class="text-[10px] font-black text-slate-400">معطّل</span>'
        : '<span class="text-[10px] font-black text-green-600">فعال</span>') + '</td>'
      + '<td class="text-left whitespace-nowrap">'
      + '<button onclick="admToggleCoupon(\'' + c.id + '\')" class="text-[11px] font-black text-blue-600">' + (c.active === false ? 'تفعيل' : 'تعطيل') + '</button> '
      + '<button onclick="admDelCoupon(\'' + c.id + '\')" class="text-[11px] font-black text-red-400">حذف</button></td></tr>';
  }).join('');
  return (cs.length
    ? '<table class="w-full text-right"><thead><tr class="text-[11px] font-black text-slate-400 border-b"><th class="py-2">الكود</th><th>الخصم</th><th>النطاق</th><th>الاستخدام</th><th>الحالة</th><th class="text-left">إجراءات</th></tr></thead><tbody>' + rows + '</tbody></table>'
    : '<div class="text-xs font-black text-slate-400 py-4">لا كوبونات.</div>')
    + '<div class="flex gap-2 mt-3 flex-wrap items-end">'
    + '<input id="cp-code" dir="ltr" placeholder="CODE" class="border-2 rounded-xl px-3 py-2 text-sm font-black text-left w-32">'
    + '<input id="cp-pct" type="number" placeholder="%" min="1" max="90" class="border-2 rounded-xl px-3 py-2 text-sm font-black w-20">'
    + '<input id="cp-max" type="number" placeholder="أقصى استخدام" min="1" class="border-2 rounded-xl px-3 py-2 text-sm font-black w-32">'
    + '<button onclick="admAddCoupon(\'' + (courseIdFilter || '') + '\')" class="btn-gold font-black text-xs px-4 py-2 rounded-full">+ إضافة كوبون</button>'
    + '</div>';
}
window.admAddCoupon = function (courseId) {
  if (!guard()) return;
  var code = (document.getElementById('cp-code').value || '').trim().toUpperCase();
  var pct = parseInt(document.getElementById('cp-pct').value, 10);
  var max = parseInt(document.getElementById('cp-max').value, 10) || 100;
  if (code.length < 3) { toast2('الكود قصير (3 أحرف على الأقل).'); return; }
  if (!pct || pct < 1 || pct > 90) { toast2('نسبة خصم صحيحة من 1 إلى 90.'); return; }
  if (DBall('coupons').some(function (c) { return c.code === code; })) { toast2('الكود موجود بالفعل.'); return; }
  window.DAA_DB.insert('coupons', { id: uid('cp'), code: code, pct: pct, amount: 0, max: max, used: 0, courseId: courseId || null, active: true, note: '' });
  toast2('تمت إضافة الكوبون: ' + code);
  renderScreen();
};
window.admToggleCoupon = function (cid) {
  if (!guard()) return;
  var c = window.DAA_DB.one('coupons', function (x) { return x.id === cid; }); if (!c) return;
  window.DAA_DB.update('coupons', cid, { active: c.active === false ? true : false });
  renderScreen();
};
window.admDelCoupon = function (cid) {
  if (!guard()) return;
  if (!confirm('حذف الكوبون؟')) return;
  window.DAA_DB.remove('coupons', cid);
  renderScreen();
};
function renderCoupons(box) {
  safe(function () {
    box.innerHTML = '<div class="flex items-center justify-between flex-wrap gap-3 mb-4">'
      + '<div><h1 class="text-2xl font-black">كوبونات الخصم</h1>'
      + '<p class="text-xs font-bold text-slate-500">تحقق في checkout: كوبون منتهي/خطأ يظهر خطأ واضح — الصالح يُخصم ويُسجَّل في صف الطلب</p></div></div>'
      + '<div class="bg-white rounded-3xl border p-5">' + couponsTableHtml(null) + '</div>';
  });
}

/* ===== شاشة 8: الطلاب (هـ.11) ===== */
function renderStudents(box) {
  safe(function () {
    var users = DBall('users').filter(function (u) { return u.role !== 'admin'; });
    var rows = users.map(function (u) {
      var ens = DBall('enroll').filter(function (e) { return e.email === u.email; });
      var courses = ens.map(function (e) {
        var cid = e.courseId || e.course_id;
        var p = window.DAA_DB.one('progress', function (x) { return x.email === u.email && x.courseId === cid; });
        return '<span class="inline-block bg-slate-100 rounded-full px-2 py-0.5 text-[10px] font-black ms-1">' + esc(courseTitle(cid)) + ' ' + (p ? p.pct : 0) + '%</span>';
      }).join('') || '<span class="text-[10px] text-slate-400 font-black">لا اشتراكات</span>';
      var avg = 0;
      if (ens.length) {
        var sum = 0;
        ens.forEach(function (e) {
          var p = window.DAA_DB.one('progress', function (x) { return x.email === u.email && x.courseId === (e.courseId || e.course_id); });
          sum += p ? p.pct : 0;
        });
        avg = Math.round(sum / ens.length);
      }
      return '<tr class="border-b border-slate-100">'
        + '<td class="py-2.5 font-black text-sm">' + esc(u.name || '') + '</td>'
        + '<td dir="ltr" class="text-xs font-bold text-slate-500 text-left">' + esc(u.email) + '</td>'
        + '<td>' + courses + '</td>'
        + '<td class="font-black text-sm">' + avg + '%</td>'
        + '<td class="text-xs font-bold text-slate-400">' + (u.joined ? new Date(u.joined).toLocaleDateString('ar-EG') : '—') + '</td>'
        + '<td class="text-left whitespace-nowrap">'
        + '<button onclick="admGiftEnroll(\'' + u.email + '\')" class="text-[11px] font-black text-green-600">تسجيل هدية</button> '
        + '<button onclick="admDeleteUser(\'' + u.email + '\')" class="text-[11px] font-black text-red-400">حذف الحساب</button></td></tr>';
    }).join('');
    box.innerHTML = '<div class="flex items-center justify-between flex-wrap gap-3 mb-4">'
      + '<div><h1 class="text-2xl font-black">الطلاب</h1><p class="text-xs font-bold text-slate-500">' + users.length + ' طالباً — نسبة كل كورس منفصلة</p></div>'
      + '<button onclick="admExportStudents()" class="bg-slate-100 font-black text-xs px-4 py-2 rounded-full">⬇ تصدير CSV</button></div>'
      + '<div class="bg-white rounded-3xl border p-4 overflow-x-auto">'
      + (users.length ? '<table class="w-full text-right"><thead><tr class="text-[11px] font-black text-slate-400 border-b"><th class="py-2">الاسم</th><th>البريد</th><th>الكورسات (التقدم)</th><th>المتوسط</th><th>انضم في</th><th class="text-left">إجراءات</th></tr></thead><tbody>' + rows + '</tbody></table>'
        : '<div class="text-center py-10 font-black text-slate-400">لا طلاب مسجّلين بعد.</div>')
      + '</div>';
  });
}
window.admGiftEnroll = function (email) {
  if (!guard()) return;
  var cid = prompt('تسجيل «' + email + '» في أي كورس؟ (معرّف — مثال: circuits)');
  if (!cid || !findC(cid)) { toast2('معرّف غير صحيح.'); return; }
  if (!window.DAA_DB.one('enroll', function (e) { return e.email === email && (e.courseId || e.course_id) === cid; })) {
    window.DAA_DB.insert('enroll', { email: email, courseId: cid, course_id: cid, at: Date.now(), price: 0, coupon: 'GIFT', via: 'admin' });
    window.DAA_DB.insert('progress', { email: email, courseId: cid, course_id: cid, done: [], pct: 0, at: Date.now() });
    try { window.DAA_DB.insert('notif', { id: 'n' + Date.now(), to: email, msg: '🎁 سجّلك الدكتور في «' + courseTitle(cid) + '» مجاناً!', read: false, at: Date.now() }); } catch (e) { }
  }
  toast2('تم التسجيل اليدوي (هدية).');
  renderScreen();
};
window.admDeleteUser = function (email) {
  if (!guard()) return;
  if (!confirm('حذف حساب ' + email + ' نهائياً مع كل اشتراكاته؟')) return;
  DBsave('users', DBall('users').filter(function (u) { return u.email !== email; }));
  DBsave('enroll', DBall('enroll').filter(function (e) { return e.email !== email; }));
  toast2('تم حذف الحساب.');
  renderScreen();
};
window.admExportStudents = function () {
  if (!guard()) return;
  var rows = [['الاسم', 'البريد', 'الكورسات', 'متوسط التقدم', 'تاريخ الانضمام']];
  DBall('users').filter(function (u) { return u.role !== 'admin'; }).forEach(function (u) {
    var ens = DBall('enroll').filter(function (e) { return e.email === u.email; });
    var names = ens.map(function (e) { return courseTitle(e.courseId || e.course_id); }).join(' + ');
    var sum = 0;
    ens.forEach(function (e) {
      var p = window.DAA_DB.one('progress', function (x) { return x.email === u.email && x.courseId === (e.courseId || e.course_id); });
      sum += p ? p.pct : 0;
    });
    rows.push([u.name || '', u.email, names, ens.length ? Math.round(sum / ens.length) : 0, u.joined ? new Date(u.joined).toLocaleDateString('ar-EG') : '']);
  });
  csvDownload('students.csv', rows);
};

/* ===== شاشة 9: التقارير (هـ.11) ===== */
function renderReports(box) {
  safe(function () {
    var rows = allC().map(function (c) {
      var st = courseStats(c.id);
      var attempts = DBall('attempts').filter(function (a) { return a.courseId === c.id; });
      var passed = attempts.filter(function (a) { return a.passed; }).length;
      var passRate = attempts.length ? Math.round(passed / attempts.length * 100) : 0;
      return '<tr class="border-b border-slate-100">'
        + '<td class="py-2.5 font-black text-sm">' + esc(c.title) + '</td>'
        + '<td class="font-black text-sm">' + st.students + '</td>'
        + '<td class="font-black text-sm">' + st.avg + '%</td>'
        + '<td class="font-black text-sm">' + passRate + '%</td>'
        + '<td class="font-black text-sm">' + fmtN(st.students * (c.price || 0)) + '</td>'
        + '<td class="font-black text-sm text-green-600">' + fmtN(st.rev) + '</td></tr>';
    }).join('');
    var strugglers = DBall('progress').filter(function (p) { return !p.archived && (p.pct || 0) < 40; });
    box.innerHTML = '<div class="flex items-center justify-between flex-wrap gap-3 mb-4">'
      + '<div><h1 class="text-2xl font-black">التقارير</h1><p class="text-xs font-bold text-slate-500">لكل كورس: المشترون، الإكمال، نسبة النجاح، الإيراد الصافي بعد الخصومات</p></div>'
      + '<button onclick="admExportReport()" class="bg-slate-100 font-black text-xs px-4 py-2 rounded-full">⬇ تصدير CSV</button></div>'
      + '<div class="bg-white rounded-3xl border p-4 overflow-x-auto"><table class="w-full text-right">'
      + '<thead><tr class="text-[11px] font-black text-slate-400 border-b"><th class="py-2">الكورس</th><th>المشترون</th><th>متوسط الإكمال</th><th>نجاح الاختبارات</th><th>الإيراد الإجمالي</th><th>الصافي بعد الخصومات</th></tr></thead>'
      + '<tbody>' + rows + '</tbody></table></div>'
      + '<div class="bg-white rounded-3xl border p-5 mt-4">'
      + '<h3 class="font-black mb-2">متعثرون دون نسبة النجاح (&lt;40%) — مراسلة داعمة</h3>'
      + (strugglers.length ? strugglers.map(function (p) {
        return '<div class="text-sm font-bold py-1.5 border-b border-slate-100">' + esc(p.email) + ' — «' + esc(courseTitle(p.courseId)) + '» ' + (p.pct || 0) + '%</div>';
      }).join('') : '<div class="text-xs font-black text-slate-400">لا متعثرين — أداء ممتاز 🎉</div>')
      + '</div>';
  });
}
window.admExportReport = function () {
  if (!guard()) return;
  var rows = [['الكورس', 'المشترون', 'متوسط الإكمال %', 'الإيراد الإجمالي', 'الصافي']];
  allC().forEach(function (c) {
    var st = courseStats(c.id);
    rows.push([c.title, st.students, st.avg, st.students * (c.price || 0), st.rev]);
  });
  csvDownload('report.csv', rows);
};

/* ===== شاشة 10: الإعدادات ===== */
/* الدالتان كانتا مستدعتين غير معرّفتين (فُقدتا في إعادة بناء) — ال تعريف دفاعي: أي سجل
   قديم ناقص الحقول يُعرض بأمان بدل أن يُفقع الشاشة كلها */
function certReqHtml() {
  var rows = [];
  try { rows = window.DAA_DB.all('reqs') || []; } catch (e) { }
  var pend = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i] || {};
    if (String(r.status || 'pending') === 'pending') pend.push({ i: i, r: r });
  }
  if (!pend.length) return '<p class="text-xs font-black text-slate-400 py-2">لا طلبات معلّقة — الصندوق نظيف ✅</p>';
  return '<div class="space-y-2">' + pend.map(function (x) {
    var r = x.r;
    return '<div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0">'
      + '<div><div class="font-black text-sm">' + esc(String(r.name || r.email || 'طالب')) + '</div>'
      + '<div class="text-[11px] font-bold text-slate-400">' + esc(String(r.email || '')) + ' • تقدم ' + (r.progress != null ? r.progress : '?') + '%' + (r.quiz_score != null ? ' • كويز ' + r.quiz_score + '%' : '') + '</div></div>'
      + '<div class="flex gap-1 shrink-0">'
      + '<button onclick="admCertDecision(' + x.i + ',true)" class="bg-green-100 text-green-700 text-[11px] font-black px-3 py-1.5 rounded-full">اعتماد</button>'
      + '<button onclick="admCertDecision(' + x.i + ',false)" class="bg-red-100 text-red-700 text-[11px] font-black px-3 py-1.5 rounded-full">رفض</button>'
      + '</div></div>';
  }).join('') + '</div>';
}
window.admCertDecision = function (i, ok) {
  if (!guard()) return;
  safe(function () {
    /* التفويض للنظام القائم: reviewCert (يغلفها v4: تحديث الحالة + توليد الشهادة برقم توثيق + إشعار الطالب) */
    if (typeof window.reviewCert === 'function') { try { window.reviewCert(i, ok); } catch (e) { } }
    else {
      var rows = window.DAA_DB.all('reqs') || [];
      var r = rows[i]; if (!r) return;
      r.status = ok ? 'approved' : 'rejected';
      r.reviewedAt = Date.now();
      window.DAA_DB.saveAll('reqs', rows);
    }
    try { toast2(ok ? '🎓 تم اعتماد الشهادة — ظهرت في «شهاداتي» للطالب.' : 'تم رفض الطلب — أُبلغ الطالب.'); } catch (e) { }
    renderScreen();
  });
};
function assignmentsHtml() {
  var subs = [];
  try { subs = window.DAA_DB.all('submissions') || []; } catch (e) { }
  var pend = [];
  for (var j = 0; j < subs.length; j++) {
    var s = subs[j] || {};
    if (String(s.status || 'pending') === 'pending') pend.push(s);
  }
  if (!pend.length) return '<p class="text-xs font-black text-slate-400 py-2">لا واجبات بانتظار التصحيح — اذهب إلى «التصحيح» لإدارة كل التسليمات.</p>';
  return '<div class="space-y-1 text-xs font-bold">' + pend.slice(0, 8).map(function (s) {
    return '<div class="flex justify-between border-b border-slate-100 pb-1 last:border-0"><span>' + esc(String(s.name || s.email || 'طالب')) + ' • ' + esc(String(s.courseId || s.lessonId || '')) + '</span><span class="text-red-600 font-black">بانتظار التصحيح</span></div>';
  }).join('') + '</div>'
    + '<button onclick="admGo(\'grading\')" class="mt-2 bg-navy-900 text-white font-black text-[11px] px-4 py-2 rounded-full">فتح صندوق التصحيح ⇠</button>';
}
function renderSettings(box) {
  safe(function () {
    /* إصلاح جوهري: كل بطاقة تُبنى بمعزل — فشل بطاقة (بيانات قديمة تالفة مثلاً)
       لا يفرّغ الشاشة كلها — بل تظهر البطاقة برسالة خطأ خاصة بها */
    box.innerHTML = '<div class="max-w-3xl space-y-4">'
      + '<div><h1 class="text-2xl font-black">الإعدادات</h1><p class="text-xs font-bold text-slate-500">المحرك، النسخ الاحتياطي، وأدوات الصيانة</p></div>'
      + '<div id="adm-set-engine"></div>'
      + '<div id="adm-set-backup"></div>'
      + '<div id="adm-set-certs"></div>'
      + '<div id="adm-set-assign"></div>'
      + '</div>';
  });
  safe(function () {
    var el = document.getElementById('adm-set-engine'); if (!el) return;
    el.innerHTML = '<div class="bg-white rounded-3xl border p-5">'
      + '<h3 class="font-black mb-2">محرك البيانات</h3>'
      + '<div class="text-sm font-bold">الحالي: <span class="font-black text-navy-900">' + (window.DAA_DB.engine === 'supabase' ? 'Supabase (سحابي)' : 'localStorage (محلي)') + '</span></div>'
      + '<p class="text-[11px] text-slate-400 font-bold mt-1">للتبديل: عدّل engine في daa-config.js وعبّئ المفاتيح ثم نفّذ supabase/schema.sql — واجهة اللوحة لا تتغير.</p>'
      + '</div>';
  });
  safe(function () {
    var el = document.getElementById('adm-set-backup'); if (!el) return;
    el.innerHTML = '<div class="bg-white rounded-3xl border p-5">'
      + '<h3 class="font-black mb-2">النسخ الاحتياطي والصيانة</h3>'
      + '<div class="flex gap-2 flex-wrap">'
      + '<button onclick="admExportBackup()" class="btn-gold font-black text-xs px-5 py-2.5 rounded-full">⬇ تصدير كل البيانات (JSON)</button>'
      + '<button onclick="document.getElementById(\'adm-import\').click()" class="bg-navy-900 text-white font-black text-xs px-5 py-2.5 rounded-full">⬆ استيراد JSON</button>'
      + '<input type="file" id="adm-import" accept="application/json" class="hidden" onchange="admImportBackup(this)">'
      + '<button onclick="admRunRepair()" class="bg-orange-100 text-orange-700 font-black text-xs px-5 py-2.5 rounded-full">🔧 إصلاح البيانات</button>'
      + '<button onclick="admRunDebug()" class="bg-slate-100 font-black text-xs px-5 py-2.5 rounded-full">🔬 DAA_debug</button>'
      + '</div></div>';
  });
  safe(function () {
    var el = document.getElementById('adm-set-certs'); if (!el) return;
    try {
      el.innerHTML = '<div class="bg-white rounded-3xl border p-5"><h3 class="font-black mb-2">طلبات الشهادات المعلّقة</h3>' + certReqHtml() + '</div>';
    } catch (e2) {
      el.innerHTML = '<div class="bg-white rounded-3xl border p-5"><h3 class="font-black mb-2">طلبات الشهادات المعلّقة</h3><p class="text-xs font-black text-red-500">تعذّر عرض هذه البطاقة (سجل به بيانات قديمة): ' + String(e2 && e2.message || e2).slice(0, 80) + ' — جرّب «🔧 إصلاح البيانات».</p></div>';
    }
  });
  safe(function () {
    var el = document.getElementById('adm-set-assign'); if (!el) return;
    try {
      el.innerHTML = '<div class="bg-white rounded-3xl border p-5"><h3 class="font-black mb-2">الواجبات (Assignments)</h3>' + assignmentsHtml() + '</div>';
    } catch (e2) {
      el.innerHTML = '<div class="bg-white rounded-3xl border p-5"><h3 class="font-black mb-2">الواجبات (Assignments)</h3><p class="text-xs font-black text-red-500">تعذّر عرض هذه البطاقة (سجل به بيانات قديمة): ' + String(e2 && e2.message || e2).slice(0, 80) + ' — جرّب «🔧 إصلاح البيانات».</p></div>';
    }
  });
}
window.admRunRepair = function () {
  if (!guard()) return;
  if (!confirm('تنفيذ DAA_repair؟ ستُنشأ نسخة احتياطية أولاً.')) return;
  var r = window.DAA_repair(true);
  toast2('نتيجة الإصلاح: ' + JSON.stringify(r));
  console.log('[DAA_repair]', r);
  renderScreen();
};
window.admRunDebug = function () {
  var d = window.DAA_debug();
  console.log('[DAA_debug]', JSON.stringify(d, null, 2));
  toast2('اكتمل DAA_debug في Console.');
};
window.admExportBackup = function () {
  if (!guard()) return;
  var data = {};
  ['users', 'session', 'enroll', 'progress', 'courses', 'sections', 'lessons', 'quizzes', 'questions', 'assignments', 'submissions', 'coupons', 'qa', 'reviews', 'notif', 'reqs', 'attempts', 'grades', 'wishlist', 'bundles', 'announce'].forEach(function (k) {
    try { data[k] = window.DAA_DB.read(k, []); } catch (e) { }
  });
  try { data.__overrides = JSON.parse(localStorage.getItem('daa_course_overrides_v1') || '{}'); } catch (e) { }
  var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'daa-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  toast2('تم تصدير النسخة الاحتياطية.');
};
window.admImportBackup = function (input) {
  if (!guard()) return;
  var f = input.files && input.files[0]; if (!f) return;
  if (!confirm('استيراد النسخة؟ ستُستبدل البيانات الحالية بمحتوى الملف.')) return;
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var data = JSON.parse(reader.result);
      Object.keys(data).forEach(function (k) {
        if (k === '__overrides') { try { localStorage.setItem('daa_course_overrides_v1', JSON.stringify(data[k])); } catch (e) { } return; }
        window.DAA_DB.saveAll(k, data[k]);
      });
      toast2('✅ تم الاستيراد — أعد تحميل الصفحة.');
      setTimeout(function () { location.reload(); }, 1200);
    } catch (e) { toast2('ملف غير صالح.'); }
  };
  reader.readAsText(f);
};

/* تكامل: عند فتح شاشة admin في الموقع القديم ⇠ نستبدل محتواها بالاستوديو */
window.renderAdminContent = function () {
  if (!guard()) return;
  renderAdminStudio();
};
console.log('DAA admin-studio loaded');
})();




















