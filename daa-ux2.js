(function () {
  'use strict';
  function safe(fn) { try { fn(); } catch (e) { } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
    return m === '\u0026' ? '\u0026amp;' : m === '\u003C' ? '\u0026lt;' : m === '\u003E' ? '\u0026gt;' : m === '\u0022' ? '\u0026quot;' : '\u0026#39;'; });
  }
  function allC() { try { return (typeof allCoursesAdmin === 'function') ? allCoursesAdmin() : (typeof COURSES !== 'undefined' ? COURSES : []); } catch (e) { return []; } }
  function myEmail() { try { return (window.state && state.user && state.user.email) || null; } catch (e) { return null; } }
  function isEnr(cid) { try { if (window.DAA_enrolled) return !!DAA_enrolled(cid); } catch (e) { } return false; }
  function pctOf(cid) {
    try {
      var rows = [];
      if (window.DAA_DB) rows = DAA_DB.read('progress') || [];
      else rows = JSON.parse(localStorage.getItem('daa_progress_v1') || '[]');
      var em = (myEmail() || '').toLowerCase();
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var rid = r.courseId || r.course_id || r.cid;
        var rem = String(r.email || r.user || '').toLowerCase();
        if (rid === cid && em && rem === em) return Math.round(r.pct || 0);   /* عزل: الزائر لا يرى ت_progress أي حساب (كان em=='' يتسرب لأول صف) */
      }
    } catch (e) { }
    return 0;
  }
  function norm(s) {
    return String(s || '').replace(/[\u064B-\u0652]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function relScore(q, c) {
    var nq = norm(q); if (!nq) return 0;
    var t = norm(c.title + ' ' + (c.sub || '') + ' ' + (c.cat || '') + ' ' + (c.badge || ''));
    if (t.indexOf(nq) === 0) return 100;
    if (norm(c.title).indexOf(nq) > -1) return 80;
    if (t.indexOf(nq) > -1) return 60;
    var words = nq.split(' '), hit = 0;
    for (var i = 0; i < words.length; i++) if (words[i] && t.indexOf(words[i]) > -1) hit++;
    return hit ? 30 + (hit / words.length) * 20 : 0;
  }
  /* ===== CSS ===== */
  (function injectCSS() {
    if (document.getElementById('daa-ux2-css')) return;
    var st = document.createElement('style');
    st.id = 'daa-ux2-css';
    st.textContent = [
      '#daa-continue{margin:18px auto 0;max-width:1120px;padding:0 16px;}',
      '#daa-continue .daa-cont-card{display:flex;align-items:center;gap:16px;background:linear-gradient(120deg,#0B1B33,#132a52);color:#fff;border-radius:16px;padding:16px 20px;box-shadow:0 10px 30px rgba(11,27,51,.18);flex-wrap:wrap;}',
      '#daa-continue .daa-cont-ico{font-size:30px;background:rgba(245,192,68,.15);width:56px;height:56px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '#daa-continue .daa-cont-t{font-weight:900;font-size:15px;}',
      '#daa-continue .daa-cont-s{font-size:12px;color:#cbd5e1;font-weight:700;margin-top:2px;}',
      '#daa-continue .daa-bar{flex:1;min-width:140px;height:8px;background:rgba(255,255,255,.15);border-radius:6px;overflow:hidden;}',
      '#daa-continue .daa-bar i{display:block;height:100%;background:linear-gradient(90deg,#F5C044,#f59e0b);border-radius:6px;transition:width .6s ease;}',
      '#daa-reco{max-width:1120px;margin:26px auto 0;padding:0 16px;}',
      '#daa-reco .daa-reco-head{font-weight:900;font-size:18px;color:#0B1B33;margin-bottom:4px;}',
      '#daa-reco .daa-reco-sub{font-size:12px;color:#64748b;font-weight:700;margin-bottom:10px;}',
      '.daa-chip{display:inline-flex;align-items:center;gap:8px;border:2px solid #e8edf3;background:#fff;border-radius:14px;padding:10px 14px;margin:0 0 8px 8px;cursor:pointer;transition:transform .15s ease,border-color .15s ease;}',
      '.daa-chip:hover{transform:translateY(-3px);border-color:#F5C044;}',
      '.daa-chip b{font-size:13px;color:#0B1B33;} .daa-chip span{font-size:11px;color:#16a34a;font-weight:900;}',
      '.daa-empty{text-align:center;padding:48px 16px;color:#64748b;}',
      '.daa-empty .daa-empty-ico{font-size:52px;margin-bottom:10px;}',
      '.daa-empty h4{font-weight:900;color:#0B1B33;font-size:17px;margin-bottom:6px;}',
      '.daa-empty p{font-size:13px;font-weight:700;margin-bottom:14px;}',
      '#daa-trust{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin:14px 0;}',
      '.daa-trust-b{display:flex;align-items:center;gap:8px;background:#f8fafc;border:2px solid #e8edf3;border-radius:12px;padding:8px 14px;font-size:12px;font-weight:800;color:#334155;}',
      '#daa-top{position:fixed;bottom:18px;right:18px;z-index:90;width:44px;height:44px;border-radius:50%;border:none;cursor:pointer;background:#0B1B33;color:#F5C044;font-size:18px;font-weight:900;box-shadow:0 6px 20px rgba(11,27,51,.3);opacity:0;pointer-events:none;transition:opacity .25s ease,transform .15s ease;}',
      '#daa-top.daa-show{opacity:1;pointer-events:auto;}',
      '#daa-top:hover{transform:translateY(-3px);}',
      '#view-admin .bg-white.rounded-2xl:hover{box-shadow:0 10px 34px rgba(11,27,51,.10);}',
      '@media (prefers-reduced-motion: reduce){#daa-continue .daa-bar i{transition:none !important;}.daa-chip{transition:none !important;}}'
    ].join('\n');
    document.head.appendChild(st);
  })();
  /* ===== 1) أكمل التعلم ===== */
  safe(function () {
    function render() {
      var host = document.getElementById('daa-continue');
      var home = document.getElementById('view-home');
      if (!home) return;
      var em = myEmail();
      var best = null, bestPct = -1;
      var list = allC();
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (!isEnr(c.id)) continue;
        var p = pctOf(c.id);
        if (p > bestPct) { bestPct = p; best = c; }
      }
      if (!em || !best || bestPct >= 100) { if (host) host.remove(); return; }
      if (!host) {
        host = document.createElement('div');
        host.id = 'daa-continue';
        var hero = home.querySelector('section') || home.firstChild;
        home.insertBefore(host, hero && hero.nextSibling ? hero.nextSibling : home.firstChild);
      }
      host.innerHTML = '<div class="daa-cont-card">'
        + '<div class="daa-cont-ico">⚡</div>'
        + '<div><div class="daa-cont-t">أكمل التعلم: ' + esc(best.title) + '</div>'
        + '<div class="daa-cont-s">تقدمك الحالي ' + bestPct + '% — استأنف من حيث توقفت</div></div>'
        + '<div class="daa-bar"><i style="width:' + Math.max(4, bestPct) + '%"></i></div>'
        + '<button class="btn-gold text-navy-900 font-black px-5 py-2.5 rounded-full text-sm" data-daa-resume="' + esc(best.id) + '">استئناف ▶</button>'
        + '</div>';
      host.querySelector('[data-daa-resume]').addEventListener('click', function () {
        try { window.openCourse(this.getAttribute('data-daa-resume')); } catch (e) { }
      });
    }
    var prevGo = window.go;
    window.go = function () { var r = prevGo.apply(this, arguments); setTimeout(render, 300); return r; };
    [900, 1700, 2500].forEach(function (ms) { setTimeout(render, ms); });
  });
/*__PART2__*/
  /* ===== 2) مقترح لك ===== */
  safe(function () {
    function render() {
      var home = document.getElementById('view-home');
      var grid = document.getElementById('courses-grid');
      if (!home || !grid) return;
      var host = document.getElementById('daa-reco');
      var list = allC().filter(function (c) { return !isEnr(c.id); });
      if (!list.length) { if (host) host.remove(); return; }
      list.sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
      var picks = list.slice(0, 3);
      if (!host) {
        host = document.createElement('div');
        host.id = 'daa-reco';
        var wrap = grid.closest('.max-w-7xl') || grid.parentNode;
        var sec = grid.closest('section') || wrap.parentNode;
        sec.insertBefore(host, wrap);
      }
      var em = myEmail(), nm = '';
      try { nm = (state.user.name || '').split(' ')[0]; } catch (e) { }
      host.innerHTML = '<div class="daa-reco-head">✨ ' + (em ? 'مقترح لك، ' + esc(nm) : 'الأكثر طلباً هذا الأسبوع') + '</div>'
        + '<div class="daa-reco-sub">' + (em ? 'اخترناها لك بناءً على اهتماماتك وتقييمات الطلاب' : 'انضم لآلاف طلاب الهندسة الكهربائية') + '</div>'
        + picks.map(function (c) {
          return '<button class="daa-chip" data-daa-open="' + esc(c.id) + '"><span>⚡</span><b>' + esc(c.title) + '</b><span>⭐ ' + (c.rating || '4.8') + '</span></button>';
        }).join('');
      Array.prototype.forEach.call(host.querySelectorAll('[data-daa-open]'), function (b) {
        b.addEventListener('click', function () { try { window.openCourse(this.getAttribute('data-daa-open')); } catch (e) { } });
      });
    }
    var prevGo = window.go;
    window.go = function () { var r = prevGo.apply(this, arguments); setTimeout(render, 450); return r; };
    [900, 1600, 2400].forEach(function (ms) { setTimeout(render, ms); });
  });
  /* ===== 3) بحث عربي ذكي + حالة فارغة ===== */
  safe(function () {
    function hook() {
      var inp = document.getElementById('course-search');
      if (!inp || inp.dataset.daaSmart) return;
      inp.dataset.daaSmart = '1';
      inp.addEventListener('input', function () {
        var q = this.value.trim();
        var g = document.getElementById('courses-grid');
        if (!g) return;
        if (q && window.renderCourses) {
          try { window.renderCourses('all', true); } catch (e) { }
          var scored = allC().map(function (c) { return { id: c.id, s: relScore(q, c) }; })
            .filter(function (x) { return x.s > 25; }).sort(function (a, b) { return b.s - a.s; });
          var ids = scored.map(function (x) { return x.id; });
          Array.prototype.forEach.call(g.children, function (card) {
            var m = String(card.getAttribute('onclick') || '') + ' ' + String(card.getAttribute('data-course-id') || '');
            var keep = ids.some(function (id) { return m.indexOf(id) > -1; });
            card.style.display = keep ? '' : 'none';
          });
        } else {
          Array.prototype.forEach.call(g.children, function (el) { el.style.display = ''; });
        }
        var vis = Array.prototype.some.call(g.children, function (el) { return el.style.display !== 'none'; });
        var emp = document.getElementById('daa-empty-search');
        if (!vis && q && !emp) {
          emp = document.createElement('div');
          emp.id = 'daa-empty-search';
          emp.className = 'daa-empty';
          emp.innerHTML = '<div class="daa-empty-ico">🔎</div><h4>لا توجد نتائج مطابقة</h4><p>جرّب كلمة أعم مثل: دوائر، محركات، MATLAB، قوى</p>';
          g.parentNode.insertBefore(emp, g);
        } else if ((vis || !q) && emp) emp.remove();
      });
    }
    setTimeout(hook, 800);
    var prevGo = window.go;
    window.go = function () { var r = prevGo.apply(this, arguments); setTimeout(hook, 600); return r; };
  });
  /* ===== 4) ثقة الدفع (Baymard) ===== */
  safe(function () {
    function render() {
      var v = document.getElementById('view-checkout');
      if (!v || document.getElementById('daa-trust')) return;
      var form = v.querySelector('.bg-white');
      if (!form) return;
      var tr = document.createElement('div');
      tr.id = 'daa-trust';
      tr.innerHTML = '<div class="daa-trust-b">🔒 اتصال مشفر SSL 256-bit</div>'
        + '<div class="daa-trust-b">↩️ ضمان استرداد 14 يوماً</div>'
        + '<div class="daa-trust-b">🧑‍🏫 دعم مباشر من د. عبدالله</div>';
      form.insertBefore(tr, form.firstChild);
    }
    var prevGo = window.go;
    window.go = function () { var r = prevGo.apply(this, arguments); setTimeout(render, 250); return r; };
    setTimeout(render, 1000);
  });
  /* ===== 5) زر الصعود ===== */
  safe(function () {
    var b = document.createElement('button');
    b.id = 'daa-top';
    b.innerHTML = '▲';
    b.title = 'العودة لأعلى';
    b.setAttribute('aria-label', 'العودة لأعلى');
    b.addEventListener('click', function () { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } });
    document.body.appendChild(b);
    window.addEventListener('scroll', function () {
      b.classList.toggle('daa-show', (window.scrollY || 0) > 420);
    }, { passive: true });
  });
  console.log('DAA ux2 (intelligence + UX v2) loaded');

})();
