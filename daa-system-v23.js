/* ============================================================
   daa-system-v23.js — الطبقة المرجعية النهائية (تُحمَّل بعد v22)
   تنفيذ FIX-PROMPT: W1–W8 + عزل محتوى/شارات/تقدم كل كورس
   قاعدة ذهبية: كل الوصول للبيانات عبر window.DAA_DB فقط
   ============================================================ */
(function () {
'use strict';
function safe(fn) { try { fn(); } catch (e) { } }
function normE(e) { return String(e || '').trim().toLowerCase(); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }

/* ===== 1) امتداد TBL بجداول لوحة التحكم ===== */
safe(function () {
  var extra = {
    sections: 'daa_sections_v1', lessons: 'daa_lessons_v1',
    quizzes: 'daa_quizzes_v1', questions: 'daa_questions_v1',
    assignments: 'daa_assignments_v1', submissions: 'daa_submissions_v1',
    qa: 'daa_qa_v1',
    /* جداول v3 — نفس المفاتيح القديمة حتى لا تضيع البيانات */
    coupons: 'daa_coupons_v1', reviews: 'daa_reviews_v1', wishlist: 'daa_wishlist_v1',
    announce: 'daa_announce_v1', discuss: 'daa_discuss_v1', bundles: 'daa_bundles_v1', notif: 'daa_notif_v1'
  };
  for (var k in extra) TBL[k] = extra[k];
});

/* ===== 2) DAA_DB — البوابة الوحيدة للبيانات (محرك local | supabase) ===== */
var CFG = window.DAA_CONFIG || { engine: 'local', supabase: {}, dualWrite: true };
/* أسماء الأعمدة المسموحة لكل جدول SQL — يزيل الحقول الزائدة قبل الإرسال */
var SQL_COLS = {
  users: ['id', 'email', 'name', 'role', 'provider', 'verified', 'joined'],
  sessions: ['id', 'email', 'at'],
  enrollments: ['id', 'email', 'courseId', 'price', 'coupon', 'via', 'at'],
  progress: ['id', 'email', 'courseId', 'done', 'pct', 'at'],
  courses: ['id', 'title', 'subtitle', 'desc', 'category', 'level', 'badge', 'price', 'old', 'currency', 'free', 'status', 'archived', 'thumb', 'learn', 'reqs', 'audience', 'instructor', 'passPct', 'previewLessonId', 'meta', 'rating', 'updatedAt'],
  sections: ['id', 'courseId', 'title', 'desc', 'ord'],
  lessons: ['id', 'courseId', 'sectionId', 'title', 'type', 'body', 'url', 'files', 'duration', 'ord', 'status', 'isPreview', 'quizId'],
  quizzes: ['id', 'courseId', 'lessonId', 'title', 'desc', 'passPct', 'attemptsMax', 'timeLimitMin', 'shuffle', 'showAnswers', 'status', 'isFinal'],
  questions: ['id', 'quizId', 'courseId', 'type', 'text', 'options', 'correct', 'explanation', 'weight', 'ord'],
  attempts: ['id', 'email', 'courseId', 'quizId', 'answers', 'score', 'passed', 'needsManual', 'at'],
  assignments: ['id', 'courseId', 'title', 'instructions', 'questions', 'solutions', 'durationMin', 'status', 'created_at'],
  submissions: ['id', 'assignmentId', 'courseId', 'email', 'kind', 'answers', 'attachments', 'score', 'feedback', 'status', 'submittedAt', 'gradedAt'],
  coupons: ['id', 'code', 'pct', 'amount', 'max', 'used', 'courseId', 'startsAt', 'endsAt', 'note', 'active'],
  qa: ['id', 'courseId', 'lessonId', 'email', 'name', 'question', 'answer', 'top', 'read', 'hidden', 'createdAt'],
  reviews: ['id', 'courseId', 'email', 'name', 'stars', 'text', 'approved', 'at'],
  notifications: ['id', 'to', 'text', 'link', 'read', 'at'],
  cert_requests: ['id', 'name', 'email', 'progress', 'quiz_score', 'status', 'date'],
  audit_log: ['id', 'action', 'tbl', 'ref', 'by', 'at']
};
var SQL_NAME = {
  users: 'users', session: 'sessions', enroll: 'enrollments', progress: 'progress',
  courses: 'courses', overrides: 'course_overrides', exams: 'exams', grades: 'grades',
  reqs: 'cert_requests', attempts: 'attempts', audit: 'audit_log', verify: 'verify_codes',
  sections: 'sections', lessons: 'lessons', quizzes: 'quizzes', questions: 'questions',
  assignments: 'assignments', submissions: 'submissions', qa: 'qa', coupons: 'coupons',
  reviews: 'reviews', wishlist: 'wishlist', announce: 'announcements', discuss: 'discussions',
  bundles: 'bundles', notif: 'notifications'
};
function tblKey(k) { try { return (typeof TBL !== 'undefined' && TBL[k]) ? TBL[k] : ('daa_' + k + '_v1'); } catch (e) { return 'daa_' + k + '_v1'; } }
function lsRead(k, fb) { try { var v = localStorage.getItem(tblKey(k)); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
function lsWrite(k, v) { try { localStorage.setItem(tblKey(k), JSON.stringify(v)); } catch (e) { } }
function auditRow(action, table, ref) {
  try {
    var a = lsRead('audit', []);
    a.push({ id: 'a' + Date.now() + Math.floor(Math.random() * 999), action: action, table: table, ref: ref || '', by: (window.state && state.user ? state.user.email : 'guest'), at: Date.now() });
    if (a.length > 300) a = a.slice(-300);
    lsWrite('audit', a);
  } catch (e) { }
}

/* محرك supabase: كاش في الذاكرة يُحمَّل مرة واحدة + كتابة مزدوجة */
var SB = { client: null, cache: {}, ready: false };
function sbTable(k) { return SQL_NAME[k] || k; }
function sbFilter(row, k) {
  var cols = SQL_COLS[sbTable(k)]; if (!cols || !row) return row;
  var out = {};
  for (var i = 0; i < cols.length; i++) if (row[cols[i]] !== undefined) out[cols[i]] = row[cols[i]];
  return out;
}

window.DAA_DB = {
  backend: (CFG.engine === 'supabase' ? 'supabase' : 'localStorage'),
  engine: (CFG.engine === 'supabase' ? 'supabase' : 'local'),
  tables: (typeof TBL !== 'undefined' ? Object.assign({}, TBL) : {}),
  read: function (k, fb) {
    if (this.engine === 'supabase' && SB.ready && SB.cache[sbTable(k)] !== undefined && SB.cache[sbTable(k)] !== null) {
      return JSON.parse(JSON.stringify(SB.cache[sbTable(k)]));
    }
    return lsRead(k, fb);
  },
  write: function (k, v) {
    lsWrite(k, v); /* الكتابة المحلية دائماً (backup في وضع dual-write) */
    if (this.engine === 'supabase' && SB.client && SB.ready) {
      safe(function () {
        var name = sbTable(k);
        if (Array.isArray(v)) {
          SB.cache[name] = JSON.parse(JSON.stringify(v));
          if (CFG.dualWrite === false) {
            SB.client.from(name).delete().neq('id', ' ').then(function () {
              if (v.length) SB.client.from(name).upsert(v.map(function (r) { return sbFilter(r, k); }));
            });
          }
        } else if (v == null) {
          SB.cache[name] = null;
        } else {
          SB.cache[name] = JSON.parse(JSON.stringify(v));
          SB.client.from(name).upsert([sbFilter(v, k)]);
        }
      });
    }
  },
  all: function (k) { var a = this.read(k, []); return Array.isArray(a) ? a : []; },
  saveAll: function (k, arr) { this.write(k, arr); },
  find: function (k, fn) { return this.all(k).filter(fn); },
  one: function (k, fn) { var a = this.find(k, fn); return a.length ? a[0] : null; },
  insert: function (k, row) {
    var a = this.all(k);
    row.id = row.id || ('r' + Date.now() + Math.floor(Math.random() * 9999));
    if (row.createdAt == null) row.createdAt = Date.now();
    a.push(row); this.saveAll(k, a); auditRow('insert', k, row.id); return row;
  },
  update: function (k, id, patch) {
    var a = this.all(k);
    for (var i = 0; i < a.length; i++) {
      if (a[i].id === id) {
        for (var f in patch) a[i][f] = patch[f];
        a[i].updatedAt = Date.now();
        this.saveAll(k, a); auditRow('update', k, id); return a[i];
      }
    }
    return null;
  },
  remove: function (k, id) { var a = this.all(k).filter(function (x) { return x.id !== id; }); this.saveAll(k, a); auditRow('delete', k, id); },
  setBackend: function (n) { this.backend = n; this.engine = (n === 'supabase' ? 'supabase' : 'local'); return this.backend; },
  connect: function (cb) {
    if (this.engine !== 'supabase' || !CFG.supabase || !CFG.supabase.url) { if (cb) cb(false); return; }
    var self = this;
    function boot() {
      safe(function () {
        SB.client = window.supabase.createClient(CFG.supabase.url, CFG.supabase.anonKey);
        var keys = Object.keys(SQL_NAME), done = 0, total = 0;
        keys.forEach(function (k) {
          var name = sbTable(k); if (!SQL_COLS[name]) return;
          total++;
          SB.client.from(name).select('*').then(function (res) {
            SB.cache[name] = res.data || [];
            if (++done >= total) { SB.ready = true; if (cb) cb(true); }
          })['catch'](function () { if (++done >= total) { SB.ready = true; if (cb) cb(false); } });
        });
        if (!total) { SB.ready = true; if (cb) cb(true); }
      });
    }
    if (window.supabase) { boot(); return; }
    if (CFG.loadSupabaseCDN !== false) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
      s.onload = boot; s.onerror = function () { if (cb) cb(false); };
      document.head.appendChild(s);
    } else if (cb) cb(false);
  },
  migrateSQL: function () { return '-- راجع الملف الكامل supabase/schema.sql (جداول + فهارس + RLS)'; }
};

/* ===== 3) توجيه DB القديم إلى البوابة نفسها (تبديل محرك واحد يكفي) ===== */
safe(function () {
  if (typeof DB === 'undefined' || !DB) return;
  DB.read = function (k, fb) { return window.DAA_DB.read(k, fb); };
  DB.write = function (k, v) { window.DAA_DB.write(k, v); };
  DB.all = function (k) { return window.DAA_DB.all(k); };
  DB.saveAll = function (k, a) { window.DAA_DB.saveAll(k, a); };
  DB.insert = function (k, row) { return window.DAA_DB.insert(k, row); };
  DB.update = function (k, id, p) { return window.DAA_DB.update(k, id, p); };
  DB.remove = function (k, id) { return window.DAA_DB.remove(k, id); };
  DB.find = function (k, fn) { return window.DAA_DB.find(k, fn); };
  DB.one = function (k, fn) { return window.DAA_DB.one(k, fn); };
  if (DB.all3) { DB.all3 = function (k) { return window.DAA_DB.all(k); }; DB.save3 = function (k, a) { window.DAA_DB.saveAll(k, a); }; }
});
safe(function () { window.DAA_DB.connect(); });

/* ===== 4) دوال مساعدة: كل كورس / اشتراك / تقدم ===== */
function em() { try { return normE(window.state && state.user ? state.user.email : ''); } catch (e) { return ''; } }
function allCourses() {
  try { if (typeof allCoursesAdmin === 'function') return allCoursesAdmin(); } catch (e) { }
  try { if (typeof COURSES !== 'undefined') return COURSES; } catch (e) { }
  return [];
}
function findC(id) {
  var l = allCourses();
  for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
  return null;
}
/* هل هذا الطالب مشترك في هذا الكورس تحديداً؟ (مع توحيد course_id القديم) */
function isEnrolled(cid, email) {
  var e = email !== undefined ? normE(email) : em();
  if (!e) return false;
  try {
    return !!window.DAA_DB.one('enroll', function (x) {
      return normE(x.email) === e && ((x.courseId || x.course_id) === cid);
    });
  } catch (e2) { return false; }
}
/* نسبة تقدم طالب في كورس محدد فقط — لا نسب عالمية */
function pctOf(cid, email) {
  var e = email !== undefined ? normE(email) : em();
  if (!e || !cid) return 0;
  try {
    var p = window.DAA_DB.one('progress', function (x) { return normE(x.email) === e && x.courseId === cid; });
    if (p && p.pct != null) return Math.max(0, Math.min(100, p.pct));
  } catch (e2) { }
  return 0;
}
function myEnrollments() {
  var e = em(); if (!e) return [];
  try { return window.DAA_DB.find('enroll', function (x) { return normE(x.email) === e; }); } catch (e2) { return []; }
}
function lessonCount(c) {
  var n = 0, sy = (c && c.syllabus) || null;
  if (sy) { sy.forEach(function (s) { n += (s.lessons || []).length; }); return n; }
  return 0;
}

/* ===== 5) W1 — بيانات لكل كورس: sub + perks + syllabus مميّز ===== */
var COURSE_DATA = {
  machines: {
    sub: 'من المحولات حتى محركات الحث — المسار الكامل لاحتراف الآلات الكهربائية',
    perks: ['26 محاضرة فيديو بجودة 4K', 'حسابات اللف والكفاءة PDF', 'اختبارات آلات تفاعلية', 'شهادة إتمام معتمدة + QR', 'وصول مدى الحياة', 'ضمان استرداد 14 يوماً'],
    syllabus: [
      { t: 'القسم 1: مدخل إلى الآلات الكهربائية', d: 'مبادئ تحويل الطاقة الكهربائية', lessons: [
        { t: '1.1 — خريطة الدورة ومجالات العمل في الصناعة', type: 'video', dur: '40 دقيقة', free: true },
        { t: '1.2 — مبدأ تحويل الطاقة: كهربائي ⇠ ميكانيكي', type: 'video', dur: '55 دقيقة', free: true },
        { t: '1.3 — أنواع المحولات: أحادي/ثلاثي الأوجه', type: 'video', dur: '62 دقيقة' },
        { t: '1.4 — ملف المنهج وجدول الرموز (PDF)', type: 'pdf', dur: '14 صفحة' }] },
      { t: 'القسم 2: المحولات الكهربائية', d: 'البناء، التشغيل، الفقد، وكفاءة التحويل', lessons: [
        { t: '2.1 — بناء المحول: النواة واللفوف', type: 'video', dur: '68 دقيقة' },
        { t: '2.2 — معادلات المحول وأخطاء القياس', type: 'video', dur: '74 دقيقة' },
        { t: '2.3 — فقد النحاس والحديد + منحنى التشغيل', type: 'video', dur: '66 دقيقة' },
        { t: '2.4 — المحولات الثلاثية: توصيل Y و Δ', type: 'video', dur: '70 دقيقة' },
        { t: '2.5 — اختبار القسم الثاني: 15 سؤالاً (النجاح 70%)', type: 'quiz', dur: '30 دقيقة' }] },
      { t: 'القسم 3: محركات التيار المستمر DC', d: 'العزم، السرعة، وخصائص التشغيل', lessons: [
        { t: '3.1 — محرك DC: البداء واللفوف والمنحنى طور-سرعة', type: 'video', dur: '64 دقيقة' },
        { t: '3.2 — تحكم السرعة: مقاومة تسلسل واستقبال جزيئي', type: 'video', dur: '58 دقيقة' },
        { t: '3.3 — اختبار DC: 12 سؤالاً', type: 'quiz', dur: '25 دقيقة' }] },
      { t: 'القسم 4: محركات الحث AC', d: 'المحركات الأكثر استخداماً في الصناعة', lessons: [
        { t: '4.1 — الحقل الدوار ومبدأ السينكرون', type: 'video', dur: '72 دقيقة' },
        { t: '4.2 — محرك التيار المتردد غير المتزامن: الانزلاق والقطع', type: 'video', dur: '78 دقيقة' },
        { t: '4.3 — منحنيات العزم وتشغيل المحرك بالأرقام', type: 'video', dur: '60 دقيقة' },
        { t: '4.4 — مشروع: احتساب محرك لخط إنتاج', type: 'project', dur: 'مشروع عملي' }] },
      { t: 'القسم 5: التشغيل والاختبار النهائي', d: 'الاختبار الشامل والشهادة', lessons: [
        { t: '5.1 — قياسات الحماية والاختبار العملي للمحرك', type: 'video', dur: '52 دقيقة' },
        { t: '5.2 — الامتحان النهائي الشامل + إصدار الشهادة', type: 'quiz', dur: '60 دقيقة' }] }
    ]
  },
  power: {
    sub: 'من حسابات القصر حتى تصميم شبكات التوزيع وفق كود IEC',
    perks: ['30 محاضرة فيديو بجودة 4K', 'مخططات أحادية الخط PDF', 'اختبارات حماية تفاعلية', 'شهادة إتمام معتمدة + QR', 'وصول مدى الحياة', 'ضمان استرداد 14 يوماً'],
    syllabus: [
      { t: 'القسم 1: أساسيات أنظمة القوى', d: 'القصر، التنظيم، والوحدات', lessons: [
        { t: '1.1 — مدخل أنظمة القوى وخريطة الشبكة', type: 'video', dur: '42 دقيقة', free: true },
        { t: '1.2 — حسابات القصر الثلاثية وتحليل الأعطال', type: 'video', dur: '75 دقيقة', free: true },
        { t: '1.3 — نظام per-unit وفوائده في التحليل', type: 'video', dur: '64 دقيقة' },
        { t: '1.4 — جداول القصر ومخططات IEC (PDF)', type: 'pdf', dur: '18 صفحة' }] },
      { t: 'القسم 2: النقل والتوزيع', d: 'الخطوط، الكابلات، والتغذية العكسية', lessons: [
        { t: '2.1 — معاملات النقل π وواجهة الشبكة', type: 'video', dur: '70 دقيقة' },
        { t: '2.2 — اختيار الكابلات والانكسارات المسموحة', type: 'video', dur: '62 دقيقة' },
        { t: '2.3 — التنظيم الجماعي والمفاتيح اللحظية', type: 'video', dur: '58 دقيقة' },
        { t: '2.4 — اختبار القسم الثاني: 15 سؤالاً (النجاح 70%)', type: 'quiz', dur: '30 دقيقة' }] },
      { t: 'القسم 3: حماية الكهربائية', d: 'المرحلات ومنحنيات التشغيل', lessons: [
        { t: '3.1 — مرحلة الحماية الفائقة والتيار التفاضلي', type: 'video', dur: '66 دقيقة' },
        { t: '3.2 — منحنيات تشغيل ISO/ANSI وتنسيق المرحلات', type: 'video', dur: '72 دقيقة' },
        { t: '3.3 — حماية المحولات والمحركات', type: 'video', dur: '60 دقيقة' },
        { t: '3.4 — مختبر: ضبط مرحلة حماية عملياً', type: 'lab', dur: '45 دقيقة' }] },
      { t: 'القسم 4: تصميم شبكات التوزيع', d: 'من الحمل حتى الحلقة', lessons: [
        { t: '4.1 — دراسة الحمل وتنبؤ النمو', type: 'video', dur: '56 دقيقة' },
        { t: '4.2 — تصميم الحلقة والتغذية العكسية', type: 'video', dur: '68 دقيقة' },
        { t: '4.3 — جهد الارتباك والسقوط في الكابلات', type: 'video', dur: '54 دقيقة' },
        { t: '4.4 — مشروع: تصميم شبكة توزيع مصنع', type: 'project', dur: 'مشروع عملي' }] },
      { t: 'القسم 5: التشغيل الذكي والامتحان النهائي', d: 'SCADA والأتمتة ثم الشهادة', lessons: [
        { t: '5.1 — مدخل SCADA وأنظمة قياس الطاقة', type: 'video', dur: '50 دقيقة' },
        { t: '5.2 — الامتحان النهائي الشامل + إصدار الشهادة', type: 'quiz', dur: '60 دقيقة' }] }
    ]
  },
  control: {
    sub: 'من دوال التحويل حتى برمجة PLC بلغة Ladder',
    perks: ['24 محاضرة فيديو بجودة 4K', 'ملفات Simulink + Ladder', 'مشروع خط إنتاج آلي', 'شهادة إتمام معتمدة + QR', 'وصول مدى الحياة', 'ضمان استرداد 14 يوماً'],
    syllabus: [
      { t: 'القسم 1: نظريات التحكم الكلاسيكي', d: 'النمذجة والاستقرار', lessons: [
        { t: '1.1 — مدخل النظم الخاضعة للتحكم وخريطة الدورة', type: 'video', dur: '40 دقيقة', free: true },
        { t: '1.2 — دوال التحويل Laplace ونمذجة أنظمة', type: 'video', dur: '66 دقيقة', free: true },
        { t: '1.3 — محلل Routh-Hurwitz للاستقرار', type: 'video', dur: '58 دقيقة' },
        { t: '1.4 — ملخص القوانين والجداول (PDF)', type: 'pdf', dur: '12 صفحة' }] },
      { t: 'القسم 2: أداء النظام وتصميم PID', d: 'زمن الاستجابة والمعايرة', lessons: [
        { t: '2.1 — أخطاء النظام: خطأ التتبع وثبات الخطأ', type: 'video', dur: '54 دقيقة' },
        { t: '2.2 — مخططات Bode وNyquist', type: 'video', dur: '68 دقيقة' },
        { t: '2.3 — ضبط PID: Ziegler-Nichols عملياً', type: 'video', dur: '72 دقيقة' },
        { t: '2.4 — اختبار القسم الثاني: 12 سؤالاً (النجاح 70%)', type: 'quiz', dur: '25 دقيقة' }] },
      { t: 'القسم 3: التحكم الرقمي والمحاكاة', d: 'من Z-Transformation إلى Simulink', lessons: [
        { t: '3.1 — التحكم الرقمي وتحويل Z', type: 'video', dur: '62 دقيقة' },
        { t: '3.2 — محاكاة حلقة تحكم في Simulink', type: 'lab', dur: '55 دقيقة' },
        { t: '3.3 — مختبر: معايرة PID على نموذج حراري', type: 'lab', dur: '50 دقيقة' }] },
      { t: 'القسم 4: المتحكمات القابلة للبرمجة PLC', d: 'Ladder وفق IEC 61131-3', lessons: [
        { t: '4.1 — مدخل PLC والمنطق الأساسي (AND/OR/Timer)', type: 'video', dur: '64 دقيقة' },
        { t: '4.2 — برمجة Ladder: حالات عملية حقيقية', type: 'video', dur: '70 دقيقة' },
        { t: '4.3 — مشروع خط إنتاج آلي كامل', type: 'project', dur: 'مشروع عملي' }] },
      { t: 'القسم 5: الامتحان النهائي', d: 'الاختبار الشامل والشهادة', lessons: [
        { t: '5.1 — الامتحان النهائي الشامل + إصدار الشهادة', type: 'quiz', dur: '60 دقيقة' }] }
    ]
  },
  solar: {
    sub: 'من حساب الأحمال حتى دراسة جدوى محطة 100kW خطوة بخطوة',
    perks: ['20 محاضرة فيديو بجودة 4K', 'جداول حسابات Excel', 'دراسة جدوى جاهزة', 'شهادة إتمام معتمدة + QR', 'وصول مدى الحياة', 'ضمان استرداد 14 يوماً'],
    syllabus: [
      { t: 'القسم 1: أساسيات الطاقة الشمسية', d: 'الإشعاع والألواح', lessons: [
        { t: '1.1 — مدخل الطاقة الشمسية وخريطة الدورة', type: 'video', dur: '38 دقيقة', free: true },
        { t: '1.2 — الإشعاع الشمسي وخرائط irradiance', type: 'video', dur: '50 دقيقة', free: true },
        { t: '1.3 — أنواع الألواح: mono/poly وOCV-SC', type: 'video', dur: '56 دقيقة' },
        { t: '1.4 — جداول التصميم (PDF + Excel)', type: 'pdf', dur: '10 صفحات' }] },
      { t: 'القسم 2: حساب الأحمال والتصميم', d: 'من الحمل إلى قدرة النظام', lessons: [
        { t: '2.1 — حساب الأحمال السكنية والصناعية', type: 'video', dur: '58 دقيقة' },
        { t: '2.2 — احتساب قدرة الألواح والبطاريات', type: 'video', dur: '64 دقيقة' },
        { t: '2.3 — اختيار الإنفرتر (オン-جريد/أوف-جريد)', type: 'video', dur: '60 دقيقة' },
        { t: '2.4 — اختبار القسم الثاني: 12 سؤالاً (النجاح 70%)', type: 'quiz', dur: '25 دقيقة' }] },
      { t: 'القسم 3: التثبيت والتشغيل', d: 'المواقف والحماية والصيانة', lessons: [
        { t: '3.1 — تصميم المواقف والاتجاه الزاوي', type: 'video', dur: '52 دقيقة' },
        { t: '3.2 — التوصيل والحماية والولفات', type: 'video', dur: '56 دقيقة' },
        { t: '3.3 — صيانة المحطة وتشخيص الأعطال', type: 'lab', dur: '44 دقيقة' }] },
      { t: 'القسم 4: دراسة الجدوى والامتحان', d: 'من التكلفة ROI حتى الشهادة', lessons: [
        { t: '4.1 — دراسة جدوى محطة 100kW خطوة بخطوة', type: 'video', dur: '70 دقيقة' },
        { t: '4.2 — مشروع: تصميم محطة منزلية كاملة', type: 'project', dur: 'مشروع عملي' },
        { t: '4.3 — الامتحان النهائي الشامل + إصدار الشهادة', type: 'quiz', dur: '60 دقيقة' }] }
    ]
  },
  matlab: {
    sub: 'من الصفر حتى مشروع تخرج كامل بالمحاكاة',
    perks: ['22 محاضرة فيديو بجودة 4K', 'ملفات MATLAB + Simulink', 'مشروع تخرج موثق', 'شهادة إتمام معتمدة + QR', 'وصول مدى الحياة', 'ضمان استرداد 14 يوماً'],
    syllabus: [
      { t: 'القسم 1: تمهيد MATLAB', d: 'البيئة والأوامر الأساسية', lessons: [
        { t: '1.1 — تثبيت MATLAB وواجهة الاستخدام', type: 'video', dur: '36 دقيقة', free: true },
        { t: '1.2 — المتغيرات والمصفوفات والرسم البياني', type: 'video', dur: '54 دقيقة', free: true },
        { t: '1.3 — السكربتات والدوال والحلقات', type: 'video', dur: '58 دقيقة' },
        { t: '1.4 — ملفات التمارين (ZIP)', type: 'pdf', dur: '8 صفحات' }] },
      { t: 'القسم 2: محاكاة الدوائر', d: 'Simulink والدوائر الكهربائية', lessons: [
        { t: '2.1 — مدخل Simulink وبناء نموذج', type: 'video', dur: '60 دقيقة' },
        { t: '2.2 — محاكاة دائرة DC/AC وقياس الجهد', type: 'lab', dur: '55 دقيقة' },
        { t: '2.3 — تحليل التردد بـ bode() في MATLAB', type: 'video', dur: '50 دقيقة' },
        { t: '2.4 — اختبار القسم الثاني: 12 سؤالاً (النجاح 70%)', type: 'quiz', dur: '25 دقيقة' }] },
      { t: 'القسم 3: محاكاة الآلات والتحكم', d: 'محركات وPID داخل Simulink', lessons: [
        { t: '3.1 — نموذج محرك DC في Simulink', type: 'lab', dur: '58 دقيقة' },
        { t: '3.2 — ضبط PID باستخدام Response Tool', type: 'video', dur: '62 دقيقة' },
        { t: '3.3 — مقارنة نتائج MATLAB بالنظرية', type: 'video', dur: '46 دقيقة' }] },
      { t: 'القسم 4: مشروع التخرج والامتحان', d: 'محاكاة كاملة وشهادة', lessons: [
        { t: '4.1 — هيكلة مشروع التخرج بالمحاكاة', type: 'video', dur: '52 دقيقة' },
        { t: '4.2 — مشروع: نظام تحكم في محطة شمسية', type: 'project', dur: 'مشروع عملي' },
        { t: '4.3 — الامتحان النهائي الشامل + إصدار الشهادة', type: 'quiz', dur: '60 دقيقة' }] }
    ]
  }
};

/* دمج W1 داخل كائنات COURSES (circuits يستخدم SYLLABUS الأصلي كما هو) */
function applyCourseData() {
  safe(function () {
    var l = allCourses();
    for (var i = 0; i < l.length; i++) {
      var c = l[i], d = COURSE_DATA[c.id];
      if (c.id === 'circuits') {
        if (!c.syllabus) c.syllabus = (typeof SYLLABUS !== 'undefined' ? SYLLABUS : []);
        if (!c.sub) c.sub = 'من قانون أوم وقوانين كيرشوف حتى تحليل التردد والرنين — المسار الكامل لاحتراف الدوائر بمنهجية د. عبدالله';
        if (!c.perks) c.perks = ['24 ساعة فيديو بجودة 4K', '12 ملف PDF + شرائح الشرح', '9 اختبارات تفاعلية مصححة', 'شهادة إتمام معتمدة + QR', 'وصول مدى الحياة + تحديثات مجانية', 'ضمان استرداد 14 يوماً'];
      } else if (d) {
        if (!c.syllabus || !c.syllabus.length) c.syllabus = d.syllabus;
        if (!c.sub) c.sub = d.sub;
        if (!c.perks || !c.perks.length) c.perks = d.perks;
      }
      /* كورسات مُنشأة من اللوحة: منهجها من جدول sections/lessons (يُقرأ لاحقاً في syllabusOf) */
      if (c.status == null) c.status = 'published';
    }
  });
}
/* المنهج الفعلي لكورس: أولاً من جداول اللوحة ثم من البيانات المدمجة */
function syllabusOf(c) {
  if (!c) return [];
  var dbSecs = window.DAA_DB.find('sections', function (s) { return s.courseId === c.id; });
  if (dbSecs.length) {
    var dbLes = window.DAA_DB.find('lessons', function (l) { return l.courseId === c.id; });
    dbSecs.sort(function (a, b) { return (a.ord || 0) - (b.ord || 0); });
    return dbSecs.map(function (s, si) {
      var ls = dbLes.filter(function (l) { return l.sectionId === s.id; }).sort(function (a, b) { return (a.ord || 0) - (b.ord || 0); });
      return {
        t: s.title, d: s.desc || '',
        lessons: ls.map(function (l, li) {
          return { t: l.title, type: l.type || 'video', dur: l.duration || '', free: !!l.isPreview, key: 'db-' + l.id, lessonId: l.id, published: l.status !== 'draft', url: l.url || '', body: l.body || '' };
        })
      };
    }).filter(function (s) { return s.lessons.length; });
  }
  return c.syllabus || [];
}

/* ===== 6) W3/W5 — تقدم كل كورس معزول تماماً ===== */
function loadCourseProgress(cid) {
  /* يحمّل doneLessons الخاص بهذا الكورس فقط — لا fallback لصف آخر (إصلاح RC5) */
  safe(function () {
    var e = em();
    state.doneLessons = new Set([]);
    if (!e || !cid) return;
    var p = window.DAA_DB.one('progress', function (x) { return normE(x.email) === e && x.courseId === cid; });
    if (p && p.done && p.done.length) state.doneLessons = new Set(p.done);
  });
}
function computePct(cid) {
  /* النسبة = عدد دروس مكتملة في هذا الكورس ÷ دروس هذا الكورس */
  var c = findC(cid); if (!c) return 0;
  var sy = syllabusOf(c); if (!sy.length) return 0;
  var total = 0, valid = {};
  sy.forEach(function (s, si) {
    (s.lessons || []).forEach(function (l, li) {
      var k = l.key || (si + '-' + li);
      valid[k] = true; total++;
    });
  });
  var done = 0;
  try {
    state.doneLessons.forEach(function (k) { if (valid[k]) done++; });
  } catch (e) { }
  return total ? Math.min(100, Math.round(done / total * 100)) : 0;
}
function persistCourseProgress() {
  safe(function () {
    if (!state.user) return;
    var cid = state.lastCourse; if (!cid) return;
    var e = em(), arr = [];
    try { arr = Array.from(state.doneLessons || []); } catch (err) { arr = []; }
    var pct = computePct(cid);
    var ex = window.DAA_DB.one('progress', function (x) { return normE(x.email) === e && x.courseId === cid; });
    if (ex) window.DAA_DB.update('progress', ex.id, { done: arr, pct: pct, at: Date.now() });
    else window.DAA_DB.insert('progress', { email: e, courseId: cid, course_id: cid, done: arr, pct: pct, at: Date.now() });
  });
}
/* استبدال نسخ HTML: courseProgressPct() = نسبة الكورس المفتوح فقط */
window.courseProgressPct = function () {
  try { return computePct(state.lastCourse || 'circuits'); } catch (e) { return 0; }
};
/* استبدال persistProgressNow في HTML */
window.persistProgressNow = persistCourseProgress;
/* استبدال loadProgressNow في HTML — يحمّل كورس state.lastCourse فقط */
window.loadProgressNow = function () {
  safe(function () {
    if (!state.user) return;
    state.myEnrollments = myEnrollments();
    state.enrolled = isEnrolled(state.lastCourse);
    loadCourseProgress(state.lastCourse);
  });
};

/* ===== 7) W2 — openCourse موحد + renderDetail من البيانات ===== */
function curCourse() { return findC(state.lastCourse || 'circuits'); }
function discountPct(c) {
  if (!c || !c.old || c.old <= c.price) return 0;
  return Math.round((c.old - c.price) / c.old * 100);
}
window.renderDetail = function (c) {
  safe(function () {
    c = c || curCourse(); if (!c) return;
    var cid = c.id;
    var guest = !state.user;
    var en = isEnrolled(cid);
    var pct = en ? pctOf(cid) : 0;
    var sy = syllabusOf(c);
    var disc = discountPct(c);

    /* --- الترويسة --- */
    var h1 = document.querySelector('#view-detail h1');
    if (h1) h1.textContent = c.title;
    var hero = document.querySelector('#view-detail .bg-navy-900');
    if (hero) {
      var subP = hero.querySelector('p.text-white\\/60');
      if (subP && c.sub) subP.textContent = c.sub;
      var chips = hero.querySelectorAll('.flex-wrap.items-center.gap-2 span');
      if (chips[0] && c.badge) chips[0].textContent = c.badge;
      if (chips[1] && c.cat) chips[1].textContent = c.cat;
      if (chips[2] && c.rating) chips[2].textContent = c.rating + ' تقييم';
      var students = (c.meta || '').split('•').pop();
      if (chips[3] && students) chips[3].textContent = students.trim();
      var hPrice = hero.querySelector('.price-val');
      if (hPrice) { hPrice.setAttribute('data-egp', c.price); hPrice.textContent = (typeof fmt === 'function' ? fmt(c.price) : c.price); }
      var hOld = hero.querySelector('.price-old');
      if (hOld) { hOld.setAttribute('data-egp', c.old); hOld.textContent = (typeof fmt === 'function' ? fmt(c.old) : c.old); }
      var hMeta = hero.querySelectorAll('span.text-white\\/60');
      if (hMeta[0] && c.meta) { var p1 = c.meta.split('•')[1]; if (p1) hMeta[0].textContent = p1.trim(); }
    }

    /* --- شارة الخصم في السايدبار (محسوبة لا ثابتة) --- */
    var thumbBox = document.querySelector('#view-detail .lg\\:col-span-1 .h-44') || document.querySelector('#view-detail .h-44.relative');
    if (thumbBox) {
      thumbBox.style.position = 'relative';
      var dbadge = document.getElementById('detail-disc');
      if (!dbadge) {
        dbadge = document.createElement('span'); dbadge.id = 'detail-disc';
        dbadge.className = 'absolute top-3 right-3 bg-red-500 text-white text-xs font-black px-3 py-1 rounded-full';
        thumbBox.appendChild(dbadge);
      }
      dbadge.textContent = disc ? ('خصم ' + disc + '%') : '';
      dbadge.style.display = disc ? '' : 'none';
      var ico = thumbBox.querySelector('.text-7xl');
      if (ico && c.icon) ico.textContent = c.icon;
    }

    /* --- السايدبار: السعر + CTA + المزايا --- */
    var side = document.querySelector('#view-detail .lg\\:col-span-1');
    if (side) {
      var sPrice = side.querySelector('.price-val');
      if (sPrice) { sPrice.setAttribute('data-egp', c.price); sPrice.textContent = (typeof fmt === 'function' ? fmt(c.price) : c.price); }
      var sOld = side.querySelector('.price-old');
      if (sOld) { sOld.setAttribute('data-egp', c.old); sOld.textContent = (typeof fmt === 'function' ? fmt(c.old) : c.old); }
      var perks = document.getElementById('detail-perks');
      if (perks && c.perks) perks.innerHTML = c.perks.map(function (p) { return '<li>✓ ' + esc(p) + '</li>'; }).join('');
      var ctas = side.querySelectorAll('button');
      var mainCta = ctas[0], freeBtn = ctas[1];
      if (mainCta) {
        if (en) {
          mainCta.textContent = '✅ أكمل التعلم (' + pct + '%)';
          mainCta.className = 'w-full font-black text-white py-3.5 rounded-2xl mt-4 text-lg bg-green-600';
          mainCta.setAttribute('onclick', 'resumeCourse(\'' + cid + '\')');
        } else {
          mainCta.textContent = 'اشترك الآن';
          mainCta.className = 'btn-gold w-full font-black text-navy-900 py-3.5 rounded-2xl mt-4 text-lg';
          mainCta.setAttribute('onclick', 'quickEnroll(\'' + cid + '\')');
        }
      }
      if (freeBtn) {
        freeBtn.style.display = (en) ? 'none' : '';
        freeBtn.setAttribute('onclick', 'guestPreview(\'' + cid + '\')');
      }
    }

    /* --- البانر الأخضر / شاشة القفل: تبديل حصري (إصلاح RC4) --- */
    var oldBadge = document.getElementById('enroll-badge');
    if (oldBadge) oldBadge.remove();
    var heroWrap = document.querySelector('#view-detail .max-w-7xl');
    if (en && heroWrap) {
      var b = document.createElement('div');
      b.id = 'enroll-badge';
      b.className = 'mx-auto px-4 mt-4 bg-green-50 border-2 border-green-500 rounded-2xl px-5 py-3 font-black text-green-700 text-sm';
      b.textContent = '🎓 أنت مشترك في «' + c.title + '» — تقدمك ' + pct + '% محفوظ تلقائياً.';
      heroWrap.parentNode.insertBefore(b, heroWrap.nextSibling);
    }
    var lock = document.getElementById('player-lock');
    var open = document.getElementById('player-open');
    if (lock && open) {
      if (en) {
        lock.style.display = 'none'; open.style.display = 'flex';
      } else {
        lock.style.display = 'flex'; open.style.display = 'none';
        var lt = lock.querySelector('.font-black.text-lg'), ls = lock.querySelector('.text-sm'), lb = lock.querySelector('button');
        if (lt) lt.textContent = guest ? 'سجّل الدخول أو أنشئ حساباً للمعاينة' : 'غير مشترك في هذه الدورة';
        if (ls) ls.textContent = 'اشترك الآن لفتح ' + (c.meta || '').split('•')[0] + ' + ملفات PDF + الاختبارات';
        if (lb) { lb.textContent = 'اشترك وافتح المحتوى'; lb.setAttribute('onclick', 'quickEnroll(\'' + cid + '\')'); }
      }
    }
    var lTitle = document.getElementById('player-lesson-title');
    if (lTitle) lTitle.textContent = 'الدرس الحالي: ' + (sy.length && sy[0].lessons.length ? sy[0].lessons[0].t : c.title);

    /* --- شريط التقدم فوق المنهج: اسم الكورس + نسبته فقط --- */
    var pTxt = document.getElementById('course-progress-txt');
    var pBar = document.getElementById('course-progress');
    if (pBar) pBar.style.width = pct + '%';
    if (pTxt && pTxt.parentNode) pTxt.parentNode.innerHTML = 'تقدمك في «' + esc(c.title) + '»: <span id="course-progress-txt">' + pct + '%</span>';
    /* عنوان قسم المنهج + إحصاءاته */
    var sylBox = document.getElementById('syllabus-box');
    if (sylBox) {
      var wrap = sylBox.closest('.bg-white');
      if (wrap) {
        var h2 = wrap.querySelector('h2'); if (h2) h2.textContent = 'منهج ' + c.title;
        var stat = wrap.querySelector('span.bg-slate-100');
        if (stat) {
          var nLes = 0;
          sy.forEach(function (s) { nLes += s.lessons.length; });
          stat.textContent = sy.length + ' أقسام • ' + nLes + ' درساً • محدّث 2026';
        }
      }
    }
    try { window.renderSyllabus(); } catch (e) { }
  });
};
window.openCourse = function (id) {
  safe(function () {
    var c = findC(id); if (!c) { try { toast('الكورس غير موجود.'); } catch (e) { } return; }
    /* لا نلمس pendingCourse إطلاقاً — المشاهدة ليست نية شراء (إصلاح RC7) */
    state.lastCourse = id;
    state.enrolled = isEnrolled(id);
    loadCourseProgress(id);
    go('detail');
    window.renderDetail(c);
    setTimeout(function () { window.renderDetail(c); }, 150); /* يغلب أي رسم قديم متزامن */
  });
};
window.resumeCourse = function (id) {
  state.lastCourse = id; state.enrolled = isEnrolled(id); loadCourseProgress(id);
  go('detail'); window.renderDetail(findC(id));
  try { toast('أهلاً بعودتك! أكمل من حيث توقفت.'); } catch (e) { }
};
window.guestPreview = function (id) {
  state.lastCourse = id; loadCourseProgress(id);
  go('detail'); window.renderDetail(findC(id));
  if (!state.user) { try { toast('أنشئ حساباً مجانياً لحفظ تقدمك في المعاينة.'); openAuth(); } catch (e) { } }
  else { try { playerGate(true); } catch (e) { } }
};

/* ===== 8) renderSyllabus مدمج: منهج الكورس الحالي فقط ===== */
function typeIcon2(t) {
  return t === 'video' ? 'fa-circle-play text-electric-500'
    : t === 'pdf' ? 'fa-file-pdf text-red-500'
    : t === 'quiz' ? 'fa-clipboard-question text-gold-600'
    : t === 'lab' ? 'fa-flask text-green-600'
    : t === 'project' ? 'fa-diagram-project text-green-600'
    : t === 'article' ? 'fa-file-lines text-blue-500'
    : 'fa-circle-play text-electric-500';
}
window.renderSyllabus = function () {
  var box = document.getElementById('syllabus-box'); if (!box) return;
  safe(function () {
    var c = curCourse(); if (!c) return;
    var sy = syllabusOf(c);
    if (!sy.length) {
      box.innerHTML = '<div class="text-center py-8 text-slate-400 font-black">المنهج قيد الإعداد — سيُنشر قريباً.</div>';
      return;
    }
    var openStates = [];
    try { box.querySelectorAll('.accordion-item').forEach(function (el) { openStates.push(el.classList.contains('open')); }); } catch (e) { }
    var en = isEnrolled(c.id), guest = !state.user;
    var isAdmin = !!(window.state && state.isAdmin);
    box.innerHTML = sy.map(function (s, si) {
      var rows = [];
      (s.lessons || []).forEach(function (l, li) {
        /* الدروس المسودة مخفية عن الطلاب — المفتاح يبقى بالأصل li ليطابق computePct */
        if (!isAdmin && l.published === false) return;
        var key = l.key || (si + '-' + li);
        var done = false; try { done = state.doneLessons.has(key); } catch (e) { done = false; }
        var locked = !en && !l.free && !guest ? true : (!en && !l.free);
        var canPlay = en || l.free;
        rows.push('<div class="flex items-center gap-3 py-3 border-b last:border-0 border-slate-100">'
          + '<button onclick="toggleLesson(\'' + key + '\')" ' + (canPlay ? '' : 'disabled title="يحتاج اشتراكاً"') + ' class="w-6 h-6 rounded-full border-2 shrink-0 flex items-center justify-center text-[11px] ' + (done ? 'bg-green-500 border-green-500 text-white' : 'border-slate-300 text-transparent') + '">✓</button>'
          + '<i class="fa-solid ' + typeIcon2(l.type) + '"></i>'
          + '<div class="flex-1 text-sm"><span class="font-bold ' + (done ? 'line-through text-slate-400' : 'text-navy-900') + '">' + esc(l.t) + '</span>'
          + (l.free ? '<span class="mr-2 text-[10px] font-black bg-green-100 text-green-700 px-2 py-0.5 rounded-full">معاينة مجانية</span>' : '')
          + (!canPlay ? '<span class="mr-2 text-[10px] font-black bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">🔒 مقفل</span>' : '')
          + '<div class="text-[11px] text-slate-400 font-bold">' + esc(l.dur || '') + '</div></div>'
          + '<button onclick="playLesson2(\'' + key + '\',' + si + ',' + li + ')" class="text-xs font-black text-electric-600 hover:underline shrink-0">'
          + (l.type === 'pdf' ? 'تحميل' : l.type === 'quiz' ? 'ابدأ' : canPlay ? 'تشغيل' : 'مقفل') + '</button></div>');
      });
      var isOpen = openStates.length ? !!openStates[si] : (si < 2);
      return '<div class="accordion-item border-2 rounded-2xl overflow-hidden ' + (isOpen ? 'open ' : '') + (si < 2 ? 'border-electric-500/40' : 'border-slate-100') + '">'
        + '<button onclick="this.parentElement.classList.toggle(\'open\')" class="w-full flex items-center gap-3 p-4 text-right bg-slate-50 hover:bg-slate-100 transition">'
        + '<span class="w-9 h-9 rounded-xl bg-navy-900 text-gold-400 font-black flex items-center justify-center shrink-0">' + (si + 1) + '</span>'
        + '<span class="flex-1"><span class="font-black block">' + esc(s.t) + '</span><span class="text-xs text-slate-500 font-bold">' + esc(s.d) + '</span></span>'
        + '<span class="text-xs font-black bg-white border rounded-full px-2 py-0.5">' + (s.lessons || []).length + ' دروس</span>'
        + '<span class="chev text-slate-400">▼</span></button>'
        + '<div class="accordion-body"><div class="p-4 pt-1">' + rows + '</div></div></div>';
    }).join('');
    try { updateProgress(); } catch (e) { }
  });
};
window.playLesson2 = function (key, si, li) {
  var c = curCourse(); if (!c) return;
  var sy = syllabusOf(c);
  var l = sy[si] && sy[si].lessons ? sy[si].lessons[li] : null; if (!l) return;
  var en = isEnrolled(c.id);
  if (!en && !l.free) { try { toast('هذه الدورة تحتاج اشتراكاً — اشترك الآن لفتح كل الدروس.'); } catch (e) { } quickEnroll(c.id); return; }
  if (!state.user) { try { toast('سجّل الدخول أولاً لحفظ تقدمك.'); openAuth(); } catch (e) { } return; }
  var lk = l.key || (si + '-' + li);
  if (!state.doneLessons.has(lk)) { state.doneLessons.add(lk); persistCourseProgress(); }
  var lt = document.getElementById('player-lesson-title');
  if (lt) lt.textContent = 'الدرس الحالي: ' + l.t;
  /* بناء محتوى المشغل من بيانات الدرس: ملف مرفوع (IndexedDB) ⇠ تضمين ⇠ مقالة ⇠ بديل */
  var open = document.getElementById('player-open');
  var lock = document.getElementById('player-lock');
  if (open) {
    var med = resolveLessonMedia(l);
    var buildFallback = function () {
      return '<div class="w-full h-full flex flex-col items-center justify-center text-white text-center"><div class="text-6xl mb-2">' + (l.type === 'quiz' ? '📝' : l.type === 'pdf' ? '📄' : '▶️') + '</div>'
        + '<div class="font-black">' + esc(l.t) + '</div>'
        + '<div class="text-xs text-white/60 font-bold mt-1">' + esc(l.dur || '') + ' — أضف الفيديو من لوحة التحكم (رابط أو رفع ملف)</div></div>';
    };
    if (med.kind === 'idb') {
      /* ملف مرفوع فعلياً — تشغيل آمن: MSE عند المنع، أو تحميل رسمي عند السماح */
      open.innerHTML = '<div class="absolute inset-0 p-3 flex items-center justify-center text-white"><div class="font-black text-sm">⏳ جارٍ تحميل الفيديو المرفوع…</div></div>';
      open.style.display = 'flex';
      if (lock) lock.style.display = 'none';
      window.DAA_MEDIA.get(med.lessonId).then(function (rec) {
        if (!rec || !rec.blob) {
          open.innerHTML = '<div class="absolute inset-0 p-3">' + buildFallback() + '</div>';
          return;
        }
        guardPlayerEvents();
        if (lessonNoDownload(l)) {
          /* 🔒 منع التحميل: MSE — لا src للملف في DOM ولا طلب مباشر يعترضه IDM */
          open.innerHTML = '<div class="absolute inset-0 p-3">'
            + '<video id="daa-secure-video" controls playsinline controlslist="nodownload noremoteplayback" disablepictureinpicture oncontextmenu="return false" class="w-full h-full rounded-xl bg-black"></video>'
            + '<div class="absolute top-3 right-3 text-[10px] font-black bg-black/60 text-white px-2 py-1 rounded-full z-10">🔒 محمي ضد التحميل (MSE)</div></div>';
          var vid = document.getElementById('daa-secure-video');
          playSecureMSE(vid, rec.blob, rec.type).then(function () {
            try { vid.play(); } catch (e) { }
          })['catch'](function () {
            /* فشل MSE → fallback محمي: src عبر ObjectURL مع كل حواجز المنع */
            var u2 = URL.createObjectURL(rec.blob);
            open.innerHTML = '<div class="absolute inset-0 p-3">' + secureVideoTag(u2, l, rec.name) + '</div>';
          });
        } else {
          var url = URL.createObjectURL(rec.blob);
          open.innerHTML = '<div class="absolute inset-0 p-3">' + secureVideoTag(url, l, rec.name) + '</div>';
        }
      })['catch'](function () { open.innerHTML = '<div class="absolute inset-0 p-3">' + buildFallback() + '</div>'; });
      try { playerGate(true); } catch (e) { }
      try { window.renderSyllabus(); } catch (e) { }
      try { window.renderStudentZone(); } catch (e) { }
      try { toast('جارٍ تشغيل: ' + l.t); } catch (e) { }
      return;
    }
    var inner = '';
    if (med.kind === 'embed') {
      inner = '<iframe src="' + esc(med.src) + '" class="w-full h-full rounded-xl" frameborder="0" allowfullscreen allow="autoplay; encrypted-media"></iframe>';
    } else if (med.kind === 'direct') {
      guardPlayerEvents();
      inner = secureVideoTag(med.src, l, ''); /* nodownload/تعطيل زر التحميل عند المنع */
    } else if (l.body) {
      inner = '<div class="w-full h-full overflow-y-auto text-right bg-white rounded-xl p-5"><div class="text-sm font-bold leading-7 text-slate-700">' + l.body + '</div></div>';
    } else {
      inner = buildFallback();
    }
    open.innerHTML = '<div class="absolute inset-0 p-3">' + inner + '</div>'
      + '<div class="absolute bottom-2 left-2 text-[10px] font-black bg-black/40 px-2 py-1 rounded-full z-10">✅ مكتمل — ' + esc(l.dur || '') + '</div>';
    open.style.display = 'flex';
    if (lock) lock.style.display = 'none';
  }
  try { playerGate(true); } catch (e) { }
  try { window.renderSyllabus(); } catch (e) { }
  try { window.renderDetail(c); } catch (e) { }
  try { window.renderStudentZone(); } catch (e) { }
  try { toast('جارٍ تشغيل: ' + l.t); } catch (e) { }
};
/* toggleLesson مُستبدل: يحفظ في كورس state.lastCourse فقط ثم يعيد رسم الكل */
window.toggleLesson = function (key) {
  safe(function () {
    if (!(state.doneLessons instanceof Set)) state.doneLessons = new Set(state.doneLessons || []);
    state.doneLessons.has(key) ? state.doneLessons.delete(key) : state.doneLessons.add(key);
    persistCourseProgress();
    try { window.renderSyllabus(); } catch (e) { }
    try { window.renderDetail(); } catch (e) { }
    try { updateDash(); } catch (e) { }
    try { paintCards(); } catch (e) { }
    try { toast(state.doneLessons.has(key) ? 'تم تعليم الدرس كمكتمل ✓' : 'تم إلغاء إتمام الدرس'); } catch (e) { }
  });
};

/* ===== 9) W4 — راسم البطاقات الوحيد: مطابقة عبر data-course-id (إصلاح RC6) ===== */
function paintCards() {
  safe(function () {
    var grid = document.getElementById('courses-grid'); if (!grid) return;
    Array.prototype.forEach.call(grid.children, function (card) {
      if (card.id === 'bundle-box' || card.classList.contains('col-span-full') && !card.querySelector('h3')) return;
      var h3 = card.querySelector('h3'); if (!h3) return;
      var title = (h3.textContent || '').trim();
      /* 1) data-course-id محفوظ؟ 2) بالعنوان (ثابت بعد الفلترة/الترتيب) */
      var cid = card.getAttribute('data-course-id');
      var c = cid ? findC(cid) : null;
      if (!c) {
        var l = allCourses();
        for (var i = 0; i < l.length; i++) { if ((l[i].title || '').trim() === title) { c = l[i]; break; } }
      }
      if (!c) return;
      cid = c.id;
      card.setAttribute('data-course-id', cid);
      var en = isEnrolled(cid);
      var pct = en ? pctOf(cid) : 0;
      var guest = !state.user;
      Array.prototype.forEach.call(card.querySelectorAll('button'), function (b) {
        var t = (b.textContent || ''), oc = b.getAttribute('onclick') || '';
        var isSub = oc.indexOf('quickEnroll') > -1 || t.indexOf('اشترك') > -1 || t.indexOf('تم الاشتراك') > -1;
        var isView = oc.indexOf('openCourse') > -1 || t.indexOf('المنهج') > -1 || t.indexOf('عرض') > -1;
        if (isView && !isSub) { b.setAttribute('onclick', 'openCourse(\'' + cid + '\')'); return; }
        if (isSub) {
          if (en) {
            b.textContent = 'تم الاشتراك (' + pct + '%) — أكمل التعلم';
            b.className = 'font-black py-3 rounded-2xl bg-green-600 text-white';
            b.setAttribute('onclick', 'openCourse(\'' + cid + '\')');
          } else if (guest) {
            b.textContent = 'اشترك سريع';
            b.className = 'font-black py-3 rounded-2xl border-2 border-navy-900 text-navy-900';
            b.setAttribute('onclick', 'quickEnroll(\'' + cid + '\')');
          } else {
            b.textContent = 'اشترك سريع';
            b.className = 'font-black py-3 rounded-2xl border-2 border-navy-900 text-navy-900';
            b.setAttribute('onclick', 'quickEnroll(\'' + cid + '\')');
          }
        }
      });
      /* شارة الخصم على البطاقة من حقلَي price/old لا يدوياً */
      var badge = card.querySelector('.absolute.top-3');
      if (badge) {
        var d = discountPct(c);
        if (badge.textContent.indexOf('خصم') > -1 || badge.textContent.indexOf('%') > -1) badge.textContent = d ? ('خصم ' + d + '%') : (c.badge || '');
      }
    });
  });
}
window.paintCards = paintCards;
/* تحييد الرسامين القديم: أي استدعاء منهم يمر عبر رسامنا الوحيد */
safe(function () { if (window.DAA20) window.DAA20.paint = paintCards; });
safe(function () { if (window.DAA19) window.DAA19.paint = paintCards; });
safe(function () { if (window.DAA21) window.DAA21.fix = paintCards; });
safe(function () { window.DAA_paint = function () { paintCards(); try { window.renderDetail(); } catch (e) { } try { updateDash(); } catch (e) { } }; });

/* ===== 10) W6 — الدفع: pendingCourse فقط لا lastCourse (إصلاح RC7) ===== */
window.quickEnroll = function (id) {
  safe(function () {
    var c = findC(id); if (!c) return;
    if (!state.user) { toast('أنشئ حسابك أولاً ثم أكمل الاشتراك في: ' + c.title); openAuth(); return; }
    if (isEnrolled(id)) { toast('أنت مشترك بالفعل في هذه الدورة — أكمل التعلم.'); openCourse(id); return; }
    state.pendingCourse = id;   /* نية الشراء فقط */
    state.lastCourse = id;      /* للمشاهدة داخل checkout فقط */
    try { refreshCheckout(); } catch (e) { }
    go('checkout');
    toast('تم اختيار: ' + c.title + ' — أكمل الدفع لتفعيل الكورس.');
  });
};
window.goCheckout = function (id) {
  safe(function () {
    if (id) { state.pendingCourse = id; state.lastCourse = id; }
    if (!state.pendingCourse) state.pendingCourse = state.lastCourse || 'circuits';
    if (!state.user) { toast('أنشئ حسابك أولاً لإتمام الاشتراك.'); openAuth(); return; }
    if (isEnrolled(state.pendingCourse)) { toast('أنت مشترك بالفعل.'); openCourse(state.pendingCourse); return; }
    try { refreshCheckout(); } catch (e) { }
    go('checkout');
  });
};
/* refreshCheckout: ملخص الطلب من الكورس المختار فقط */
window.refreshCheckout = function () {
  safe(function () {
    var cid = state.pendingCourse || state.lastCourse || 'circuits';
    var c = findC(cid); if (!c) return;
    var cards = document.querySelectorAll('#view-checkout .bg-navy-900');
    cards.forEach(function (card) {
      if ((card.textContent || '').indexOf('ملخص الطلب') < 0) return;
      var box = card.querySelector('div[class*="rounded-2xl"]');
      if (box) box.innerHTML = esc(c.title) + '<div class="text-white/50 text-xs mt-1">وصول مدى الحياة + شهادة معتمدة</div>';
      var priceOld = card.querySelectorAll('.price-old');
      if (priceOld[0]) { priceOld[0].setAttribute('data-egp', c.old); priceOld[0].textContent = (typeof fmt === 'function' ? fmt(c.old) : c.old); }
      var disc = discountPct(c);
      if (priceOld[1]) {
        var dTxt = (c.old && c.price) ? (c.old - c.price) : 0;
        priceOld[1].setAttribute('data-egp', dTxt);
        priceOld[1].textContent = '- ' + (typeof fmt === 'function' ? fmt(dTxt) : dTxt);
        var lbl = priceOld[1].parentNode.querySelector('span');
        if (lbl) lbl.textContent = 'خصم العرض (' + disc + '%)';
      }
      var total = card.querySelector('.price-val');
      if (total) { total.setAttribute('data-egp', c.price); total.textContent = (typeof fmt === 'function' ? fmt(c.price) : c.price); }
    });
  });
};
/* completePayment: يخصم pendingCourse حصراً + صف enroll بـ courseId صحيح */
window.completePayment = function () {
  safe(function () {
    var btn = document.getElementById('pay-btn');
    var cid = state.pendingCourse;   /* حصراً — لا fallback صامت لـ lastCourse */
    if (!cid) { toast('لم يتم اختيار دورة — اختر دورة أولاً.'); go('courses'); return; }
    if (!state.user) { toast('سجّل الدخول لإتمام الدفع.'); openAuth(); return; }
    if (isEnrolled(cid)) { toast('أنت مشترك بالفعل في هذه الدورة.'); openCourse(cid); return; }
    if (state.payMethod === 'card') {
      var n = document.getElementById('cc-name').value.trim();
      var num = document.getElementById('cc-num').value.replace(/\s/g, '');
      var exp = document.getElementById('cc-exp').value;
      var cvv = document.getElementById('cc-cvv').value;
      if (n.length < 3) { toast('أدخل اسم حامل البطاقة.'); return; }
      if (num.length !== 16) { toast('رقم البطاقة يجب أن يكون 16 رقماً.'); return; }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(exp)) { toast('تاريخ الانتهاء بصيغة MM/YY.'); return; }
      if (cvv.length < 3) { toast('أدخل رمز CVV (3-4 أرقام).'); return; }
    } else if (state.payMethod === 'paypal') {
      var pe = document.getElementById('pp-email').value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(pe)) { toast('أدخل بريد PayPal صحيحاً.'); return; }
    } else {
      var ph = document.getElementById('local-phone').value.trim();
      if (!/^01[0-9]{9}$/.test(ph)) { toast('أدخل رقم موبايل مصري صحيح (11 رقماً يبدأ بـ 01).'); return; }
    }
    if (btn) { btn.textContent = 'جارٍ معالجة الدفع الآمن...'; btn.disabled = true; }
    var c = findC(cid);
    setTimeout(function () {
      if (btn) { btn.textContent = 'إتمام الدفع وتفعيل الكورس'; btn.disabled = false; }
      var payEm = em();
      var couponCode = null, paidPrice = c.price;
      try {
        var cp = state.couponApplied || state.coupon || null;
        if (cp) {
          couponCode = cp.code;
          if (cp.pct) paidPrice = Math.round(c.price * (1 - cp.pct / 100));
          var cs = window.DAA_DB.all('coupons');
          for (var ci = 0; ci < cs.length; ci++) if (cs[ci].code === couponCode) { cs[ci].used = (cs[ci].used || 0) + 1; window.DAA_DB.saveAll('coupons', cs); break; }
        }
      } catch (e3) { }
      if (payEm && !isEnrolled(cid, payEm)) {
        window.DAA_DB.insert('enroll', { email: payEm, courseId: cid, course_id: cid, at: Date.now(), price: paidPrice, coupon: couponCode, via: (state.payMethod || 'checkout') });
      }
      if (payEm && !window.DAA_DB.one('progress', function (x) { return normE(x.email) === payEm && x.courseId === cid; })) {
        window.DAA_DB.insert('progress', { email: payEm, courseId: cid, course_id: cid, done: [], pct: 0, at: Date.now() });
      }
      try { window.DAA_DB.insert('notif', { id: 'n' + Date.now(), to: 'admin', msg: 'اشتراك جديد: ' + payEm + ' في «' + c.title + '»', read: false, at: Date.now() }); } catch (e4) { }
      state.pendingCourse = null;
      state.couponApplied = null;
      state.coupon = null;
      state.lastCourse = cid;
      state.enrolled = true;
      loadCourseProgress(cid);
      try { updateDash(); } catch (e5) { }
      try { paintCards(); } catch (e5) { }
      var modal = document.getElementById('success-modal');
      if (modal) modal.classList.remove('hidden');
      setTimeout(function () {
        if (modal) modal.classList.add('hidden');
        openCourse(cid);
        try { toast('🎉 تم الاشتراك في «' + c.title + '» بنجاح!'); } catch (e6) { }
      }, 2200);
    }, 1600);
  });
};

/* ===== 11) W7 — ترحيل وإصلاح البيانات القديمة (مرة واحدة عند الإقلاع) ===== */
window.DAA_repair = function (silent) {
  var report = { backedUp: false, enrollUnified: 0, progressFixed: 0, orphanArchived: 0 };
  safe(function () {
    /* 1) نسخة احتياطية أولاً */
    try {
      var backup = {};
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf('daa_') === 0) { try { backup[k] = JSON.parse(localStorage.getItem(k)); } catch (e) { } } });
      localStorage.setItem('daa_backup_preFix_v23', JSON.stringify({ at: Date.now(), data: backup }));
      report.backedUp = true;
    } catch (e) { }

    /* 2) توحيد course_id ⇠ courseId في enroll */
    var ens = window.DAA_DB.all('enroll');
    for (var i = 0; i < ens.length; i++) {
      var r = ens[i];
      if (!r.courseId && r.course_id) { r.courseId = r.course_id; report.enrollUnified++; }
      if (r.courseId && !r.course_id) r.course_id = r.courseId;
    }
    window.DAA_DB.saveAll('enroll', ens);

    /* 3) أي progress بـ cid غير موجود ⇠ أرشفة مع log */
    var known = {};
    allCourses().forEach(function (c) { known[c.id] = true; });
    var prs = window.DAA_DB.all('progress');
    var validKeys = {};
    for (var j = 0; j < prs.length; j++) {
      var p = prs[j];
      if (!p.courseId && p.course_id) p.courseId = p.course_id;
      if (!p.courseId) { p.courseId = 'circuits'; }
      if (!known[p.courseId]) {
        p.archived = true; report.orphanArchived++;
        continue;
      }
      /* 4) إعادة حساب pct من done مقابل دروس الكورس الصحيح */
      var c2 = findC(p.courseId);
      if (c2) {
        var sy = syllabusOf(c2), total = 0, valid = {};
        sy.forEach(function (s, si) { (s.lessons || []).forEach(function (l, li) { valid[l.key || (si + '-' + li)] = true; total++; }); });
        var done = (p.done || []).filter(function (k) { return valid[k]; });
        var np = total ? Math.round(done.length / total * 100) : 0;
        if (np !== p.pct) report.progressFixed++;
        p.done = done; p.pct = np;
      }
    }
    window.DAA_DB.saveAll('progress', prs);

    /* 5) سجل التدقيق */
    try { window.DAA_DB.insert('audit', { id: 'a' + Date.now(), action: 'repair_v23', table: 'all', ref: JSON.stringify(report), by: 'system', at: Date.now() }); } catch (e) { }
  });
  if (!silent) { try { toast('إصلاح البيانات: ' + JSON.stringify(report)); } catch (e) { } }
  return report;
};

