/* ============================================================
   daa-ux.js — طبقة UI/UX الشاملة (بناءً على ممارسات Udemy/Coursera)
   د.1 Design tokens • د.2 بحث فوري + sticky + breadcrumbs
   د.4 تبويبات صفحة الكورس • د.6 خطوات checkout • د.8 حركة/WCAG
   ============================================================ */
(function () {
'use strict';
function safe(fn) { try { fn(); } catch (e) { } }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return m === '\u0026' ? '\u0026amp;' : m === '\u003c' ? '\u0026lt;' : m === '\u003e' ? '\u0026gt;' : m === '\u0022' ? '\u0026quot;' : '\u0026#39;'; }); }
function toastU(m) { try { toast(m); } catch (e) { } }
function allC() { try { return (typeof allCoursesAdmin === 'function') ? allCoursesAdmin() : (typeof COURSES !== 'undefined' ? COURSES : []); } catch (e) { return []; } }
function findC(id) { var l = allC(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }

/* ===== 1) Design Tokens + CSS (د.1 + د.8) ===== */
(function injectCSS() {
  if (document.getElementById('daa-ux-css')) return;
  var st = document.createElement('style');
  st.id = 'daa-ux-css';
  st.textContent = [
    ':root{--daa-radius:12px;--daa-radius-lg:20px;--daa-tr:.18s ease;--daa-shadow:0 8px 30px rgba(11,27,51,.10);--daa-ring:0 0 0 3px rgba(245,192,68,.45);}',
    /* Sticky header (د.2) */
    'header.bg-white, header .max-w-7xl:first-of-type{position:sticky;top:0;z-index:40;}',
    'header{backdrop-filter:saturate(1.4);}',
    /* Focus ring لكل العناصر التفاعلية (WCAG) */
    'a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,[tabindex]:focus-visible{outline:none;box-shadow:var(--daa-ring);border-radius:8px;}',
    /* بطاقات: hover lift + ظهور fade-up (د.8) */
    '.card-hover{transition:transform var(--daa-tr),box-shadow var(--daa-tr);will-change:transform;}',
    '.card-hover:hover{transform:translateY(-4px);box-shadow:var(--daa-shadow);}',
    /* دخول البطاقات: مرة واحدة فقط لكل عنصر جديد (نضيف الصنف عند الإنشاء لا في CSS العام — يمنع إعادة التشغيل عند كل repaint) */
    '@keyframes daaFadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}',
    '.daa-enter{animation:daaFadeUp .35s ease both;animation-iteration-count:1;}',
    /* ===== انتقال الصفحات الفاخر (يدعم override على fadeUp الأصلي — يُحمَّل لاحقاً فيدخل نفس الخاصة) ===== */
    '@keyframes daaViewIn{from{opacity:0;transform:translateY(18px) scale(.985)}60%{opacity:1}to{opacity:1;transform:none}}',
    '.view.active{animation:daaViewIn .45s cubic-bezier(.22,1,.36,1) both;}',
    /* موجة ذهبية عبر الشاشة عند كل انتقال حقيقي */
    '@keyframes daaSweep{from{transform:translateX(110%) skewX(-8deg)}to{transform:translateX(-130%) skewX(-8deg)}}',
    '.daa-sweep{position:fixed;inset:0;z-index:70;pointer-events:none;background:linear-gradient(105deg,transparent 42%,rgba(245,192,68,.13) 50%,rgba(6,182,212,.08) 56%,transparent 66%);animation:daaSweep .5s cubic-bezier(.4,0,.2,1) both;}',
    /* كشف تدريجي للأقسام عند التمرير */
    '.daa-reveal{animation:daaFadeUp .55s cubic-bezier(.22,1,.36,1) both;}',
    '.daa-reveal-sys{opacity:0;transform:translateY(14px);}',
    /* أزرار: تفاعل لمسي دقيق */
    'button:not([disabled]):active, .btn-gold:active{transform:scale(.97);transition:transform .08s ease;}',
    '@media (prefers-reduced-motion: reduce){.daa-enter,.daa-sweep,.daa-reveal,.view.active{animation:none !important;transition:none !important;}.daa-reveal-sys{opacity:1 !important;transform:none !important;}}',
    /* ===== تجاوز إرادي: حتى مع تقليل الحركة في النظام، لو ضغط المستخدم «حركة كاملة» ===== */
    '@media (prefers-reduced-motion: reduce){'
    + 'html.daa-motion-on .view.active{animation:daaViewIn .45s cubic-bezier(.22,1,.36,1) both !important;}'
    + 'html.daa-motion-on .daa-enter{animation:daaFadeUp .35s ease both !important;}'
    + 'html.daa-motion-on .daa-reveal{animation:daaFadeUp .55s cubic-bezier(.22,1,.36,1) both !important;}'
    + 'html.daa-motion-on .daa-sweep{animation:daaSweep .5s cubic-bezier(.4,0,.2,1) both !important;}'
    + 'html.daa-motion-on .daa-reveal-sys{opacity:0 !important;transform:translateY(14px) !important;}'
    + '}',
    /* ===== إيقاف كامل اختياري: «تقليل الحركة» يدوياً ===== */
    'html.daa-motion-off *{animation:none !important;transition:none !important;}',
    /* Skeleton shimmer (د.8) */
    '.daa-skeleton{background:linear-gradient(90deg,#eef1f5 25%,#e2e8f0 37%,#eef1f5 63%);background-size:400% 100%;animation:daaShimmer 1.2s ease infinite;border-radius:var(--daa-radius);}',
    '@keyframes daaShimmer{0%{background-position:100% 50%}100%{background-position:0 50%}}',
    /* Toast: دخول/خروج سلس + أيقونة (د.7) */
    '@keyframes daaToastIn{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:none}}',
    '.toast-in{animation:daaToastIn .25s ease both;}',
    /* بحث الهيدر الفوري (د.2) */
    '.daa-search-wrap{position:relative;}',
    '.daa-search-drop{position:absolute;top:calc(100% + 8px);left:0;right:0;background:#fff;border-radius:var(--daa-radius-lg);box-shadow:var(--daa-shadow);border:1px solid #e5e9f0;overflow:hidden;z-index:60;max-height:380px;overflow-y:auto;}',
    '.daa-search-item{display:flex;gap:10px;align-items:center;padding:10px 14px;cursor:pointer;border-bottom:1px solid #f3f5f9;}',
    '.daa-search-item:hover,.daa-search-item.daa-active{background:#f7f9fc;}',
    '.daa-search-item .daa-s-ico{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;}',
    /* Breadcrumbs (د.2) */
    '.daa-crumb{font-size:12px;font-weight:800;color:#94a3b8;display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap;}',
    '.daa-crumb a{color:#64748b;} .daa-crumb a:hover{color:#0f172a;text-decoration:underline;}',
    /* تبويبات صفحة الكورس (د.4) */
    '.daa-tabs{display:flex;gap:6px;overflow-x:auto;border-bottom:2px solid #e8edf3;padding-bottom:0;margin-bottom:18px;}',
    '.daa-tab{padding:10px 18px;font-size:13px;font-weight:900;color:#64748b;border-bottom:3px solid transparent;margin-bottom:-2px;white-space:nowrap;cursor:pointer;background:none;border-top:none;border-left:none;border-right:none;}',
    '.daa-tab:hover{color:#0f172a;}',
    '.daa-tab.daa-on{color:#0f172a;border-bottom-color:#F5C044;}',
    '.daa-tabpanel[hidden]{display:none !important;}',
    /* خطوات checkout (د.6) */
    '.daa-steps{display:flex;align-items:center;gap:6px;margin:14px 0 20px;}',
    '.daa-step{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:900;color:#94a3b8;}',
    '.daa-step .daa-dot{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#e8edf3;color:#64748b;font-size:12px;font-weight:900;flex-shrink:0;}',
    '.daa-step.daa-on{color:#0f172a;} .daa-step.daa-on .daa-dot{background:#F5C044;color:#0B1B33;}',
    '.daa-step.daa-done .daa-dot{background:#16a34a;color:#fff;}',
    '.daa-step-bar{flex:1;height:3px;background:#e8edf3;border-radius:2px;min-width:20px;}',
    /* FAQ accordion */
    '.daa-faq{border:2px solid #eef1f5;border-radius:var(--daa-radius);margin-bottom:8px;overflow:hidden;}',
    '.daa-faq button{width:100%;text-align:right;padding:12px 14px;font-weight:900;font-size:14px;background:#f8fafc;border:none;display:flex;justify-content:space-between;}',
    '.daa-faq .daa-faq-b{display:none;padding:12px 14px;font-size:13px;font-weight:700;color:#475569;border-top:2px solid #eef1f5;}',
    '.daa-faq.open .daa-faq-b{display:block;}',
    /* نجوم التقييم البصرية */
    '.daa-stars{color:#F5C044;letter-spacing:1px;}',
    /* احترام prefers-reduced-motion (د.8) */
    '@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation-duration:.001s !important;transition-duration:.001s !important;}}'
  ].join('\n');
  document.head.appendChild(st);
})();

/* ===== 2) بحث فوري عام في الهيدر (د.2 — Udemy-style) ===== */
(function headerSearch() {
  var wrap = null, drop = null, items = [], active = -1, tmr = null;
  function build() {
    var cur = document.getElementById('daa-header-search');
    if (cur) return true;
    var nav = document.querySelector('header nav') || document.querySelector('header .max-w-7xl');
    if (!nav) return false;
    wrap = document.createElement('div');
    wrap.id = 'daa-header-search';
    wrap.className = 'daa-search-wrap flex-1 max-w-md mx-4';
    wrap.innerHTML = '<input id="daa-hsearch" type="search" placeholder="ابحث عن كورس… (مثال: محركات، قوى، MATLAB)"'
      + ' class="w-full border-2 border-slate-200 rounded-full px-4 py-2 text-sm font-bold bg-slate-50 focus:bg-white outline-none" aria-label="بحث الكورسات">'
      + '<div id="daa-hdrop" class="daa-search-drop hidden" role="listbox"></div>';
    nav.parentNode.insertBefore(wrap, nav.nextSibling);
    var inp = document.getElementById('daa-hsearch');
    drop = document.getElementById('daa-hdrop');
    inp.addEventListener('input', function () {
      clearTimeout(tmr);
      tmr = setTimeout(function () { renderDrop(inp.value); }, 180); /* debounce */
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return;
        active = e.key === 'ArrowDown' ? (active + 1) % items.length : (active - 1 + items.length) % items.length;
        items.forEach(function (it, i) { it.classList.toggle('daa-active', i === active); });
        items[active].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (active >= 0 && items[active]) { items[active].click(); }
      } else if (e.key === 'Escape') { drop.classList.add('hidden'); inp.blur(); }
    });
    document.addEventListener('click', function (e) {
      if (wrap.contains(e.target)) return;
      drop.classList.add('hidden');
    });
    return true;
  }
  function renderDrop(q) {
    q = (q || '').trim();
    if (q.length < 2) { drop.classList.add('hidden'); return; }
    var l = allC().filter(function (c) {
      return !c.archived && c.status !== 'draft' && ((c.title || '') + ' ' + (c.desc || '') + ' ' + (c.sub || '')).indexOf(q) > -1;
    }).slice(0, 6);
    active = -1; items = [];
    if (!l.length) {
      drop.innerHTML = '<div class="p-4 text-center text-xs font-black text-slate-400">لا نتائج لـ «' + esc(q) + '» — جرّب كلمة أخرى</div>';
    } else {
      drop.innerHTML = l.map(function (c) {
        return '<div class="daa-search-item" data-cid="' + esc(c.id) + '">'
          + '<div class="daa-s-ico" style="background:' + (c.grad || '#0B1B33') + '">' + (c.icon || '📘') + '</div>'
          + '<div class="flex-1"><div class="text-sm font-black text-navy-900 leading-5">' + esc(c.title) + '</div>'
          + '<div class="text-[11px] font-bold text-slate-400">' + esc((c.meta || '').split('•').slice(0, 2).join('•')) + '</div></div>'
          + '<div class="text-xs font-black text-gold-600">' + esc(String(c.price || 0)) + '</div></div>';
      }).join('');
      items = Array.prototype.slice.call(drop.querySelectorAll('.daa-search-item'));
      items.forEach(function (it) {
        it.addEventListener('click', function () {
          drop.classList.add('hidden');
          document.getElementById('daa-hsearch').value = '';
          try { openCourse(it.getAttribute('data-cid')); } catch (e) { }
        });
      });
    }
    drop.classList.remove('hidden');
  }
  function boot() { if (!build()) setTimeout(boot, 800); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/* ===== 3) Breadcrumbs + تبويبات صفحة الكورس (د.2 + د.4 — Udemy-style) ===== */
var uxTabState = { course: null };
function starsRow(n) { n = Math.round(n) || 5; var s = ''; for (var i = 1; i <= 5; i++) s += i <= n ? '★' : '☆'; return s; }
/* إظهار/إخفاء عناصر التعلم (zone/quiz) في مكانها — دون نقل DOM */
function uxSetLearn(on) {
  ['student-zone', 'quiz-box'].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    var card = el.classList.contains('bg-white') ? el : (el.closest('.bg-white') || el);
    card.style.display = on ? '' : 'none';
  });
}
function buildDetailTabs() {
  var c = null;
  try { c = findC(state.lastCourse || 'circuits'); } catch (e) { }
  if (!c) return;
  if (uxTabState.course === c.id && document.getElementById('daa-tabs')) return;
  uxTabState.course = c.id;
  var view = document.getElementById('view-detail'); if (!view) return;
  var sylCard = document.getElementById('syllabus-box') ? document.getElementById('syllabus-box').closest('.bg-white') : null;
  var zone = document.getElementById('student-zone');
  var learnCol = view.querySelector('.lg\\:col-span-2');
  if (!learnCol) return;
  /* ملاحظة معمارية: لا ننقل sylCard من مكانه أبداً (نقله كان يفقده عند إعادة البناء) — نتحكم في ظهوره فقط */
  /* Breadcrumbs في الترويسة — يُحدَّث دائماً بعنوان الكورس الحالي.
     الجذر القديم: كان يُبنى مرة واحدة (!getElementById) بعنوان أول كورس ويبقى
     ثابتاً عند كل تنقل (مثال المستخدم: فتح الدوائر فظهر «MATLAB») */
  var hero = view.querySelector('.bg-navy-900 .max-w-7xl');
  if (hero) {
    var crumb = document.getElementById('daa-crumb');
    if (!crumb) {
      crumb = document.createElement('div');
      crumb.id = 'daa-crumb'; crumb.className = 'daa-crumb';
      hero.insertBefore(crumb, hero.firstChild);
    }
    crumb.innerHTML = '<a href="#" onclick="go(\'home\');return false">الرئيسية</a> ‹ <a href="#" onclick="go(\'courses\');return false">الدورات</a> ‹ <span style="color:#cbd5e1">' + esc(c.title.slice(0, 46)) + (c.title.length > 46 ? '…' : '') + '</span>';
  }
  /* هيكل التبويبات */
  var old = document.getElementById('daa-tabs-root');
  if (old) old.remove();
  var root = document.createElement('div');
  root.id = 'daa-tabs-root';
  var bar = document.createElement('div');
  bar.className = 'daa-tabs'; bar.id = 'daa-tabs';
  [['curriculum', 'المنهج'], ['about', 'عن الكورس'], ['reviews', 'التقييمات'], ['faq', 'أسئلة شائعة'], ['instructor', 'المدرس'], ['learn', 'التعلم (اختبارات/واجبات/أسئلة)']].forEach(function (t, i) {
    var b = document.createElement('button');
    b.className = 'daa-tab' + (i === 0 ? ' daa-on' : '');
    b.textContent = t[1];
    b.setAttribute('data-tab', t[0]);
    b.addEventListener('click', function () {
      bar.querySelectorAll('.daa-tab').forEach(function (x) { x.classList.remove('daa-on'); });
      b.classList.add('daa-on');
      if (t[0] === 'curriculum') {
        /* المنهج الأصلي في مكانه — نظهره ونخفي اللوحات الإضافية */
        root.querySelectorAll('.daa-panel').forEach(function (p) { p.hidden = true; });
        if (sylCard) sylCard.style.display = '';
        uxSetLearn(false);
      } else if (t[0] === 'learn') {
        root.querySelectorAll('.daa-panel').forEach(function (p) { p.hidden = true; });
        if (sylCard) sylCard.style.display = 'none';
        uxSetLearn(true);
      } else {
        root.querySelectorAll('.daa-panel').forEach(function (p) { p.hidden = (p.getAttribute('data-panel') !== t[0]); });
        if (sylCard) sylCard.style.display = 'none';
        uxSetLearn(false);
      }
    });
    bar.appendChild(b);
  });
  root.appendChild(bar);
  function panel(k) {
    var p = document.createElement('div');
    p.className = 'daa-panel space-y-5';
    p.setAttribute('data-panel', k);
    p.hidden = k !== 'curriculum';
    root.appendChild(p);
    return p;
  }
  /* الحالة الافتراضية: تبويب المنهج فعال — المنهج ظاهر في مكانه */
  var pCur = null; /* لا لوحة منهج: المحتوى الأصلي يظهر في مكانه */
  if (sylCard) { learnCol.insertBefore(root, sylCard); sylCard.style.display = ''; }
  else learnCol.insertBefore(root, learnCol.firstChild);
  uxSetLearn(false);
  buildAuxPanels(root, c, zone);
}
function buildAuxPanels(root, c, zone) {
  /* عن الكورس */
  var pAbout = document.createElement('div');
  pAbout.className = 'daa-panel'; pAbout.setAttribute('data-panel', 'about'); pAbout.hidden = true;
  pAbout.innerHTML = '<div class="bg-white rounded-3xl border shadow-card p-6 space-y-4">'
    + '<h2 class="text-xl font-black">عن هذا الكورس</h2>'
    + '<p class="text-sm font-bold text-slate-600 leading-8">' + esc(c.desc || c.sub || '') + '</p>'
    + ((c.learn && c.learn.length) ? '<div><h3 class="font-black mt-4 mb-2">ماذا ستتعلم؟</h3><ul class="grid sm:grid-cols-2 gap-2 text-sm font-bold text-slate-700">' + c.learn.map(function (x) { return '<li class="flex gap-2"><span class="text-green-600">✓</span>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '')
    + ((c.reqs && c.reqs.length) ? '<div><h3 class="font-black mt-4 mb-2">المتطلبات</h3><ul class="text-sm font-bold text-slate-700 space-y-1">' + c.reqs.map(function (x) { return '<li>• ' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '')
    + (c.audience ? '<div><h3 class="font-black mt-4 mb-2">هذا الكورس لـ</h3><p class="text-sm font-bold text-slate-700">' + esc(c.audience) + '</p></div>' : '')
    + '</div>';
  root.appendChild(pAbout);
  /* التقييمات */
  var revs = [];
  try { revs = window.DAA_DB.find('reviews', function (r) { return r.courseId === c.id && r.approved; }); } catch (e) { }
  var avg = 0;
  if (revs.length) { revs.forEach(function (r) { avg += (r.stars || 5); }); avg = Math.round(avg / revs.length * 10) / 10; }
  var pRev = document.createElement('div');
  pRev.className = 'daa-panel'; pRev.setAttribute('data-panel', 'reviews'); pRev.hidden = true;
  pRev.innerHTML = '<div class="bg-white rounded-3xl border shadow-card p-6">'
    + '<h2 class="text-xl font-black mb-3">تقييمات الطلاب ' + (revs.length ? '<span class="daa-stars text-lg">' + starsRow(avg) + '</span> <span class="text-sm font-black text-slate-500">' + avg + ' (' + revs.length + ')</span>' : '') + '</h2>'
    + (revs.length ? revs.map(function (r) {
      return '<div class="border-b border-slate-100 py-3 last:border-0"><div class="flex items-center gap-2"><div class="w-9 h-9 rounded-full bg-navy-900 text-gold-400 flex items-center justify-center font-black">' + esc((r.name || 'ط').trim().charAt(0)) + '</div>'
        + '<div><div class="font-black text-sm">' + esc(r.name || 'طالب') + '</div><div class="daa-stars text-xs">' + starsRow(r.stars || 5) + '</div></div></div>'
        + (r.text ? '<p class="text-sm font-bold text-slate-600 mt-2">' + esc(r.text) + '</p>' : '') + '</div>';
    }).join('') : '<div class="text-sm font-black text-slate-400 py-4 text-center">لا تقييمات بعد — كن أول من يقيّم بعد الاشتراك!</div>')
    + '</div>';
  root.appendChild(pRev);
  /* FAQ */
  var pFaq = document.createElement('div');
  pFaq.className = 'daa-panel'; pFaq.setAttribute('data-panel', 'faq'); pFaq.hidden = true;
  pFaq.innerHTML = '<div class="space-y-2">' + [
    ['هل أحصل على شهادة عند الانتهاء؟', 'نعم — شهادة إتمام موثقة برمز QR تحمل اسمك، تصدر بعد اعتماد الدكتور من صفحة «شهاداتي».'],
    ['هل الوصول مدى الحياة؟', 'نعم — دفعة واحدة ووصول دائم لكل الدروس والملفات + التحديثات المستقبلية مجاناً.'],
    ['ماذا لو لم يناسبني الشرح؟', 'ضمان استرداد كامل خلال 14 يوماً بدون أسئلة.'],
    ['هل الفيديوهات قابلة للتحميل؟', 'حسب إعداد الدكتور لكل درس: بعض الدروس تُشغَّل محمية ضد التحميل (🔒 MSE) وبعضها يسمح بالتحميل الرسمي (⬇).'],
    ['هل توجد واجبات وتصحيح يدوي؟', 'نعم — واجبات يصححها الدكتور بنفسه مع درجة وتعليق، واختبارات تُصحَّح فوراً بالنسبة والشرح لكل سؤال.']
  ].map(function (f) {
    return '<div class="daa-faq"><button onclick="this.parentNode.classList.toggle(\'open\')">' + esc(f[0]) + ' <span>⌄</span></button><div class="daa-faq-b">' + esc(f[1]) + '</div></div>';
  }).join('') + '</div>';
  root.appendChild(pFaq);
  /* المدرس */
  var pIns = document.createElement('div');
  pIns.className = 'daa-panel'; pIns.setAttribute('data-panel', 'instructor'); pIns.hidden = true;
  pIns.innerHTML = '<div class="bg-white rounded-3xl border shadow-card p-6 flex flex-wrap gap-5 items-start">'
    + '<div class="w-20 h-20 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center text-3xl font-black text-navy-900 shrink-0">ع</div>'
    + '<div class="flex-1 min-w-[240px]"><div class="text-lg font-black">د. عبدالله محمود</div>'
    + '<div class="text-xs font-black text-slate-400 mt-1">أستاذ جامعي في الهندسة الكهربائية — +15 عاماً تدريس وتأليف مناهج</div>'
    + '<p class="text-sm font-bold text-slate-600 leading-7 mt-3">خبير تحليل الدوائر والآلات وأنظمة القوى والتحكم الآلي. خرّج أكثر من 48,000 مهندس من 132 دولة بمنهجية تُبسّط المعقد وتربط النظرية بالتطبيق العملي ومشاريع المحاكاة الحقيقية.</p></div></div>';
  root.appendChild(pIns);
  /* التعلم — لا نقل DOM: عناصر zone/quiz تبقى في مكانها ويكشفها التبويب نفسه */
  var pLearn = document.createElement('div');
  pLearn.className = 'daa-panel'; pLearn.setAttribute('data-panel', 'learn'); pLearn.hidden = true;
  pLearn.innerHTML = '<div class="bg-white rounded-3xl border shadow-card p-6 text-center text-sm font-black text-slate-400">أدوات التعلم (اختبارات/واجبات/أسئلة) تظهر أسفل هذه البطاقة عند اختيار تبويب «التعلم».</div>';
  root.appendChild(pLearn);
}
/* إعادة ضبط المنهج عند إعادة البناء — sync لا delay (منع سباق 320ms مع نقرات المستخدم) */

/* ربط التبويبات بعرض التفاصيل */
safe(function () {
  var prevRD = window.renderDetail;
  window.renderDetail = function (c) {
    try { prevRD(c); } catch (e) { }
    uxTabState.course = null; /* أعد البناء لكل كورس */
    setTimeout(function () { safe(buildDetailTabs); }, 120);
  };
});

/* ===== 3b) go(): مانع اهتزاز + موجة ذهبية عند كل انتقال حقيقي ===== */
safe(function () {
  var prevGo = window.go, lastView = null, lastAt = 0;
  function sweep() {
    if (document.getElementById('daa-sweep-el')) return;
    var s = document.createElement('div');
    s.id = 'daa-sweep-el'; s.className = 'daa-sweep'; s.setAttribute('aria-hidden', 'true');
    document.body.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 650);
  }
  window.go = function (v) {
    var now = Date.now();
    var redundant = (v === lastView && (now - lastAt) < 350 && window.CURRENT_VIEW === v
      && document.getElementById('view-' + v) && document.getElementById('view-' + v).classList.contains('active'));
    if (redundant) return; /* الصفحة معروضة أصلاً — لا إعادة أنيميشن */
    var realMove = (v !== window.CURRENT_VIEW);
    lastView = v; lastAt = now;
    if (realMove) { try { sweep(); } catch (e) { } }
    return prevGo.apply(this, arguments);
  };
});

/* ===== 3c) كشف تدريجي للأقسام عند التمرير (IntersectionObserver + fallback آمن) ===== */
safe(function () {
  if (!('IntersectionObserver' in window)) return; /* بدون دعم: تبقى العناصر ظاهرة دائماً */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      io.unobserve(el);
      el.classList.remove('daa-reveal-sys');
      el.classList.add('daa-reveal');
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  function arm() {
    /* نُخفي مسبقاً بعناصر مرئية داخل الشاشة الحالية فقط — وما دون الطية يُكشف عند الوصول */
    var view = document.querySelector('.view.active'); if (!view) return;
    view.querySelectorAll('section > .max-w-7xl, section .text-center').forEach(function (el) {
      if (el.classList.contains('daa-reveal') || el.classList.contains('daa-reveal-sys')) return;
      var r = el.getBoundingClientRect();
      if (r.top > (window.innerHeight || 800) * 0.92) { el.classList.add('daa-reveal-sys'); io.observe(el); }
    });
  }
  var prevGo2 = window.go;
  window.go = function () { var r = prevGo2.apply(this, arguments); setTimeout(arm, 480); return r; };
  setTimeout(arm, 600);
});

/* ===== 3d) دخول متدرج لبطاقات الدورات (مرة واحدة لكل رسم) ===== */
safe(function () {
  var prev = window.renderCourses;
  window.renderCourses = function (f, k) {
    var r = prev.apply(this, arguments);
    setTimeout(function () {
      var g = document.getElementById('courses-grid'); if (!g) return;
      Array.prototype.forEach.call(g.children, function (card, i) {
        if (i > 8) return;
        card.classList.add('daa-enter');
        card.style.animationDelay = (i * 45) + 'ms';
        card.addEventListener('animationend', function () { card.style.animationDelay = ''; }, { once: true });
      });
    }, 20);
    return r;
  };
});

/* ===== 4) خطوات checkout (د.6) ===== */
function buildCheckoutSteps() {
  var view = document.getElementById('view-checkout'); if (!view) return;
  if (document.getElementById('daa-steps')) return;
  var form = view.querySelector('.bg-white .rounded-3xl') || view.querySelector('.bg-white');
  if (!form) return;
  var steps = document.createElement('div');
  steps.id = 'daa-steps'; steps.className = 'daa-steps';
  steps.innerHTML = ['ملخص الطلب', 'بيانات الدفع', 'تأكيد وتفعيل'].map(function (t, i) {
    return '<div class="daa-step' + (i === 0 ? ' daa-on' : '') + '"><span class="daa-dot">' + (i + 1) + '</span>' + t + '</div>' + (i < 2 ? '<div class="daa-step-bar"></div>' : '');
  }).join('');
  form.insertBefore(steps, form.firstChild);
}
safe(function () {
  var prevRC = window.refreshCheckout;
  window.refreshCheckout = function () {
    try { prevRC(); } catch (e) { }
    setTimeout(buildCheckoutSteps, 60);
  };
});

console.log('DAA ux layer loaded');

/* ===== 9) زر تحكم الحركة (يحل مشكلة: تقليل الحركة في ويندوز يقتل كل الأنيميشن + كسر الكاش اليدوي) ===== */
safe(function () {
  var saved = null; try { saved = localStorage.getItem('daa-motion'); } catch (e) { }
  var motionOn = saved !== 'off'; /* الافتراضي: مفعّل */
  function apply() {
    var h = document.documentElement;
    h.classList.toggle('daa-motion-on', motionOn);
    h.classList.toggle('daa-motion-off', !motionOn);
    try { localStorage.setItem('daa-motion', motionOn ? 'on' : 'off'); } catch (e) { }
    var b = document.getElementById('daa-motion-btn');
    if (b) {
      b.title = motionOn ? 'الحركة مفعّلة — اضغط للإيقاف' : 'الحركة متوقفة — اضغط للتشغيل';
      b.innerHTML = motionOn ? '✨' : '⏸';
      b.setAttribute('aria-label', b.title);
      b.style.filter = motionOn ? '' : 'grayscale(1) opacity(.6)';
    }
  }
  function mount() {
    if (document.getElementById('daa-motion-btn')) return;
    var b = document.createElement('button');
    b.id = 'daa-motion-btn';
    b.style.cssText = 'position:fixed;bottom:18px;left:18px;z-index:90;width:44px;height:44px;border-radius:50%;'
      + 'border:none;cursor:pointer;background:linear-gradient(135deg,#F5C044,#EAB308);color:#0B1B33;'
      + 'font-size:20px;font-weight:900;box-shadow:0 6px 20px rgba(11,27,51,.25);transition:transform .15s ease;';
    b.addEventListener('mouseenter', function () { b.style.transform = 'scale(1.1)'; });
    b.addEventListener('mouseleave', function () { b.style.transform = ''; });
    b.addEventListener('click', function () { motionOn = !motionOn; apply(); toastU(motionOn ? '✨ تم تفعيل الحركة الكاملة' : 'تم إيقاف الحركة'); });
    document.body.appendChild(b);
    apply();
  }
  if (document.body) mount(); else setTimeout(mount, 400);
  /* كشف تشخيصي للمتصفح: اطبع سبب عدم الحركة في الكونسول */
  try {
    var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    console.log('DAA motion: system-reduced=' + rm + ' | site-motion=' + (motionOn ? 'ON' : 'OFF')
      + ' | ux-css=' + (!!document.getElementById('daa-ux-css')));
  } catch (e) { }
});
})();




