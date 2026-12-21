/* ============================================================
   daa-student.js — واجهة الطالب: اختبارات مصححة فوراً + واجبات
   + أسئلة الطلاب + كوبونات checkout — كلها عبر DAA_DB
   ============================================================ */
(function () {
'use strict';
function safe(fn) { try { fn(); } catch (e) { } }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
function DBall(k) { return window.DAA_DB.all(k); }
function normE(e) { return String(e || '').trim().toLowerCase(); }
function em() { try { return normE(window.state && state.user ? state.user.email : ''); } catch (e) { return ''; } }
function findC(id) { try { var l = (typeof allCoursesAdmin === 'function') ? allCoursesAdmin() : COURSES; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; } catch (e) { } return null; }
function isEnrolled(cid) {
  var e = em(); if (!e) return false;
  return !!window.DAA_DB.one('enroll', function (x) { return normE(x.email) === e && ((x.courseId || x.course_id) === cid); });
}
function toastS(m) { try { toast(m); } catch (e) { } }
function uidS(p) { return (p || 'r') + Date.now() + Math.floor(Math.random() * 9999); }

/* ===== 1) منطقة الطالب داخل صفحة التفاصيل ===== */
function ensureStudentZone() {
  var c = null;
  try { c = findC(state.lastCourse || 'circuits'); } catch (e) { }
  if (!c) return null;
  var quizBox = document.getElementById('quiz-box');
  var anchor = quizBox ? quizBox.closest('.bg-white') : null;
  if (!anchor) {
    var syl = document.getElementById('syllabus-box');
    anchor = syl ? syl.closest('.bg-white') : null;
  }
  if (!anchor) return null;
  var zone = document.getElementById('student-zone');
  if (!zone) {
    zone = document.createElement('div');
    zone.id = 'student-zone';
    zone.className = 'space-y-5';
    anchor.parentNode.insertBefore(zone, anchor.nextSibling);
  }
  return zone;
}
window.renderStudentZone = function () {
  safe(function () {
    var zone = ensureStudentZone(); if (!zone) return;
    var c = findC(state.lastCourse || 'circuits'); if (!c) return;
    var en = isEnrolled(c.id);
    zone.innerHTML = quizSectionHtml(c, en) + assignmentSectionHtml(c, en) + qaSectionHtml(c);
    try { bindCoupon(); } catch (e) { }
  });
};

/* ===== 2) الاختبارات: تصحيح آلي فوري + شرح + أسئلة مفتوحة ===== */
function quizSectionHtml(c, en) {
  var quizzes = DBall('quizzes').filter(function (q) { return q.courseId === c.id && q.status === 'published'; });
  if (!quizzes.length) return '';
  var h = '<div class="bg-white rounded-3xl shadow-card border p-5 md:p-7"><h2 class="text-xl font-black">📝 اختبارات هذا الكورس</h2>'
    + '<p class="text-sm text-slate-500 font-semibold mt-1">تصحيح فوري بالنسبة والشرح بعد كل سؤال' + (en ? '' : ' — اشترك لفتح الاختبارات') + '</p>';
  quizzes.forEach(function (q) {
    var questions = DBall('questions').filter(function (x) { return x.quizId === q.id; }).sort(function (a, b) { return (a.ord || 0) - (b.ord || 0); });
    var myAttempts = DBall('attempts').filter(function (a) { return a.quizId === q.id && a.email === em(); });
    var last = myAttempts.length ? myAttempts[myAttempts.length - 1] : null;
    h += '<div class="border-2 border-slate-100 rounded-2xl p-4 mt-4">'
      + '<div class="flex items-center justify-between flex-wrap gap-2">'
      + '<div><div class="font-black">' + esc(q.title) + '</div>'
      + '<div class="text-[11px] font-bold text-slate-400">' + questions.length + ' أسئلة • نجاح ' + (q.passPct || 70) + '% • محاولاتك: ' + myAttempts.length + '/' + (q.attemptsMax || 3) + '</div></div>'
      + (last ? '<span class="text-xs font-black px-3 py-1 rounded-full ' + (last.passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600') + '">آخر نتيجة: ' + last.score + '% ' + (last.passed ? '✅' : '❌') + '</span>' : '')
      + '</div>'
      + '<div class="mt-3">' + (en ? quizRunnerHtml(q, questions) : '<div class="text-xs font-black text-slate-400">🔒 هذا الاختبار يحتاج اشتراكاً</div>') + '</div>'
      + '</div>';
  });
  return h + '</div>';
}
function quizRunnerHtml(q, questions) {
  if (!questions.length) return '<div class="text-xs font-black text-slate-400">لا أسئلة منشورة بعد.</div>';
  var h = '<div class="space-y-4" id="qrun-' + q.id + '">';
  questions.forEach(function (x, i) {
    h += '<div class="bg-slate-50 rounded-xl p-3" data-qid="' + x.id + '" data-type="' + x.type + '">'
      + '<div class="text-sm font-black">س' + (i + 1) + ' (' + ({ mcq: 'اختيار', multi: 'اختيارات متعددة', tf: 'صح/خطأ', fill: 'إجابة نصية', open: 'سؤال مفتوح' }[x.type] || x.type) + '): ' + esc(x.text) + '</div>';
    if (x.type === 'mcq' || x.type === 'multi' || x.type === 'tf') {
      var opts = (x.options && x.options.length ? x.options : (x.type === 'tf' ? ['صح', 'خطأ'] : []));
      h += '<div class="grid sm:grid-cols-2 gap-2 mt-2">' + opts.map(function (o, oi) {
        return '<button onclick="quizPick(this,\'' + x.id + '\',' + oi + ')" class="quiz-opt text-sm font-bold border-2 border-slate-200 rounded-xl px-3 py-2 text-right hover:border-electric-500 transition bg-white">' + esc(o) + '</button>';
      }).join('') + '</div>';
    } else if (x.type === 'fill') {
      h += '<input data-fill="' + x.id + '" class="w-full border-2 rounded-xl px-3 py-2 text-sm font-bold mt-2" placeholder="اكتب إجابتك…">';
    } else if (x.type === 'open') {
      h += '<textarea data-open="' + x.id + '" rows="3" class="w-full border-2 rounded-xl px-3 py-2 text-sm font-bold mt-2" placeholder="إجابتك المفصلة (يصححها الدكتور يدوياً)…"></textarea>';
    }
    h += '<div class="quiz-why hidden text-xs font-bold text-slate-600 bg-white rounded-lg p-2 mt-2 border"></div></div>';
  });
  h += '<button onclick="quizSubmit(\'' + q.id + '\')" class="btn-gold font-black px-7 py-3 rounded-full text-sm">تصحيح فوري</button>'
    + '<div id="quiz-result-' + q.id + '" class="mt-3 font-black"></div></div>';
  return h;
}
window.quizPick = function (btn, qid, oi) {
  var wrap = btn.closest('[data-qid]'); if (!wrap) return;
  var multi = wrap.getAttribute('data-type') === 'multi';
  if (multi) { btn.classList.toggle('selected'); btn.classList.toggle('border-electric-500'); }
  else {
    wrap.querySelectorAll('.quiz-opt').forEach(function (b) { b.classList.remove('selected', 'border-electric-500'); });
    btn.classList.add('selected', 'border-electric-500');
  }
};
window.quizSubmit = function (qid) {
  safe(function () {
    if (!state.user) { toastS('سجّل الدخول أولاً.'); openAuth(); return; }
    var q = window.DAA_DB.one('quizzes', function (x) { return x.id === qid; }); if (!q) return;
    var questions = DBall('questions').filter(function (x) { return x.quizId === qid; });
    var wrap = document.getElementById('qrun-' + qid); if (!wrap) return;
    var attempts = DBall('attempts').filter(function (a) { return a.quizId === qid && a.email === em(); });
    if (attempts.length >= (q.attemptsMax || 3)) { toastS('استنفدت محاولاتك المسموحة (' + (q.attemptsMax || 3) + ').'); return; }
    var score = 0, maxScore = 0, needsManual = false, openAnswers = [], details = [];
    questions.forEach(function (x) {
      var w = wrap.querySelector('[data-qid="' + x.id + '"]');
      if (!w) return;
      var weight = x.weight || 1;
      maxScore += weight;
      var why = w.querySelector('.quiz-why');
      if (why) why.classList.remove('hidden');
      if (x.type === 'mcq' || x.type === 'tf' || x.type === 'multi') {
        var sel = [];
        w.querySelectorAll('.quiz-opt').forEach(function (b, bi) { if (b.classList.contains('selected')) sel.push(bi); });
        var correct = (x.correct || []).map(Number);
        var ok = sel.length === correct.length && sel.every(function (v) { return correct.indexOf(v) > -1; });
        if (ok) score += weight;
        w.querySelectorAll('.quiz-opt').forEach(function (b, bi) {
          if (correct.indexOf(bi) > -1) b.classList.add('border-green-500', 'bg-green-50');
          else if (b.classList.contains('selected')) b.classList.add('border-red-400', 'bg-red-50');
        });
        if (why) why.innerHTML = (ok ? '✅ صحيحة — ' : '❌ خاطئة — ') + 'الشرح: ' + esc(x.explanation || 'لا يوجد شرح.');
        details.push({ id: x.id, answer: sel, correct: ok });
      } else if (x.type === 'fill') {
        var inp = w.querySelector('[data-fill]');
        var val = (inp ? inp.value : '').trim();
        var okf = (x.correct || []).some(function (a) { return String(a).trim() === val; });
        if (okf) score += weight;
        if (inp) inp.classList.add(okf ? 'border-green-500' : 'border-red-400');
        if (why) why.innerHTML = (okf ? '✅ صحيحة — ' : '❌ الخاطئة — ') + 'الشرح: ' + esc(x.explanation || ('الإجابة النموذجية: ' + (x.correct || [])[0]));
        details.push({ id: x.id, answer: val, correct: okf });
      } else if (x.type === 'open') {
        needsManual = true;
        var ta = w.querySelector('[data-open]');
        openAnswers.push({ qid: x.id, text: ta ? ta.value : '' });
        if (why) why.innerHTML = '📤 سؤال مفتوح — ستصلك درجتك بعد مراجعة الدكتور.';
      }
    });
    var pct = maxScore ? Math.round(score / maxScore * 100) : 0;
    var passed = pct >= (q.passPct || 70);
    window.DAA_DB.insert('attempts', {
      id: uidS('at'), email: em(), courseId: q.courseId, quizId: qid,
      answers: details, score: pct, passed: passed, needsManual: needsManual, at: Date.now()
    });
    if (needsManual && openAnswers.length) {
      window.DAA_DB.insert('submissions', {
        id: uidS('sb'), assignmentId: null, courseId: q.courseId, email: em(),
        kind: 'quiz_open', answers: openAnswers, attachments: [], score: null,
        feedback: '', status: 'pending', submittedAt: Date.now(), gradedAt: null
      });
    }
    var el = document.getElementById('quiz-result-' + qid);
    if (el) {
      el.innerHTML = 'نتيجتك: ' + pct + '% ' + (passed ? '🏆 نجاح!' : '📚 راجع وأعد المحاولة')
        + (needsManual ? '<div class="text-xs font-bold text-orange-600 mt-1">سيتم تصحيح السؤال المفتوح يدوياً.</div>' : '');
      el.className = 'mt-3 font-black ' + (passed ? 'text-green-600' : 'text-orange-500');
    }
    toastS('تم التصحيح: ' + pct + '%');
  });
};

/* ===== 3) الواجبات: تسليم الطالب ⇠ صندوق التصحيح ===== */
function assignmentSectionHtml(c, en) {
  var as = DBall('assignments').filter(function (a) { return a.courseId === c.id && a.status === 'published'; });
  if (!as.length) return '';
  var h = '<div class="bg-white rounded-3xl shadow-card border p-5 md:p-7"><h2 class="text-xl font-black">📋 واجبات هذا الكورس</h2>'
    + '<p class="text-sm text-slate-500 font-semibold mt-1">سلّم إجاباتك ثم يصححها الدكتور وترى درجتك وتعليقه هنا</p>';
  as.forEach(function (a) {
    var mine = DBall('submissions').filter(function (s) { return s.assignmentId === a.id && s.email === em(); })
      .sort(function (x, y) { return (y.submittedAt || 0) - (x.submittedAt || 0); });
    var last = mine[0] || null;
    h += '<div class="border-2 border-slate-100 rounded-2xl p-4 mt-4">'
      + '<div class="font-black">' + esc(a.title) + '</div>'
      + '<div class="text-xs font-bold text-slate-500 mt-1">' + esc(a.instructions || '') + ' • مدة تقديرية ' + (a.durationMin || 60) + ' دقيقة</div>';
    if (last && last.status === 'graded') {
      h += '<div class="bg-green-50 border rounded-xl p-3 mt-3 text-sm font-black text-green-800">✅ درجتك: ' + (last.score != null ? last.score : '—') + (last.feedback ? ' — التعليق: ' + esc(last.feedback) : '') + '</div>';
    } else if (last) {
      h += '<div class="bg-yellow-50 border rounded-xl p-3 mt-3 text-sm font-black text-yellow-700">⏳ تسليمك قيد المراجعة لدى الدكتور.</div>';
    }
    if (!last && en) {
      h += '<div class="mt-3 space-y-2">' + (a.questions || []).map(function (q, qi) {
        return '<div><div class="text-xs font-black text-slate-500">س' + (qi + 1) + ': ' + esc(q.text) + ' (' + (q.maxPoints || 100) + ' درجة)</div>'
          + '<textarea data-asq="' + qi + '" rows="2" class="w-full border-2 rounded-xl px-3 py-2 text-sm font-bold mt-1" placeholder="إجابتك…"></textarea></div>';
      }).join('')
        + '<button onclick="submitAssignment(\'' + a.id + '\')" class="btn-gold font-black px-6 py-2.5 rounded-full text-sm">تسليم الواجب</button></div>';
    } else if (!en) {
      h += '<div class="text-xs font-black text-slate-400 mt-2">🔒 يظهر نموذج التسليم بعد الاشتراك</div>';
    }
    h += '</div>';
  });
  return h + '</div>';
}
window.submitAssignment = function (aid) {
  safe(function () {
    if (!state.user) { toastS('سجّل الدخول أولاً.'); openAuth(); return; }
    var a = window.DAA_DB.one('assignments', function (x) { return x.id === aid; }); if (!a) return;
    var answers = (a.questions || []).map(function (q, qi) {
      var el = document.querySelector('[data-asq="' + qi + '"]');
      return el ? el.value : '';
    });
    if (!answers.some(function (x) { return x.trim().length > 0; })) { toastS('اكتب إجابة واحدة على الأقل.'); return; }
    window.DAA_DB.insert('submissions', {
      id: uidS('sb'), assignmentId: aid, courseId: a.courseId, email: em(),
      kind: 'assignment', answers: answers, attachments: [], score: null,
      feedback: '', status: 'pending', submittedAt: Date.now(), gradedAt: null
    });
    toastS('✅ تم التسليم — يظهر الآن في صندوق تصحيح الدكتور.');
    renderStudentZone();
  });
};

/* ===== 4) Q&A: سؤال الطالب ⇠ لوحة الدكتور ===== */
function qaSectionHtml(c) {
  var qs = DBall('qa').filter(function (q) { return q.courseId === c.id && !q.hidden; })
    .sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }).slice(0, 20);
  var h = '<div class="bg-white rounded-3xl shadow-card border p-5 md:p-7"><h2 class="text-xl font-black">💬 أسئلة الطلاب في هذا الكورس</h2>';
  if (state.user) {
    h += '<div class="flex gap-2 mt-3 flex-wrap"><input id="qa-new" placeholder="اكتب سؤالك للدكتور…" class="flex-1 border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold min-w-[200px]">'
      + '<button onclick="askQa(\'' + c.id + '\')" class="btn-gold font-black px-5 py-2.5 rounded-full text-sm">إرسال السؤال</button></div>';
  } else {
    h += '<div class="text-xs font-black text-slate-400 mt-2">سجّل الدخول لطرح سؤال.</div>';
  }
  if (!qs.length) h += '<div class="text-sm font-black text-slate-400 mt-4">لا أسئلة بعد — كن أول من يسأل!</div>';
  qs.forEach(function (q) {
    h += '<div class="border-t mt-3 pt-3">'
      + '<div class="text-xs font-black text-slate-400">' + esc(q.name || q.email) + (q.top ? ' — <span class="text-gold-600">إجابة مميزة</span>' : '') + '</div>'
      + '<div class="text-sm font-bold mt-1">' + esc(q.question) + '</div>'
      + (q.answer ? '<div class="bg-green-50 border rounded-xl p-3 mt-2 text-sm font-bold text-green-800">🎓 الدكتور: ' + esc(q.answer) + '</div>'
        : '<div class="text-[11px] font-black text-yellow-600 mt-1">⏳ بانتظار رد الدكتور</div>')
      + '</div>';
  });
  return h + '</div>';
}
window.askQa = function (cid) {
  safe(function () {
    if (!state.user) { toastS('سجّل الدخول أولاً.'); openAuth(); return; }
    var el = document.getElementById('qa-new');
    if (!el || el.value.trim().length < 5) { toastS('اكتب سؤالاً أوضح (5 أحرف على الأقل).'); return; }
    window.DAA_DB.insert('qa', {
      id: uidS('qa'), courseId: cid, lessonId: null, email: em(),
      name: state.user.name, question: el.value.trim(), answer: '', top: false,
      read: false, hidden: false, createdAt: Date.now()
    });
    el.value = '';
    toastS('✅ أُرسل سؤالك للدكتور.');
    renderStudentZone();
  });
};

/* ===== 5) كوبونات checkout: صالح ⇠ يُخصم | خطأ ⇠ رسالة محددة ===== */
window.bindCoupon = function () {
  safe(function () {
    var btn = document.getElementById('pay-btn'); if (!btn) return;
    if (document.getElementById('coupon-box') || document.getElementById('coupon-code')) return;
    var box = document.createElement('div');
    box.id = 'coupon-box';
    box.className = 'mt-4 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-4';
    box.innerHTML = '<label class="block text-sm font-black">كود الخصم</label>'
      + '<div class="flex gap-2 mt-2"><input id="coupon-code" dir="ltr" class="flex-1 border-2 border-slate-200 rounded-xl px-4 py-2.5 font-black text-left text-sm" placeholder="WELCOME20">'
      + '<button onclick="applyCouponV23()" class="bg-navy-900 text-white font-black px-5 py-2.5 rounded-xl text-sm">تطبيق</button></div>'
      + '<div id="coupon-msg" class="text-xs font-black mt-2"></div>';
    btn.parentNode.insertBefore(box, btn);
  });
};
window.applyCouponV23 = function () {
  safe(function () {
    var inp = document.getElementById('coupon-code');
    var msg = document.getElementById('coupon-msg');
    var code = ((inp && inp.value) || '').trim().toUpperCase();
    if (!code) { if (msg) { msg.textContent = 'أدخل كود الخصم.'; msg.className = 'text-xs font-black mt-2 text-red-500'; } return; }
    var c = window.DAA_DB.one('coupons', function (x) { return (x.code || '').toUpperCase() === code; });
    if (!c) { if (msg) { msg.textContent = 'الكود غير موجود.'; msg.className = 'text-xs font-black mt-2 text-red-500'; } state.couponApplied = null; return; }
    if (c.active === false) { if (msg) { msg.textContent = 'الكود معطّل.'; msg.className = 'text-xs font-black mt-2 text-red-500'; } state.couponApplied = null; return; }
    if (c.endsAt && c.endsAt < Date.now()) { if (msg) { msg.textContent = 'الكود منتهي الصلاحية.'; msg.className = 'text-xs font-black mt-2 text-red-500'; } state.couponApplied = null; return; }
    if (c.max && (c.used || 0) >= c.max) { if (msg) { msg.textContent = 'الكود مُستنفد.'; msg.className = 'text-xs font-black mt-2 text-red-500'; } state.couponApplied = null; return; }
    var cid = state.pendingCourse || state.lastCourse;
    if (c.courseId && c.courseId !== cid) { if (msg) { msg.textContent = 'هذا الكود خاص بكورس آخر.'; msg.className = 'text-xs font-black mt-2 text-red-500'; } state.couponApplied = null; return; }
    state.couponApplied = c;
    if (msg) { msg.textContent = '✅ تم تطبيق خصم ' + (c.pct || 0) + '% على الكورس المختار.'; msg.className = 'text-xs font-black mt-2 text-green-600'; }
    try { window.refreshCheckout(); } catch (e) { }
    toastS('تم تطبيق الكوبون: ' + c.code);
  });
};

/* ===== 6) خطافات: ربط منطقة الطالب بعرض التفاصيل + checkout ===== */
safe(function () {
  var prevRD = window.renderDetail;
  window.renderDetail = function (c) {
    try { prevRD(c); } catch (e) { }
    setTimeout(function () { try { window.renderStudentZone(); } catch (e) { } }, 80);
  };
});
safe(function () {
  var prevGo = window.go;
  window.go = function (v) {
    try { prevGo(v); } catch (e) { }
    if (v === 'detail') setTimeout(function () { try { window.renderStudentZone(); } catch (e) { } }, 120);
    if (v === 'checkout') setTimeout(function () { try { window.bindCoupon(); window.refreshCheckout(); } catch (e) { } }, 120);
  };
});
safe(function () {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { try { window.renderStudentZone(); } catch (e) { } }, 800); });
  else setTimeout(function () { try { window.renderStudentZone(); } catch (e) { } }, 800);
});
console.log('DAA student loaded');
})();