/* ===== 12) updateDash وrestoreSession مُستبدلان (إصلاح RC4/RC2) ===== */
window.updateDash = function () {
  var box = document.getElementById('dash-strip'); if (!box) return;
  safe(function () {
    if (!state.user) {
      box.innerHTML = '<div class="bg-white/10 border border-white/15 rounded-2xl px-5 py-3 text-sm font-bold flex flex-wrap items-center gap-3">'
        + '<span>سجّل الدخول لحفظ تقدمك وفتح المعاينة المجانية.</span>'
        + '<button onclick="openAuth()" class="mr-auto bg-white text-navy-900 font-black text-xs px-5 py-2 rounded-full">دخول / حساب جديد</button></div>';
      return;
    }
    var ens = myEnrollments();
    var cur = curCourse();
    var cid = (cur && ens.some(function (e) { return (e.courseId || e.course_id) === cur.id; })) ? cur.id : (ens.length ? (ens[ens.length - 1].courseId || ens[ens.length - 1].course_id) : null);
    if (!cid) {
      box.innerHTML = '<div class="bg-white/10 border border-white/15 rounded-2xl px-5 py-3 text-sm font-black flex flex-wrap items-center gap-3">'
        + '<span>مرحباً ' + esc(state.user.name.split(' ').slice(0, 2).join(' ')) + ' — لم تشترك في أي دورة بعد.</span>'
        + '<button onclick="go(\'courses\')" class="btn-gold text-navy-900 font-black text-xs px-5 py-2 rounded-full">تصفح الدورات</button></div>';
      return;
    }
    var c = findC(cid);
    var pct = pctOf(cid);
    box.innerHTML = '<div class="bg-white/10 border border-white/15 rounded-2xl px-5 py-3 text-sm font-black flex flex-wrap items-center gap-3">'
      + '<span>مرحباً ' + esc(state.user.name.split(' ').slice(0, 2).join(' ')) + ' — تقدمك في «' + esc(c ? c.title : '') + '»: ' + pct + '%</span>'
      + '<div class="flex-1 min-w-[140px] h-2 bg-white/15 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:' + pct + '%;background:linear-gradient(to left,#F5C044,#06B6D4)"></div></div>'
      + '<button onclick="openCourse(\'' + cid + '\')" class="bg-green-500 text-white font-black text-xs px-5 py-2 rounded-full">أكمل التعلم</button>'
      + '<button onclick="go(\'my-certs\')" class="bg-white/10 border border-white/20 text-white font-black text-xs px-5 py-2 rounded-full">شهاداتي</button>'
      + '</div>';
  });
};
window.restoreSession = function () {
  safe(function () {
    var s = window.DAA_DB.read('session', null);
    if (s && s.email) {
      var u = getUser(s.email);
      if (u) {
        state.user = { name: u.name, email: u.email, provider: u.provider || 'email', verified: u.verified !== false };
        state.isAdmin = (u.role === 'admin');
        state.myEnrollments = myEnrollments();
        /* اختيار آخر كورس مشترك كبداية — لا نحمّل أي تقدم من كورس آخر */
        if (state.myEnrollments.length) {
          var last = state.myEnrollments[state.myEnrollments.length - 1];
          state.lastCourse = last.courseId || last.course_id || state.lastCourse;
        }
        state.enrolled = isEnrolled(state.lastCourse);
        loadCourseProgress(state.lastCourse);
      }
    }
  });
};

