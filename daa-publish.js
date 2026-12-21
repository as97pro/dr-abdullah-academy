/* ============================================================
   daa-publish.js — دورة نشر موحّدة وآمنة للـ interactive prototype
   يربط المسودات بالمتجر، ويُبقي النشر قابلاً للمراجعة والتتبّع.
   ============================================================ */
(function () {
  'use strict';

  var baseRenderCourses = null;
  var baseOpenCourse = null;

  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  function tell(message) { safe(function () { window.toast(message); }); }
  function norm(value) { return String(value || '').trim().toLowerCase(); }
  function courses() {
    return safe(function () {
      return typeof window.allCoursesAdmin === 'function' ? window.allCoursesAdmin() : (window.COURSES || []);
    }) || [];
  }
  function courseById(id) {
    var list = courses();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function lessonCount(course) {
    var count = 0;
    safe(function () {
      if (window.DAA_DB) {
        var rows = window.DAA_DB.all('lessons') || [];
        count = rows.filter(function (row) {
          return row.courseId === course.id && row.status !== 'draft';
        }).length;
      }
      if (!count) (course.syllabus || []).forEach(function (section) {
        count += (section.lessons || []).length;
      });
    });
    return count;
  }
  function writeCourse(id, patch) {
    if (typeof window.setCourseField === 'function') return window.setCourseField(id, patch);
    return null;
  }
  function refreshInterfaces() {
    safe(function () { window.mergeStoredCourses(); });
    safe(function () { window.renderCourses((window.state && state.courseFilter) || 'all', true); });
    safe(function () { window.paintCards(); });
    safe(function () { window.renderScreen(); });
  }

  function isAdmin() { return !!(window.state && state.isAdmin); }
  function courseCardHost(card) {
    return card.querySelector('.h-44') || card.querySelector('[style*="background"]') || card;
  }
  function remove(card, selector) {
    Array.prototype.forEach.call(card.querySelectorAll(selector), function (node) { node.remove(); });
  }
  function addDraftControls(card, course) {
    remove(card, '.daa-draft-badge, .daa-pub-mini');
    if (course.status !== 'draft' || !isAdmin()) return;
    var host = courseCardHost(card);
    var badge = document.createElement('span');
    badge.className = 'daa-draft-badge';
    badge.textContent = 'مسودة — معاينة المدير';
    host.appendChild(badge);
    var controls = card.querySelector('.grid.grid-cols-2') || card.querySelector('.p-5') || card;
    /* رابط وليس button: طبقات البطاقة القديمة تعامل أي زر إضافي كزر اشتراك. */
    var button = document.createElement('a');
    button.href = '#publish-' + course.id;
    button.className = 'daa-pub-mini';
    button.textContent = 'نشر الآن';
    button.setAttribute('role', 'button');
    button.setAttribute('aria-label', 'نشر ' + (course.title || 'الكورس'));
    button.onclick = function (event) {
      event.preventDefault(); event.stopPropagation();
      window.daaPublishCourse(course.id, true);
    };
    controls.appendChild(button);
  }
  function displayPrice(value) {
    var n = Number(value || 0);
    return n ? n.toLocaleString('ar-EG') + ' ج.م' : 'مجاناً';
  }
  function createDraftCard(course) {
    var card = document.createElement('article');
    card.className = 'bg-white rounded-3xl border shadow-card overflow-hidden card-hover flex flex-col';
    card.setAttribute('data-course-id', course.id);
    card.setAttribute('data-course-status', 'draft');
    card.innerHTML = '<div class="h-44 relative flex items-center justify-center" style="background:' + escAttr(course.grad || 'linear-gradient(135deg,#0B1B33,#0891B2)') + '">'
      + '<div class="absolute inset-0 grid-pattern"></div><div class="text-7xl relative">' + text(course.icon || '📘') + '</div></div>'
      + '<div class="p-5 flex flex-col flex-1"><h3 class="font-black leading-7">' + text(course.title || 'دورة مسودة') + '</h3>'
      + '<p class="text-xs text-slate-500 font-semibold leading-6 mt-1">' + text(course.desc || 'أضف وصف الدورة قبل النشر.') + '</p>'
      + '<div class="text-[11px] font-bold text-slate-400 mt-2">' + text(course.meta || 'مسودة جديدة') + '</div>'
      + '<div class="flex items-center gap-2 mt-3"><span class="text-2xl font-black text-navy-900">' + displayPrice(course.price) + '</span></div>'
      + '<div class="grid grid-cols-2 gap-2 mt-4"><button onclick="openCourse(\'' + escJs(course.id) + '\')" class="btn-gold font-black text-navy-900 py-3 rounded-2xl">معاينة المسودة</button>'
      + '<button onclick="admGo(\'editor\',{courseId:\'' + escJs(course.id) + '\',tab:\'basics\'})" class="font-black py-3 rounded-2xl border-2 border-navy-900 text-navy-900">تعديل</button></div></div>';
    return card;
  }
  function text(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }
  function escAttr(value) { return text(value).replace(/`/g, '&#96;'); }
  function escJs(value) { return String(value == null ? '' : value).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); }
  function ensureAdminDraftCards(grid) {
    if (!isAdmin()) return;
    courses().forEach(function (course) {
      if (course.status !== 'draft' || course.archived || grid.querySelector('[data-course-id="' + cssId(course.id) + '"]')) return;
      grid.appendChild(createDraftCard(course));
    });
  }
  function cssId(value) { return String(value).replace(/"/g, '\\"'); }
  function applyCatalogState() {
    safe(function () {
      var grid = document.getElementById('courses-grid'); if (!grid) return;
      ensureAdminDraftCards(grid);
      Array.prototype.forEach.call(grid.children, function (card) {
        var course = courseById(card.getAttribute('data-course-id'));
        if (!course) return;
        var restricted = course.archived || course.status === 'draft';
        card.style.display = restricted && !isAdmin() ? 'none' : '';
        card.setAttribute('data-course-status', course.status || 'published');
        addDraftControls(card, course);
      });
    });
  }
  function draftBanner(courseId) {
    safe(function () {
      var prior = document.getElementById('daa-draft-banner'); if (prior) prior.remove();
      var course = courseById(courseId);
      if (!course || course.status !== 'draft' || !isAdmin()) return;
      var detail = document.getElementById('view-detail'); if (!detail) return;
      var target = detail.querySelector('.max-w-7xl') || detail.firstElementChild || detail;
      var banner = document.createElement('div');
      banner.id = 'daa-draft-banner'; banner.className = 'daa-draft-banner';
      banner.innerHTML = '<span>✏️ <b>وضع المعاينة</b> — هذه الدورة مسودة ولا تظهر للطلاب.</span>'
        + '<button type="button" class="daa-draft-publish" onclick="daaPublishCourse(\'' + String(course.id).replace(/'/g, '&#39;') + '\',true)">نشر الدورة</button>';
      target.insertBefore(banner, target.firstChild);
    });
  }
  function installCatalogLifecycle() {
    if (baseRenderCourses || typeof window.renderCourses !== 'function') return;
    baseRenderCourses = window.renderCourses;
    window.renderCourses = function () {
      var result = baseRenderCourses.apply(this, arguments);
      applyCatalogState();
      return result;
    };
    if (typeof window.openCourse === 'function') {
      baseOpenCourse = window.openCourse;
      window.openCourse = function (courseId) {
        var course = courseById(courseId);
        if (course && (course.status === 'draft' || course.archived) && !isAdmin()) {
          tell('هذه الدورة غير متاحة للطلاب في الوقت الحالي.');
          return false;
        }
        var result = baseOpenCourse.apply(this, arguments);
        draftBanner(courseId);
        return result;
      };
    }
    safe(function () {
      var grid = document.getElementById('courses-grid');
      if (grid && window.MutationObserver) new MutationObserver(applyCatalogState).observe(grid, { childList: true });
    });
    applyCatalogState();
  }

  window.DAA_publishPreflight = function (courseId) {
    var c = courseById(courseId);
    if (!c) return { ok: false, issues: ['الكورس غير موجود.'] };
    var issues = [];
    if (String(c.title || '').trim().length < 3) issues.push('أضف عنواناً واضحاً للكورس.');
    if (String(c.desc || '').trim().length < 20) issues.push('أضف وصفاً يشرح القيمة التعليمية للكورس.');
    if (!Number(c.price) && c.free !== true) issues.push('حدّد سعراً أو فعّل الكورس المجاني.');
    if (!lessonCount(c)) issues.push('أضف درساً واحداً على الأقل قبل النشر.');
    return { ok: issues.length === 0, issues: issues, lessons: lessonCount(c), course: c };
  };

  window.daaPublishCourse = function (courseId, publish) {
    if (!window.state || !state.isAdmin) {
      tell('هذه العملية متاحة للدكتور فقط.');
      return false;
    }
    var c = courseById(courseId);
    if (!c) { tell('تعذّر العثور على الكورس.'); return false; }

    if (publish === false) {
      writeCourse(courseId, { status: 'draft' });
      refreshInterfaces();
      tell('✏️ عاد الكورس إلى المسودات ولم يعد مرئياً للطلاب.');
      return true;
    }

    var check = window.DAA_publishPreflight(courseId);
    if (!check.ok) {
      var details = check.issues.join('\n• ');
      if (!window.confirm('هناك عناصر يُفضّل إكمالها قبل النشر:\n• ' + details + '\n\nهل تريد النشر مع هذه الملاحظات؟')) return false;
    }
    writeCourse(courseId, { status: 'published', archived: false, publishedAt: Date.now() });
    safe(function () {
      window.DAA_DB.insert('audit', {
        id: 'pub' + Date.now(), action: 'publish', table: 'courses', ref: courseId,
        by: norm(state.user && state.user.email), at: Date.now()
      });
    });
    refreshInterfaces();
    tell('🌍 تم نشر الكورس وهو الآن ظاهر للطلاب في الكتالوج.');
    return true;
  };
  function injectStyles() {
    if (document.getElementById('daa-publish-css')) return;
    var style = document.createElement('style');
    style.id = 'daa-publish-css';
    style.textContent = '.daa-draft-badge{position:absolute;top:10px;left:10px;z-index:8;background:#f59e0b;color:#451a03;padding:5px 9px;border-radius:999px;font-size:10px;font-weight:900;box-shadow:0 4px 14px rgba(146,64,14,.22)}'
      + '.daa-pub-mini{grid-column:1/-1!important;border:1px dashed #f59e0b!important;background:#fffbeb!important;color:#92400e!important;border-radius:12px!important;padding:8px 10px!important;font-size:11px!important;font-weight:900!important;margin-top:2px!important;transition:.18s!important}'
      + '.daa-pub-mini:hover{background:#f59e0b!important;color:#0b1b33!important;border-style:solid!important}'
      + '.daa-draft-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:16px 0;padding:12px 15px;border:1px solid #fcd34d;border-radius:15px;background:#fffbeb;color:#78350f;font-size:12px;font-weight:800}'
      + '.daa-draft-publish{background:#0b1b33;color:#fff;border-radius:10px;padding:8px 12px;font-size:11px;font-weight:900}.daa-draft-publish:hover{background:#0891b2}';
    document.head.appendChild(style);
  }
  injectStyles();
  installCatalogLifecycle();
}());
