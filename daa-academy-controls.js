/* ============================================================
   daa-academy-controls.js — مركز تجربة الأكاديمية
   طبقة إعدادات واضحة فوق النموذج التفاعلي:
   - مفاتيح عامة للشهادات والاختبارات وبطاقات لوحة الطالب
   - استثناءات احترافية لكل دورة
   - ملف الدكتور والهوية البصرية بمعاينة فورية
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'daa_academy_experience_v2';
  var COURSE_KEY = 'daa_course_feature_overrides_v1';
  var poll = null;

  var DEFAULTS = {
    features: {
      assessments: true,
      certificates: true,
      dashboardAssessments: true,
      dashboardCertificates: true,
      instructorCourses: true,
      aboutPage: true
    },
    instructor: {
      name: 'د. عبدالله محمود',
      title: 'أستاذ الهندسة الكهربائية — جامعة القاهرة',
      bio: 'خبير تحليل الدوائر والآلات وأنظمة القوى والتحكم الآلي. يربط النظرية بالتطبيق العملي ومشروعات المحاكاة الحقيقية.',
      philosophy: 'لا أحفّظ المعادلات — أبني المهندس. كل قانون يبدأ من ظاهرة فيزيائية، يمر بتجربة عملية، وينتهي بمسألة من سوق العمل الحقيقي.',
      photo: '',
      accent: '#F5C044',
      accent2: '#22D3EE',
      font: 'Cairo',
      credentials: 'دكتوراه أنظمة القوى 2008\nماجستير الآلات الكهربائية 2003\nبكالوريوس بمرتبة الشرف 1999',
      timeline: '2008 — الآن | أستاذ الهندسة الكهربائية، جامعة القاهرة. تدريس تحليل الدوائر والآلات وأنظمة القوى.\n2015 — 2020 | استشاري مشروعات الطاقة الشمسية والطاقة المتجددة.\n2012 — 2015 | باحث زائر في معهد الطاقة.',
      achievements: '45 بحثاً علمياً محكماً في مجلات IEEE وElsevier\nالإشراف على 60+ رسالة ماجستير ودكتوراه\n48,000 طالب درّبهم حضورياً وإلكترونياً في 132 دولة'
    }
  };

  function safe(fn, fallback) { try { return fn(); } catch (e) { return fallback; } }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(message) {
    if (!safe(function () { if (typeof window.toast === 'function') { window.toast(message); return true; } return false; }, false)) {
      safe(function () { console.log('[academy-controls]', message); });
    }
  }
  /* جسر قوي: state قد لا يكون مرئياً من الملفات الخارجية في هذه النسخة —
     نسأل قاعدة البيانات مباشرة (الجلسة + role المستخدم) قبل الرفض. */
  function isAdmin() {
    return safe(function () {
      /* لوحة استوديو الدكتور نفسها (window.ADM) لا تُفتح إلا بعد دخول الدكتور —
         وجودها = صلاحية مؤكدة لهذه الواجهة تحديداً. */
      if (window.ADM && (ADM.screen || ADM.courseId)) return true;
      if (window.state && window.state.isAdmin) return true;
      if (window.DAA_DB && typeof DAA_DB.all === 'function') {
        var sessions = DAA_DB.all('session') || [];
        var ses = sessions[0] || null;
        if (ses && ses.email) {
          var users = DAA_DB.all('users') || [];
          for (var i = 0; i < users.length; i++) {
            if (String(users[i].email || '').toLowerCase() === String(ses.email).toLowerCase()
                && (users[i].role === 'admin' || users[i].isAdmin)) return true;
          }
        }
      }
      return false;
    }, false);
  }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function cleanColor(value, fallback) { return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value) : fallback; }
  function cleanPhoto(value) {
    value = String(value || '').trim();
    if (!value) return '';
    return /^(https?:\/\/|data:image\/)/i.test(value) ? value.slice(0, 1500000) : '';
  }
  function currentCourseId() { return safe(function () { return String(state.lastCourse || ''); }, ''); }
  function allCourses() {
    return safe(function () {
      return typeof window.allCoursesAdmin === 'function' ? window.allCoursesAdmin() : (window.COURSES || []);
    }, []);
  }
  function courseById(id) {
    var list = allCourses();
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
    return null;
  }
  function initials(name) {
    var words = String(name || 'د').trim().split(/\s+/);
    return (words.length > 1 ? words[1].charAt(0) : words[0].charAt(0)) || 'د';
  }

  function readConfig() {
    var out = clone(DEFAULTS);
    var stored = safe(function () { return JSON.parse(localStorage.getItem(KEY) || '{}'); }, {});
    if (stored && stored.features) {
      Object.keys(out.features).forEach(function (key) {
        if (typeof stored.features[key] === 'boolean') out.features[key] = stored.features[key];
      });
    }
    if (stored && stored.instructor) {
      Object.keys(out.instructor).forEach(function (key) {
        if (stored.instructor[key] != null) out.instructor[key] = String(stored.instructor[key]);
      });
    }
    out.instructor.accent = cleanColor(out.instructor.accent, DEFAULTS.instructor.accent);
    out.instructor.accent2 = cleanColor(out.instructor.accent2, DEFAULTS.instructor.accent2);
    out.instructor.photo = cleanPhoto(out.instructor.photo);
    if (['Cairo', 'Tajawal', 'system-ui'].indexOf(out.instructor.font) < 0) out.instructor.font = 'Cairo';
    return out;
  }
  function writeConfig(next) {
    var failed = false;
    safe(function () {
      localStorage.setItem(KEY, JSON.stringify(next));
      /* تحقق قراءة-بعد-كتابة: أي فشل صامت (وضع خاص/حد تخزين) يُبلَّغ فوراً */
      var back = safe(function () { return localStorage.getItem(KEY); }, '');
      failed = (back !== JSON.stringify(next));
    });
    if (failed) toast('⚠️ تعذر حفظ الإعداد — تحقق من مساحة التخزين/وضع التصفح.');
    syncLegacyInstructorBio(next);
    markHubSaved();
    return next;
  }
  function markHubSaved() {
    safe(function () {
      var badge = document.querySelector('#daa-academy-hub .daa-hub-status');
      if (!badge) return;
      badge.innerHTML = '<i></i> ✓ محفوظ تلقائياً';
      badge.setAttribute('data-daa-saved-at', String(Date.now()));
    });
  }
  function readCourseOverrides() {
    var rows = safe(function () { return JSON.parse(localStorage.getItem(COURSE_KEY) || '{}'); }, {});
    return rows && typeof rows === 'object' ? rows : {};
  }
  function writeCourseOverrides(rows) { safe(function () { localStorage.setItem(COURSE_KEY, JSON.stringify(rows)); }); }
  function syncLegacyInstructorBio(config) {
    safe(function () {
      var legacy = JSON.parse(localStorage.getItem('daa_tabs_global_v1') || '{}');
      legacy.insBio = config.instructor.bio;
      localStorage.setItem('daa_tabs_global_v1', JSON.stringify(legacy));
    });
  }

  function effectiveFeatures(courseId) {
    var cfg = readConfig();
    var out = {
      assessments: !!cfg.features.assessments,
      certificates: !!cfg.features.certificates,
      instructorCourses: !!cfg.features.instructorCourses,
      dashboardAssessments: !!cfg.features.assessments && !!cfg.features.dashboardAssessments,
      dashboardCertificates: !!cfg.features.certificates && !!cfg.features.dashboardCertificates,
      aboutPage: !!cfg.features.aboutPage
    };
    var one = readCourseOverrides()[courseId] || {};
    ['assessments', 'certificates', 'instructorCourses'].forEach(function (key) {
      if (out[key] && typeof one[key] === 'boolean') out[key] = one[key];
    });
    /* احترام مفتاح الشهادة السابق إن كان الدكتور يستخدمه بالفعل. */
    if (courseId && typeof window.DAA_tabs === 'function') {
      var tabs = safe(function () { return window.DAA_tabs(courseId); }, null);
      if (tabs && tabs.certs === false) out.certificates = false;
    }
    out.dashboardAssessments = out.assessments && !!cfg.features.dashboardAssessments;
    out.dashboardCertificates = out.certificates && !!cfg.features.dashboardCertificates;
    return out;
  }

  window.DAA_academyConfig = readConfig;
  window.DAA_effectiveFeatures = effectiveFeatures;

  function listLines(value) {
    return String(value || '').split('\n').map(function (line) { return line.trim(); }).filter(Boolean);
  }
  function listPairs(value) {
    return listLines(value).map(function (line) {
      var bits = line.split('|');
      return { head: (bits.shift() || '').trim(), text: bits.join('|').trim() };
    }).filter(function (row) { return row.head || row.text; });
  }
  function setAvatar(node, profile) {
    if (!node) return;
    node.classList.add('daa-profile-avatar');
    node.style.backgroundPosition = 'center';
    node.style.backgroundSize = 'cover';
    node.style.backgroundRepeat = 'no-repeat';
    if (profile.photo) {
      node.style.backgroundImage = 'linear-gradient(rgba(11,27,51,.08),rgba(11,27,51,.08)),url("' + profile.photo.replace(/"/g, '%22') + '")';
      node.textContent = '';
      node.setAttribute('aria-label', 'صورة ' + profile.name);
    } else {
      node.style.backgroundImage = '';
      node.textContent = initials(profile.name);
      node.setAttribute('aria-label', profile.name);
    }
  }
  function findHomeInstructor() {
    var sections = document.querySelectorAll('#view-home section');
    for (var i = 0; i < sections.length; i++) {
      if ((sections[i].textContent || '').indexOf('عقلية المهندس') > -1) return sections[i];
    }
    return null;
  }
  function applyProfileToHome(profile) {
    var section = findHomeInstructor(); if (!section) return;
    var headings = section.querySelectorAll('h3');
    if (headings[0]) setText(headings[0], profile.name);
    var paras = section.querySelectorAll('p');
    if (paras[0]) setText(paras[0], profile.title);
    if (paras[1]) setText(paras[1], profile.bio);
    setAvatar(section.querySelector('.w-44 .w-full'), profile);
  }
  function applyProfileToAbout(profile, feature) {
    var view = document.getElementById('view-about'); if (!view) return;
    view.style.display = feature ? '' : 'none';
    var hero = view.querySelector('.bg-navy-900');
    if (hero) {
      var h1 = hero.querySelector('h1'); if (h1) setText(h1, profile.name);
      var title = hero.querySelector('p'); if (title) setText(title, profile.title);
      var chips = hero.querySelector('.flex.justify-center');
      if (chips && chips.getAttribute('data-daa-sig') !== profile.credentials) {
        chips.setAttribute('data-daa-sig', profile.credentials);
        chips.innerHTML = listLines(profile.credentials).map(function (item) { return '<span class="glass rounded-full px-4 py-1.5">' + esc(item) + '</span>'; }).join('');
      }
      setAvatar(hero.querySelector('.w-36 .w-full'), profile);
    }
    var cards = view.querySelectorAll('.max-w-5xl > .bg-white');
    if (cards[0]) {
      var acad = listPairs(profile.timeline);
      var list = cards[0].querySelector('ul');
      if (list) list.innerHTML = acad.map(function (row) { return '<li><b class="text-navy-900">' + esc(row.head) + '</b>' + (row.text ? ' ' + esc(row.text) : '') + '</li>'; }).join('');
    }
    if (cards[1]) {
      var achievements = cards[1].querySelector('ul');
      if (achievements) achievements.innerHTML = listLines(profile.achievements).map(function (item) { return '<li>✓ ' + esc(item) + '</li>'; }).join('');
    }
    var philosophy = Array.prototype.slice.call(view.querySelectorAll('h3')).filter(function (node) { return node.textContent.indexOf('فلسفتي') > -1; })[0];
    if (philosophy) {
      var holder = philosophy.parentNode;
      var p = holder.querySelector('p'); if (p) setText(p, '“' + profile.philosophy + '”');
    }
  }
  function renderCourseInstructor(profile, enabled) {
    var panel = document.querySelector('#view-detail .daa-panel[data-panel="instructor"]');
    if (!panel) return;
    if (!enabled) { fxHide(panel); return; }
    if (panel.hasAttribute('data-daa-fx-hidden')) fxRestore(panel);
    var sig = profile.name + '|' + profile.title + '|' + profile.bio + '|' + (profile.photo || '');
    if (panel.getAttribute('data-daa-sig') === sig) return;
    panel.setAttribute('data-daa-sig', sig);
    var photo = profile.photo
      ? '<div class="daa-course-profile-photo" style="background-image:url(\'' + profile.photo.replace(/'/g, '%27') + '\')"></div>'
      : '<div class="daa-course-profile-photo daa-course-profile-initial">' + esc(initials(profile.name)) + '</div>';
    panel.innerHTML = '<section class="daa-course-instructor-card">'
      + '<div class="daa-course-profile-mark">' + photo + '<span>المدرّس</span></div>'
      + '<div class="daa-course-instructor-copy"><span class="daa-profile-kicker">خبرة أكاديمية وتطبيقية</span><h2>' + esc(profile.name) + '</h2><strong>' + esc(profile.title) + '</strong><p>' + esc(profile.bio) + '</p>'
      + '<button type="button" onclick="go(\'about\')" class="daa-profile-link">عرض الملف الأكاديمي ←</button></div></section>';
  }
  function applyBrand(profile) {
    var root = document.documentElement;
    root.style.setProperty('--daa-accent', profile.accent);
    root.style.setProperty('--daa-accent2', profile.accent2);
    root.style.setProperty('--pro-gold', profile.accent);
    document.body.style.fontFamily = profile.font === 'system-ui' ? 'system-ui, sans-serif' : ('"' + profile.font + '", Cairo, sans-serif');
  }
  function fxHide(node) {
    if (!node) return;
    if (node.hasAttribute('data-daa-fx-hidden')) return;
    node.setAttribute('data-daa-fx-hidden', '1');
    node.setAttribute('data-daa-fx-prev', node.style.display || '');
    node.style.display = 'none';
  }
  function fxRestore(scope) {
    var nodes = (scope || document).querySelectorAll('[data-daa-fx-hidden]');
    Array.prototype.forEach.call(nodes, function (node) {
      node.style.display = node.getAttribute('data-daa-fx-prev') || '';
      node.removeAttribute('data-daa-fx-hidden');
      node.removeAttribute('data-daa-fx-prev');
    });
  }
  function setText(node, value) { if (node && node.textContent !== value) node.textContent = value; }
  function removeFeatureNode(node) { if (node && node.parentNode) node.parentNode.removeChild(node); }
  function removeRowsContaining(root, words) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('button,a,li'), function (node) {
      var text = String(node.textContent || '');
      if (!words.some(function (word) { return text.indexOf(word) > -1; })) return;
      var card = node.closest ? (node.closest('.daa-priority,.daa-student-kpi,[data-daa-fxcard]') || node) : node;
      if (card && card !== root) fxHide(card);
    });
  }
  function applyStudentDashboard(features) {
    var view = document.getElementById('view-mycourses'); if (!view) return;
    if (!features.dashboardAssessments) removeRowsContaining(view, ['اختبر نفسك', 'الاختبارات والنتائج', 'محاولات الاختبارات']);
    if (!features.dashboardCertificates) removeRowsContaining(view, ['الشهادات', 'شهاداتي', 'الشهادات المعتمدة']);
    var heroCopy = view.querySelector('.daa-student-hero p');
    if (heroCopy && (!features.dashboardAssessments || !features.dashboardCertificates)) heroCopy.textContent = 'كل ما تحتاجه للوصول إلى هدفك الهندسي منظّم هنا: مسارك، التقدم، وخطوتك التالية.';
  }
  function applyCoursePolicy() {
    var cid = currentCourseId(); if (!cid) return;
    var features = effectiveFeatures(cid);
    var detail = document.getElementById('view-detail');
    if (!detail) return;
    /* 1) استعادة كل ما أُخفي سابقاً — idempotent وقابل للرجوع فوراً */
    fxRestore(detail);
    /* 2) إخفاءات دقيقة — لا حذف فعلي ولا إخفاء بطاقات عامة بأكملها */
    if (!features.assessments) {
      Array.prototype.forEach.call(detail.querySelectorAll('.daa-tab[data-tab="learn"],.daa-panel[data-panel="learn"]'), fxHide);
      Array.prototype.forEach.call(detail.querySelectorAll('#student-zone h2'), function (h) {
        if (/(اختبارات|واجبات)/.test(h.textContent || '')) fxHide(h.closest('.bg-white') || h.parentNode);
      });
      var legacyQuiz = document.getElementById('quiz-box');
      if (legacyQuiz) fxHide(legacyQuiz.closest('.bg-white') || legacyQuiz);
    }
    if (!features.certificates) {
      /* استهداف جراحي: عنصر الشهادة فقط — بطاقة الشراء الجانبية محمية دائماً */
      Array.prototype.forEach.call(detail.querySelectorAll('#detail-perks li'), function (item) {
        if ((item.textContent || '').indexOf('شهادة') > -1) fxHide(item);
      });
      Array.prototype.forEach.call(detail.querySelectorAll('[onclick*="requestReview"],[data-cert],.daa-cert-banner'), fxHide);
      Array.prototype.forEach.call(detail.querySelectorAll('#student-zone h2'), function (h) {
        if (/شهاد/.test(h.textContent || '')) fxHide(h.closest('.bg-white') || h.parentNode);
      });
    }
    renderCourseInstructor(readConfig().instructor, features.instructorCourses);
  }
  function toggleFeatureNodes(selector, hidden) {
    safe(function () {
      Array.prototype.forEach.call(document.querySelectorAll(selector), function (node) {
        if (hidden) {
          if (!node.hasAttribute('data-daa-feature-display')) node.setAttribute('data-daa-feature-display', node.style.display || '');
          node.style.display = 'none';
        } else if (node.hasAttribute('data-daa-feature-display')) {
          node.style.display = node.getAttribute('data-daa-feature-display') || '';
          node.removeAttribute('data-daa-feature-display');
        }
      });
    });
  }
  function applyNavigation(features) {
    toggleFeatureNodes('.nav-link[data-nav="exams"],[onclick*="go(\'exams\')"],[onclick*="go(&quot;exams&quot;"]', !features.assessments);
    toggleFeatureNodes('[onclick*="go(\'my-certs\')"],[onclick*="go(&quot;my-certs&quot;"]', !features.certificates);
    toggleFeatureNodes('.nav-link[data-nav="about"],[onclick*="go(\'about\')"],[onclick*="go(&quot;about&quot;"]', !features.aboutPage);
  }
  function applyAll() {
    var config = readConfig(); var features = effectiveFeatures(currentCourseId());
    applyBrand(config.instructor);
    applyProfileToHome(config.instructor);
    applyProfileToAbout(config.instructor, config.features.aboutPage);
    applyNavigation(features);
    applyCoursePolicy();
    applyStudentDashboard(features);
  }
  function refreshLiveSurfaces() {
    safe(function () {
      if (window.CURRENT_VIEW === 'mycourses' && typeof window.renderStudentDashboard === 'function') window.renderStudentDashboard();
      if (window.CURRENT_VIEW === 'detail' && typeof window.renderDetail === 'function') window.renderDetail();
    });
    setTimeout(applyAll, 40);
  }

  function switchHtml(label, hint, on, fn) {
    return '<div class="daa-control-row"><div><b>' + esc(label) + '</b><small>' + esc(hint) + '</small></div>'
      + '<label class="daa-control-switch"><input type="checkbox" ' + (on ? 'checked' : '') + ' onchange="' + fn + ',this.checked,this)"><span></span></label></div>';
  }
  function choiceHtml(label, hint, value, cid, key) {
    return '<div class="daa-course-control"><div><b>' + esc(label) + '</b><small>' + esc(hint) + '</small></div><div class="daa-course-choice">'
      + ['inherit:يتبع المنصة', 'on:مفعّل', 'off:موقوف'].map(function (item) {
        var p = item.split(':');
        return '<button type="button" class="' + (value === p[0] ? 'active' : '') + '" onclick="DAA_courseFeature(\'' + String(cid).replace(/'/g, '&#39;') + '\',\'' + key + '\',\'' + p[0] + '\')">' + p[1] + '</button>';
      }).join('') + '</div></div>';
  }
  function settingsPanelHtml(config) {
    var f = config.features, p = config.instructor;
    return '<section id="daa-academy-hub" class="daa-academy-hub">'
      + '<header><div><span>ACADEMY CONTROL CENTER</span><h2>إعدادات واضحة لتجربة الطالب والهوية</h2><p>ابدأ بالمفاتيح العامة، ثم خصّص أي دورة من محررها. كل تغيير يُطبّق فوراً في واجهة الطالب.</p></div><div class="daa-hub-status"><i></i> الإعدادات محفوظة محلياً</div></header>'
      + '<div class="daa-hub-tabs"><button class="active" type="button" onclick="DAA_settingsTab(\'experience\',this)">تجربة الطالب</button><button type="button" onclick="DAA_settingsTab(\'professor\',this)">ملف الدكتور</button><button type="button" onclick="DAA_settingsTab(\'brand\',this)">الهوية البصرية</button></div>'
      + '<div class="daa-hub-pane" data-pane="experience">'
      + '<div class="daa-control-note"><b>قاعدة العمل:</b> الإيقاف هنا يوقف الميزة في كامل المنصة. لتشغيلها أو إيقافها في دورة واحدة فقط، افتح محرر الدورة ← «إعدادات النشر».</div>'
      + switchHtml('الاختبارات والواجبات', 'إيقافه يمنع الاختبارات والواجبات ويخفيها من صفحات الطلاب.', f.assessments, 'DAA_globalFeature(\'assessments\'')
      + switchHtml('إصدار الشهادات', 'إيقافه يحجب طلب الشهادة وصفحاتها عن الطلاب في كامل المنصة.', f.certificates, 'DAA_globalFeature(\'certificates\'')
      + switchHtml('بطاقة «اختبر نفسك» في لوحة الطالب', 'تحكم مستقل ببطاقة الإنجاز، مع بقاء الاختبارات نفسها متاحة عند تشغيلها.', f.dashboardAssessments, 'DAA_globalFeature(\'dashboardAssessments\'')
      + switchHtml('بطاقة «الشهادات» في لوحة الطالب', 'أخفها من لوحة الطالب دون حذف الشهادات من الدورات.', f.dashboardCertificates, 'DAA_globalFeature(\'dashboardCertificates\'')
      + switchHtml('قسم المدرّس داخل صفحات الدورات', 'يعرض ملف الدكتور الموحد داخل كل صفحة دورة.', f.instructorCourses, 'DAA_globalFeature(\'instructorCourses\'')
      + switchHtml('صفحة «عن الدكتور»', 'يخفي الرابط والصفحة من الواجهة العامة مع الاحتفاظ بالبيانات.', f.aboutPage, 'DAA_globalFeature(\'aboutPage\'')
      + '</div>'
      + '<div class="daa-hub-pane" data-pane="professor" hidden>'
      + '<div class="daa-profile-grid"><label>الاسم الظاهر<input value="' + esc(p.name) + '" oninput="DAA_profileField(\'name\',this.value)"></label><label>المسمى والخبرة<input value="' + esc(p.title) + '" oninput="DAA_profileField(\'title\',this.value)"></label></div>'
      + '<label class="daa-profile-field">نبذة موجزة تظهر داخل صفحات الدورات<textarea rows="3" oninput="DAA_profileField(\'bio\',this.value)">' + esc(p.bio) + '</textarea></label>'
      + '<label class="daa-profile-field">فلسفة التدريس في صفحة عن الدكتور<textarea rows="3" oninput="DAA_profileField(\'philosophy\',this.value)">' + esc(p.philosophy) + '</textarea></label>'
      + '<div class="daa-profile-grid"><label>رابط الصورة (https)<input dir="ltr" value="' + esc(p.photo) + '" placeholder="https://…" onchange="DAA_profileField(\'photo\',this.value)"></label><label class="daa-upload">أو ارفع صورة من جهازك<input type="file" accept="image/*" onchange="DAA_profileUpload(this)"><span>اختيار صورة</span></label></div>'
      + '<label class="daa-profile-field">المؤهلات (سطر لكل شارة)<textarea rows="3" oninput="DAA_profileField(\'credentials\',this.value)">' + esc(p.credentials) + '</textarea></label>'
      + '<label class="daa-profile-field">المسار الأكاديمي (العنوان | الوصف، سطر لكل محطة)<textarea rows="4" oninput="DAA_profileField(\'timeline\',this.value)">' + esc(p.timeline) + '</textarea></label>'
      + '<label class="daa-profile-field">الإنجازات (سطر لكل إنجاز)<textarea rows="3" oninput="DAA_profileField(\'achievements\',this.value)">' + esc(p.achievements) + '</textarea></label>'
      + '</div>'
      + '<div class="daa-hub-pane" data-pane="brand" hidden>'
      + '<div class="daa-brand-preview"><div class="daa-brand-dot" style="background:' + esc(p.accent) + '"></div><div><b>معاينة الهوية</b><small>الألوان والخط تُطبّق على عناصر التجربة الجديدة وملف الدكتور.</small></div></div>'
      + '<div class="daa-profile-grid"><label>اللون الأساسي<input type="color" value="' + esc(p.accent) + '" onchange="DAA_profileField(\'accent\',this.value)"></label><label>اللون الثانوي<input type="color" value="' + esc(p.accent2) + '" onchange="DAA_profileField(\'accent2\',this.value)"></label></div>'
      + '<label class="daa-profile-field">خط الواجهة<select onchange="DAA_profileField(\'font\',this.value)"><option value="Cairo"' + (p.font === 'Cairo' ? ' selected' : '') + '>Cairo — افتراضي الأكاديمية</option><option value="Tajawal"' + (p.font === 'Tajawal' ? ' selected' : '') + '>Tajawal — مظهر حديث</option><option value="system-ui"' + (p.font === 'system-ui' ? ' selected' : '') + '>System UI — أداء أعلى</option></select></label>'
      + '<p class="daa-profile-tip">نصيحة: استخدم صورة مربعة واضحة (1200×1200 أو أكبر) لتظهر بشكل ممتاز في صفحة الدكتور وتفاصيل الدورات.</p></div>'
      + '</section>';
  }
  function injectSettingsHub() {
    var box = document.getElementById('adm-content');
    if (!box || !window.ADM || ADM.screen !== 'settings') return;
    if (document.getElementById('daa-academy-hub')) return;
    var root = box.querySelector('.max-w-3xl') || box;
    var panel = document.createElement('div');
    panel.innerHTML = settingsPanelHtml(readConfig());
    var hub = panel.firstChild;
    var title = root.firstElementChild;
    if (title && title.nextSibling) root.insertBefore(hub, title.nextSibling);
    else root.insertBefore(hub, root.firstChild);
  }
  function refreshSettingsHub() {
    var hub = document.getElementById('daa-academy-hub'); if (hub) hub.remove();
    setTimeout(injectSettingsHub, 0);
  }
  function injectCourseControls() {
    var body = document.getElementById('adm-editor-body');
    if (!body || !window.ADM || ADM.screen !== 'editor' || !ADM.courseId) return;
    var existing = document.getElementById('daa-course-experience');
    if (existing && existing.getAttribute('data-course') === String(ADM.courseId)) return;
    if (existing) existing.remove();
    var cid = String(ADM.courseId), course = courseById(cid); if (!course) return;
    var overrides = readCourseOverrides()[cid] || {};
    function stateFor(key) { return typeof overrides[key] === 'boolean' ? (overrides[key] ? 'on' : 'off') : 'inherit'; }
    var card = document.createElement('section');
    card.id = 'daa-course-experience'; card.setAttribute('data-course', cid); card.className = 'daa-course-experience';
    card.innerHTML = '<div class="daa-course-experience-head"><span>COURSE EXPERIENCE</span><h3>ما الذي يراه الطالب في هذه الدورة؟</h3><p>اختر «يتبع المنصة» للإعداد الافتراضي، أو استثناء واضح لهذه الدورة فقط.</p></div>'
      + choiceHtml('الاختبارات والواجبات', 'أوقفها لتحويل الدورة إلى محتوى تعليمي وشراء فقط.', stateFor('assessments'), cid, 'assessments')
      + choiceHtml('شهادة الإتمام', 'أوقفها لدورة بلا شهادة حتى لو كانت شهادات المنصة مفعّلة.', stateFor('certificates'), cid, 'certificates')
      + choiceHtml('قسم المدرّس', 'أظهر أو أخفِ بطاقة الدكتور في صفحة هذه الدورة.', stateFor('instructorCourses'), cid, 'instructorCourses')
      + '<p class="daa-course-footnote">الإيقاف العام من «الإعدادات» له أولوية لحماية اتساق المنصة. استثناءات الدورة لا تتجاوزه.</p>';
    var anchor = document.getElementById('daa-tabs-zone');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(card, anchor);
    else body.insertBefore(card, body.firstChild);
  }
  function refreshCourseControls() {
    var el = document.getElementById('daa-course-experience'); if (el) el.remove();
    setTimeout(injectCourseControls, 0);
  }

  window.DAA_settingsTab = function (name, button) {
    var hub = document.getElementById('daa-academy-hub'); if (!hub) return;
    Array.prototype.forEach.call(hub.querySelectorAll('.daa-hub-tabs button'), function (b) { b.classList.toggle('active', b === button); });
    Array.prototype.forEach.call(hub.querySelectorAll('.daa-hub-pane'), function (p) { p.hidden = p.getAttribute('data-pane') !== name; });
  };
  window.DAA_globalFeature = function (key, value, input) {
    if (!isAdmin()) { if (input) input.checked = !value; toast('هذه الإعدادات للدكتور فقط.'); return; }
    var cfg = readConfig(); if (!(key in cfg.features)) return;
    cfg.features[key] = !!value; writeConfig(cfg);
    applyAll(); refreshLiveSurfaces(); refreshSettingsHub(); refreshCourseControls();
    var labels = { assessments: 'الاختبارات والواجبات', certificates: 'الشهادات', dashboardAssessments: 'بطاقة الاختبارات', dashboardCertificates: 'بطاقة الشهادات', instructorCourses: 'قسم المدرّس', aboutPage: 'صفحة عن الدكتور' };
    toast(value ? '✅ تم تشغيل «' + (labels[key] || key) + '» وحُفظ تلقائياً.' : 'تم إيقاف «' + (labels[key] || key) + '» وحُفظ تلقائياً.');
  };
  window.DAA_courseFeature = function (cid, key, mode) {
    if (!isAdmin()) { toast('هذه الإعدادات للدكتور فقط.'); return; }
    if (['assessments', 'certificates', 'instructorCourses'].indexOf(key) < 0) return;
    var rows = readCourseOverrides(); rows[cid] = rows[cid] || {};
    if (mode === 'inherit') delete rows[cid][key];
    else rows[cid][key] = mode === 'on';
    if (!Object.keys(rows[cid]).length) delete rows[cid];
    writeCourseOverrides(rows);
    applyAll(); refreshLiveSurfaces(); refreshCourseControls();
    toast('✅ حُفظ تخصيص تجربة الطالب لهذه الدورة.');
  };
  window.DAA_profileField = function (key, value) {
    if (!isAdmin()) return;
    var cfg = readConfig(); if (!(key in cfg.instructor)) return;
    if (key === 'accent' || key === 'accent2') value = cleanColor(value, cfg.instructor[key]);
    else if (key === 'photo') value = cleanPhoto(value);
    else if (key === 'font' && ['Cairo', 'Tajawal', 'system-ui'].indexOf(value) < 0) return;
    else value = String(value || '').slice(0, key === 'photo' ? 1500000 : 6000);
    cfg.instructor[key] = value; writeConfig(cfg); applyAll(); instructorSavedPing();
  };
  var __savedPingTimer = null;
  function instructorSavedPing() {
    if (__savedPingTimer) return;
    __savedPingTimer = setTimeout(function () {
      __savedPingTimer = null;
      toast('✅ حُفظ تلقائياً — يظهر للطلاب فوراً.');
    }, 900);
  }
  window.DAA_profileUpload = function (input) {
    if (!isAdmin()) return;
    var file = input && input.files && input.files[0]; if (!file) return;
    if (!/^image\//.test(file.type || '')) { toast('اختر ملف صورة صالحاً.'); return; }
    if (file.size > 1200000) { toast('الصورة كبيرة. اختر ملفاً أصغر من 1.2MB للحفاظ على سرعة النموذج.'); input.value = ''; return; }
    var reader = new FileReader();
    reader.onload = function () { window.DAA_profileField('photo', reader.result); refreshSettingsHub(); toast('✅ تم رفع الصورة وتطبيقها فوراً.'); };
    reader.readAsDataURL(file);
  };

  function protectActions() {
    var originalGo = window.go;
    if (typeof originalGo === 'function' && !originalGo.__daaFeatureGuard) {
      var guardedGo = function (view) {
        var f = effectiveFeatures(currentCourseId());
        if (view === 'exams' && !f.assessments) { toast('الاختبارات غير مفعّلة حالياً في هذه الأكاديمية.'); return false; }
        if ((view === 'my-certs' || view === 'cert') && !f.certificates) { toast('الشهادات غير مفعّلة حالياً في هذه الأكاديمية.'); return false; }
        if (view === 'about' && !f.aboutPage) { toast('صفحة الملف الأكاديمي غير ظاهرة حالياً.'); return false; }
        return originalGo.apply(this, arguments);
      };
      guardedGo.__daaFeatureGuard = true; window.go = guardedGo;
    }
    var originalRequest = window.requestReview;
    if (typeof originalRequest === 'function' && !originalRequest.__daaFeatureGuard) {
      var guardedRequest = function () {
        if (!effectiveFeatures(currentCourseId()).certificates) { toast('هذه الدورة لا تتضمن شهادة إتمام.'); return false; }
        return originalRequest.apply(this, arguments);
      };
      guardedRequest.__daaFeatureGuard = true; window.requestReview = guardedRequest;
    }
    var originalQuiz = window.quizSubmit;
    if (typeof originalQuiz === 'function' && !originalQuiz.__daaFeatureGuard) {
      var guardedQuiz = function (quizId) {
        var quiz = safe(function () { return window.DAA_DB.one('quizzes', function (row) { return row.id === quizId; }); }, null);
        if (!effectiveFeatures(quiz && quiz.courseId || currentCourseId()).assessments) { toast('الاختبارات غير مفعّلة لهذه الدورة.'); return false; }
        return originalQuiz.apply(this, arguments);
      };
      guardedQuiz.__daaFeatureGuard = true; window.quizSubmit = guardedQuiz;
    }
    var originalAssignment = window.submitAssignment;
    if (typeof originalAssignment === 'function' && !originalAssignment.__daaFeatureGuard) {
      var guardedAssignment = function (assignmentId) {
        var assignment = safe(function () { return window.DAA_DB.one('assignments', function (row) { return row.id === assignmentId; }); }, null);
        if (!effectiveFeatures(assignment && assignment.courseId || currentCourseId()).assessments) { toast('الواجبات غير مفعّلة لهذه الدورة.'); return false; }
        return originalAssignment.apply(this, arguments);
      };
      guardedAssignment.__daaFeatureGuard = true; window.submitAssignment = guardedAssignment;
    }
    var originalStudent = window.renderStudentDashboard;
    if (typeof originalStudent === 'function' && !originalStudent.__daaFeatureGuard) {
      var guardedStudent = function () { var result = originalStudent.apply(this, arguments); setTimeout(applyAll, 0); return result; };
      guardedStudent.__daaFeatureGuard = true; window.renderStudentDashboard = guardedStudent;
    }
    var originalZone = window.renderStudentZone;
    if (typeof originalZone === 'function' && !originalZone.__daaFeatureGuard) {
      var guardedZone = function () { var result = originalZone.apply(this, arguments); setTimeout(applyCoursePolicy, 0); return result; };
      guardedZone.__daaFeatureGuard = true; window.renderStudentZone = guardedZone;
    }
    var originalDetail = window.renderDetail;
    if (typeof originalDetail === 'function' && !originalDetail.__daaFeatureGuard) {
      var guardedDetail = function () { var result = originalDetail.apply(this, arguments); setTimeout(applyAll, 180); return result; };
      guardedDetail.__daaFeatureGuard = true; window.renderDetail = guardedDetail;
    }
    var originalCerts = window.renderMyCerts;
    if (typeof originalCerts === 'function' && !originalCerts.__daaFeatureGuard) {
      var guardedCerts = function () {
        if (!effectiveFeatures(currentCourseId()).certificates) {
          var host = document.getElementById('my-certs-content');
          if (host) host.innerHTML = '<div class="bg-white rounded-3xl border p-10 text-center font-black text-slate-500">🎓 الشهادات غير متاحة في إعدادات هذه الأكاديمية.</div>';
          return false;
        }
        return originalCerts.apply(this, arguments);
      };
      guardedCerts.__daaFeatureGuard = true; window.renderMyCerts = guardedCerts;
    }
  }
  function injectStyles() {
    if (document.getElementById('daa-academy-controls-css')) return;
    var css = document.createElement('style'); css.id = 'daa-academy-controls-css';
    css.textContent = ':root{--daa-accent:#f5c044;--daa-accent2:#22d3ee}.daa-academy-hub{margin:14px 0 18px;border:1px solid #dce7f3;border-radius:24px;overflow:hidden;background:#fff;box-shadow:0 20px 45px -38px rgba(11,27,51,.55);font-family:inherit}.daa-academy-hub header{padding:21px 22px;display:flex;gap:16px;align-items:start;justify-content:space-between;background:linear-gradient(135deg,#0b1b33,#163963);color:#fff}.daa-academy-hub header span,.daa-course-experience-head span,.daa-profile-kicker{display:block;color:#a5f3fc;font-size:10px;font-weight:900;letter-spacing:.12em}.daa-academy-hub h2{font-size:19px;font-weight:900;margin:4px 0}.daa-academy-hub header p{color:#cbd5e1;font-size:11px;font-weight:700;line-height:1.8;max-width:580px}.daa-hub-status{white-space:nowrap;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.14);padding:8px 10px;border-radius:11px;color:#dbeafe;font-size:10px;font-weight:900}.daa-hub-status i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#34d399;margin-left:5px}.daa-hub-tabs{display:flex;gap:5px;padding:11px 14px;border-bottom:1px solid #e8eef5;background:#f8fafc;overflow:auto}.daa-hub-tabs button{white-space:nowrap;padding:8px 11px;border-radius:10px;background:transparent;color:#64748b;font-size:11px;font-weight:900}.daa-hub-tabs button.active{background:#0b1b33;color:#fff}.daa-hub-pane{padding:17px 20px}.daa-control-note{margin-bottom:9px;padding:10px 12px;border:1px solid #bae6fd;border-radius:12px;background:#f0f9ff;color:#075985;font-size:11px;font-weight:700;line-height:1.8}.daa-control-row{display:flex;gap:14px;align-items:center;justify-content:space-between;padding:12px 1px;border-bottom:1px solid #edf2f7}.daa-control-row:last-child{border:0}.daa-control-row b,.daa-course-control b{display:block;font-size:12px;font-weight:900;color:#0b1b33}.daa-control-row small,.daa-course-control small{display:block;max-width:650px;margin-top:3px;color:#64748b;font-size:10px;line-height:1.7;font-weight:700}.daa-control-switch{position:relative;width:44px;height:25px;flex:0 0 auto}.daa-control-switch input{position:absolute;opacity:0}.daa-control-switch span{display:block;width:100%;height:100%;border-radius:99px;background:#cbd5e1;transition:.2s}.daa-control-switch span:after{content:"";position:absolute;top:4px;right:4px;width:17px;height:17px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.22);transition:.2s}.daa-control-switch input:checked+span{background:#059669}.daa-control-switch input:checked+span:after{transform:translateX(-19px)}.daa-profile-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.daa-profile-grid label,.daa-profile-field{display:block;color:#334155;font-size:11px;font-weight:900}.daa-profile-grid input,.daa-profile-grid select,.daa-profile-field input,.daa-profile-field textarea,.daa-profile-field select{width:100%;margin-top:5px;padding:9px 10px;border:1px solid #dbe4ef;border-radius:10px;background:#fff;color:#0b1b33;font:inherit;font-size:12px;font-weight:700;outline:none}.daa-profile-field{margin-top:12px}.daa-profile-field textarea{line-height:1.7;resize:vertical}.daa-upload{position:relative;display:flex!important;flex-direction:column}.daa-upload input{position:absolute!important;opacity:0;pointer-events:none}.daa-upload span{margin-top:5px;padding:10px;border:1px dashed #67e8f9;border-radius:10px;background:#ecfeff;color:#0e7490;text-align:center;font-size:12px}.daa-brand-preview{display:flex;gap:11px;align-items:center;padding:13px;border:1px solid #e2e8f0;border-radius:14px;background:#f8fafc;margin-bottom:12px}.daa-brand-preview b{display:block;font-size:12px;font-weight:900}.daa-brand-preview small{display:block;margin-top:2px;color:#64748b;font-size:10px;font-weight:700}.daa-brand-dot{width:36px;height:36px;border-radius:12px;box-shadow:0 6px 14px -7px #0b1b33}.daa-profile-tip,.daa-course-footnote{font-size:10px;line-height:1.7;font-weight:700;color:#64748b;margin-top:12px}.daa-course-experience{margin:0 0 15px;padding:17px;border:1px solid #cfe3f4;border-radius:20px;background:linear-gradient(135deg,#f8fcff,#fff);box-shadow:0 15px 32px -30px rgba(11,27,51,.7)}.daa-course-experience-head h3{margin:3px 0;font-size:16px;font-weight:900;color:#0b1b33}.daa-course-experience-head p{font-size:10px;font-weight:700;color:#64748b;line-height:1.7}.daa-course-control{display:flex;gap:16px;align-items:center;justify-content:space-between;padding:13px 0;border-bottom:1px solid #e7eef5}.daa-course-choice{display:flex;gap:4px;flex-wrap:wrap;justify-content:end}.daa-course-choice button{padding:7px 9px;border:1px solid #d7e0ea;border-radius:9px;background:#fff;color:#64748b;font-size:10px;font-weight:900}.daa-course-choice button.active{border-color:#0b1b33;background:#0b1b33;color:#fff}.daa-course-instructor-card{display:grid;grid-template-columns:130px 1fr;gap:22px;align-items:center;padding:22px;border:1px solid #dbe8f2;border-radius:23px;background:radial-gradient(250px 170px at 0 0,rgba(34,211,238,.13),transparent 70%),#fff}.daa-course-profile-mark{text-align:center;font-size:10px;font-weight:900;color:#64748b}.daa-course-profile-photo{width:104px;height:104px;margin:0 auto 8px;border:4px solid #fff;border-radius:32px;background-position:center;background-size:cover;box-shadow:0 10px 25px -16px #0b1b33}.daa-course-profile-initial{display:grid;place-items:center;background:linear-gradient(135deg,var(--daa-accent),var(--daa-accent2));color:#0b1b33;font-size:38px;font-weight:900}.daa-course-instructor-copy h2{font-size:20px;font-weight:900;color:#0b1b33;margin:4px 0}.daa-course-instructor-copy strong{font-size:11px;font-weight:900;color:#0891b2}.daa-course-instructor-copy p{margin-top:11px;color:#475569;font-size:12px;font-weight:700;line-height:1.9}.daa-profile-link{margin-top:12px;color:#0e7490;background:#ecfeff;border-radius:10px;padding:8px 10px;font-size:11px;font-weight:900}.daa-profile-avatar{overflow:hidden!important}.daa-course-instructor-card .daa-profile-kicker{color:#0891b2}.daa-priority[style*="display: none"],.daa-student-kpi[style*="display: none"]{display:none!important}@media(max-width:700px){.daa-academy-hub header,.daa-course-control{align-items:flex-start;flex-direction:column}.daa-hub-status{white-space:normal}.daa-profile-grid,.daa-course-instructor-card{grid-template-columns:1fr}.daa-course-choice{justify-content:start}.daa-course-profile-photo{margin-right:0}.daa-hub-pane{padding:14px}.daa-control-row{gap:9px}.daa-control-row small{max-width:260px}}';
    document.head.appendChild(css);
  }
  function tick() { protectActions(); injectSettingsHub(); injectCourseControls(); applyAll(); }
  function boot() {
    syncLegacyInstructorBio(readConfig()); injectStyles(); protectActions(); applyAll();
    /* مراقب DOM بدل poll كل 800ms — يلغي الوميض. applyAll الآن idempotent فلا تغذية راجعة. */
    if (!window.__daaControlsObserver && typeof MutationObserver === 'function') {
      var pending = null;
      var obs = new MutationObserver(function () {
        if (pending) return;
        pending = setTimeout(function () { pending = null; safe(tick); }, 250);
      });
      obs.observe(document.body, { childList: true, subtree: true });
      window.__daaControlsObserver = obs;
    }
    if (!poll) {
      poll = setInterval(function () { safe(tick); }, 2500);
      if (poll && typeof poll.unref === 'function') poll.unref();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 180); });
  else setTimeout(boot, 180);
}());