/* ===== 13) W8 — تحييد الرقع القديمة + خطافات ===== */
/* refreshDetail/refreshDetailEnroll من v7/v18b/v18c → يمرّان عبر renderDetail الموحد */
safe(function () { window.refreshDetail = function () { window.renderDetail(); paintCards(); }; });
safe(function () { window.refreshDetailEnroll = window.refreshDetail; });
/* renderCourses: نبني من الكورسات أولاً ثم نعيد الرسم برسامنا فقط (نُلغي دخول رسامي v6/v9 index) */
safe(function () {
  var prev = window.renderCourses;
  window.renderCourses = function (filter, keepTab) {
    try { applyCourseData(); } catch (e) { }
    try { prev(filter, keepTab); } catch (e) { }
    paintCards();
  };
});
/* go: بعد التنقل لأي شاشة مرتبطة بالكورسات نعيد الرسم */
safe(function () {
  var prevGo = window.go;
  window.go = function (view) {
    try { prevGo(view); } catch (e) { }
    if (view === 'courses' || view === 'home' || view === 'detail') {
      setTimeout(paintCards, 60);
      if (view === 'detail') setTimeout(function () { window.renderDetail(); }, 60);
    }
    if (view === 'checkout') setTimeout(function () { window.refreshCheckout(); }, 60);
    if (view === 'admin') setTimeout(function () { try { renderAdminStudio(); } catch (e) { } }, 80);
  };
});
/* تحييد أجهزة الرسم المؤجّلة المتبقية (v9/v20/v21) */
safe(function () {
  ['DAA_restore', 'DAA7', '__bootRestore', '__authRestore', 'watchdog'].forEach(function (fn) {
    if (typeof window[fn] === 'function') {
      var orig = window[fn];
      window[fn] = function () {
        var r = orig.apply(this, arguments);
        try { paintCards(); } catch (e) { }
        return r;
      };
    }
  });
});

