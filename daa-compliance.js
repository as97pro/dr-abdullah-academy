/* ============================================================
   daa-compliance.js — تنفيذ توصيات RESEARCH-ARTICLE.md بالكامل
   المرجعية الموثقة: Teachable 11682463/11682484 + Udemy Quality
   Checklist 229603908 + LearnWorlds Watermark + Baymard.
   P0: قواعد الإتمام (Enforce order / video 90% / quiz gate)
       + Complete & Continue + العلامة المائية الديناميكية
       + حالة Unlisted + فاحص ما قبل النشر (Pre-publish Validator)
   P1: Drip Engine + Bundles + إعادة المحاولات + توثيق شهادة علني
   P2: Quiz Item Analysis + Drop-off Telemetry
   قاعدة: كل قسم داخل safe() — أي فشل لا يُسقط الموقع.
   ============================================================ */
(function () {
  'use strict';
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn('[daa-compliance]', e && e.message); } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&'+ 'amp;', '<': '&'+ 'lt;', '>': '&'+ 'gt;', '"': '&'+ 'quot;', "'": '&'+ '#39;' }[m]; }); }
  function isAdmin() { try { return !!(window.state && state.isAdmin); } catch (e) { return false; } }
  function em() { try { return window.state && state.user ? String(state.user.email || '').toLowerCase() : ''; } catch (e) { return ''; } }
  function findC(id) { try { return (window.DAA23 && window.DAA23.findC) ? window.DAA23.findC(id) : null; } catch (e) { return null; } }
  function syllabusOf(c) { try { return (window.DAA23 && window.DAA23.syllabusOf) ? window.DAA23.syllabusOf(c) : ((c && c.syllabus) || []); } catch (e) { return []; } }
  function toast(m) { try { window.toast(m); } catch (e) { } }
  /* قواعد الإتمام لكل كورس — افتراضي: كلها مطفأة (نموذج Udemy الحر)، الدكتور يفعّلها بضغطة (نموذج Teachable) */
  function cmpOf(c) {
    var x = (c && c.compliance) || {};
    return {
      order: !!x.order,            /* Enforce lesson order — الترتيب الإلزامي */
      video90: !!x.video90,        /* Enforce video watching 90% — Teachable */
      quizGate: !!x.quizGate,      /* اجتياز الكويز قبل فتح ما بعده */
      passScore: x.passScore != null ? Number(x.passScore) : 80,
      watermark: x.watermark !== false /* العلامة المائية الديناميكية — افتراضياً مفعّلة */
    };
  }
  function saveCmp(cid, patch) {
    safe(function () {
      var c = findC(cid); if (!c) return;
      var next = cmpOf(c); Object.keys(patch || {}).forEach(function (k) { next[k] = patch[k]; });
      window.setCourseField(cid, { compliance: next });
    });
  }

  /* ===== CSS (يعيد استخدام .daa-switch من daa-media.js إن وجدت) ===== */
  safe(function () {
    var s = document.createElement('style'); s.textContent =
      '.daa-cmp-zone{margin-top:14px;background:#fff;border:2px solid #e2e8f0;border-radius:18px;padding:18px}' +
      '.daa-cmp-zone h4{font-weight:900;font-size:14px;margin-bottom:4px;color:#0B1B33;display:flex;align-items:center;gap:8px}' +
      '.daa-cmp-row{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;border-bottom:1px dashed #e2e8f0;transition:background .15s}' +
      '.daa-cmp-row:hover{background:#f8fafc}' +
      '.daa-cmp-row .daa-t{flex:1;font-size:12.5px;font-weight:900;line-height:1.6}' +
      '.daa-cmp-row .daa-t small{display:block;font-weight:700;color:#94a3b8;font-size:10px}' +
      /* المفتاح: الـ input صفر الحجم داخل label — الصف/المفتاح كله هدف نقر (NN/g touch target) */
      '.daa-cmp-zone label.daa-switch{position:relative;display:inline-block;width:52px;height:28px;flex:none;cursor:pointer;border-radius:9999px;background:#cbd5e1;transition:.2s;box-shadow:inset 0 1px 3px rgba(0,0,0,.12)}' +
      '.daa-cmp-zone label.daa-switch input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer;z-index:2}' +
      '.daa-cmp-zone label.daa-switch .daa-knob{position:absolute;width:22px;height:22px;right:3px;top:3px;background:#fff;border-radius:50%;transition:.2s;box-shadow:0 1px 4px rgba(0,0,0,.35);pointer-events:none}' +
      '.daa-cmp-zone label.daa-switch:has(input:checked){background:#16a34a}' +
      '.daa-cmp-zone label.daa-switch:has(input:checked) .daa-knob{transform:translateX(-24px)}' +
      '.daa-cmp-zone select,.daa-cmp-zone input[type=number],.daa-cmp-zone input[type=text]{cursor:pointer}' +
      /* تغذية راجعة فورية: وميض أخضر للسطر المحفوظ */
      '@keyframes daaSaveFlash{0%{box-shadow:0 0 0 0 rgba(22,163,54,.55)}100%{box-shadow:0 0 0 10px rgba(22,163,54,0)}}' +
      '.daa-cmp-row.daa-saved{animation:daaSaveFlash .7s ease-out;background:#f0fdf4!important;border-radius:14px}' +
      '.daa-unlisted-badge{position:absolute;top:10px;left:10px;z-index:5;background:#7c3aed;color:#fff;font-size:10px;font-weight:900;padding:3px 10px;border-radius:9999px;box-shadow:0 2px 8px rgba(124,58,237,.5)}' +
      /* إخفاء حتمي: class بـ !important يغلب أي inline style تعيده أي طبقة (نهاية سباق applyCatalog) */
      '.daa-unlisted-hide{display:none !important}' +
      '.daa-bundle-badge{position:absolute;bottom:10px;right:10px;z-index:5;background:#ec4899;color:#fff;font-size:10px;font-weight:900;padding:3px 10px;border-radius:9999px}' +
      /* شريط «أكملت والتالي» + شريحة نسبة المشاهدة */
      '.daa-cc-bar{position:absolute;bottom:14px;right:14px;left:14px;z-index:20;display:flex;align-items:center;gap:10px;background:rgba(11,27,51,.94);border-radius:16px;padding:10px 14px;flex-wrap:wrap}' +
      '.daa-cc-pct{flex:1;min-width:150px;font-size:11px;font-weight:900;color:#e2e8f0}' +
      '.daa-cc-pct .daa-bar{height:6px;background:#1e293b;border-radius:99px;margin-top:5px;overflow:hidden}' +
      '.daa-cc-pct .daa-bar i{display:block;height:100%;background:#f59e0b;border-radius:99px;transition:width .3s}' +
      '.daa-cc-btn{background:#16a34a;color:#fff;font-weight:900;font-size:12px;border-radius:9999px;padding:8px 16px;cursor:pointer;border:0;white-space:nowrap}' +
      '.daa-cc-btn:disabled{background:#475569;cursor:not-allowed}' +
      /* العلامة المائية الديناميكية — LearnWorlds/Gumlet */
      '.daa-wm-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:15}' +
      /* العلامة المائية المرئية (نمط Udemy/Teachable): أبيض بحد أسود رباعي — واضحة على أي خلفية */
      '.daa-wm{position:absolute;z-index:15;pointer-events:none;white-space:nowrap;font-weight:700;font-size:13px;color:#fff;' +
      'opacity:.62;' +
      'text-shadow:-1px -1px 2px rgba(0,0,0,.95),1px -1px 2px rgba(0,0,0,.95),-1px 1px 2px rgba(0,0,0,.95),1px 1px 2px rgba(0,0,0,.95),0 0 6px rgba(0,0,0,.8);' +
      'transition:left 4.8s ease-in-out, top 4.8s ease-in-out;letter-spacing:.2px;direction:ltr}' +
      '.daa-wm[data-wi="1"]{opacity:.34;font-size:11px;transition-duration:7.5s}' +
      '.daa-wm[data-wi="2"]{opacity:.2;font-size:11px;transition-duration:10s}' +
      '@media (prefers-reduced-motion: reduce){.daa-wm{transition:none}}' +
      /* حماية ملء الشاشة: الحاوية هي التي تدخل ملء الشاشة (لا الفيديو) لتبقى العلامة ظاهرة */
      '.daa-video-wrap:fullscreen{background:#000;width:100%;height:100%;display:flex;align-items:center;justify-content:center}' +
      '.daa-video-wrap:-webkit-full-screen{background:#000;width:100%;height:100%}' +
      '.daa-video-wrap:fullscreen video{width:100%;height:100%;object-fit:contain}' +
      '.daa-fs-btn{position:absolute;z-index:18;right:12px;bottom:56px;width:40px;height:40px;border-radius:12px;background:rgba(11,27,51,.82);color:#fff;font-size:17px;display:flex;align-items:center;justify-content:center;cursor:pointer;border:0;transition:.15s}' +
      '.daa-fs-btn:hover{background:rgba(245,158,11,.95);color:#0B1B33}' +
      /* نافذة التوثيق العلنية */
      '.daa-verify-overlay{position:fixed;inset:0;background:rgba(2,6,23,.78);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.daa-verify-box{background:#fff;border-radius:24px;max-width:440px;width:100%;padding:26px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5)}';
    document.head.appendChild(s);
  });

  /* ================================================================
     1) مخزن نسبة المشاهدة الصافية (Teachable: 90% من زمن الفيديو)
     daa_watch_v1 = { email: { courseId: { lessonKey: [ثوانٍ فريدة] } } }
     الثواني الفريدة تمنع غش «مط العرض» والقفز للنهاية: المشاهدة
     الصافية فقط تُحتسب (شاهد 20 ث + آخر 50 ث من 100 ث = 70%).
     ================================================================ */
  var WKEY = 'daa_watch_v1';
  function watchAll() { try { return JSON.parse(localStorage.getItem(WKEY) || '{}'); } catch (e) { return {}; } }
  function watchSave(o) { try { localStorage.setItem(WKEY, JSON.stringify(o)); } catch (e) { } }
  function watchSet(email, cid, key, secs) {
    var o = watchAll(); if (!o[email]) o[email] = {}; if (!o[email][cid]) o[email][cid] = {};
    o[email][cid][key] = secs; watchSave(o);
  }
  window.DAA_watchPct = function (cid, key, email) {
    var e = email || em(); if (!e) return 0;
    try { var m = (watchAll()[e] || {})[cid]; return m ? (m[key] || []).length : 0; } catch (er) { return 0; }
  };
  /* تسجيل أحداث التسرب (Udemy Drop-off Telemetry) — P2 */
  var DKEY = 'daa_dropoff_v1';
  function dropAll() { try { return JSON.parse(localStorage.getItem(DKEY) || '[]'); } catch (e) { return []; } }
  function dropPush(row) {
    var a = dropAll(); a.push(row); if (a.length > 600) a = a.slice(-600);
    try { localStorage.setItem(DKEY, JSON.stringify(a)); } catch (e) { }
  }

  /* ================================================================
     2) بوابات الإتمام الثلاث (Teachable Course Compliance)
     ================================================================ */
  var ctx = { cid: null, key: null, si: -1, li: -1, lesson: null, trackable: false, dur: 0 };
  var secsSet = {};          /* فهرس الثواني الفريدة للدرس الحالي */
  var lastSaveAt = 0;

  function flatLessons(c) {
    var out = [], sy = syllabusOf(c);
    sy.forEach(function (s, si) {
      (s.lessons || []).forEach(function (l, li) {
        if (!isAdmin() && l.published === false) return;
        out.push({ key: l.key || (si + '-' + li), si: si, li: li, l: l });
      });
    });
    return out;
  }
  function isQuizPassed(cid, passScore) {
    try {
      var e = em(); if (!e) return false;
      var best = 0;
      window.DAA_DB.all('attempts').forEach(function (a) {
        if (a.email === e && (a.courseId === cid || a.course_id === cid) && typeof a.score === 'number') best = Math.max(best, a.score);
      });
      return best >= passScore;
    } catch (er) { return false; }
  }
  /* أول درس سابق غير مكتمل في الترتيب (Enforce order) */
  function prevUndone(c, key) {
    var flat = flatLessons(c), found = false;
    for (var i = 0; i < flat.length; i++) {
      if (flat[i].key === key) { found = true; break; }
      var done = false;
      try { done = window.state.doneLessons.has(flat[i].key); } catch (er) { }
      if (!done) return flat[i];
    }
    return found ? null : null;
  }
  function gateCheck(cid, key, lesson, forUncomplete) {
    var c = findC(cid); if (!c) return { ok: true };
    if (forUncomplete) return { ok: true }; /* إلغاء الإتمام مسموح دائماً */
    var cmp = cmpOf(c);
    if (cmp.quizGate && lesson && lesson.type === 'quiz' && !isQuizPassed(cid, cmp.passScore)) {
      return { ok: false, msg: '⛔ يجب اجتياز الكويز بدرجة ' + cmp.passScore + '% على الأقل قبل إتمام هذا الدرس — من قواعد الاعتماد الأكاديمي.' };
    }
    if (cmp.video90 && lesson && lesson.type === 'video' && ctx.key === key && ctx.trackable) {
      var need = Math.ceil((ctx.dur || 0) * 0.9);
      var have = Object.keys(secsSet).length;
      if (have < need) {
        return { ok: false, msg: '⏳ قاعدة الاعتماد: يجب مشاهدة 90% من زمن الفيديو — شاهدت ' + have + ' من ' + need + ' ثانية.' };
      }
    }
    if (cmp.order) {
      var pv = prevUndone(c, key);
      if (pv) return { ok: false, msg: '🔒 الترتيب الإلزامي مُفعّل — أكمل «' + (pv.l ? pv.l.t : pv.key) + '» أولاً.' };
    }
    return { ok: true };
  }

  /* ================================================================
     3) تعقب الثواني المشاهدة + شريط «أكملت — التالي ▶»
     ================================================================ */
  function attachTracker() {
    safe(function () {
      var open = document.getElementById('player-open'); if (!open || open.style.display === 'none') return;
      var v = open.querySelector('video');
      if (!v || v.__daaTracked) return;
      v.__daaTracked = true;
      secsSet = {};
      var lastSec = -1;
      v.addEventListener('timeupdate', function () {
        safe(function () {
          if (!v.duration || !isFinite(v.duration)) return;
          ctx.dur = v.duration;
          var s = Math.floor(v.currentTime);
          if (s !== lastSec) { lastSec = s; secsSet[s] = true; }
          var now = Date.now();
          if (now - lastSaveAt > 5000) { lastSaveAt = now; watchSet(em(), ctx.cid, ctx.key, Object.keys(secsSet)); }
          updateCcBar();
        });
      });
      v.addEventListener('ended', function () {
        safe(function () { watchSet(em(), ctx.cid, ctx.key, Object.keys(secsSet)); updateCcBar(); });
      });
    });
  }
  function updateCcBar() {
    safe(function () {
      var pctEl = document.getElementById('daa-cc-pct-num'); if (!pctEl) return;
      if (!ctx.trackable || !ctx.dur) return;
      var have = Object.keys(secsSet).length, p = Math.min(100, Math.floor(have / Math.max(1, ctx.dur) * 100));
      pctEl.textContent = p + '%';
      var fill = document.getElementById('daa-cc-fill'); if (fill) fill.style.width = p + '%';
      var btn = document.getElementById('daa-cc-btn');
      var c = findC(ctx.cid); var cmp = c ? cmpOf(c) : { video90: false };
      if (btn) btn.disabled = cmp.video90 && p < 90;
    });
  }
  function injectCcBar() {
    safe(function () {
      var open = document.getElementById('player-open');
      if (!open || open.style.display === 'none') return;
      if (open.querySelector('.daa-cc-bar')) return;
      var c = findC(ctx.cid); if (!c) return;
      var cmp = cmpOf(c);
      var showPct = cmp.video90 && ctx.trackable;
      var bar = document.createElement('div');
      bar.className = 'daa-cc-bar';
      bar.innerHTML =
        (showPct
          ? '<div class="daa-cc-pct">شاهدت <b id="daa-cc-pct-num">0%</b> — يلزم 90% لإتمام الدرس<div class="daa-bar"><i id="daa-cc-fill" style="width:0%"></i></div></div>'
          : '<div class="daa-cc-pct">🎬 انتهيت من هذا الدرس؟ أتمّه وانتقل للتالي فوراً.</div>')
        + '<button id="daa-cc-btn" class="daa-cc-btn" onclick="DAA_ccComplete()">✓ أكملت — التالي ▶</button>';
      open.appendChild(bar);
      updateCcBar();
    });
  }
  window.DAA_ccComplete = function () {
    safe(function () {
      var gate = gateCheck(ctx.cid, ctx.key, ctx.lesson, false);
      if (!gate.ok) { toast(gate.msg); return; }
      if (!window.state.doneLessons.has(ctx.key)) { try { window.toggleLesson(ctx.key); } catch (e) { } }
      var c = findC(ctx.cid); if (!c) return;
      var flat = flatLessons(c), idx = -1;
      for (var i = 0; i < flat.length; i++) if (flat[i].key === ctx.key) { idx = i; break; }
      if (idx > -1 && idx + 1 < flat.length) {
        var nx = flat[idx + 1], l = nx.l;
        if (!isAdmin() && l.published === false) { toast('✅ أتممت الدرس — لا دروس تالية منشورة.'); return; }
        toast('✅ أتممت — جارٍ فتح: ' + l.t);
        try { window.playLesson2(nx.key, nx.si, nx.li); } catch (e) { }
      } else {
        toast('🎉 أتممت آخر درس — أحسنت!');
      }
    });
  };

  /* ================================================================
     4) العلامة المائية الديناميكية (LearnWorlds Forensic WM)
     عنصر DOM أبيض بحد أسود رباعي (نمط علامات التلفزيون/Udemy) —
     واضحة على أي خلفية (سوداء أو بيضاء)، شفافية 62% لا تحجب
     المحتوى، تنزلق بنعومة (transition CSS — لا قفزات) لهدف جديد
     كل 12 ثانية، pointer-events:none فلا تعيق شيئاً، تحترم
     prefers-reduced-motion (ثابتة عند تقليل الحركة)، وتُزال فوراً
     عند إطفاء المفتاح أو مغادرة الفيديو. تلتئم ذاتياً كل 1.5 ثانية.
     ================================================================ */
  function wmLabel() {
    return ((window.state.user && state.user.name) || 'طالب') + ' | ' + em() + ' | أكاديمية د. عبدالله';
  }
  var wmState = { host: null, timer: null, mo: null, tamper: 0, lastWarn: 0 };
  function stopWm() {
    if (wmState.timer) { clearInterval(wmState.timer); wmState.timer = null; }
    if (wmState.mo) { try { wmState.mo.disconnect(); } catch (e) { } wmState.mo = null; }
    wmState.host = null;
    var open = document.getElementById('player-open');
    if (open) { var all = open.querySelectorAll('.daa-wm'); for (var i = 0; i < all.length; i++) all[i].remove(); }
  }
  function placeWm(el, first) {
    safe(function () {
      if (!el.isConnected) return;
      var fx = first ? (0.05 + Math.random() * 0.08) : 0.04 + Math.random() * 0.55;
      var fy = first ? 0.9 : 0.08 + Math.random() * 0.7;
      el.style.left = (fx * 100) + '%';
      el.style.top = (fy * 100) + '%';
    });
  }
  function makeWmLayer(host, i) {
    var el = document.createElement('div');
    el.className = 'daa-wm';
    el.setAttribute('data-wi', String(i));
    el.setAttribute('aria-hidden', 'true');
    el.textContent = wmLabel();
    host.appendChild(el);
    placeWm(el, i === 0);
    if (i > 0) { el.style.left = (0.15 + Math.random() * 0.45) * 100 + '%'; el.style.top = (0.15 + Math.random() * 0.6) * 100 + '%'; }
    return el;
  }
  function startWatermark() {
    safe(function () {
      var open = document.getElementById('player-open');
      if (!open) return;
      var playing = open.style.display !== 'none';
      var vid = open.querySelector('video');
      var c = findC(ctx.cid);
      var allowed = !!(playing && vid && c && em() && cmpOf(c).watermark !== false);
      if (!allowed) { stopWm(); return; }
      var host = (vid.parentNode && vid.parentNode.nodeType === 1) ? vid.parentNode : open;
      var existing = open.querySelectorAll('.daa-wm');
      if (existing.length >= 3 && wmState.host === host) return; /* الطبقات الثلاث تعمل فوق نفس الفيديو */
      stopWm();
      var layers = [makeWmLayer(host, 0), makeWmLayer(host, 1), makeWmLayer(host, 2)];
      wmState.host = host;
      /* حركة مستمرة دائمة: نبضة كل 1 ث، الطبقة الرئيسية تتنقل كل 5 ث
         بانتقال 4.8 ث — أي أنها تنزلق دائماً بلا توقف (نمط LearnWorlds)،
         والطبقتان الخافتتان كل 8 و11 ث. مع reduced-motion تصبح قفزات
         لحظية كل 5 ث — الحماية لا تتوقف أبداً. */
      var tickN = 0;
      var periods = [5, 8, 11];
      wmState.timer = setInterval(function () {
        safe(function () {
          tickN += 1;
          for (var i = 0; i < 3; i++) {
            var el = host.querySelector('.daa-wm[data-wi="' + i + '"]');
            if (!el) { el = makeWmLayer(host, i); layers[i] = el; }   /* التئام ذاتي */
            if (tickN % periods[i] !== 0) continue;
            el.textContent = wmLabel();
            placeWm(el, false);
          }
        });
      }, 1000);
      armTamperGuard(host);
      armFullscreenGuard(host);
    });
  }
  /* حارس مضاد للعبث: حذف العلامة من DevTools أو إخفاؤها بـ CSS
     → تُكتشف فوراً، تُستعاد، وتُسجَّل المحاولة (أقوى رادع واقعي متاح بلا DRM) */
  function armTamperGuard(host) {
    safe(function () {
      if (!window.MutationObserver) return;
      if (wmState.mo) { try { wmState.mo.disconnect(); } catch (e) { } }
      wmState.mo = new MutationObserver(function (muts) {
        safe(function () {
          var tampered = false;
          muts.forEach(function (m) {
            if (m.type === 'childList') {
              Array.prototype.forEach.call(m.removedNodes || [], function (n) {
                if (n && n.classList && n.classList.contains('daa-wm')) tampered = true;
              });
            } else if (m.type === 'attributes' && m.target && m.target.classList && m.target.classList.contains('daa-wm')) {
              var st = m.target.getAttribute('style') || '';
              if (/display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(\.0+)?\s*(;|$)/i.test(st)) tampered = true;
            }
          });
          if (!tampered) return;
          wmState.tamper++;
          var now = Date.now();
          if (now - wmState.lastWarn > 5000) {
            wmState.lastWarn = now;
            toast('⚠️ محاولة تعطيل العلامة المائية — سُجّلت وعُيدت فوراً.');
          }
          for (var i = 0; i < 3; i++) {
            if (!host.querySelector('.daa-wm[data-wi="' + i + '"]')) makeWmLayer(host, i);
          }
        });
      });
      wmState.mo.observe(host, { childList: true, subtree: false, attributes: true, attributeFilter: ['style'] });
    });
  }
  /* ================================================================
     4ب) حارس ملء الشاشة — العلامة المائية تختفي إن دخل الفيديو نفسه
     ملء الشاشة (المتصفح يعرض العنصر وذريته فقط). الحل المعماري
     المعتمد عالمياً: الحاوية هي التي تدخل ملء الشاشة لا الفيديو:
     1) إزالة زر الملء الأصلي من الفيديو (controlslist nofullscreen)
     2) زر ملء شاشة خاص بنا فوق الحاوية
     3) fullscreenchange: إن دخل الفيديو نفسه (Firefox/safari) نعيد
        الملء على الحاوية خلال 120ms — فتبقى العلامة المائية ظاهرة.
     ================================================================ */
  var fsGuardArmed = false;
  function armFullscreenGuard(host) {
    safe(function () {
      host.classList.add('daa-video-wrap');
      var vid = host.querySelector('video');
      if (vid) {
        try { vid.setAttribute('controlslist', ((vid.getAttribute('controlslist') || '') + ' nofullscreen').trim()); } catch (e) { }
        try { if (vid.controlsList && vid.controlsList.add) vid.controlsList.add('nofullscreen'); } catch (e) { }
      }
      var old = host.querySelector('.daa-fs-btn'); if (old) old.remove();
      var btn = document.createElement('button');
      btn.className = 'daa-fs-btn';
      btn.title = 'ملء الشاشة';
      btn.setAttribute('aria-label', 'ملء الشاشة');
      btn.textContent = '⛶';
      btn.onclick = function (ev) {
        ev.stopPropagation();
        safe(function () {
          var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
          if (fsEl) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
          var h = host; /* الحاوية — لا الفيديو */
          if (h.requestFullscreen) h.requestFullscreen();
          else if (h.webkitRequestFullscreen) h.webkitRequestFullscreen();
        });
      };
      host.appendChild(btn);
      if (!fsGuardArmed) {
        fsGuardArmed = true;
        ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (evn) {
          document.addEventListener(evn, function () {
            safe(function () {
              var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
              if (!fsEl || fsEl.tagName !== 'VIDEO') return;   /* دخل الفيديو نفسه؟ */
              var h = fsEl.parentNode && fsEl.parentNode.classList && fsEl.parentNode.classList.contains('daa-video-wrap')
                ? fsEl.parentNode : (document.getElementById('player-open') || document.body);
              (document.exitFullscreen || document.webkitExitFullscreen || function () { }).call(document);
              setTimeout(function () {
                safe(function () {
                  if (h.requestFullscreen) h.requestFullscreen();
                  else if (h.webkitRequestFullscreen) h.webkitRequestFullscreen();
                });
              }, 140);
            });
          });
        });
      }
    });
  }

  /* ================================================================
     5) التغليف: playLesson2 (سياق + Drip + ترتيب + تسرب + تعقب)
     ================================================================ */
  safe(function () {
    var origPlay = window.playLesson2;
    if (typeof origPlay !== 'function') return;
    window.playLesson2 = function (key, si, li) {
      safe(function () {
        var c = findC(window.state ? state.lastCourse : ''); if (!c) return;
        /* Drop-off: غادر درساً مفتوحاً وفتح آخر — سجّل نقطة التعثر (P2) */
        if (ctx.cid === c.id && ctx.key && ctx.key !== key) {
          dropPush({ email: em(), cid: ctx.cid, key: ctx.key, lesson: ctx.lesson ? ctx.lesson.t : '', at: Date.now(), watched: Object.keys(secsSet).length, dur: Math.round(ctx.dur || 0) });
        }
        var sy = syllabusOf(c);
        var l = sy[si] && sy[si].lessons ? sy[si].lessons[li] : null; if (!l) return;
        /* جدولة المحتوى Drip (P1): القسم مقفل حتى تاريخ الاشتراك + N يوم */
        var drip = (c.drip || {})[si];
        if (drip > 0 && !isAdmin()) {
          var er = null;
          try { er = window.DAA_DB.one('enroll', function (x) { return x.email === em() && (x.courseId === c.id || x.course_id === c.id); }); } catch (e2) { }
          if (er) { /* الجدولة تخص المشتركين فقط — المعاينات المجانية يفتحها المنطق الأصلي */
            var openAt = new Date(er.at || Date.now()).getTime() + Number(drip) * 86400000;
            if (Date.now() < openAt) {
              var days = Math.ceil((openAt - Date.now()) / 86400000);
              toast('⏳ جدولة المحتوى: يُفتح «' + l.t + '» بعد ' + days + ' يوم من اشتراكك.');
              return;
            }
          }
        }
        /* الترتيب الإلزامي: منع تشغيل درس قبل إتمام سابقه */
        var cmp = cmpOf(c);
        if (cmp.order && !isAdmin()) {
          var flat = flatLessons(c), prev = null;
          for (var i = 0; i < flat.length; i++) { if (flat[i].key === key) break; prev = flat[i]; }
          if (prev) {
            var pd = false;
            try { pd = window.state.doneLessons.has(prev.key); } catch (e3) { }
            if (!pd) { toast('🔒 أكمل «' + (prev.l ? prev.l.t : prev.key) + '» أولاً — الترتيب الإلزامي مُفعّل.'); return; }
          }
        }
        ctx = { cid: c.id, key: l.key || (si + '-' + li), si: si, li: li, lesson: l, trackable: false, dur: 0 };
        secsSet = {};
        lastSaveAt = 0;
        /* استعادة المشاهدة المحفوظة (تنجو من refresh) */
        var saved = window.DAA_watchPct(c.id, ctx.key);
        if (saved > 0) { for (var q = 0; q < saved; q++) secsSet[q] = true; }
      });
      origPlay(key, si, li);
      setTimeout(function () {
        safe(function () {
          var open = document.getElementById('player-open'); if (!open) return;
          ctx.trackable = !!open.querySelector('video'); /* embed لا يُقاس → معفى */
          attachTracker(); injectCcBar(); startWatermark();
        });
      }, 700);
      setTimeout(function () { safe(function () { attachTracker(); injectCcBar(); startWatermark(); updateCcBar(); }); }, 1800);
    };
  });
  /* toggleLesson مُغلّف ببوابات الإتمام الثلاث */
  safe(function () {
    var origTog = window.toggleLesson;
    if (typeof origTog !== 'function') return;
    window.toggleLesson = function (key) {
      safe(function () {
        var c = findC(window.state ? state.lastCourse : '');
        if (!c) { origTog(key); return; }
        var done = false;
        try { done = window.state.doneLessons.has(key); } catch (e) { }
        if (!done) {
          var lesson = ctx.key === key ? ctx.lesson : null;
          if (!lesson) {
            var flat = flatLessons(c);
            for (var i = 0; i < flat.length; i++) if (flat[i].key === key) { lesson = flat[i].l; break; }
          }
          var gate = gateCheck(c.id, key, lesson, false);
          if (!gate.ok) { toast(gate.msg); return; }
        }
        origTog(key);
      });
    };
  });

  /* ================================================================
     6) حالة Unlisted (Teachable 11682484) — P0
     مخفية من الكتالوج للطلاب، تعمل بروابطها المباشرة،
     والمشتركون القدامى يبقون داخلها. الأدمن يرى شارة بنفسجية.
     + شارة الحزم 🎁 على البطاقات (P1)
     تُطبق بعد كل رسم (paintCards/renderCourses) وكل المراجع
     القديمة مُعاد توجيهها — لا سباق ولا إعادة إظهار.
     ================================================================ */
  function catalogPass() {
    safe(function () {
      var grid = document.getElementById('courses-grid'); if (!grid) return;
      var adm = isAdmin();
      Array.prototype.forEach.call(grid.children, function (card) {
        var cid = card.getAttribute('data-course-id'); if (!cid) return;
        var c = findC(cid); if (!c) return;
        /* unlisted: مخفية عن الطلاب في الكتالوج — class قاهر يغلب أي إعادة ضبط inline من أي طبقة */
        if (c.status === 'unlisted' && !adm) { card.classList.add('daa-unlisted-hide'); card.style.display = 'none'; return; }
        card.classList.remove('daa-unlisted-hide');
        if (adm) {
          var h = card.querySelector('.h-44') || card;
          var ob = card.querySelector('.daa-unlisted-badge'); if (ob) ob.remove();
          if (c.status === 'unlisted') {
            var b = document.createElement('span');
            b.className = 'daa-unlisted-badge'; b.textContent = 'غير مدرج';
            h.appendChild(b);
          }
        }
        /* شارة الحزمة */
        var ch = (c.bundleChildren || []);
        var bh = card.querySelector('.h-44') || card;
        var bb = card.querySelector('.daa-bundle-badge'); if (bb) bb.remove();
        if (ch.length) {
          var b2 = document.createElement('span');
          b2.className = 'daa-bundle-badge'; b2.textContent = '🎁 حزمة (' + ch.length + ' كورسات)';
          bh.appendChild(b2);
        }
      });
    });
  }
  safe(function () {
    var prevPaint = window.paintCards;
    if (typeof prevPaint === 'function') {
      window.paintCards = function () { prevPaint(); catalogPass(); };
    }
    /* renderCourses وحده يعيد display:'' (طبقة النشر) — نغلفه بنفس المرور */
    var prevRC = window.renderCourses;
    if (typeof prevRC === 'function') {
      window.renderCourses = function (f, k) { prevRC(f, k); catalogPass(); };
    }
    /* إعادة توجيه كل مراجع الرسم القديمة إلى النسخة النهائية (منع إعادة إظهار unlisted) */
    if (window.DAA_paint) window.DAA_paint = window.paintCards;
    if (window.DAA20) window.DAA20.paint = window.paintCards;
    if (window.DAA19) window.DAA19.paint = window.paintCards;
    if (window.DAA21) window.DAA21.fix = window.paintCards;
  });
  /* شبكة أمان معمارية: go() الداخلية تستدعي renderCourses الأصلي (يتجاوز كل الأغلفة)
     → MutationObserver + مرور دوري يضمنان إخفاء unlisted مهما أُعيد الرسم ومن أي طبقة */
  safe(function () {
    if (window.MutationObserver) {
      var moGrid = document.getElementById('courses-grid');
      if (moGrid) {
        var mo = new MutationObserver(function () { catalogPass(); });
        mo.observe(moGrid, { childList: true });
      }
    }
    setInterval(catalogPass, 2000);
  });
  /* بانر Unlisted في صفحة التفاصيل — الطالب يدخلها بالرابط المباشر فقط */
  safe(function () {
    var prevDetail = window.renderDetail;
    if (typeof prevDetail !== 'function') return;
    window.renderDetail = function (c) {
      prevDetail(c);
      safe(function () {
        var cc = c || findC(window.state ? state.lastCourse : '');
        if (!cc || cc.status !== 'unlisted' || isAdmin()) return;
        var old = document.getElementById('daa-unlist-banner'); if (old) old.remove();
        var hero = document.getElementById('enroll-badge');
        var host = (hero && hero.parentNode) || document.querySelector('#view-detail .bg-white');
        if (!host) return;
        var b = document.createElement('div');
        b.id = 'daa-unlist-banner';
        b.className = 'daa-draft-banner';
        b.style.borderColor = '#7c3aed'; b.style.background = '#f5f3ff';
        b.innerHTML = '<span class="daa-db-txt" style="color:#4c1d95">🔗 <b>غير مدرجة</b> — وصلت إليها برابط مباشر. لن تظهر في الكتالوج العام.</span>';
        host.insertBefore(b, host.firstChild);
      });
    };
  });

  /* ================================================================
     7) لوحة الأدمن: «قواعد الإتمام والنشر» داخل تبويب الإعدادات
     مرجعية UX: NN/g toggles — تأثير فوري + وسم حالة غير محايد.
     ================================================================ */
  function adminPanel() {
    safe(function () {
      var body = document.getElementById('adm-editor-body'); if (!body) return;
      var del = body.querySelector('button[onclick*="admDeleteCourse"]'); if (!del) return;
      var zone = document.getElementById('daa-cmp-zone');
      if (zone) return;
      /* بطاقة إعدادات النشر — نُدرج لوحتنا ككتلة شقيقة تحتها (بلا ضغط داخل صف flex) */
      var card = del.closest('.bg-white') || del.closest('div');
      if (!card || !card.parentNode) return;
      var cid = (typeof ADM !== 'undefined' && ADM && ADM.courseId) ? ADM.courseId : '';
      var c = cid ? findC(cid) : null; if (!c) return;
      var cmp = cmpOf(c);
      var sy = syllabusOf(c);
      /* مفتاح NN/g: input يغطي الحبة كاملة (52×28) داخل label — قابل للنقر فعلياً */
      function tg(on, fn, arg) {
        return '<label class="daa-switch"><input type="checkbox" ' + (on ? 'checked' : '') + ' onchange="' + fn + '(' + arg + ',this.checked,this)" aria-label="تبديل"><span class="daa-knob"></span></label>';
      }
      zone = document.createElement('div');
      zone.id = 'daa-cmp-zone';
      zone.className = 'daa-cmp-zone';
      var dripRows = sy.map(function (s, i) {
        var d = ((c.drip || {})[i]) || 0;
        return '<div class="daa-cmp-row"><span class="daa-t">' + esc((s.t || ('القسم ' + (i + 1))).slice(0, 44)) + '<small>' + (d > 0 ? 'يُفتح بعد ' + d + ' يوم من الاشتراك' : 'مفتوح فوراً') + '</small></span>' +
          '<input type="number" min="0" max="365" value="' + d + '" onchange="DAA_cmpDrip(' + i + ',this.value,this)" class="w-20 border-2 rounded-lg px-2 py-1.5 text-xs font-black text-center" title="يُفتح بعد N يوم من اشتراك الطالب — 0 = مفتوح فوراً"></div>';
      }).join('');
      zone.innerHTML =
        '<h4>🔐 قواعد الإتمام والاعتماد (Course Compliance)</h4>' +
        '<p class="text-[11px] font-bold text-slate-400 mb-1">نموذج Teachable — يضمن مصداقية الشهادات الهندسية. التغييرات فورية وتنطبق على الطلاب لحظياً.</p>' +
        '<div class="daa-cmp-row"><span class="daa-t">🔒 الترتيب الإلزامي — لا يُفتح درس قبل إتمام سابقه<small>Teachable: Enforce Lesson Order</small></span>' + tg(cmp.order, 'DAA_cmpSet', "'order'") + '</div>' +
        '<div class="daa-cmp-row"><span class="daa-t">⏳ اشتراط مشاهدة 90% من زمن الفيديو<small>Teachable: Enforce Video Watching — الثواني الصافية فقط تُحتسب (لا مط العرض ولا القفز للنهاية)</small></span>' + tg(cmp.video90, 'DAA_cmpSet', "'video90'") + '</div>' +
        '<div class="daa-cmp-row"><span class="daa-t">📝 اشتراط اجتياز الكويز قبل فتح ما بعده<small>درجة النجاح الدنيا %</small></span>' + tg(cmp.quizGate, 'DAA_cmpSet', "'quizGate'") +
        '<input type="number" min="50" max="100" value="' + cmp.passScore + '" onchange="DAA_cmpSet(\'passScore\',Number(this.value),this)" class="w-16 border-2 rounded-lg px-2 py-1.5 text-xs font-black text-center"></div>' +
        '<div class="daa-cmp-row"><span class="daa-t">🛡️ العلامة المائية الديناميكية على الفيديو<small>3 طبقات متحركة بوتيرات مختلفة + حارس ضد العبث: أي محاولة حذف/إخفاء تُكتشف وتُستعاد فوراً (LearnWorlds)</small></span>' + tg(cmp.watermark, 'DAA_cmpSet', "'watermark'") + '</div>' +
        '<h4 class="mt-3">🔗 حالة النشر</h4>' +
        '<div class="daa-cmp-row"><span class="daa-t">منشورة للجميع / غير مدرجة (رابط مباشر — B2B) / مسودة (لك فقط)</span>' +
        '<select onchange="DAA_cmpStatus(this.value,this)" class="border-2 rounded-lg px-3 py-2 text-xs font-black">' +
        '<option value="published"' + ((c.status || 'published') === 'published' ? ' selected' : '') + '>🌍 منشورة</option>' +
        '<option value="unlisted"' + (c.status === 'unlisted' ? ' selected' : '') + '>🔗 غير مدرجة</option>' +
        '<option value="draft"' + (c.status === 'draft' ? ' selected' : '') + '>✏️ مسودة</option></select></div>' +
        '<h4 class="mt-3">⏰ جدولة المحتوى (Drip)</h4>' + (dripRows || '<p class="text-[11px] text-slate-400 font-bold">لا أقسام بعد.</p>') +
        '<h4 class="mt-3">🎁 حزمة الكورسات (Bundle)</h4>' +
        '<div class="daa-cmp-row"><span class="daa-t">شراء هذه الدورة يسجّل الطالب تلقائياً في كورسات الحزمة<small>المعرّفات مفصولة بفاصلة — مثال: circuits, machines</small></span></div>' +
        '<input type="text" dir="ltr" value="' + esc((c.bundleChildren || []).join(', ')) + '" placeholder="circuits, machines" onchange="DAA_cmpBundle(this.value,this)" class="w-full border-2 rounded-lg px-3 py-2 text-xs font-bold text-left mt-1">' +
        '<h4 class="mt-3">📊 نقاط التعثر في هذه الدورة (Drop-off)</h4>' +
        '<div id="daa-drop-list" class="text-[11px] font-bold text-slate-500">…</div>' +
        '<h4 class="mt-3">🧪 تحليل أسئلة الكويزات (Item Analysis)</h4>' +
        '<div id="daa-quiz-analysis" class="text-[11px] font-bold text-slate-500">…</div>';
      card.parentNode.insertBefore(zone, card.nextSibling);
      safe(renderDropPanel);
      safe(renderQuizAnalysis);
    });
  }
  function renderDropPanel() {
    safe(function () {
      var el = document.getElementById('daa-drop-list'); if (!el) return;
      var cid = (typeof ADM !== 'undefined' && ADM && ADM.courseId) || '';
      var rows = dropAll().filter(function (d) { return d.cid === cid; });
      var byLesson = {};
      rows.forEach(function (d) { var k = d.key + '|' + (d.lesson || ''); byLesson[k] = (byLesson[k] || 0) + 1; });
      var top = Object.keys(byLesson).sort(function (a, b) { return byLesson[b] - byLesson[a]; }).slice(0, 5);
      el.innerHTML = top.length
        ? top.map(function (k) { var p = k.split('|'); return '<div class="daa-cmp-row"><span class="daa-t">' + esc(p[1] || p[0]) + '</span><span class="font-black text-rose-600">' + byLesson[k] + ' انسحاب</span></div>'; }).join('')
        : '<div class="daa-cmp-row"><span class="daa-t">لا بيانات تسرب بعد — ستظهر هنا أول محاضرة يتوقف عندها الطلاب (نموذج Udemy Engagement).</span></div>';
    });
  }
  function renderQuizAnalysis() {
    safe(function () {
      var el = document.getElementById('daa-quiz-analysis'); if (!el) return;
      var cid = (typeof ADM !== 'undefined' && ADM && ADM.courseId) || '';
      var atts = [];
      try { atts = window.DAA_DB.all('attempts').filter(function (a) { return (a.courseId || a.course_id) === cid; }); } catch (e) { }
      if (!atts.length) { el.innerHTML = '<div class="daa-cmp-row"><span class="daa-t">لا محاولات بعد — ستظهر هنا نسبة الصواب لكل سؤال (معامل الصعوبة P).</span></div>'; return; }
      el.innerHTML = atts.map(function (a) {
        var an = a.answers;
        if (!an || !an.length) return '<div class="daa-cmp-row"><span class="daa-t">📝 ' + esc(a.examId || a.id || 'امتحان') + '</span><span class="font-black">' + (a.score != null ? a.score + '%' : '—') + '</span></div>';
        var perQ = '';
        an.forEach(function (row, qi) {
          var ok = row && (row.correct === true || row.ok === true);
          perQ += '<div class="daa-cmp-row"><span class="daa-t">س' + (qi + 1) + '</span><span class="font-black ' + (ok ? 'text-green-600' : 'text-rose-600') + '">' + (ok ? 'صائب' : 'خطأ') + '</span></div>';
        });
        return '<div class="font-black text-[11px] text-navy-900 mt-1">📝 ' + esc(a.examId || a.id || 'امتحان') + ' — ' + (a.score != null ? a.score + '%' : '—') + '</div>' + perQ;
      }).join('');
    });
  }
  /* تغذية راجعة فورية — وميض أخضر للسطر المحفوظ (NN/g immediate feedback) */
  function flashRow(el) {
    safe(function () {
      if (!el || !el.closest) return;
      var row = el.closest('.daa-cmp-row');
      if (!row) return;
      row.classList.add('daa-saved');
      setTimeout(function () { safe(function () { row.classList.remove('daa-saved'); }); }, 900);
    });
  }
  /* أوامر اللوحة — فورية (NN/g) */
  window.DAA_cmpSet = function (k, v, el) {
    safe(function () {
      var cid = (typeof ADM !== 'undefined' && ADM && ADM.courseId) || ''; if (!cid) return;
      var c = findC(cid); var next = cmpOf(c); next[k] = v;
      window.setCourseField(cid, { compliance: next });
      flashRow(el);
      toast('✅ حُفظ الإعداد فوراً — ينطبق على الطلاب لحظياً.');
    });
  };
  window.DAA_cmpDrip = function (si, days, el) {
    safe(function () {
      var cid = (typeof ADM !== 'undefined' && ADM && ADM.courseId) || ''; if (!cid) return;
      var c = findC(cid); var d = {}; Object.keys(c.drip || {}).forEach(function (k) { d[k] = (c.drip || {})[k]; });
      d[si] = Math.max(0, Math.min(365, Number(days) || 0));
      window.setCourseField(cid, { drip: d });
      flashRow(el);
      toast('⏰ جدولة القسم ' + (Number(si) + 1) + ': بعد ' + (d[si] || 0) + ' يوم من الاشتراك.');
    });
  };
  window.DAA_cmpStatus = function (v, el) {
    safe(function () {
      var cid = (typeof ADM !== 'undefined' && ADM && ADM.courseId) || ''; if (!cid) return;
      window.setCourseField(cid, { status: v });
      flashRow(el);
      toast(v === 'unlisted' ? '🔗 أصبحت غير مدرجة — تعمل برابطها المباشر فقط.' : v === 'draft' ? '✏️ أُرجعت لمسودة — الطلاب لم يعودوا يرونها.' : '🌍 نُشرت — أصبحت مرئية للطلاب.');
      try { window.paintCards(); } catch (e) { }
    });
  };
  window.DAA_cmpBundle = function (v, el) {
    safe(function () {
      var cid = (typeof ADM !== 'undefined' && ADM && ADM.courseId) || ''; if (!cid) return;
      var ids = String(v || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      window.setCourseField(cid, { bundleChildren: ids });
      flashRow(el);
      toast(ids.length ? '🎁 حزمة من ' + ids.length + ' كورسات — الشراء يسجّلها كلها.' : 'أُلغت الحزمة.');
      try { window.paintCards(); } catch (e) { }
    });
  };

  /* ================================================================
     8) فاحص ما قبل النشر (Udemy Quality Checklist 229603908)
     ≥5 محاضرات + صورة + سعر — تحذير قبل النشر (لا يمنع).
     ================================================================ */
  safe(function () {
    var origPub = window.daaPublishCourse;
    if (typeof origPub !== 'function') return;
    window.daaPublishCourse = function (cid, publish) {
      safe(function () {
        if (publish === false || !isAdmin()) return; /* فقط عند النشر */
        var c = findC(cid); if (!c) return;
        var warn = [];
        var sy = syllabusOf(c);
        var nLessons = 0, nVideo = 0;
        sy.forEach(function (s) { (s.lessons || []).forEach(function (l) { nLessons++; if (l.type === 'video') nVideo++; }); });
        if (nLessons < 5) warn.push('أقل من 5 محاضرات (الحد الأدنى العالمي: ' + nLessons + ')');
        if (nVideo < 1) warn.push('لا توجد محاضرات فيديو بعد');
        if (!c.image) warn.push('لا صورة غلاف — تقلل النقرات في الكتالوج');
        if (!Number(c.price) && c.free !== true) warn.push('لم تحدد سعراً');
        if (warn.length) {
          if (!confirm('تحذيرات معيار Udemy قبل النشر:\n• ' + warn.join('\n• ') + '\n\nهل تريد النشر رغم ذلك؟')) return;
        }
      });
      origPub(cid, publish);
    };
  });

  /* ================================================================
     9) إعادة المحاولات (Compliance Reset) في جدول طلاب المحرر — P1
     ================================================================ */
  function injectResetAttempts() {
    safe(function () {
      Array.prototype.forEach.call(document.querySelectorAll('button[onclick*="admResetProgress"]'), function (b) {
        if (b.parentNode.querySelector('.daa-ra-btn')) return;
        var m = (b.getAttribute('onclick') || '').match(/admResetProgress\('([^']*)','([^']*)'\)/);
        if (!m) return;
        var btn = document.createElement('button');
        btn.className = 'daa-ra-btn text-[11px] font-black text-blue-600';
        btn.textContent = 'إعادة المحاولات';
        btn.onclick = function () {
          safe(function () {
            if (!confirm('تصفير كل محاولات الامتحانات والدرجات لهذا الطالب في هذا الكورس؟ (لإنقاذه من التعثر)')) return;
            var email = m[1], cid = m[2];
            ['attempts', 'grades'].forEach(function (t) {
              try {
                window.DAA_DB.all(t).forEach(function (r) {
                  if (r.email === email && (r.courseId === cid || r.course_id === cid)) window.DAA_DB.remove(t, r.id);
                });
              } catch (e) { }
            });
            try { window.toast2('♻️ صُفّرت المحاولات — يمكن للطالب إعادة الامتحان.'); } catch (er) { toast('♻️ صُفّرت المحاولات.'); }
          });
        };
        b.parentNode.appendChild(btn);
      });
    });
  }

  /* ================================================================
     10) توثيق الشهادة العلني (Coursera Verified Certificates) — P1
     رابط بالفوتر + نافذة بلا تسجيل دخول لأصحاب العمل.
     ================================================================ */
  window.DAA_openVerify = function () {
    safe(function () {
      var old = document.getElementById('daa-verify-ov'); if (old) old.remove();
      var ov = document.createElement('div');
      ov.id = 'daa-verify-ov';
      ov.className = 'daa-verify-overlay';
      ov.innerHTML = '<div class="daa-verify-box"><div class="text-4xl mb-2">🎓</div>' +
        '<h3 class="font-black text-xl text-navy-900 mb-1">توثيق شهادة</h3>' +
        '<p class="text-xs font-bold text-slate-500 mb-4">أدخل رقم التوثيق (ABD-2026-XXXXXX) للتحقق من الشهادة — خدمة علنية لأصحاب العمل.</p>' +
        '<input id="daa-verify-in" dir="ltr" placeholder="ABD-2026-XXXXXX" class="w-full border-2 border-slate-200 rounded-xl px-4 py-3 font-black text-center mb-3">' +
        '<div class="flex gap-2"><button onclick="DAA_doVerify()" class="btn-gold flex-1 font-black py-2.5 rounded-xl">تحقق الآن</button>' +
        '<button onclick="document.getElementById(\'daa-verify-ov\').remove()" class="bg-slate-100 font-black px-4 py-2.5 rounded-xl">إغلاق</button></div>' +
        '<div id="daa-verify-res" class="mt-4"></div></div>';
      document.body.appendChild(ov);
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
      var inp = document.getElementById('daa-verify-in');
      if (inp) { inp.focus(); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') window.DAA_doVerify(); }); }
    });
  };
  window.DAA_doVerify = function () {
    safe(function () {
      var res = document.getElementById('daa-verify-res'); if (!res) return;
      var code = (document.getElementById('daa-verify-in').value || '').trim().toUpperCase();
      if (!code) { res.innerHTML = '<div class="text-xs font-black text-rose-600">اكتب رقم التوثيق أولاً.</div>'; return; }
      var hit = null;
      try { hit = window.DAA_DB.one('certs', function (x) { return String(x.code || '').toUpperCase() === code; }); } catch (e) { }
      if (!hit) {
        res.innerHTML = '<div class="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs font-black text-rose-700">❌ كود التوثيق غير موجود بسجلات الاعتماد الرسمية.</div>';
        return;
      }
      res.innerHTML = '<div class="bg-green-50 border border-green-200 rounded-xl p-3 text-xs font-black text-green-800 text-right">' +
        '✅ شهادة موثقة رسمياً<hr class="my-2 border-green-200">' +
        'الطالب: <b>' + esc(hit.name) + '</b><br>البريد: <b dir="ltr">' + esc(hit.email) + '</b><br>' +
        'التقدم: <b>' + esc(hit.progress) + '</b> — الكويز: <b>' + esc(hit.quiz) + '</b><br>' +
        'تاريخ الإصدار: <b>' + new Date(hit.at).toLocaleDateString('ar-EG') + '</b><br>' +
        'اعتماد: <b>د. عبدالله — أستاذ الهندسة الكهربائية</b></div>';
    });
  };
  function injectVerifyLink() {
    safe(function () {
      var f = document.querySelector('#currency-footer');
      var host = f ? f.parentNode : null;
      if (!host || document.getElementById('daa-verify-link')) return;
      var a = document.createElement('button');
      a.id = 'daa-verify-link';
      a.className = 'block text-right text-slate-300 hover:text-gold-400 text-sm font-bold transition';
      a.textContent = '✔ توثيق شهادة (لأصحاب العمل)';
      a.onclick = function () { window.DAA_openVerify(); };
      var wrap = document.createElement('div');
      wrap.className = 'mt-3';
      wrap.appendChild(a);
      host.appendChild(wrap);
    });
  }

  /* ================================================================
     11) الحزم عند الدفع — شراء الحزمة يسجّل كل كورساتها — P1
     ================================================================ */
  safe(function () {
    var origPay = window.completePayment;
    if (typeof origPay !== 'function') return;
    window.completePayment = function () {
      origPay();
      safe(function () {
        var cid = window.state ? (state.pendingCourse || state.lastCourse) : null;
        var c = cid ? findC(cid) : null;
        var ch = c ? (c.bundleChildren || []) : [];
        if (!ch.length || !em()) return;
        var added = 0;
        ch.forEach(function (kid) {
          var k = findC(kid); if (!k) return;
          var already = false;
          try { already = !!window.DAA_DB.one('enroll', function (x) { return x.email === em() && (x.courseId === kid || x.course_id === kid); }); } catch (e) { }
          if (already) return;
          window.DAA_DB.insert('enroll', { email: em(), courseId: kid, course_id: kid, at: Date.now(), price: 0, coupon: 'BUNDLE', via: 'bundle:' + cid });
          if (!window.DAA_DB.one('progress', function (x) { return x.email === em() && x.courseId === kid; })) {
            window.DAA_DB.insert('progress', { email: em(), courseId: kid, course_id: kid, done: [], pct: 0, at: Date.now() });
          }
          added++;
        });
        if (added) toast('🎁 فُعّلت ' + added + ' كورس إضافي من الحزمة على حسابك!');
        try { window.paintCards(); } catch (e) { }
      });
    };
  });

  /* ================================================================
     12) خطافات التشغيل — مراقب اللوحة + الفوتر + تنظيف كاش
     ================================================================ */
  safe(function () {
    setInterval(function () { safe(adminPanel); safe(injectResetAttempts); }, 1200);
    setInterval(injectVerifyLink, 2500);
    setInterval(startWatermark, 1500);   /* تلتئم ذاتياً فوق الفيديو حتى بعد الاستبدال غير المتزامن */
  });
  safe(function () {
    window.DAA_CMP = {
      cmpOf: cmpOf, flatLessons: flatLessons, gateCheck: gateCheck,
      watchPct: window.DAA_watchPct, ctx: function () { return ctx; },
      drops: function (cid) { return dropAll().filter(function (d) { return !cid || d.cid === cid; }); },
      /* فحص/تشخيص: فرض فحص العلامة المائية على المشغل الحالي */
      forceWm: function (cid) { safe(function () { if (cid) ctx.cid = cid; startWatermark(); }); },
      wmTamper: function () { return wmState.tamper; },
      wmLayers: function () { var h = wmState.host; return h ? h.querySelectorAll('.daa-wm').length : 0; },
      wmKick: function () { safe(function () { if (!wmState.host) return; for (var i = 0; i < 3; i++) { var el = wmState.host.querySelector('.daa-wm[data-wi="' + i + '"]'); if (el) placeWm(el, false); } }); }
    };
  });
})();
