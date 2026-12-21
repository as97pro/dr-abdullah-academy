/* ================================================================
   daa-tabsctl.js — 🧭 تحكم الدكتور الكامل في تبويبات صفحة الكورس
   + ⭐ تقييمات كاملة الوظائف (نجوم + مراجعة + اعتماد)
   + 🎓 مفتاح إصدار الشهادات لكل كورس
   مرجعية UX: NN/g toggles (تأثير فوري + وسم حالة) + نمط Udemy
   التخزين: per-course عبر setCourseField({tabs}) — global عبر daa_tabs_global_v1
   ================================================================ */
'use strict';
(function () {
  function safe(fn) { try { fn(); } catch (e) { } }
  function esc(s) { s = String(s == null ? '' : s); return s.replace(/[&<>"']/g, function (m) { return m === '&' ? '\u0026amp;' : m === '<' ? '\u0026lt;' : m === '>' ? '\u0026gt;' : m === '"' ? '\u0026quot;' : '\u0026#39;'; }); }

  var GKEY = 'daa_tabs_global_v1';
  var TABS = ['curriculum', 'about', 'reviews', 'faq', 'instructor', 'learn'];
  var DEF_LABELS = { curriculum: 'المنهج', about: 'عن الكورس', reviews: 'التقييمات', faq: 'أسئلة شائعة', instructor: 'المدرس', learn: 'التعلم (اختبارات/واجبات/أسئلة)' };
  var DEF_FAQ = [
    ['هل أحصل على شهادة عند الانتهاء؟', 'حسب إعداد الدكتور لكل دورة — الدورات المفعّل بها خيار الشهادة تصدر شهادة موثقة باسمك بعد اعتماده من صفحة «شهاداتي».'],
    ['هل الوصول مدى الحياة؟', 'نعم — دفعة واحدة ووصول دائم لكل الدروس والملفات + التحديثات المستقبلية مجاناً.'],
    ['ماذا لو لم يناسبني الشرح؟', 'ضمان استرداد كامل خلال 14 يوماً بدون أسئلة.'],
    ['هل الفيديوهات قابلة للتحميل؟', 'حسب إعداد الدكتور لكل درس: بعض الدروس تُشغَّل محمية ضد التحميل (🔒) وبعضها يسمح بالتحميل الرسمي (⬇).']
  ];

  /* ---------- التخزين ---------- */
  function G() { try { var v = JSON.parse(localStorage.getItem(GKEY) || '{}'); return (v && typeof v === 'object') ? v : {}; } catch (e) { return {}; } }
  function Gset(next) { try { localStorage.setItem(GKEY, JSON.stringify(next)); } catch (e) { } }
  function findC(cid) { try { return (window.DAA23 && window.DAA23.findC) ? window.DAA23.findC(cid) : null; } catch (e) { return null; } }
  function curCid() { try { return (typeof ADM !== 'undefined' && ADM && ADM.courseId) || ''; } catch (e) { return ''; } }

  /* التكوين الفعّال: خاص بالكورس يغلب العام — والعام (g.tabs) يشمل الآن كل التبويبات دفعة واحدة */
  function cfgOf(cid) {
    var c = findC(cid); var t = (c && c.tabs) || {}; var g = G();
    /* الشهادات: خاص بالكورس يغلب العام (g.certs) — والافتراضي مفعّل */
    var out = { certs: (typeof t.certs === 'boolean') ? t.certs : ((typeof g.certs === 'boolean') ? g.certs : true) };
    TABS.forEach(function (k) {
      var v = true;
      if (typeof t[k] === 'boolean') v = t[k];
      else if (g.tabs && typeof g.tabs[k] === 'boolean') v = g.tabs[k];
      else if ((k === 'faq' || k === 'instructor') && typeof g[k] === 'boolean') v = g[k]; /* توافق قديم */
      out[k] = v;
    });
    out.labels = {};
    TABS.forEach(function (k) {
      var L = (t.labels && t.labels[k]) ? String(t.labels[k])
        : (g.labels && g.labels[k]) ? String(g.labels[k])
          : DEF_LABELS[k];
      out.labels[k] = (k === 'reviews') ? DEF_LABELS[k] : L; /* «التقييمات» ثابت — لا يُعدّل */
    });
    return out;
  }
  window.DAA_tabs = cfgOf;

  /* قائمة كل الكورسات (للعدّادات وفرض العام) */
  function allList() {
    try { if (typeof window.allCoursesAdmin === 'function') return window.allCoursesAdmin(); } catch (e) { }
    try { return window.COURSES || []; } catch (e) { return []; }
  }
  /* التسمية العامة الفعّالة لتبويب */
  function gLabel(k) {
    var g = G();
    return (g.labels && g.labels[k]) ? String(g.labels[k]) : DEF_LABELS[k];
  }


  /* ---------- التقييمات: نفس جدول لوحة الأدمن daa_reviews_v1 ---------- */
  function revAll() { try { var a = JSON.parse(localStorage.getItem('daa_reviews_v1') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function revSave(a) { try { localStorage.setItem('daa_reviews_v1', JSON.stringify(a)); } catch (e) { } }
  function myEmail() { try { return String((window.state && state.user && state.user.email) || '').toLowerCase(); } catch (e) { return ''; } }
  function enrolled(cid) { try { return !!window.DAA_enrolled(cid); } catch (e) { return false; } }

  window.DAA_submitReview = function (stars, text) {
    var cid = (window.state && state.lastCourse) || ''; if (!cid) return false;
    var em = myEmail();
    if (!em) { try { toast('سجّل الدخول أولاً لتقييم الدورة.'); } catch (e) { } return false; }
    if (!enrolled(cid)) { try { toast('⭐ التقييم متاح للمشتركين في هذه الدورة فقط.'); } catch (e) { } return false; }
    stars = Math.max(1, Math.min(5, Number(stars) || 0)); text = String(text || '').trim().slice(0, 600);
    if (!stars) { try { toast('اختر عدد النجوم أولاً.'); } catch (e) { } return false; }
    var a = revAll(); var name = (state.user && state.user.name) || 'طالب';
    var row = null;
    for (var i = 0; i < a.length; i++) { if (a[i].courseId === cid && String(a[i].email || '').toLowerCase() === em) { row = a[i]; break; } }
    if (row) { row.stars = stars; row.text = text; row.name = name; row.approved = false; row.at = Date.now(); }
    else a.push({ courseId: cid, email: em, name: name, stars: stars, text: text, approved: false, at: Date.now() });
    revSave(a);
    try { toast('⭐ شكراً! تقييمك أُرسل لاعتماد الدكتور — يظهر لك فوراً بشارة «بانتظار الاعتماد».'); } catch (e) { }
    return true;
  };

  /* ---------- بوابة الشهادات: requestReview يُحرس بمفتاح الدورة ---------- */
  safe(function () {
    var orig = window.requestReview;
    if (typeof orig !== 'function') return;
    window.requestReview = function () {
      var cid = (window.state && state.lastCourse) || '';
      var cfg = cid ? cfgOf(cid) : { certs: true };
      if (!cfg.certs) { try { toast('🎓 الشهادات غير مفعّلة لهذه الدورة — كورس تعليمي بدون شهادة.'); } catch (e) { } return false; }
      return orig.apply(this, arguments);
    };
  });


  /* ================================================================
     الطالب: تمريرة دورية تطبق التبويبات + لوحات حية
     ================================================================ */
  function starsRow(n) { n = Number(n) || 0; var s = ''; for (var i = 1; i <= 5; i++) s += '<span style="color:' + (i <= Math.round(n) ? '#f59e0b' : '#d7dce3') + '">★</span>'; return s; }

  function renderReviewsPanel(p, cid, cfg) {
    var em = myEmail(); var a = revAll();
    var pub = a.filter(function (r) { return r.courseId === cid && r.approved && String(r.email || '').toLowerCase() !== em; });
    var own = null;
    for (var i = 0; i < a.length; i++) { if (a[i].courseId === cid && String(a[i].email || '').toLowerCase() === em) { own = a[i]; break; } }
    var avg = 0; var sum = 0, n2 = 0;
    pub.forEach(function (r) { sum += (r.stars || 5); n2++; });
    if (own) { sum += own.stars; n2++; }
    if (n2) avg = Math.round(sum / n2 * 10) / 10;
    var h = '<div class="bg-white rounded-3xl border shadow-card p-6">'
      + '<h2 class="text-xl font-black mb-3">' + esc(cfg.labels.reviews) + ' ' + (n2 ? '<span class="daa-stars text-lg">' + starsRow(avg) + '</span> <span class="text-sm font-black text-slate-500">' + avg + ' (' + n2 + ')</span>' : '') + '</h2>';
    if (own) {
      h += '<div class="border-2 border-dashed border-amber-300 bg-amber-50 rounded-2xl p-4 mb-3">'
        + '<div class="flex items-center gap-2 flex-wrap"><div class="w-9 h-9 rounded-full bg-navy-900 text-gold-400 flex items-center justify-center font-black">' + esc(String(own.name || 'ط').trim().charAt(0)) + '</div>'
        + '<div class="font-black text-sm">' + esc(own.name || 'طالب') + ' <span class="text-[10px] font-black bg-amber-200 text-amber-900 rounded-full px-2 py-0.5">تقييمك — بانتظار اعتماد الدكتور</span></div></div>'
        + '<div class="daa-stars text-xs mt-1">' + starsRow(own.stars) + '</div>'
        + (own.text ? '<p class="text-sm font-bold text-slate-600 mt-2">' + esc(own.text) + '</p>' : '')
        + '<p class="text-[11px] font-bold text-slate-400 mt-2">يمكنك تعديل تقييمك من النموذج أدناه — سيُعاد للاعتماد.</p></div>';
    }
    if (pub.length) {
      h += pub.slice(-8).map(function (r) {
        return '<div class="border-b border-slate-100 py-3 last:border-0"><div class="flex items-center gap-2"><div class="w-9 h-9 rounded-full bg-navy-900 text-gold-400 flex items-center justify-center font-black">' + esc(String(r.name || 'ط').trim().charAt(0)) + '</div>'
          + '<div><div class="font-black text-sm">' + esc(r.name || 'طالب') + ' <span class="text-[10px] font-black text-green-600">✓ معتمد</span></div><div class="daa-stars text-xs">' + starsRow(r.stars) + '</div></div></div>'
          + (r.text ? '<p class="text-sm font-bold text-slate-600 mt-2">' + esc(r.text) + '</p>' : '') + '</div>';
      }).join('');
    }
    if (!pub.length && !own) h += '<div class="text-sm font-black text-slate-400 py-4 text-center">لا تقييمات معتمدة بعد — كن أول من يقيّم بعد الاشتراك!</div>';
    if (em && enrolled(cid)) {
      h += '<div id="daa-rev-form" class="mt-4 border-2 border-gold-300 bg-gold-50 rounded-2xl p-4">'
        + '<div class="font-black text-sm mb-2">⭐ قيّم هذه الدورة' + (own ? ' (تعديل تقييمك)' : '') + '</div>'
        + '<div id="daa-rev-stars" class="flex gap-1 text-3xl leading-none mb-2">'
        + [1, 2, 3, 4, 5].map(function (i) { return '<button type="button" data-s="' + i + '" onclick="DAA_revStar(' + i + ')" style="background:none;border:none;cursor:pointer;padding:0 2px;color:#cbd5e1" aria-label="' + i + ' نجوم">★</button>'; }).join('')
        + '</div>'
        + '<textarea id="daa-rev-text" rows="2" maxlength="600" placeholder="شارك تجربتك: نقاط القوة، وضوح الشرح، الفائدة العملية…" class="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-bold focus:outline-none"></textarea>'
        + '<button onclick="DAA_revSend()" class="mt-2 bg-gold-500 hover:bg-gold-600 text-navy-900 font-black text-sm px-5 py-2 rounded-full">إرسال التقييم</button></div>';
    } else if (em && !enrolled(cid)) {
      h += '<div class="mt-3 text-center text-xs font-black text-slate-400 bg-slate-50 rounded-xl p-3">⭐ التقييم بالنجوم متاح بعد الاشتراك في هذه الدورة.</div>';
    }
    p.innerHTML = h + '</div>';
  }
  window.DAA_revStar = function (n) {
    safe(function () {
      var box = document.getElementById('daa-rev-stars'); if (!box) return;
      Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) {
        b.style.color = Number(b.getAttribute('data-s')) <= n ? '#f59e0b' : '#cbd5e1';
      });
      box.setAttribute('data-pick', String(n));
    });
  };
  window.DAA_revSend = function () {
    safe(function () {
      var box = document.getElementById('daa-rev-stars'); var txt = document.getElementById('daa-rev-text');
      var n = box ? Number(box.getAttribute('data-pick') || 0) : 0;
      var t = txt ? txt.value : '';
      if (window.DAA_submitReview(n, t)) {
        try { window.renderDetail(); } catch (e) { }
        /* تحديث فوري للوحة التقييمات بعد إعادة البناء — لا انتظار للمرور الدوري */
        setTimeout(function () { safe(passStudent); }, 250);
        setTimeout(function () { safe(passStudent); }, 1300);
      }
    });
  };

  function passStudent() {
    var bar = document.getElementById('daa-tabs'); if (!bar) return;
    var cid = (window.state && state.lastCourse) || ''; if (!cid) return;
    var cfg = cfgOf(cid);
    var btns = Array.prototype.slice.call(bar.querySelectorAll('.daa-tab'));
    var activeGone = false;
    btns.forEach(function (b) {
      var k = b.getAttribute('data-tab');
      if (!cfg[k]) {
        if (b.classList.contains('daa-on')) activeGone = true;
        b.remove();
        var pn = bar.parentNode.querySelector('.daa-panel[data-panel="' + k + '"]');
        if (pn) pn.remove();
        return;
      }
      b.textContent = cfg.labels[k];
    });
    if (activeGone) { var first = bar.querySelector('.daa-tab'); if (first) first.click(); }
    var root = bar.parentNode; if (!root) return;
    var pAbout = root.querySelector('.daa-panel[data-panel="about"]');
    if (pAbout) { var hA = pAbout.querySelector('h2'); if (hA) hA.textContent = cfg.labels.about; }
    var pFaq = root.querySelector('.daa-panel[data-panel="faq"]');
    if (pFaq) {
      var items = (G().faqItems && G().faqItems.length) ? G().faqItems : DEF_FAQ;
      var fsig = 'faq:' + JSON.stringify(items);
      if ((pFaq.getAttribute('data-sig') || '') !== fsig) {
        pFaq.setAttribute('data-sig', fsig);
        pFaq.innerHTML = '<div class="space-y-2">' + items.map(function (f) {
          return '<div class="daa-faq"><button onclick="this.parentNode.classList.toggle(\'open\')">' + esc(f[0]) + ' <span>⌄</span></button><div class="daa-faq-b">' + esc(f[1]) + '</div></div>';
        }).join('') + '</div>';
      }
    }
    var pIns = root.querySelector('.daa-panel[data-panel="instructor"]');
    if (pIns) { var bio = G().insBio; if (bio) { var pg = pIns.querySelector('p'); if (pg) pg.textContent = bio; } }
    var pRev = root.querySelector('.daa-panel[data-panel="reviews"]');
    if (pRev) {
      var em = myEmail(); var a = revAll(); var ownAt = 0; var cnt = 0;
      a.forEach(function (r) { if (r.courseId === cid) { cnt++; if (String(r.email || '').toLowerCase() === em && r.at > ownAt) ownAt = r.at; } });
      var sig = ['rev', cid, cnt, ownAt, em ? 1 : 0, enrolled(cid) ? 1 : 0].join('|');
      var ae = document.activeElement;
      var typing = ae && pRev.contains(ae) && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT');
      if (!typing && (pRev.getAttribute('data-sig') || '') !== sig) {
        pRev.setAttribute('data-sig', sig);
        renderReviewsPanel(pRev, cid, cfg);
      }
    }
    Array.prototype.forEach.call(document.querySelectorAll('#view-detail button'), function (b) {
      if (b.textContent.indexOf('مراجعة الشهادة') > -1 || b.textContent.indexOf('شهادتي') > -1) b.style.display = cfg.certs ? '' : 'none';
    });
  }
  setInterval(function () { safe(passStudent); }, 1000);



  /* ================================================================
     الأدمن: لوحة «🧭 تبويبات صفحة الدورة» بجوار قواعد الإتمام
     ================================================================ */
  function tg(on, fn, arg) {
    return '<label class="daa-switch"><input type="checkbox" ' + (on ? 'checked' : '') + ' onchange="' + fn + '(' + arg + ',this.checked,this)" aria-label="تبديل"><span class="daa-knob"></span></label>';
  }
  function txtIn(id, val, fn, ph) {
    return '<input id="' + id + '" type="text" value="' + esc(val) + '" placeholder="' + esc(ph || '') + '" onchange="' + fn + '(this.value,this)" class="flex-1 min-w-[140px] border-2 rounded-lg px-2 py-1.5 text-xs font-black">';
  }
  var ICONS = { curriculum: '📚', about: 'ℹ️', faq: '❓', instructor: '👨‍🏫', learn: '📝' };

  function injectAdmin() {
    var body = document.getElementById('adm-editor-body'); if (!body) return;
    var del = body.querySelector('button[onclick*="admDeleteCourse"]'); if (!del) return;
    if (document.getElementById('daa-tabs-zone')) return;
    var cid = curCid(); var c = cid ? findC(cid) : null; if (!c) return;
    var cfg = cfgOf(cid); var G0 = G();
    var zone = document.createElement('div');
    zone.id = 'daa-tabs-zone'; zone.className = 'daa-cmp-zone';
    var rows = TABS.map(function (k) {
      if (k === 'reviews') return '<div class="daa-cmp-row"><span class="daa-t">⭐ ' + DEF_LABELS[k] + '<small>دائم الظهور — التقييمات جزء من جودة المنصة (نمط Udemy)</small></span> <span class="text-[10px] font-black text-slate-300">ثابت</span></div>';
      return '<div class="daa-cmp-row"><span class="daa-t">' + ICONS[k] + ' ' + DEF_LABELS[k] + '<small>' + ((k === 'faq' || k === 'instructor') ? 'خاص بالكورس — وله افتراضي عام أدناه' : 'خاص بهذا الكورس') + '</small></span>' + tg(cfg[k], 'DAA_tabSetC', "'" + cid + "','" + k + "'") + '</div>';
    }).join('');
    var labels = ['curriculum', 'about', 'faq', 'instructor', 'learn'].map(function (k) {
      return '<div class="daa-cmp-row"><span class="daa-t">✏️ اسم تبويب «' + DEF_LABELS[k] + '»<small>الاسم الذي يراه الطالب فوق صفحة الدورة</small></span>' + txtIn('daa-tl-' + k, cfg.labels[k], 'DAA_tabLabel', 'اتركه كما هو') + '</div>';
    }).join('');
    var faqTxt = ((G0.faqItems && G0.faqItems.length) ? G0.faqItems : DEF_FAQ).map(function (f) { return f[0] + ' || ' + f[1]; }).join('\n');
    zone.innerHTML =
      '<h4>🧭 تبويبات صفحة الدورة (Course Tabs)</h4>'
      + '<p class="text-[11px] font-bold text-slate-400 mb-1">تحكم كامل: أخفِ أي تبويب لا يخدم هذه الدورة (كورس بلا اختبارات؟ أخفِ «التعلم»). التغيير فوري على صفحة الطالب.</p>'
      + rows
      + '<div class="daa-cmp-row"><span class="daa-t">🎓 إصدار شهادة إتمام لهذه الدورة<small>إطفاؤه = كورس تعليمي بلا شهادة — يختفي زر طلب المراجعة ولا تُطلب اعتمادات</small></span>' + tg(cfg.certs, 'DAA_tabCerts', "'" + cid + "'") + '</div>'
      + '<h4 class="mt-3">✏️ أسماء التبويبات لهذا الكورس</h4>'
      + labels
      + '<p class="text-[11px] font-bold text-slate-400 mt-2 leading-6">🌍 الإعدادات العامة لكل الدورات دفعة واحدة (إظهار/إخفاء + الأسماء + الأسئلة الشائعة + نبذة المدرس) أصبحت في الشريط الجانبي «الإعدادات».</p>';
    var cmp = document.getElementById('daa-cmp-zone');
    if (cmp && cmp.parentNode) cmp.parentNode.insertBefore(zone, cmp.nextSibling);
    else { var card = del.closest('.bg-white') || del.closest('div'); if (card && card.parentNode) card.parentNode.insertBefore(zone, card.nextSibling); }
  }
  /* ---------- إرشاد: بطاقة في «إعدادات النظام» (الشريط الجانبي) تشير لمكان إعدادات الكورس ---------- */
  function injectSettingsHint() {
    var box = document.getElementById('adm-content'); if (!box) return;
    if (!window.ADM || ADM.screen !== 'settings') return;
    if (document.getElementById('daa-settings-hint')) return;
    var hint = document.createElement('div');
    hint.id = 'daa-settings-hint';
    hint.className = 'daa-cmp-zone';
    hint.style.borderColor = '#f59e0b';
    hint.innerHTML = '<h4>🧭 إعدادات الكورس (قواعد الإتمام / التبويبات / الشهادات / وسائل الحماية)</h4>'
      + '<p class="text-[11px] font-bold text-slate-500 leading-6" style="margin-bottom:2px">هذه الشاشة تجمع <b>الإعدادات العامة لكل الدورات دفعة واحدة</b> (اللوحة الذهبية أدناه 🌍) و<b>إعدادات النظام</b> (النسخ الاحتياطي ومحرك البيانات).</p>'
      + '<p class="text-[12px] font-black text-navy-900 leading-7">لإعدادات <b>كورس محدد</b>: الشريط الجانبي «الكورسات» ← زر <span style="background:#0B1B33;color:#fff;border-radius:9999px;padding:2px 10px">تعديل</span> ← تبويب <span style="background:#f59e0b;color:#0B1B33;border-radius:9999px;padding:2px 10px">الإعدادات</span> (آخر تبويب أعلى الصفحة).</p>';
    box.insertBefore(hint, box.firstChild);
  }
  /* ---------- 🌍 لوحة التبويبات العامة لكل الدورات (في شاشة الإعدادات الجانبية) ---------- */
  var EDIT_TABS = ['curriculum', 'about', 'faq', 'instructor', 'learn']; /* التقييمات ثابتة دائماً */
  /* عدّاد التخصيصات الفردية — من المخازن الموثوقة مباشرة (overrides + custom rows) */
  function ovRows() {
    var rows = [];
    try {
      var ov = JSON.parse(localStorage.getItem('daa_course_overrides_v1') || '{}');
      Object.keys(ov).forEach(function (id) { if (ov[id] && ov[id].tabs) rows.push({ id: id, tabs: ov[id].tabs }); });
    } catch (e) { }
    try {
      (window.DAA_DB.all('courses') || []).forEach(function (c) { if (c && c.tabs) rows.push({ id: c.id, tabs: c.tabs }); });
    } catch (e) { }
    return rows;
  }
  function ovCount(k) {
    var n = 0;
    ovRows().forEach(function (r) { if (r.tabs && typeof r.tabs[k] === 'boolean') n++; });
    return n;
  }
  function injectGlobalPanel() {
    var box = document.getElementById('adm-content'); if (!box) return;
    if (!window.ADM || ADM.screen !== 'settings') return;
    if (document.getElementById('daa-gtabs-zone')) return;
    var g = G();
    var gCerts = (typeof g.certs === 'boolean') ? g.certs : true;
    var ovCerts = 0; ovRows().forEach(function (r) { if (r.tabs && typeof r.tabs.certs === 'boolean') ovCerts++; });
    var zone = document.createElement('div');
    zone.id = 'daa-gtabs-zone'; zone.className = 'daa-cmp-zone';
    var visRows = EDIT_TABS.map(function (k) {
      var gv = (g.tabs && typeof g.tabs[k] === 'boolean') ? g.tabs[k] : true;
      var ov = ovCount(k);
      return '<div class="daa-cmp-row"><span class="daa-t">' + ICONS[k] + ' ' + DEF_LABELS[k] + '<small>' + (ov ? '⚠ ' + ov + ' كورس لديه تخصيص خاص يغلب هذا الإعداد العام' : 'عام لكل الدورات غير المخصصة') + '</small></span>' + tg(gv, 'DAA_tabGlobalVis', "'" + k + "'") + '</div>';
    }).join('');
    var lblRows = EDIT_TABS.map(function (k) {
      return '<div class="daa-cmp-row"><span class="daa-t">✏️ اسم «' + DEF_LABELS[k] + '»<small>يظهر في كل الدورات غير المخصصة</small></span>' + txtIn('daa-gtl-' + k, gLabel(k), 'DAA_tabGlobalLabel', 'اتركه كما هو') + '</div>';
    }).join('');
    var faqTxt = ((g.faqItems && g.faqItems.length) ? g.faqItems : DEF_FAQ).map(function (f) { return f[0] + ' || ' + f[1]; }).join('\n');
    zone.innerHTML =
      '<h4>🌍 التبويبات العامة لكل الدورات (تحكم دفعة واحدة)</h4>'
      + '<p class="text-[11px] font-bold text-slate-400 mb-1">هذه الإعدادات تنطبق فورياً على كل الدورات. أي كورس عيّن له الدكتور تخصيصاً من محرر الكورس يغلب العام — وزر «الفرض» أدناه يمسح التخصيصات الفردية.</p>'
      + '<h4 class="mt-2">👁️ الإظهار والإخفاء</h4>'
      + visRows
      + '<div class="daa-cmp-row"><span class="daa-t">⭐ التقييمات<small>دائم الظهور في كل الدورات — جزء من جودة المنصة (نمط Udemy)</small></span> <span class="text-[10px] font-black text-slate-300">ثابت</span></div>'
      + '<div class="daa-cmp-row"><span class="daa-t">🎓 إصدار شهادة إتمام عند اجتياز الدورة<small>' + (ovCerts ? '⚠ ' + ovCerts + ' كورس لديه تخصيص خاص يغلب العام' : 'عام لكل الدورات غير المخصصة — إطفاؤه = منصة بلا شهادات') + '</small></span>' + tg(gCerts, 'DAA_tabGlobalCerts', "'certs'") + '</div>'
      + '<div class="daa-cmp-row"><span class="daa-t">🎓 فرض إعداد الشهادة على كل الدورات<small>يمسح التخصيصات الفردية للشهادة فقط (تبويبات كل كورس كما هي) — كل الدورات تتبع المفتاح العام أعلاه</small></span>'
      + '<button onclick="DAA_tabCertsForceAll(this)" class="bg-orange-100 text-orange-700 text-[11px] font-black px-4 py-2 rounded-full shrink-0">⚡ فرض على الكل</button></div>'
      + '<h4 class="mt-3">✏️ الأسماء العامة للتبويبات</h4>'
      + lblRows
      + '<h4 class="mt-3">📜 المحتوى العام (كل الدورات)</h4>'
      + '<div class="daa-cmp-row flex flex-col items-stretch gap-1"><span class="daa-t">❓ أسئلة شائعة عامة — «سؤال || جواب» في كل سطر</span>'
      + '<textarea onchange="DAA_tabFaqItems(this.value,this)" rows="5" class="w-full border-2 rounded-lg px-2 py-1.5 text-xs font-bold leading-6">' + esc(faqTxt) + '</textarea></div>'
      + '<div class="daa-cmp-row flex flex-col items-stretch gap-1"><span class="daa-t">👨‍🏫 نبذة المدرس العامة</span>'
      + '<textarea onchange="DAA_tabInsBio(this.value,this)" rows="3" class="w-full border-2 rounded-lg px-2 py-1.5 text-xs font-bold leading-6">' + esc(g.insBio || '') + '</textarea></div>'
      + '<div class="daa-cmp-row"><span class="daa-t">⚡ فرض هذه الإعدادات على كل الدورات<small>يمسح التخصيصات الفردية للتبويبات (يبقى مفتاح الشهادات لكل كورس كما هو) — كل الدورات تتبع العام</small></span>'
      + '<button onclick="DAA_tabForceAll(this)" class="bg-red-100 text-red-700 text-[11px] font-black px-4 py-2 rounded-full shrink-0">⚡ فرض على الكل</button></div>';
    var hint = document.getElementById('daa-settings-hint');
    if (hint && hint.parentNode) hint.parentNode.insertBefore(zone, hint.nextSibling);
    else box.insertBefore(zone, box.firstChild);
  }
  window.DAA_tabGlobalVis = function (k, v, el) {
    safe(function () {
      var g = G(); g.tabs = g.tabs || {}; g.tabs[k] = !!v; Gset(g);
      flashRow(el);
      try { toast(v ? '🌍 «' + DEF_LABELS[k] + '» يظهر الآن في كل الدورات غير المخصصة.' : '🌍 أُخفي «' + DEF_LABELS[k] + '» عن كل الدورات غير المخصصة.'); } catch (e) { }
      try { window.paintCards(); } catch (e) { }
    });
  };
  window.DAA_tabGlobalLabel = function (v, el) {
    safe(function () {
      var k = String(el && el.id || '').replace('daa-gtl-', ''); if (!k) return;
      v = String(v || '').trim().slice(0, 40); if (!v) return;
      var g = G(); g.labels = g.labels || {}; g.labels[k] = v; Gset(g);
      flashRow(el);
      try { toast('✏️ الاسم العام لـ«' + DEF_LABELS[k] + '»: «' + v + '»'); } catch (e) { }
    });
  };
  /* النواة بلا تأكيد — للاختبار والأتمتة */
  window.DAA_tabForceAllCore = function () {
    var n = 0;
    try {
      var ov = JSON.parse(localStorage.getItem('daa_course_overrides_v1') || '{}');
      Object.keys(ov).forEach(function (id) {
        if (!ov[id] || !ov[id].tabs) return;
        var nt = {};
        if (typeof ov[id].tabs.certs === 'boolean') nt.certs = ov[id].tabs.certs; /* مفتاح الشهادة يبقى */
        ov[id].tabs = nt; n++;
      });
      localStorage.setItem('daa_course_overrides_v1', JSON.stringify(ov));
    } catch (e) { }
    try {
      var arr = window.DAA_DB.all('courses') || [];
      arr.forEach(function (c) {
        if (!c || !c.tabs) return;
        var nt2 = {};
        if (typeof c.tabs.certs === 'boolean') nt2.certs = c.tabs.certs;
        c.tabs = nt2; n++;
      });
      window.DAA_DB.saveAll('courses', arr);
    } catch (e) { }
    try { if (typeof window.mergeStoredCourses === 'function') window.mergeStoredCourses(); } catch (e) { }
    try { window.paintCards(); } catch (e) { }
    /* إعادة بناء اللوحة لتصفير العدادات */
    var z = document.getElementById('daa-gtabs-zone'); if (z) z.remove();
    return n;
  };
  /* مفتاح الشهادات العام — لكل الدورات دفعة واحدة */
  window.DAA_tabGlobalCerts = function (k, v, el) {
    safe(function () {
      var g = G(); g.certs = !!v; Gset(g);
      flashRow(el);
      try { toast(v ? '🎓 الشهادات مفعّلة لكل الدورات غير المخصصة.' : '🎓 الشهادات مطفأة عامة — كورسات بلا شهادة (يمكن تفعيل كورس محدد من محرره).'); } catch (e) { }
      try { window.paintCards(); } catch (e) { }
    });
  };
  /* فرض إعداد الشهادة على كل الدورات — يمسح التخصيصات الفردية للشهادة فقط */
  window.DAA_tabCertsForceAllCore = function () {
    var n = 0;
    try {
      var ov = JSON.parse(localStorage.getItem('daa_course_overrides_v1') || '{}');
      Object.keys(ov).forEach(function (id) {
        if (!ov[id] || !ov[id].tabs || typeof ov[id].tabs.certs !== 'boolean') return;
        delete ov[id].tabs.certs; n++;
      });
      localStorage.setItem('daa_course_overrides_v1', JSON.stringify(ov));
    } catch (e) { }
    try {
      var arr = window.DAA_DB.all('courses') || [];
      arr.forEach(function (c) {
        if (!c || !c.tabs || typeof c.tabs.certs !== 'boolean') return;
        delete c.tabs.certs; n++;
      });
      window.DAA_DB.saveAll('courses', arr);
    } catch (e) { }
    try { if (typeof window.mergeStoredCourses === 'function') window.mergeStoredCourses(); } catch (e) { }
    try { window.paintCards(); } catch (e) { }
    var z = document.getElementById('daa-gtabs-zone'); if (z) z.remove();
    return n;
  };
  window.DAA_tabCertsForceAll = function (el) {
    safe(function () {
      if (!confirm('فرض إعداد الشهادة العام على كل الدورات؟ سيُمسح أي تخصيص فردي للشهادة (تبويبات كل كورس لن تُمس).')) return;
      var n = window.DAA_tabCertsForceAllCore();
      flashRow(el);
      try { toast('⚡ فُرض إعداد الشهادة العام على ' + n + ' كورساً.'); } catch (e) { }
    });
  };
  window.DAA_tabForceAll = function (el) {
    safe(function () {
      if (!confirm('فرض الإعدادات العامة على كل الدورات؟ سيُمسح أي تخصيص فردي للتبويبات (مفتاح الشهادات لكل كورس لن يُمس).')) return;
      var n = window.DAA_tabForceAllCore();
      flashRow(el);
      try { toast('⚡ فُرضت الإعدادات العامة على ' + n + ' كورساً.'); } catch (e) { }
    });
  };
  setInterval(function () { safe(injectAdmin); safe(injectSettingsHint); safe(injectGlobalPanel); }, 1500);


  /* ---------- أوامر اللوحة — فورية (NN/g) ---------- */
  function flashRow(el) { safe(function () { if (!el || !el.closest) return; var r = el.closest('.daa-cmp-row'); if (r) { r.classList.add('daa-saved'); setTimeout(function () { r.classList.remove('daa-saved'); }, 900); } }); }
  function mergeTabs(cid) {
    var c = findC(cid); var t = (c && c.tabs) ? JSON.parse(JSON.stringify(c.tabs)) : {};
    if (!t.labels) t.labels = {};
    return t;
  }
  window.DAA_tabSetC = function (cid, k, v, el) {
    safe(function () {
      var cfg = cfgOf(cid);
      var visNow = 0; TABS.forEach(function (x) { if (cfg[x]) visNow++; });
      if (!v && visNow <= 1) { try { toast('⚠️ لا يمكن إخفاء آخر تبويب — يجب أن يبقى تبويب واحد ظاهر على الأقل.'); } catch (e) { } if (el) el.checked = true; return; }
      var t = mergeTabs(cid); t[k] = v;
      window.setCourseField(cid, { tabs: t });
      flashRow(el);
      try { toast(v ? '✅ يظهر التبويب للطلاب فوراً.' : '🚫 أُخفي التبويب — لن يراه الطلاب في هذه الدورة.'); } catch (e) { }
    });
  };
  window.DAA_tabSet = function (k, v, el) { window.DAA_tabSetC(curCid(), k, v, el); };
  window.DAA_tabLabelC = function (cid, k, v, el) {
    safe(function () {
      v = String(v || '').trim().slice(0, 40); if (!v) return;
      var t = mergeTabs(cid); t.labels = t.labels || {}; t.labels[k] = v;
      window.setCourseField(cid, { tabs: t });
      flashRow(el);
      try { toast('✏️ اسم التبويب: «' + v + '»'); } catch (e) { }
    });
  };
  window.DAA_tabLabel = function (v, el) {
    safe(function () {
      var cid = curCid(); if (!cid || !el) return;
      var k = String(el.id || '').replace('daa-tl-', ''); if (!k) return;
      window.DAA_tabLabelC(cid, k, v, el);
    });
  };
  window.DAA_tabCerts = function (cid, v, el) {
    safe(function () {
      var t = mergeTabs(cid); t.certs = !!v;
      window.setCourseField(cid, { tabs: t });
      flashRow(el);
      try { toast(v ? '🎓 الشهادات مفعّلة لهذه الدورة.' : '🎓 الشهادات مطفأة — كورس تعليمي بلا شهادة.'); } catch (e) { }
    });
  };
  window.DAA_tabGlobal = function (k, v, el) {
    safe(function () {
      var g = G(); g[k] = !!v; Gset(g); flashRow(el);
      try { toast(v ? '🌍 الافتراضي العام: يظهر.' : '🌍 الافتراضي العام: مخفي للدورات غير المخصصة.'); } catch (e) { }
    });
  };
  window.DAA_tabFaqItems = function (v, el) {
    safe(function () {
      var items = String(v || '').split('\n').map(function (ln) { return ln.split('||'); }).filter(function (p) { return p.length >= 2 && String(p[0]).trim(); }).map(function (p) { return [String(p[0]).trim().slice(0, 140), p.slice(1).join('||').trim().slice(0, 400)]; });
      if (!items.length) return;
      var g = G(); g.faqItems = items; Gset(g); flashRow(el);
      try { toast('❓ حُفظت الأسئلة الشائعة العامة (' + items.length + ' سؤالاً).'); } catch (e) { }
    });
  };
  window.DAA_tabInsBio = function (v, el) {
    safe(function () {
      var g = G(); g.insBio = String(v || '').trim().slice(0, 900); Gset(g); flashRow(el);
      try { toast('👨‍🏫 حُفظت نبذة المدرس العامة.'); } catch (e) { }
    });
  };
})();