/* ===== 14) DAA_debug — صورة كاملة لكل الجداول مع courseId ===== */
window.DAA_debug = function () {
  try {
    var e = em();
    var out = {
      user: e, isAdmin: state.isAdmin, pending: state.pendingCourse, last: state.lastCourse,
      engine: window.DAA_DB.engine, backend: window.DAA_DB.backend,
      enroll: window.DAA_DB.find('enroll', function (x) { return normE(x.email) === e; }).map(function (r) { return { cid: r.courseId || r.course_id, at: r.at, price: r.price }; }),
      progress: window.DAA_DB.find('progress', function (x) { return normE(x.email) === e; }).map(function (r) { return { cid: r.courseId, pct: r.pct, done: (r.done || []).length, archived: !!r.archived }; }),
      counts: {}
    };
    ['users', 'session', 'enroll', 'progress', 'courses', 'sections', 'lessons', 'quizzes', 'questions', 'assignments', 'submissions', 'coupons', 'qa', 'reviews', 'notif', 'reqs', 'attempts', 'grades', 'audit'].forEach(function (k) {
      try { var v = window.DAA_DB.read(k, []); out.counts[k] = Array.isArray(v) ? v.length : (v ? 1 : 0); } catch (err) { out.counts[k] = 'ERR'; }
    });
    return out;
  } catch (err) { return { err: String(err) }; }
};

