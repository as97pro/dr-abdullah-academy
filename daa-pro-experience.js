/* ============================================================
   daa-pro-experience.js — طبقة تجربة المنتج الموحدة
   لوحة طالب مستقلة + مركز عمليات للدكتور + وصول وواجهة متجاوبة.
   لا تستبدل محرك البيانات الحالي: تعتمد DAA_DB وواجهات المنصة العامة.
   ============================================================ */
(function () {
  'use strict';

  var APP = 'daa-pro-v1';
  var originalGo = null;
  var originalAuthRefresh = null;
  var originalAdminRender = null;

  function safe(fn, fallback) { try { return fn(); } catch (e) { return fallback; } }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }
  function number(value) { return Number(value || 0).toLocaleString('ar-EG'); }
  function database(table) { return safe(function () { return window.DAA_DB.all(table) || []; }, []); }
  function email() { return safe(function () { return String(state.user && state.user.email || '').trim().toLowerCase(); }, ''); }
  function currentUser() { return safe(function () { return state.user; }, null); }
  function courses() {
    return safe(function () {
      return typeof window.allCoursesAdmin === 'function' ? window.allCoursesAdmin() : (window.COURSES || []);
    }, []);
  }
  function courseById(id) {
    var list = courses();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function progressFor(courseId, userEmail) {
    var all = database('progress');
    for (var i = 0; i < all.length; i++) {
      var row = all[i];
      if ((row.courseId || row.course_id) === courseId && String(row.email || '').toLowerCase() === userEmail) return Math.max(0, Math.min(100, Number(row.pct || 0)));
    }
    return 0;
  }
  function isAdmin() { return safe(function () { return !!state.isAdmin; }, false); }
  function toast(message) { safe(function () { window.toast(message); }); }

  function injectStyles() {
    if (document.getElementById(APP + '-css')) return;
    var style = document.createElement('style');
    style.id = APP + '-css';
    style.textContent = [
      ':root{--pro-ink:#0b1b33;--pro-surface:#f6f8fc;--pro-line:#e5ebf4;--pro-muted:#64748b;--pro-gold:#f5c044;--pro-cyan:#06b6d4;--pro-success:#059669;--pro-danger:#dc2626;}',
      'body{background:var(--pro-surface);text-rendering:optimizeLegibility;} ::selection{background:rgba(6,182,212,.22);color:var(--pro-ink);} button,input,textarea,select{font:inherit;} button{touch-action:manipulation;} button:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid rgba(6,182,212,.7)!important;outline-offset:3px!important;}',
      '.daa-skip{position:fixed;top:8px;right:12px;z-index:200;transform:translateY(-160%);background:var(--pro-gold);color:var(--pro-ink);padding:10px 16px;border-radius:12px;font-weight:900;font-size:13px;transition:transform .2s;} .daa-skip:focus{transform:translateY(0);}',
      '.daa-pro-card{background:#fff;border:1px solid var(--pro-line);box-shadow:0 16px 44px -32px rgba(11,27,51,.46);border-radius:22px;}',
      '#view-mycourses{background:linear-gradient(180deg,#edf4fa 0,#f6f8fc 290px);min-height:72vh;padding:28px 0 56px;} .daa-student-wrap{max-width:1280px;margin:0 auto;padding:0 16px;}',
      '.daa-student-hero{display:grid;grid-template-columns:1.7fr .9fr;gap:20px;border-radius:28px;overflow:hidden;padding:26px 28px;color:#fff;background:radial-gradient(540px 260px at 8% 0,rgba(6,182,212,.27),transparent 70%),linear-gradient(135deg,#0b1b33,#17375f);box-shadow:0 22px 56px -28px rgba(11,27,51,.7);}',
      '.daa-eyebrow{display:inline-flex;align-items:center;gap:7px;font-size:11px;font-weight:900;letter-spacing:.08em;color:#a5f3fc;text-transform:uppercase;} .daa-eyebrow i{width:7px;height:7px;background:#34d399;border-radius:50%;box-shadow:0 0 0 4px rgba(52,211,153,.14);}',
      '.daa-student-hero h1{font-size:clamp(25px,4vw,38px);font-weight:900;line-height:1.35;margin:10px 0 6px;} .daa-student-hero p{font-size:14px;color:#cbd5e1;font-weight:700;max-width:670px;line-height:1.9;}',
      '.daa-hero-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;} .daa-hero-actions button{border-radius:13px;padding:11px 16px;font-size:13px;font-weight:900;transition:transform .18s,box-shadow .18s;} .daa-hero-actions button:hover{transform:translateY(-2px);box-shadow:0 10px 18px rgba(0,0,0,.18);}',
      '.daa-learning-score{align-self:stretch;display:flex;flex-direction:column;justify-content:center;padding:18px 20px;border-radius:20px;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.14);} .daa-learning-score b{font-size:36px;font-weight:900;color:var(--pro-gold);line-height:1;} .daa-learning-score span{font-size:12px;font-weight:800;color:#cbd5e1;margin-top:6px;}.daa-learning-score .daa-mini-line{height:7px;border-radius:99px;overflow:hidden;background:rgba(255,255,255,.16);margin-top:15px;}.daa-learning-score .daa-mini-line i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#f5c044,#fde68a);}',
      '.daa-student-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:18px 0;} .daa-student-kpi{padding:16px 17px;min-height:108px;position:relative;overflow:hidden;}.daa-student-kpi:after{content:"";position:absolute;left:-18px;bottom:-20px;width:72px;height:72px;border-radius:50%;background:var(--tint,#eff6ff);}.daa-student-kpi small{display:block;color:var(--pro-muted);font-size:11px;font-weight:900;position:relative;z-index:1;}.daa-student-kpi b{display:block;color:var(--pro-ink);font-size:27px;line-height:1.2;margin-top:7px;position:relative;z-index:1;}.daa-student-kpi span{font-size:11px;font-weight:800;color:#64748b;position:relative;z-index:1;}',
      '.daa-learning-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(280px,.75fr);gap:18px;align-items:start;}.daa-section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;}.daa-section-head h2{font-size:18px;font-weight:900;color:var(--pro-ink);}.daa-section-head span{font-size:11px;font-weight:800;color:var(--pro-muted);}',
      '.daa-course-row{padding:16px;display:grid;grid-template-columns:50px minmax(0,1fr) 150px auto;gap:14px;align-items:center;border-bottom:1px solid var(--pro-line);}.daa-course-row:last-child{border-bottom:0;}.daa-course-icon{width:48px;height:48px;display:grid;place-items:center;border-radius:15px;font-size:22px;background:linear-gradient(135deg,#dbeafe,#e0f2fe);}.daa-course-title{font-size:14px;font-weight:900;color:var(--pro-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.daa-course-meta{font-size:11px;font-weight:800;color:var(--pro-muted);margin-top:4px;}.daa-progress-label{display:flex;justify-content:space-between;gap:8px;color:#475569;font-size:11px;font-weight:900;margin-bottom:6px;}.daa-progress-track{height:8px;border-radius:20px;background:#e8eef6;overflow:hidden;}.daa-progress-track i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--pro-cyan),#2563eb);}.daa-continue-btn{border:1px solid #d9e2ee;background:#fff;color:var(--pro-ink);border-radius:12px;padding:9px 12px;white-space:nowrap;font-size:12px;font-weight:900;transition:.18s;}.daa-continue-btn:hover{background:var(--pro-ink);color:#fff;border-color:var(--pro-ink);}',
      '.daa-side-panel{padding:18px;}.daa-priority{display:flex;align-items:flex-start;gap:10px;padding:12px 0;border-bottom:1px solid var(--pro-line);}.daa-priority:last-child{border-bottom:0;}.daa-priority i{width:31px;height:31px;display:grid;place-items:center;border-radius:11px;background:#ecfeff;color:#0e7490;font-style:normal;}.daa-priority b{font-size:12px;font-weight:900;color:var(--pro-ink);display:block;}.daa-priority span{display:block;font-size:11px;color:var(--pro-muted);font-weight:700;margin-top:2px;line-height:1.6;}.daa-empty-state{text-align:center;padding:42px 18px;}.daa-empty-state .daa-empty-icon{font-size:38px;display:inline-grid;place-items:center;width:72px;height:72px;border-radius:24px;background:#fef3c7;margin-bottom:10px;}.daa-empty-state h2{font-size:18px;font-weight:900;color:var(--pro-ink);}.daa-empty-state p{margin:8px auto 16px;max-width:430px;color:var(--pro-muted);font-size:13px;font-weight:700;line-height:1.8;}',
      '#view-admin{background:linear-gradient(180deg,#eef5fb 0,#f6f8fc 340px);padding:20px 0 46px;}.daa-admin-shell{max-width:1280px;margin:0 auto;padding:0 16px;gap:16px!important;}.daa-admin-shell>aside{box-shadow:0 20px 50px -30px rgba(11,27,51,.72);position:sticky;top:92px;align-self:flex-start;}.daa-admin-shell #adm-content{box-shadow:0 20px 54px -38px rgba(11,27,51,.35);border:1px solid var(--pro-line);}.daa-admin-shell aside nav button{min-width:145px;}.daa-admin-shell aside nav button[aria-current="page"]{box-shadow:0 10px 22px rgba(245,192,68,.15);}',
      '.daa-admin-brief{display:grid;grid-template-columns:minmax(0,1fr) 265px;gap:16px;padding:20px 22px;border-radius:22px;background:radial-gradient(380px 180px at 92% 8%,rgba(6,182,212,.18),transparent 75%),linear-gradient(135deg,#0b1b33,#17375f);color:#fff;margin-bottom:18px;}.daa-admin-brief h2{font-size:22px;line-height:1.4;font-weight:900;margin:7px 0 2px;}.daa-admin-brief p{font-size:12px;line-height:1.8;color:#cbd5e1;font-weight:700;}.daa-admin-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;}.daa-admin-actions button{border:1px solid rgba(255,255,255,.17);border-radius:11px;background:rgba(255,255,255,.08);color:#fff;padding:8px 11px;font-size:11px;font-weight:900;transition:.18s;}.daa-admin-actions button:hover{background:var(--pro-gold);color:var(--pro-ink);border-color:var(--pro-gold);}.daa-health{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.13);border-radius:16px;padding:15px;align-self:center;}.daa-health small{display:block;font-size:10px;font-weight:900;color:#a5f3fc;}.daa-health b{display:block;font-size:15px;font-weight:900;margin:7px 0;}.daa-health-row{display:flex;justify-content:space-between;border-top:1px solid rgba(255,255,255,.11);padding-top:8px;color:#cbd5e1;font-size:11px;font-weight:800;}.daa-health-row strong{color:#fff;}',
      '.daa-admin-priorities{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:15px;}.daa-admin-priority{padding:13px 14px;border-radius:16px;border:1px solid var(--pro-line);background:#fff;display:flex;align-items:center;gap:10px;text-align:right;transition:transform .18s,box-shadow .18s;}.daa-admin-priority:hover{transform:translateY(-2px);box-shadow:0 14px 28px -24px rgba(11,27,51,.5);}.daa-admin-priority i{width:32px;height:32px;display:grid;place-items:center;border-radius:11px;font-style:normal;background:#eff6ff;}.daa-admin-priority b{font-size:12px;font-weight:900;display:block;color:var(--pro-ink);}.daa-admin-priority span{font-size:10px;font-weight:800;color:var(--pro-muted);}',
      '#courses-grid>div{border-color:#e7edf5!important;box-shadow:0 18px 42px -32px rgba(11,27,51,.55);}.card-hover{transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease!important;}.card-hover:hover{transform:translateY(-5px);border-color:rgba(6,182,212,.36)!important;box-shadow:0 24px 46px -30px rgba(11,27,51,.55)!important;}.tab-btn{transition:background .18s,color .18s,transform .18s!important;}.tab-btn:hover{transform:translateY(-1px);}',
      '.daa-account-link{background:#e0f2fe;color:#075985;border:1px solid #bae6fd;border-radius:999px;padding:8px 12px;font-size:11px;font-weight:900;white-space:nowrap;}.daa-account-link:hover{background:#0b1b33;color:#fff;border-color:#0b1b33;} .daa-mobile-account{color:#075985!important;}',
      '@media(max-width:900px){.daa-student-hero{grid-template-columns:1fr;padding:22px;}.daa-learning-score{min-height:125px;}.daa-student-kpis{grid-template-columns:repeat(2,1fr);}.daa-learning-grid{grid-template-columns:1fr;}.daa-course-row{grid-template-columns:45px minmax(0,1fr);}.daa-course-row .daa-progress-wrap{grid-column:1/-1;}.daa-course-row .daa-continue-btn{grid-column:2;justify-self:start;}.daa-admin-shell>aside{position:static;}.daa-admin-brief{grid-template-columns:1fr;}.daa-admin-priorities{grid-template-columns:1fr;}.daa-admin-shell{padding:0 10px;}.daa-admin-shell #adm-content{padding:16px!important;}.daa-admin-shell aside nav{padding-bottom:3px;scrollbar-width:thin;}}',
      '@media(max-width:480px){#view-mycourses{padding-top:16px;}.daa-student-wrap{padding:0 11px;}.daa-student-hero{border-radius:21px;padding:19px;}.daa-student-hero h1{font-size:24px;}.daa-student-kpi{min-height:98px;padding:13px;}.daa-student-kpi b{font-size:23px;}.daa-course-row{padding:13px;gap:10px;}.daa-course-title{white-space:normal;}.daa-admin-brief{padding:17px;}.daa-admin-brief h2{font-size:19px;}}',
      '@media(prefers-reduced-motion:reduce){*,*:before,*:after{scroll-behavior:auto!important;transition-duration:.01ms!important;animation-duration:.01ms!important;}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function installSkipLink() {
    if (document.getElementById('daa-skip')) return;
    var link = document.createElement('a');
    link.id = 'daa-skip'; link.className = 'daa-skip'; link.href = '#view-home'; link.textContent = 'انتقل إلى المحتوى';
    document.body.insertBefore(link, document.body.firstChild);
    var home = document.getElementById('view-home');
    if (home) home.setAttribute('tabindex', '-1');
  }

  function installStudentView() {
    if (document.getElementById('view-mycourses')) return;
    var view = document.createElement('main');
    view.id = 'view-mycourses';
    view.className = 'view';
    view.setAttribute('aria-label', 'لوحة الطالب');
    var footer = document.querySelector('footer');
    if (footer && footer.parentNode) footer.parentNode.insertBefore(view, footer);
    else document.body.appendChild(view);
  }

  function userEnrollments() {
    var target = email();
    return database('enroll').filter(function (row) { return String(row.email || '').toLowerCase() === target; });
  }
  function userCertificates() {
    var target = email();
    return database('certs').filter(function (row) { return String(row.email || '').toLowerCase() === target; });
  }
  function actionItem(icon, title, text, click) {
    return '<button type="button" class="daa-priority w-full text-right" onclick="' + click + '"><i>' + icon + '</i><span><b>' + esc(title) + '</b><span>' + esc(text) + '</span></span></button>';
  }
  function courseRow(course, progress) {
    var destination = "openCourse('" + String(course.id).replace(/'/g, '\\&#39;') + "')";
    return '<article class="daa-course-row">'
      + '<div class="daa-course-icon">' + esc(course.icon || '⚡') + '</div>'
      + '<div><div class="daa-course-title">' + esc(course.title || 'دورة بدون عنوان') + '</div><div class="daa-course-meta">' + esc(course.meta || 'برنامج تدريبي') + ' • وصول مدى الحياة</div></div>'
      + '<div class="daa-progress-wrap"><div class="daa-progress-label"><span>التقدم</span><strong>' + progress + '%</strong></div><div class="daa-progress-track"><i style="width:' + progress + '%"></i></div></div>'
      + '<button type="button" class="daa-continue-btn" onclick="' + destination + '">' + (progress ? 'استئناف التعلّم' : 'ابدأ الآن') + ' <span aria-hidden="true">←</span></button>'
      + '</article>';
  }
  window.renderStudentDashboard = function () {
    installStudentView();
    var host = document.getElementById('view-mycourses'); if (!host) return;
    var user = currentUser();
    if (!user) {
      host.innerHTML = '<div class="daa-student-wrap"><section class="daa-pro-card daa-empty-state"><div class="daa-empty-icon">🎓</div><h2>مساحتك التعليمية تبدأ بحسابك</h2><p>تابع الدورات والتقدم والاختبارات والشهادات من مكان واحد، ثم استأنف التعلم بلمسة واحدة.</p><button class="btn-gold text-navy-900 font-black px-6 py-3 rounded-2xl" onclick="openAuth()">دخول / إنشاء حساب</button></section></div>';
      return;
    }
    var enrollments = userEnrollments();
    var entries = [];
    enrollments.forEach(function (enrollment) {
      var id = enrollment.courseId || enrollment.course_id;
      var c = courseById(id);
      if (c && !entries.some(function (entry) { return entry.course.id === c.id; })) entries.push({ course: c, progress: progressFor(c.id, email()) });
    });
    entries.sort(function (a, b) { return b.progress - a.progress; });
    var average = entries.length ? Math.round(entries.reduce(function (sum, entry) { return sum + entry.progress; }, 0) / entries.length) : 0;
    var completed = entries.filter(function (entry) { return entry.progress >= 100; }).length;
    var certs = userCertificates().length;
    var attempts = database('attempts').filter(function (row) { return String(row.email || '').toLowerCase() === email(); });
    var name = String(user.name || 'مهندس').split(' ')[0];
    var continueEntry = entries.filter(function (entry) { return entry.progress < 100; })[0] || entries[0];
    var quick = continueEntry ? "openCourse('" + String(continueEntry.course.id).replace(/'/g, '\\&#39;') + "')" : "go('courses')";
    var rows = entries.length ? entries.map(function (entry) { return courseRow(entry.course, entry.progress); }).join('') : '';
    host.innerHTML = '<div class="daa-student-wrap">'
      + '<section class="daa-student-hero">'
      + '<div><span class="daa-eyebrow"><i></i> مساحة التعلّم الشخصية</span><h1>أهلاً ' + esc(name) + '، لنكمل ما بدأناه.</h1><p>كل ما تحتاجه للوصول إلى هدفك الهندسي منظّم هنا: مسارك، التقدم، الاختبارات والشهادات.</p>'
      + '<div class="daa-hero-actions"><button class="btn-gold text-navy-900" onclick="' + quick + '">' + (continueEntry ? 'استئناف آخر درس' : 'استكشف الدورات') + ' <span aria-hidden="true">←</span></button><button class="bg-white/10 text-white" onclick="go(\'exams\')">الاختبارات والنتائج</button><button class="bg-white/10 text-white" onclick="go(\'my-certs\')">شهاداتي</button></div></div>'
      + '<aside class="daa-learning-score"><small>متوسط تقدمك في المسار</small><b>' + average + '%</b><span>' + (entries.length ? 'استمر في التعلّم للوصول إلى شهادتك.' : 'ابدأ أول دورة لتظهر إحصاءاتك هنا.') + '</span><div class="daa-mini-line"><i style="width:' + average + '%"></i></div></aside></section>'
      + '<section class="daa-student-kpis"><div class="daa-pro-card daa-student-kpi" style="--tint:#e0f2fe"><small>الدورات المسجّل بها</small><b>' + number(entries.length) + '</b><span>كلها متاحة لك الآن</span></div><div class="daa-pro-card daa-student-kpi" style="--tint:#dcfce7"><small>الدورات المكتملة</small><b>' + number(completed) + '</b><span>خطوة أقرب لهدفك</span></div><div class="daa-pro-card daa-student-kpi" style="--tint:#fef3c7"><small>الشهادات المعتمدة</small><b>' + number(certs) + '</b><span>قابلة للطباعة والتحقق</span></div><div class="daa-pro-card daa-student-kpi" style="--tint:#ede9fe"><small>محاولات الاختبارات</small><b>' + number(attempts.length) + '</b><span>سجّل تقدمك المعرفي</span></div></section>'
      + '<section class="daa-learning-grid"><div class="daa-pro-card"><div class="p-5"><div class="daa-section-head"><div><h2>مساراتي التعليمية</h2><span>اختر دورة للمتابعة من آخر نقطة وصلت إليها.</span></div><button class="text-xs font-black text-electric-600 hover:underline" onclick="go(\'courses\')">استكشف المزيد</button></div></div>'
      + (rows || '<div class="daa-empty-state"><div class="daa-empty-icon">⚡</div><h2>لم تبدأ أي مسار بعد</h2><p>اختر دورة مناسبة لمستواك، وستظهر هنا مع تقدمك واختباراتك تلقائياً.</p><button class="btn-gold text-navy-900 font-black px-6 py-3 rounded-2xl" onclick="go(\'courses\')">تصفح الدورات</button></div>')
      + '</div><aside class="daa-pro-card daa-side-panel"><div class="daa-section-head"><h2>مركز الإنجاز</h2><span>خطواتك القادمة</span></div>'
      + actionItem('📝', 'اختبر نفسك', attempts.length ? 'راجع محاولاتك وواصل التدريب.' : 'ابدأ اختباراً قصيراً لقياس فهمك.', "go('exams')")
      + actionItem('🎓', 'الشهادات', certs ? 'شهاداتك جاهزة للعرض والطباعة.' : 'اطلبها بعد إكمال متطلبات الدورة.', "go('my-certs')")
      + actionItem('💬', 'الدعم الأكاديمي', 'اسأل داخل صفحة الدورة وتابع رد الدكتور.', continueEntry ? quick : "go('contact')")
      + '</aside></section></div>';
  };

  function showStudentView() {
    if (!currentUser()) { toast('سجّل الدخول أولاً لفتح لوحة التعلّم.'); safe(function () { window.openAuth(); }); return; }
    installStudentView(); window.renderStudentDashboard();
    document.querySelectorAll('.view').forEach(function (view) { view.classList.remove('active'); view.style.display = 'none'; });
    var target = document.getElementById('view-mycourses');
    if (target) { target.classList.add('active'); target.style.display = 'block'; }
    safe(function () { window.CURRENT_VIEW = 'mycourses'; history.replaceState(null, '', '#mycourses'); window.scrollTo(0, 0); });
  }

  function addAccountEntry() {
    var user = currentUser();
    var area = document.getElementById('auth-area');
    if (!area) return;
    var existing = area.querySelector('.daa-account-link');
    if (!user) { if (existing) existing.remove(); return; }
    if (!existing) {
      var button = document.createElement('button');
      button.type = 'button'; button.className = 'daa-account-link'; button.textContent = 'لوحتي'; button.setAttribute('onclick', "go('mycourses')");
      var before = area.querySelector('.btn-danger');
      area.insertBefore(button, before || null);
    }
    var mobile = document.getElementById('mobile-menu');
    if (mobile && !mobile.querySelector('.daa-mobile-account')) {
      var mobileButton = document.createElement('button');
      mobileButton.type = 'button'; mobileButton.className = 'daa-mobile-account text-right py-2 border-b font-black'; mobileButton.textContent = '◈ لوحتي التعليمية'; mobileButton.setAttribute('onclick', "go('mycourses')");
      var anchor = mobile.querySelector('[onclick*="mycourses"]');
      if (anchor) anchor.replaceWith(mobileButton); else mobile.insertBefore(mobileButton, mobile.firstChild);
    }
  }

  function adminStats() {
    var enrollments = database('enroll');
    var submitted = database('submissions').filter(function (row) { return row.status === 'pending'; }).length;
    var questions = database('qa').filter(function (row) { return !row.answer && !row.hidden; }).length;
    var certificates = database('reqs').filter(function (row) { return row.status === 'pending'; }).length;
    return { submitted: submitted, questions: questions, certificates: certificates, enrollments: enrollments.length };
  }
  function adminPriority(icon, title, count, action, caption) {
    return '<button type="button" class="daa-admin-priority text-right" onclick="' + action + '"><i>' + icon + '</i><span><b>' + esc(title) + '</b><span>' + number(count) + ' ' + esc(caption) + '</span></span></button>';
  }
  function decorateAdmin() {
    var view = document.getElementById('view-admin');
    if (!view || !isAdmin()) return;
    var shell = view.firstElementChild;
    if (shell) shell.classList.add('daa-admin-shell');
    var aside = view.querySelector('aside');
    if (aside) {
      aside.setAttribute('aria-label', 'تنقل لوحة الإدارة');
      Array.prototype.forEach.call(aside.querySelectorAll('nav button'), function (button) {
        button.setAttribute('aria-current', button.className.indexOf('bg-gold-400') > -1 ? 'page' : 'false');
      });
    }
    var box = document.getElementById('adm-content');
    if (!box || !window.ADM || ADM.screen !== 'dashboard') return;
    var old = box.querySelector('.daa-admin-brief'); if (old) old.remove();
    var existing = box.querySelector('.daa-admin-priorities'); if (existing) existing.remove();
    var stats = adminStats();
    var work = stats.submitted + stats.questions + stats.certificates;
    var brief = document.createElement('section');
    brief.className = 'daa-admin-brief';
    brief.innerHTML = '<div><span class="daa-eyebrow"><i></i> Academy OS • مركز العمليات</span><h2>القرارات المهمة أمامك، بلا تشتيت.</h2><p>تابع صحة الأكاديمية، تعامل مع أولويات الطلاب، وحرّر المحتوى من نفس المساحة.</p><div class="daa-admin-actions"><button type="button" onclick="admGo(\'courses\')">إدارة المحتوى</button><button type="button" onclick="admGo(\'grading\')">فتح صندوق التصحيح</button><button type="button" onclick="admGo(\'reports\')">قراءة التقارير</button></div></div><aside class="daa-health"><small>حالة النظام</small><b>' + (work ? 'توجد مهام تحتاج انتباهك' : 'كل شيء تحت السيطرة') + '</b><div class="daa-health-row"><span>الطلاب المسجّلون</span><strong>' + number(stats.enrollments) + '</strong></div><div class="daa-health-row"><span>أولوية اليوم</span><strong>' + number(work) + ' مهام</strong></div></aside>';
    box.insertBefore(brief, box.firstChild);
    var priorities = document.createElement('section'); priorities.className = 'daa-admin-priorities';
    priorities.setAttribute('aria-label', 'أولويات الإدارة');
    priorities.innerHTML = adminPriority('📝', 'التصحيح', stats.submitted, "admGo('grading')", stats.submitted ? 'تسليمات تنتظر قرارك' : 'صندوق التصحيح نظيف')
      + adminPriority('💬', 'أسئلة الطلاب', stats.questions, "admGo('qa')", stats.questions ? 'أسئلة بلا إجابة' : 'لا توجد أسئلة معلقة')
      + adminPriority('🎓', 'طلبات الشهادات', stats.certificates, "admGo('students')", stats.certificates ? 'طلبات تحتاج مراجعة' : 'لا توجد طلبات معلقة');
    brief.insertAdjacentElement('afterend', priorities);
  }

  function wrapFunctions() {
    if (!originalGo && typeof window.go === 'function') {
      originalGo = window.go;
      window.go = function (view) {
        if (view === 'mycourses' || view === 'student-center') { showStudentView(); return; }
        var result = originalGo.apply(this, arguments);
        if (view === 'admin') setTimeout(decorateAdmin, 40);
        return result;
      };
    }
    if (!originalAuthRefresh && typeof window.refreshAuthUI === 'function') {
      originalAuthRefresh = window.refreshAuthUI;
      window.refreshAuthUI = function () {
        var result = originalAuthRefresh.apply(this, arguments);
        addAccountEntry();
        return result;
      };
    }
    if (!originalAdminRender && typeof window.renderAdminStudio === 'function') {
      originalAdminRender = window.renderAdminStudio;
      window.renderAdminStudio = function () {
        var result = originalAdminRender.apply(this, arguments);
        decorateAdmin();
        return result;
      };
    }
  }

  function keyboardShortcuts() {
    document.addEventListener('keydown', function (event) {
      if (event.defaultPrevented || event.altKey || event.metaKey) return;
      var tag = String(event.target && event.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (event.key === '/' && !event.ctrlKey) {
        var search = document.getElementById('daa-hsearch') || document.getElementById('course-search');
        if (search) { event.preventDefault(); search.focus(); }
      }
      if (event.key.toLowerCase() === 'd' && event.ctrlKey && event.shiftKey && isAdmin()) {
        event.preventDefault(); window.go('admin');
      }
    });
  }

  function init() {
    injectStyles(); installSkipLink(); installStudentView(); wrapFunctions(); addAccountEntry(); keyboardShortcuts();
    if (isAdmin()) decorateAdmin();
    window.DAA_PRO = { version: '1.0.0', renderStudentDashboard: window.renderStudentDashboard, refreshAdmin: decorateAdmin };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 120); });
  else setTimeout(init, 120);
}());
