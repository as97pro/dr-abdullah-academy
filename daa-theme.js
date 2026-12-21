/* ============================================================
   daa-theme.js — الثيم الكهربائي (Electrical Theme)
   هوية بصرية هندسية: دارات PCB + تيار متدفق + توهج كهربائي
   مناسب لكورسات الهندسة الكهربائية لد. عبدالله — RTL بالكامل
   ============================================================ */
(function () {
  'use strict';
  function safe(fn) { try { fn(); } catch (e) { } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
    return m === '\u0026' ? '\u0026amp;' : m === '\u003C' ? '\u0026lt;' : m === '\u003E' ? '\u0026gt;' : m === '\u0022' ? '\u0026quot;' : '\u0026#39;'; });
  }

  /* ===== 1) CSS الثيم الكهربائي ===== */
  (function injectCSS() {
    if (document.getElementById('daa-theme-css')) return;
    var st = document.createElement('style');
    st.id = 'daa-theme-css';
    st.textContent = [
      ':root{--daa-elec:#22D3EE;--daa-elec-soft:rgba(34,211,238,.14);}',
      /* خلفية دوائر PCB للهيرو — خطوط نحاسية + عقد */
      '.daa-pcb{position:absolute;inset:0;pointer-events:none;opacity:.5;',
      'background-image:',
      'linear-gradient(rgba(34,211,238,.07) 1px,transparent 1px),',
      'linear-gradient(90deg,rgba(34,211,238,.07) 1px,transparent 1px),',
      'radial-gradient(rgba(245,192,68,.10) 1.5px,transparent 1.6px);',
      'background-size:44px 44px,44px 44px,88px 88px;}',
      /* شرارات طاقة صاعدة */
      '.daa-spark{position:absolute;bottom:-8px;width:4px;height:4px;border-radius:50%;',
      'background:#F5C044;box-shadow:0 0 8px 2px rgba(245,192,68,.55);opacity:0;',
      'animation:daaSpark 5s linear infinite;}',
      '@keyframes daaSpark{0%{transform:translateY(0);opacity:0}8%{opacity:.9}',
      '60%{opacity:.35}100%{transform:translateY(-72vh);opacity:0}}',
      /* وميض برق خفيف على الشعار */
      '.daa-bolt{display:inline-block;animation:daaBolt 3.6s ease-in-out infinite;}',
      '@keyframes daaBolt{0%,88%,100%{filter:none}90%{filter:drop-shadow(0 0 10px #F5C044) brightness(1.6)}96%{filter:drop-shadow(0 0 4px #22D3EE) brightness(1.2)}}',
      /* خط العناوين: تيار متدفق */
      '.daa-title-flow{position:relative;display:inline-block;padding-bottom:10px;}',
      '.daa-title-flow::after{content:"";position:absolute;right:0;bottom:0;left:0;height:4px;border-radius:4px;',
      'background:linear-gradient(90deg,#F5C044,#22D3EE,#F5C044,#22D3EE);background-size:220% 100%;',
      'animation:daaFlow 3.2s linear infinite;}',
      '@keyframes daaFlow{0%{background-position:0% 0}100%{background-position:220% 0}}',
      /* توهج كهربائي لبطاقات الكورسات */
      '.daa-card-glow{transition:box-shadow .25s ease,transform .25s ease,border-color .25s ease;}',
      '.daa-card-glow:hover{box-shadow:0 14px 40px rgba(34,211,238,.16),0 4px 18px rgba(245,192,68,.12);',
      'border-color:rgba(34,211,238,.45);transform:translateY(-5px);}',
      /* نبض العقد النشطة في الشبكة */
      '.daa-node{animation:daaNodePulse 2.2s ease-in-out infinite;transform-origin:center;}',
      '@keyframes daaNodePulse{0%,100%{r:4;opacity:.75}50%{r:5.5;opacity:1}}',
      /* تيار يجري في مسارات الدارة (stroke-dashoffset) */
      '.daa-current{stroke-dasharray:7 9;animation:daaCurrentRun 1.15s linear infinite;}',
      '@keyframes daaCurrentRun{0%{stroke-dashoffset:64}100%{stroke-dashoffset:0}}',
      /* موجة الجهد الحية (oscilloscope) */
      '.daa-wave{stroke-dasharray:600;stroke-dashoffset:600;animation:daaWaveDraw 3.4s ease-in-out infinite;}',
      '@keyframes daaWaveDraw{0%{stroke-dashoffset:600;opacity:.2}35%{opacity:1}100%{stroke-dashoffset:0;opacity:1}}',
      /* فوتر: نقش دارات خفيف */
      '.daa-footer-circuit{position:relative;}',
      '.daa-footer-circuit::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.07;',
      'background-image:linear-gradient(rgba(34,211,238,.5) 1.5px,transparent 1.5px),',
      'linear-gradient(90deg,rgba(34,211,238,.5) 1.5px,transparent 1.5px);background-size:36px 36px;}',
      /* شارة الطاقة الحية في شريط الحالة */
      '.daa-live-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#22D3EE;',
      'box-shadow:0 0 0 0 rgba(34,211,238,.6);animation:daaLivePulse 1.6s infinite;}',
      '@keyframes daaLivePulse{0%{box-shadow:0 0 0 0 rgba(34,211,238,.6)}70%{box-shadow:0 0 0 9px rgba(34,211,238,0)}100%{box-shadow:0 0 0 0 rgba(34,211,238,0)}}',
      /* احترام تقليل الحركة */
      '@media (prefers-reduced-motion: reduce){.daa-spark,.daa-bolt,.daa-current,.daa-wave,.daa-node,.daa-live-dot{animation:none !important;}',
      '.daa-title-flow::after{animation:none !important;background:#F5C044;}}'
    ].join('\n');
    document.head.appendChild(st);
  })();

  /* ===== 2) تفعيل الخلفية الكهربائية على الهيرو + الشرارات ===== */
  safe(function () {
    var hero = document.querySelector('#view-home .hero-bg');
    if (!hero || document.getElementById('daa-pcb')) return;
    var pcb = document.createElement('div');
    pcb.id = 'daa-pcb';
    pcb.className = 'daa-pcb';
    hero.appendChild(pcb);
    /* 6 شرارات طاقة بمواضع وتأخيرات مختلفة */
    var xs = [8, 22, 38, 55, 71, 88];
    for (var i = 0; i < xs.length; i++) {
      var s = document.createElement('i');
      s.className = 'daa-spark';
      s.style.right = xs[i] + '%';
      s.style.animationDelay = (i * 0.9) + 's';
      s.style.animationDuration = (4.2 + (i % 3)) + 's';
      if (i % 2) { s.style.background = '#22D3EE'; s.style.boxShadow = '0 0 8px 2px rgba(34,211,238,.55)'; }
      hero.appendChild(s);
    }
  });

  /* ===== 3) لوجو: وميض البرق ===== */
  safe(function () {
    var logos = document.querySelectorAll('header .text-2xl, header [class*="font-black"]:first-of-type');
    if (logos.length) logos[0].classList.add('daa-bolt');
  });

  /* ===== 4) شبكة الدارة المتحركة داخل بطاقة RLC (صورة SVG هندسية) ===== */
  safe(function () {
    var card = document.querySelector('#view-home .anim-float');
    if (!card || document.getElementById('daa-circuit-svg')) return;
    var holder = card.querySelector('.border');
    if (!holder) return;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'daa-circuit-svg';
    svg.setAttribute('viewBox', '0 0 320 90');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '86');
    svg.style.cssText = 'display:block;margin-top:8px;';
    svg.innerHTML =
      /* مسارات نحاسية */
      '<path d="M10 70 H70 V22 H130 V70 H190 V22 H250 V70 H310" fill="none" stroke="#22D3EE" stroke-width="2" opacity=".35"/>'
      /* مقاومة (زجزاج) */
      + '<path d="M85 22 l6 -8 l6 16 l6 -16 l6 16 l6 -16 l6 8" fill="none" stroke="#F5C044" stroke-width="2.4" opacity=".9"/>'
      /* مكثف */
      + '<path d="M190 12 V32 M200 12 V32" stroke="#22D3EE" stroke-width="3"/>'
      /* ملف (أقواس) */
      + '<path d="M250 70 a8 8 0 0 1 16 0 a8 8 0 0 1 16 0 a8 8 0 0 1 16 0" fill="none" stroke="#F5C044" stroke-width="2.4"/>'
      /* التيار الجاري فوق المسار */
      + '<path class="daa-current" d="M10 70 H70 V22 H130 V70 H190 V22 H250 V70 H310" fill="none" stroke="#F5C044" stroke-width="2.6"/>'
      /* العقد النابضة */
      + '<circle class="daa-node" cx="70" cy="22" r="4" fill="#22D3EE"/>'
      + '<circle class="daa-node" cx="130" cy="70" r="4" fill="#22D3EE" style="animation-delay:.4s"/>'
      + '<circle class="daa-node" cx="190" cy="22" r="4" fill="#22D3EE" style="animation-delay:.8s"/>'
      + '<circle class="daa-node" cx="250" cy="70" r="4" fill="#22D3EE" style="animation-delay:1.2s"/>'
      /* موجة الجهد الحية */
      + '<path class="daa-wave" d="M10 84 q10 -14 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#22D3EE" stroke-width="1.8" opacity=".8"/>';
    holder.insertBefore(svg, holder.firstChild);
    /* تسميات المكونات */
    var labels = document.createElement('div');
    labels.style.cssText = 'display:flex;justify-content:space-between;font-size:10px;font-weight:900;color:#94a3b8;margin-top:2px;padding:0 4px;';
    labels.innerHTML = '<span>Source</span><span style="color:#F5C044">R</span><span style="color:#22D3EE">C</span><span style="color:#F5C044">L</span><span style="color:#22D3EE">Load</span>';
    holder.appendChild(labels);
  });

  /* ===== 5) عناوين الأقسام: خط التيار المتدفق ===== */
  safe(function () {
    function decorate() {
      var home = document.getElementById('view-home');
      if (!home) return;
      var hs = home.querySelectorAll('h2');
      for (var i = 0; i < hs.length; i++) {
        var h = hs[i];
        if (h.dataset.daaTitled || h.closest('.hero-bg')) continue;
        h.dataset.daaTitled = '1';
        var inner = h.innerHTML;
        h.innerHTML = '<span class="daa-title-flow">' + inner + '</span>';
      }
    }
    setTimeout(decorate, 700);
    var prevGo = window.go;
    window.go = function () { var r = prevGo.apply(this, arguments); setTimeout(decorate, 500); return r; };
  });

  /* ===== 6) توهج كهربائي لبطاقات الكورسات ===== */
  safe(function () {
    function glow() {
      var g = document.getElementById('courses-grid');
      if (!g) return;
      Array.prototype.forEach.call(g.children, function (c) {
        if (!c.dataset.daaGlow) { c.dataset.daaGlow = '1'; c.classList.add('daa-card-glow'); }
      });
    }
    setTimeout(glow, 900);
    var prevRC = window.renderCourses;
    window.renderCourses = function () { var r = prevRC.apply(this, arguments); setTimeout(glow, 80); return r; };
  });

  /* ===== 7) الفوتر: نقش الدارات + نبض الحالة الحية ===== */
  safe(function () {
    var foot = document.querySelector('footer');
    if (foot) foot.classList.add('daa-footer-circuit');
    var bar = document.getElementById('demo-status') || document.querySelector('[class*="bg-emerald"]');
    if (bar && !document.getElementById('daa-live-dot')) {
      var dot = document.createElement('span');
      dot.id = 'daa-live-dot';
      dot.className = 'daa-live-dot';
      dot.style.marginLeft = '6px';
      bar.insertBefore(dot, bar.firstChild);
    }
  });

  console.log('DAA theme (electrical) loaded');

})();