/* ===== 15) الإقلاع ===== */
/* ===== 15أ) محرك الوسائط — رفع فيديو حقيقي عبر IndexedDB (يُنجو من Refresh) =====
   لماذا كان الرفع "لا يعمل" سابقاً؟ لأن النموذج الأولي كان يحفظ نص رابط وهمياً فقط.
   الحل: الملف يُخزَّن Blob داخل IndexedDB (db: daa-media / store: files بمفتاح lessonId)
   ويُشغَّل عبر ObjectURL. عند الترحيل إلى Supabase: نفس المفتاح يُرفع إلى Storage bucket. */
var MEDIA = { db: null };
function mediaOpen() {
  return new Promise(function (resolve, reject) {
    if (!window.indexedDB) { reject(new Error('IndexedDB غير مدعوم')); return; }
    if (MEDIA.db) { resolve(MEDIA.db); return; }
    var rq = indexedDB.open('daa-media', 1);
    rq.onupgradeneeded = function (e) {
      e.target.result.createObjectStore('files', { keyPath: 'lessonId' });
    };
    rq.onsuccess = function (e) { MEDIA.db = e.target.result; resolve(MEDIA.db); };
    rq.onerror = function () { reject(rq.error || new Error('فشل فتح daa-media')); };
  });
}
window.DAA_MEDIA = {
  put: function (lessonId, blob, meta) {
    return mediaOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').put({ lessonId: lessonId, blob: blob, name: (meta && meta.name) || '', type: (meta && meta.type) || '', size: blob.size, at: Date.now() });
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  },
  get: function (lessonId) {
    return mediaOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('files', 'readonly');
        var rq = tx.objectStore('files').get(lessonId);
        rq.onsuccess = function () { resolve(rq.result || null); };
        rq.onerror = function () { reject(rq.error); };
      });
    });
  },
  del: function (lessonId) {
    return mediaOpen().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').delete(lessonId);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { resolve(false); };
      });
    });
  }
};
/* حل مرجع الدرس: url قد يكون نصاً (رابط مباشر/YouTube/Vimeo) أو JSON {kind:'idb',lessonId} */
function resolveLessonMedia(l) {
  var raw = (l && l.url) || '';
  if (!raw) return { kind: 'none' };
  var t = String(raw).trim();
  if (t.indexOf('{') === 0) {
    try {
      var m = JSON.parse(t);
      if (m.kind === 'idb') return { kind: 'idb', lessonId: m.lessonId || l.id, name: m.name || '' };
    } catch (e) { }
  }
  if (/youtube\.com|youtu\.be/.test(t)) {
    var vid = t.indexOf('youtu.be/') > -1 ? t.split('youtu.be/')[1].split('?')[0] : (t.split('v=')[1] || '').split('&')[0];
    return { kind: 'embed', src: 'https://www.youtube.com/embed/' + vid };
  }
  if (/vimeo\.com/.test(t)) return { kind: 'embed', src: 'https://player.vimeo.com/video/' + t.split('vimeo.com/')[1].split('?')[0] };
  return { kind: 'direct', src: t };
}
/* ===== 15ب) أمان الفيديو — نظام متعدد الطبقات (أبحاث: MSE + controlsList + EME/DRM) =====
   خيار الأدمن لكل درس: lesson.noDownload (افتراضي true = منع التحميل).
   عند المنع:
   (1) MSE: الفيديو يُغذى للـ<video> عبر MediaSource+SourceBuffer بالتدريج — لا يظهر
       src للملف في DOM ولا طلب مباشر في Network يعترضه IDM/الامتدادات.
   (2) controlsList="nodownload noremoteplayback" + disablePictureInPicture — إزالة زر التحميل.
   (3) منع contextmenu/dragstart/اختصارات الحفظ داخل منطقة المشغل فقط.
   (4) شارة 🔒 للطالب.
   عند السماح: <video controls> عادي + زر تحميل رسمي.
   الحماية المطلقة ضد التسجيل/الخبراء = DRM (Widevine/PlayReady عبر EME) — تتطلب license
   server خلف HTTPS: موثقة في PROJECT-GAPS كخطوة إنتاج. */
