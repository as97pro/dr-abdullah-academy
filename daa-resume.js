/* ============================================================
   daa-resume.js — الاستئناف الحقيقي على طريقة Udemy (الطبقة الأخيرة)
   تعالج 3 أعطال جذرية:
   1) نظام v13/v14 يتيم: openCourse الحقيقي (v23) استبدل نسخة
      v14b التي كانت تستأنف الدرس — فمات الاستئناف كلياً.
   2) زر «أكمل التعلم» في dash-strip ينادي go('detail') بلا معرّف
      كورس → يفتح كورساً خاطئاً.
   3) لا حفظ لموضع التوقف في الفيديو عند الـ refresh.
   الحل: سياق حي sessionStorage (كورس+درس+ثانية التوقف) يُحدّث مع كل
   تشغيل وكل 4 ثوانٍ مشاهدة + استئناف تلقائي عند الـ refresh مع seek
   لموضع التوقف + إصلاح زر المتابعة ليفتح الكورس الصحيح دائماً.
   ============================================================ */
(function () {
  'use strict';
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn('[daa-resume]', e && e.message); } }
  function em() { try { return window.state && state.user ? String(state.user.email || '').toLowerCase() : ''; } catch (e) { return ''; } }
  function findC(id) { try { return (window.DAA23 && window.DAA23.findC) ? window.DAA23.findC(id) : null; } catch (e) { return null; } }
  function toast(m) { try { window.toast(m); } catch (e) { } }
  var K_MAP = 'daa_lives_map_v1';    /* {email:{cid:{email,cid,key,si,li,pos,at}}} — سياق مستقل لكل كورس */
  var K_LAST = 'daa_last_live_v1';   /* {email,cid,at} — آخر درس شُغّل (لزر «أكمل التعلم») */
  var curLive = null;                /* {cid,key,si,li} — سياق الدرس المشغّل حالياً (للمتعقب) */
  var FRESH_MS = 3600e3; /* صالح للاستئناف خلال ساعة من آخر مشاهدة */

  /* ===== 1) السياق الحي: خريطة لكل (حساب × كورس) — الجذر القديم كان سجلاً
     واحداً عالمياً: تشغيل درس في كورس B كان يمسك ما تركته في كورس A! ===== */
  function allLives() {
    var v = {};
    safe(function () { v = JSON.parse(sessionStorage.getItem(K_MAP) || 'null') || {}; });
    return v;
  }
  function save(cid, key, si, li, pos) {
    safe(function () {
      if (!em()) return;                       /* الزائر بلا استئناف */
      var m = allLives(); var e = em();
      m[e] = m[e] || {};
      m[e][cid] = { email: e, cid: cid, key: key, si: si, li: li, pos: Number(pos) || 0, at: Date.now() };
      curLive = { cid: cid, key: key, si: si, li: li };
      sessionStorage.setItem(K_MAP, JSON.stringify(m));
      sessionStorage.setItem(K_LAST, JSON.stringify({ email: e, cid: cid, at: Date.now() }));
    });
  }
  function read(cid) {   /* بلا معامل = آخر درس شُغّل — بمعامل = مدخل هذا الكورس فقط */
    var v = null;
    safe(function () {
      var mine = allLives()[em()] || null; if (!mine) return;
      if (cid) { v = mine[cid] || null; return; }
      var last = JSON.parse(sessionStorage.getItem(K_LAST) || 'null');
      if (last && last.email === em() && mine[last.cid]) { v = mine[last.cid]; return; }
      var best = null, bt = 0;
      Object.keys(mine).forEach(function (k) { if (mine[k] && mine[k].at > bt) { bt = mine[k].at; best = mine[k]; } });
      v = best;
    });
    return v;
  }
  function clearLive(cid) {
    safe(function () {
      if (!cid) { sessionStorage.removeItem(K_MAP); sessionStorage.removeItem(K_LAST); curLive = null; return; }
      var m = allLives(); var e = em();
      if (m[e]) { delete m[e][cid]; sessionStorage.setItem(K_MAP, JSON.stringify(m)); }
      var last = JSON.parse(sessionStorage.getItem(K_LAST) || 'null');
      if (last && last.cid === cid) sessionStorage.removeItem(K_LAST);
      if (curLive && curLive.cid === cid) curLive = null;
    });
  }
  /* ترحيل السجل القديم الأحادي إلى الخريطة (مرة واحدة) ثم إزالته */
  safe(function () {
    var old = JSON.parse(sessionStorage.getItem('daa_live_lesson_v1') || 'null');
    if (old && old.cid) {
      var m = allLives(); var e = String(old.email || '').toLowerCase();
      m[e] = m[e] || {};
      if (!m[e][old.cid]) m[e][old.cid] = { email: e, cid: old.cid, key: old.key, si: old.si, li: old.li, pos: Number(old.pos) || 0, at: old.at || Date.now() };
      sessionStorage.setItem(K_MAP, JSON.stringify(m));
    }
    sessionStorage.removeItem('daa_live_lesson_v1');
  });

  /* ===== 2) تعقب موضع التوقف (كل 4 ثوانٍ + تدفق لحظي عند الإغلاق) =====
     حارس حاسم: أثناء وجود استئناف معلّق (pendingPos) يُمنع المتعقب من الكتابة
     فوق الموضع المحفوظ الكبير بثانية صغيرة — كان يطمس 48ث بـ1ث لحظة بناء الفيديو! */
  var lastPosAt = 0;
  var pendingPos = null;   /* {pos,target,seq} — استئناف جارٍ لم يهبط بعد */
  function trackSave(v) {
    safe(function () {
      var now = Date.now();
      if (now - lastPosAt < 4000) return;
      lastPosAt = now;
      if (!curLive) return;                                                 /* لا درس مشغّل */
      if (pendingPos && (v.currentTime || 0) < pendingPos.pos - 5) return;  /* لا تطمس الاستئناف */
      save(curLive.cid, curLive.key, curLive.si, curLive.li, v.currentTime || 0);
    });
  }
  function flushPos() {
    safe(function () {
      var open = document.getElementById('player-open');
      var v = open ? open.querySelector('video') : null;
      if (!v) return;
      if (!curLive) return;
      if (pendingPos && (v.currentTime || 0) < pendingPos.pos - 5) return;
      lastPosAt = 0;
      save(curLive.cid, curLive.key, curLive.si, curLive.li, v.currentTime || 0);
    });
  }
  setInterval(function () {
    safe(function () {
      var open = document.getElementById('player-open');
      if (!open || open.style.display === 'none') return;
      var v = open.querySelector('video');
      if (!v || v.__daaPos) return;
      v.__daaPos = true;
      v.addEventListener('timeupdate', function () { trackSave(v); });
      v.addEventListener('pause', function () { flushPos(); });
    });
  }, 1500);
  /* تدفق اللحظة الأخيرة عند تحديث الصفحة/إخفاء التبويب — دقة الاستئناف بالثانية */
  window.addEventListener('pagehide', function () { flushPos(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushPos(); });

  /* ===== 3) أولوية «أكمل التعلم»: آخر كورس/درس مفتوح ثم الأعلى تقدماً ===== */
  function pctOf(cid) {
    try {
      var p = window.DAA_DB.one('progress', function (x) { return x.email === em() && x.courseId === cid; });
      return p && p.pct ? p.pct : 0;
    } catch (e) { return 0; }
  }
  function pickCourse() {
    var live = read();
    if (live && (Date.now() - live.at) < FRESH_MS && findC(live.cid)) return live.cid;
    var best = null, bp = -1;
    safe(function () {
      window.DAA_DB.all('enroll').forEach(function (e) {
        if (e.email !== em()) return;
        var cid = e.courseId || e.course_id;
        var p = pctOf(cid);
        if (p > bp) { bp = p; best = cid; }
      });
    });
    return best || (window.state && state.lastCourse) || 'circuits';
  }

  /* ===== 4) الاستئناف التلقائي عند الـ refresh (مع seek لموضع التوقف) ===== */
  var bootedOnce = false;
  function mode() { try { return (window.DAA_player && window.DAA_player.getResumeMode()) || 'auto-resume'; } catch (e) { return 'auto-resume'; } }
  /* محرك استئناف «عنيد بمصادقة» — الدرس المستفاد من المتصفح الحقيقي:
     المتصفح قد يُظهر currentTime = الهدف بينما الـ seek ما زال معلقاً (MSE يغذي
     البيانات تدريجياً)، ثم يرتد للصفر — لا نعتبر الهبوط تم إلا بعد مصادقة:
     readyState>=2 وغير seeking، أو 3 قراءات متتالية قرب الهدف. طول النافذة 60ث. */
  var seekSeq = 0;
  var seekLog = [];
  function slog(m) { try { seekLog.push(m); if (seekLog.length > 60) seekLog.shift(); if (window.console) console.info('[daa-resume] ' + m); } catch (e) { } }
  function clearPending(seq) { if (pendingPos && pendingPos.seq === seq) pendingPos = null; }
  function nearReady(v, target, pos) {
    var cur = v.currentTime || 0;
    if (cur > pos + 20) { slog('user-jumped-beyond cur=' + cur.toFixed(1)); clearPending(pendingPos ? pendingPos.seq : 0); return false; }
    var near = Math.abs(cur - target) < 3;
    if (!near) return false;
    var ready = false; try { ready = (!v.seeking && v.readyState >= 2); } catch (e) { ready = false; }
    return { ready: ready };
  }
  function applySeek(v, seq, target, pos) {
    try { v.currentTime = target; } catch (e) { slog('set-time-thrown'); return; }
    try { if (v.paused) { var pr = v.play(); if (pr && pr['catch']) pr['catch'](function () { }); } } catch (e) { }
    var r = nearReady(v, target, pos);
    if (r && r.ready) { slog('landed cur=' + (v.currentTime || 0)); clearPending(seq); }
  }
  function seekTo(pos) {
    safe(function () {
      pos = Number(pos) || 0;
      if (pos < 3) return;
      var target = Math.max(0, pos - 1.5);
      var seq = ++seekSeq;
      pendingPos = { pos: pos, target: target, seq: seq, near: 0 };
      slog('seek-start pos=' + pos + ' target=' + target);
      var tries = 0;
      var tick = function () {
        safe(function () {
          if (!pendingPos || pendingPos.seq !== seq || seq !== seekSeq) { clearInterval(t); return; }
          if (tries++ > 120) { slog('giveup-60s'); clearPending(seq); clearInterval(t); return; }  /* ~60 ثانية */
          var v = document.querySelector('#player-open video');
          if (!v) { if (tries === 1 || tries % 20 === 0) ytStart(pos); return; }   /* embed بلا <video> */
          try { v.currentTime = target; } catch (e) { return; }
          try { if (v.paused) { var pr = v.play(); if (pr && pr['catch']) pr['catch'](function () { }); } } catch (e) { }
          var r = nearReady(v, target, pos);
          if (r && r.ready) { slog('landed(poller) cur=' + (v.currentTime || 0)); clearPending(seq); clearInterval(t); }
        });
      };
      tick();
      var t = setInterval(tick, 500);
    });
  }
  /* حدث-محرك: أي جاهزية/سعي/تشغيل للفيديو والموضع معلق → أعد التطبيق فوراً
     (هذا هو ما يلتقط ارتداد MSE للصفر بعد endOfStream أو أي إعادة بناء) */
  ['loadedmetadata', 'loadeddata', 'canplay', 'durationchange', 'seeked', 'playing', 'timeupdate', 'emptied'].forEach(function (evName) {
    document.addEventListener(evName, function (ev) {
      safe(function () {
        if (!pendingPos) return;
        var v = ev.target;
        if (!v || v.tagName !== 'VIDEO' || !v.closest || !v.closest('#player-open')) return;
        applySeek(v, pendingPos.seq, pendingPos.target, pendingPos.pos);
        var r = nearReady(v, pendingPos.target, pendingPos.pos);
        if (r && r.ready) { slog('landed(ev:' + evName + ')'); clearPending(pendingPos.seq); }
      });
    }, true);
  });
  /* المستخدم يتفاعل مع المشغل (نقر/سحب/لوحة مفاتيح) → إلغاء الاستئناف المعلق:
     لا يقاوم النظام قصد المستخدم أبداً (أفضل ممارسات UX) */
  ['pointerdown', 'keydown'].forEach(function (evName) {
    document.addEventListener(evName, function (ev) {
      safe(function () {
        if (!pendingPos) return;
        var el = ev.target;
        if (el && el.closest && el.closest('#player-open')) { slog('cancel:user-interact'); pendingPos = null; seekSeq++; }
      });
    }, true);
  });
  function ytStart(pos) {
    safe(function () {
      var f = document.querySelector('#player-open iframe');
      if (!f || f.__daaStart) return;
      var src = f.src || f.getAttribute('src') || '';
      if (!/(youtube(?:-nocookie)?\.com)\/(embed|v)\//.test(src)) return;   /* أي مضيف/مسار يوتيوب */
      f.__daaStart = true;
      src = src.replace(/([?&])start=\d+/g, '').replace(/([?&])t=\d+/g, ''); /* نظافة معاملات قديمة */
      f.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 'start=' + Math.floor(pos) + '&autoplay=1';
    });
  }
  function resumeLesson(live, announce) {
    safe(function () {
      try { window.playLesson2(live.key, live.si, live.li); } catch (e) { return; }
      if (announce) {
        var c = findC(live.cid);
        var sy = c ? ((window.DAA23 && window.DAA23.syllabusOf) ? window.DAA23.syllabusOf(c) : []) : [];
        var l = sy[live.si] && sy[live.si].lessons ? sy[live.si].lessons[live.li] : null;
        toast('👋 أهلاً بعودتك — استأنفنا «' + (l ? l.t : 'درسك') + '»' + (live.pos > 3 ? ' من الثانية ' + Math.floor(live.pos) : '') + '.');
      }
      seekTo(live.pos);   /* فوري + poller 45ث + حدث-محرك — لا توقيتات هشة */
    });
  }
  function boot(force) {
    safe(function () {
      if (bootedOnce && !force) return;
      if (!window.state || !state.user) return;
      var hash = (location.hash || '').replace('#', '');
      if (hash !== 'detail') return;                          /* لم يكن داخل صفحة الكورس */
      /* كورس العرض الحالي فقط — ومدخله الخاص به من الخريطة: لكل كورس استئنافه المستقل */
      var viewingCid = '';
      try { viewingCid = sessionStorage.getItem('daa_viewing_v1') || ''; } catch (e) { }
      var target = findC(viewingCid) ? viewingCid : '';
      if (!target) return;
      /* كورس العرض يُفرض دائماً — حتى لو لا يوجد مدخل استئناف له (عرض الصفحة الصحيحة) */
      if (state.lastCourse !== target) {
        state.lastCourse = target;
        try { window.renderDetail(findC(target)); } catch (e) { }
      }
      var live = read(target); if (!live) { bootedOnce = true; return; }   /* مدخل هذا الكورس فقط */
      if (Date.now() - live.at > FRESH_MS) { bootedOnce = true; return; }  /* انتهت صلاحية الجلسة الحية */
      var m = mode();
      if (m === 'from-start') { bootedOnce = true; return; }
      bootedOnce = true;
      resumeLesson(live, true);
    });
  }

  /* ===== 5) إصلاح dash-strip: الاسم والنسبة والزر للكورس الصحيح ===== */
  function patchDash() {
    safe(function () {
      var box = document.getElementById('dash-strip');
      if (!box || !window.state || !state.user) return;
      var cid = pickCourse(); var c = findC(cid); if (!c) return;
      var pct = pctOf(cid);
      var sp = box.querySelector('span');
      if (sp && /تقدمك/.test(sp.textContent || '')) {
        sp.textContent = 'مرحباً ' + String(state.user.name || '').split(' ').slice(0, 2).join(' ')
          + ' — تقدمك في «' + c.title + '»: ' + pct + '%';
      }
      var bar = box.querySelector('.h-full.rounded-full');
      if (bar) bar.style.width = pct + '%';
      var btn = box.querySelector('button.bg-green-500');
      if (btn) {
        btn.setAttribute('onclick', "openCourse('" + cid + "')");
        btn.textContent = 'أكمل التعلم — «' + String(c.title).slice(0, 22) + '»';
      }
    });
  }

  /* ===== 6) التغليف: playLesson2 يحفظ السياق + updateDash يُصحَّح + openCourse يستأنف ===== */
  safe(function () {
    var prevPlay = window.playLesson2;
    if (typeof prevPlay === 'function') {
      window.playLesson2 = function (key, si, li) {
        prevPlay(key, si, li);
        safe(function () {
          var cid = window.state ? (state.lastCourse || 'circuits') : 'circuits';
          /* تشغيل أي درس = قتل فوري لأي استئناف معلق من درس آخر — poller قديم كان
             يختطف فيديو الدرس الجديد ويقفز به لموضع الدرس القديم (seekSeq++ وحده
             لا يكفي: حارس الـpoller يفحص pendingPos.seq لا seekSeq) */
          seekSeq++;
          if (pendingPos) { slog('cancel:new-lesson'); pendingPos = null; }
          /* لا تصفّر ثانية التوقف عند إعادة فتح نفس الدرس (كان يفقد 48ث لحظة الاستئناف!) */
          var live0 = read(cid);
          var keep0 = (live0 && live0.key === key) ? (Number(live0.pos) || 0) : 0;
          save(cid, key, si, li, keep0);
          try { if (window.DAA_player) window.DAA_player.setCur(key); } catch (e) { }  /* إحياء بيانات v13 */
        });
      };
    }
  });
  safe(function () {
    var prevUD = window.updateDash;
    if (typeof prevUD === 'function') {
      window.updateDash = function () { prevUD(); patchDash(); };
    } else {
      window.updateDash = patchDash;
    }
  });
  safe(function () {
    var prevOC = window.openCourse;
    if (typeof prevOC !== 'function') return;
    window.openCourse = function (cid) {
      prevOC(cid);
      setTimeout(function () {
        safe(function () {
          var open0 = document.getElementById('player-open');
          var v0 = open0 ? open0.querySelector('video, iframe') : null;
          /* حاسم: دخلت كورساً مختلفاً والمشغل ما زال يحمل درس الكورس السابق؟
             تصفير فوري — لا يُشاهد درس كورس داخل صفحة كورس آخر مهما كان السبب
             (هذا جذر «يشغّل نفس الدرس من الكورس السابق» عند دخول كورس بلا مدخل) */
          var foreign = !!(v0 && curLive && curLive.cid !== cid);
          if (foreign) {
            open0.innerHTML = '';
            open0.style.display = 'none';
            open0.removeAttribute('data-playing');
            var lk0 = document.getElementById('player-lock');
            if (lk0) { try { lk0.style.display = (window.DAA23 && window.DAA23.isEnrolled && DAA23.isEnrolled(cid)) ? 'none' : 'flex'; } catch (e) { lk0.style.display = 'flex'; } }
            curLive = null;
            nowKey = null;   /* لا يبقى تمييز درس الكورس القديم على منهج هذا الكورس */
            try {
              document.querySelectorAll('.daa-now-badge').forEach(function (b) { b.remove(); });
              document.querySelectorAll('.daa-now-row').forEach(function (r) { r.classList.remove('daa-now-row'); });
            } catch (e) { }
            v0 = null;
          }
          var live = read(cid); if (!live) return;   /* مدخل هذا الكورس فقط — لا يتأثر بأي كورس آخر */
          if (Date.now() - live.at > FRESH_MS) return;
          if (mode() === 'from-start') return;
          /* الدرس نفسه ما زال مركّباً في المشغل (لم يُعمل refresh للصفحة)؟
             إعادة playLesson2 تعيد بناء المشغل = فيديو جديد من الصفر (restart).
             نمط Udemy: أظهر المشغل كما هو واستأنف من موضعه الحالي — وإن كانت
             الثانية الحالية بعيدة عن المحفوظة (اختُرقت لأي سبب) أعِد seek إليها فقط.
             حاسم: مفاتيح الدروس (1-1) موجودة في كل كورس! الإبقاء مشروط بأن الفيديو
             المعروض ينتمي لهذا الكورس فعلاً (curLive.cid === cid). */
          if (v0 && curLive && curLive.cid === cid && nowKey === live.key) {
            var cur0 = 0;
            try { cur0 = v0.currentTime || 0; } catch (e) { }
            if (open0.style.display !== 'flex') open0.style.display = 'flex';
            var lock0 = document.getElementById('player-lock');
            if (lock0) lock0.style.display = 'none';
            try { playerGate(true); } catch (e) { }
            try { window.renderResumeBar(); } catch (e) { }
            if (Math.abs(cur0 - (live.pos || 0)) > 5) seekTo(live.pos);
            return;
          }
          resumeLesson(live, false);   /* دخول الكورس → فتح آخر درس فوراً (Udemy) */
        });
      }, 600);
    };
  });
  /* مغادرة صفحة الكورس → إيقاف مؤقت للفيديو دون مس موضعه (لا صوت في الخلفية) */
  safe(function () {
    var prevGoR = window.go;
    if (typeof prevGoR !== 'function') return;
    window.go = function (v) {
      safe(function () {
        if (String(v) !== 'detail') {
          var vids = document.querySelectorAll('#player-open video');
          Array.prototype.forEach.call(vids, function (vv) { try { vv.pause(); } catch (e) { } });
        }
      });
      return prevGoR.apply(this, arguments);
    };
  });

  /* ===== 7) مراقبات التشغيل ===== */
  safe(function () {
    setInterval(function () { boot(false); }, 1000);
    window.addEventListener('load', function () { setTimeout(function () { boot(false); }, 1500); });
    window.addEventListener('pageshow', function () { setTimeout(function () { boot(false); }, 2000); });
  });

  /* ===== 8) تحييد مسار v13/v14 القديم (جذر النقل لكورس آخر) =====
     playLesson القديم كان يشغّل SYLLABUS الثابت (AC/DC فقط) بمشغل وهمي
     — متجاهلاً الكورس الحالي والمشغل الحقيقي، فلا يُحفظ السياق الحي أبداً.
     نعيد توجيهه للمشغل الحقيقي بمنهج الكورس المفتوح فعلاً. */
  safe(function () {
    window.playLesson = function (key) {
      safe(function () {
        var c = findC(window.state ? (state.lastCourse || '') : '');
        if (!c) return;
        var sy = (window.DAA23 && window.DAA23.syllabusOf) ? window.DAA23.syllabusOf(c) : [];
        var p = String(key).split('-');
        var si = parseInt(p[0], 10), li = parseInt(p[1], 10);
        if (isNaN(si) || isNaN(li) || !sy[si] || !sy[si].lessons || !sy[si].lessons[li]) return;
        window.playLesson2(key, si, li);
      });
    };
  });
  /* resume-bar حقيقي: من السياق الحي للكورس المفتوح فقط — زر استئناف يستدعي المشغل الحقيقي */
  safe(function () {
    window.renderResumeBar = function () {
      safe(function () {
        var host = document.getElementById('resume-bar');
        if (!host) return;
        var cid = window.state ? (state.lastCourse || '') : '';
        var live = read(cid);
        var c = findC(cid);
        if (!live || !c) { host.style.display = 'none'; return; }
        var sy = (window.DAA23 && window.DAA23.syllabusOf) ? window.DAA23.syllabusOf(c) : [];
        var l = sy[live.si] && sy[live.si].lessons ? sy[live.si].lessons[live.li] : null;
        if (!l) { host.style.display = 'none'; return; }
        var mode0 = mode();
        host.style.display = 'flex';
        host.innerHTML = '<div class="flex-1 text-sm font-black">أكمل من حيث توقفت: <span class="text-electric-600">' + (window.__esc ? __esc(l.t) : l.t) + '</span></div>'
          + '<div class="flex items-center gap-2">'
          + '<select onchange="if(window.DAA_player)DAA_player.setResumeMode(this.value)" class="text-xs font-bold border-2 border-slate-200 rounded-full px-3 py-1.5">'
          + '<option value="auto-resume"' + (mode0 === 'auto-resume' ? ' selected' : '') + '>استئناف تلقائي</option>'
          + '<option value="ask"' + (mode0 === 'ask' ? ' selected' : '') + '>اسألني دائماً</option>'
          + '<option value="from-start"' + (mode0 === 'from-start' ? ' selected' : '') + '>ابدأ من الأول</option>'
          + '</select>'
          + '<button onclick="playLesson2(\'' + live.key + '\',' + live.si + ',' + live.li + ')" class="btn-gold font-black text-xs px-5 py-2 rounded-full">استئناف</button>'
          + '<button onclick="document.getElementById(\'resume-bar\').style.display=\'none\'" class="text-xs font-bold text-slate-400">إخفاء</button>'
          + '</div>';
      });
    };
  });

  /* ===== 8.5) تمييز الدرس الجاري في المنهج (نمط Udemy/Coursera) =====
     صف الدرس النشط: خلفية متدرجة خفيفة + حد ذهبي على اليمين (RTL) + شارة
     «▶ يُشغّل الآن» — يعرف الطالب فوراً ماذا يشغّل وفي أي قسم هو. */
  var nowKey = null;
  safe(function () {
    if (document.getElementById('daa-now-style')) return;
    var st = document.createElement('style'); st.id = 'daa-now-style';
    st.textContent = '.daa-now-row{background:linear-gradient(270deg,rgba(245,158,11,.16),rgba(34,211,238,.10))!important;'
      + 'border-radius:12px!important;box-shadow:inset -4px 0 0 0 #F59E0B;padding-left:6px;padding-right:8px;transition:background .3s,border-radius .3s}'
      + '.daa-now-row .fa-solid{color:#F59E0B!important}'
      + '.daa-now-badge{display:inline-block;margin-right:6px;font-size:10px;font-weight:900;color:#fff;'
      + 'background:linear-gradient(90deg,#F59E0B,#D97706);padding:2px 8px;border-radius:999px;'
      + 'box-shadow:0 2px 6px rgba(245,158,11,.45);animation:daaNowPulse 2.5s ease-in-out infinite}'
      + '@keyframes daaNowPulse{0%,100%{box-shadow:0 2px 6px rgba(245,158,11,.45)}50%{box-shadow:0 2px 12px rgba(245,158,11,.8)}}'
      + '@media (prefers-reduced-motion: reduce){.daa-now-badge{animation:none}}';
    document.head.appendChild(st);
  });
  function markNow(key) {
    safe(function () {
      nowKey = key;
      var box = document.getElementById('syllabus-box'); if (!box) return;
      var rows = box.querySelectorAll('div.flex.items-center.gap-3');
      if (!rows || !rows.length) return;
      /* تنظيف مسبق: كل الشارات القديمة تُزال أولاً (كان الصف التالي يحذف شارة النشط!) */
      try { box.querySelectorAll('.daa-now-badge').forEach(function (b) { b.remove(); }); } catch (e) { }
      Array.prototype.forEach.call(rows, function (row) {
        var isNow = String(row.innerHTML || '').indexOf("playLesson2('" + key + "'") > -1;
        row.classList.toggle('daa-now-row', isNow);
        if (isNow) {
          var host = row.querySelector('.flex-1.text-sm');
          if (host) {
            var b = document.createElement('span');
            b.className = 'daa-now-badge';
            b.textContent = '▶ يُشغّل الآن';
            host.appendChild(b);
          }
        }
      });
    });
  }
  safe(function () {
    /* أقصى غلاف لـ playLesson2 (يُحمَّل أخيراً): يميّز الدرس فور التشغيل وبعد كل رسم */
    var p2 = window.playLesson2;
    if (typeof p2 === 'function') {
      window.playLesson2 = function (key, si, li) {
        p2(key, si, li);
        safe(function () { markNow(key); });
        setTimeout(function () { safe(function () { markNow(key); }); }, 150);
        setTimeout(function () { safe(function () { markNow(key); }); }, 700);
      };
    }
    /* أي إعادة رسم للمنهج (toggleLesson/renderDetail/…) تعيد التمييز تلقائياً */
    var prevRS = window.renderSyllabus;
    if (typeof prevRS === 'function') {
      window.renderSyllabus = function () { prevRS(); if (nowKey) markNow(nowKey); };
    }
    if (window.DAA23) window.DAA23.renderSyllabus = window.renderSyllabus;
  });

  /* ===== 9) واجهة الفحص ===== */
  safe(function () {
    window.DAA_RESUME = {
      save: save, read: read, clear: clearLive,
      boot: function (f) { bootedOnce = false; boot(f); },
      pickCourse: pickCourse, seekTo: seekTo, patchDash: patchDash, markNow: markNow,
      pending: function () { return pendingPos; },
      __track: function (t) { trackSave({ currentTime: t }); },
      __flush: function () { flushPos(); },
      diag: function () {
        var v = document.querySelector('#player-open video');
        return {
          live: read(),
          pending: pendingPos ? { pos: pendingPos.pos, target: pendingPos.target, near: pendingPos.near } : null,
          video: v ? { t: v.currentTime, readyState: v.readyState, seeking: !!v.seeking, paused: v.paused } : null,
          log: seekLog.slice(-15)
        };
      }
    };
  });
})();