function lessonNoDownload(l) { return !(l && l.downloadable === true); }
function guardPlayerEvents() {
  safe(function () {
    var box = document.getElementById('player-box');
    if (!box || box.getAttribute('data-secured')) return;
    box.setAttribute('data-secured', '1');
    box.addEventListener('contextmenu', function (e) { e.preventDefault(); return false; });
    box.addEventListener('dragstart', function (e) { e.preventDefault(); return false; });
    box.addEventListener('selectstart', function (e) {
      if (e.target && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') e.preventDefault();
    });
    box.addEventListener('keydown', function (e) {
      var k = (e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (k === 's' || k === 'u')) { e.preventDefault(); try { toast('🔒 التحميل غير مسموح لهذا الدرس.'); } catch (err) { } }
    });
  });
}
/* تشغيل آمن عبر MSE: يخفي مصدر الملف عن IDM والامتدادات — يعيد true عند نجاحه */
function playSecureMSE(videoEl, blob, mimeHint) {
  return new Promise(function (resolve, reject) {
    safe(function () {
      if (!window.MediaSource || !window.URL || !URL.createObjectURL) { reject(new Error('MSE غير مدعوم')); return; }
      var mimes = [];
      if (mimeHint) mimes.push(mimeHint);
      mimes.push('video/mp4; codecs="avc1.42E01E, mp4a.40.2"', 'video/mp4', 'video/webm; codecs="vp8, vorbis"', 'video/webm');
      var mime = null;
      for (var i = 0; i < mimes.length; i++) { if (MediaSource.isTypeSupported(mimes[i])) { mime = mimes[i]; break; } }
      if (!mime) { reject(new Error('لا mime مدعوم')); return; }
      var ms = new MediaSource();
      var msURL = URL.createObjectURL(ms); /* BlobURL للـMediaSource — ليس للملف نفسه */
      videoEl.removeAttribute('src');
      videoEl.src = msURL;
      ms.addEventListener('sourceopen', function () {
        var sb;
        try { sb = ms.addSourceBuffer(mime); } catch (e2) { reject(e2); return; }
        var CH = 3 * 1024 * 1024, off = 0;
        function nextChunk() {
          if (off >= blob.size) {
            if (sb.updating) sb.addEventListener('updateend', function fin() { sb.removeEventListener('updateend', fin); try { if (ms.readyState === 'open') ms.endOfStream(); } catch (e3) { } resolve(true); });
            else { try { if (ms.readyState === 'open') ms.endOfStream(); } catch (e3) { } resolve(true); }
            return;
          }
          var end = Math.min(off + CH, blob.size);
          var fr = new FileReader();
          fr.onload = function () {
            function append() {
              try { sb.appendBuffer(new Uint8Array(fr.result)); }
              catch (e4) { reject(e4); return; }
              off = end;
              sb.addEventListener('updateend', function go() { sb.removeEventListener('updateend', go); nextChunk(); });
            }
            if (sb.updating) sb.addEventListener('updateend', function w() { sb.removeEventListener('updateend', w); append(); });
            else append();
          };
          fr.onerror = function () { reject(fr.error || new Error('قراءة الملف فشلت')); };
          fr.readAsArrayBuffer(blob.slice(off, end));
        }
        nextChunk();
      });
      ms.addEventListener('error', function () { reject(new Error('خطأ MediaSource')); });
    });
  });
}
/* بناء وسم <video> مع كل حواجز المنع — أو وضع التحميل المسموح */
function secureVideoTag(blobUrl, l, recName) {
  if (lessonNoDownload(l)) {
    return '<video controls playsinline controlslist="nodownload noremoteplayback" disablepictureinpicture oncontextmenu="return false"'
      + ' class="w-full h-full rounded-xl bg-black" src="' + blobUrl + '"></video>'
      + '<div class="absolute top-3 right-3 text-[10px] font-black bg-black/60 text-white px-2 py-1 rounded-full z-10">🔒 محمي — التحميل ممنوع</div>';
  }
  return '<video controls playsinline class="w-full h-full rounded-xl bg-black" src="' + blobUrl + '"></video>'
    + '<div class="absolute top-3 right-3 flex gap-1 z-10">'
    + '<a href="' + blobUrl + '" download="' + esc(recName || (l.t || 'lesson')) + '" class="text-[10px] font-black bg-green-600 text-white px-2.5 py-1 rounded-full no-underline">⬇ تحميل الدرس</a></div>';
}

function uid23(p) { return (p || 'm') + Date.now() + Math.floor(Math.random() * 999); }

/* كشف الدوال الداخلية للاختبارات والكونسول */
window.DAA23 = {
  isEnrolled: isEnrolled,
  pctOf: pctOf,
  computePct: computePct,
  loadCourseProgress: loadCourseProgress,
  syllabusOf: syllabusOf,
  findC: findC,
  allCourses: allCourses,
  lessonNoDownload: lessonNoDownload,
  resolveLessonMedia: resolveLessonMedia,
  mediaReady: function () { return !!(window.DAA_MEDIA && window.MediaSource); },
  renderDetail: function (c) { return window.renderDetail(c); },
  repair: function () { return window.DAA_repair(false); }
};
function boot23() {
  safe(function () {
    applyCourseData();
    var already = null;
    try { already = localStorage.getItem('daa_v23_repaired'); } catch (e) { }
    if (!already) {
      try { window.DAA_repair(true); localStorage.setItem('daa_v23_repaired', String(Date.now())); } catch (e) { }
    }
    try { restoreSession(); } catch (e) { }
    try { updateDash(); } catch (e) { }
    try { paintCards(); } catch (e) { }
    if (CURRENT_VIEW === 'detail') { try { window.renderDetail(); } catch (e) { } }
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot23, 300); });
else setTimeout(boot23, 300);
setTimeout(boot23, 1500);
setTimeout(function () { try { paintCards(); } catch (e) { } }, 3000);
console.log('DAA v23 loaded — final layer');
})();















