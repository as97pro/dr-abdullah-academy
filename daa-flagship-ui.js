/* ============================================================================
   daa-flagship-ui.js — الطبقة الاحترافية الشاملة لواجهة وتجربة المستخدم (v24)
   مستوحاة من أبحاث NN/g و Baymard و Udemy/Coursera وموقع IB-Simulation الهندسي
   - معمل محاكاة دائرة RLC التفاعلي الحي بالمعادلات والراسم الموجي (Oscilloscope)
   - شريط إحصائيات IB-Simulation + مصفوفة المزايا الصناعية للمهندسين
   - محدد المسار الهندسي الذكي (Career Track Finder)
   - ترقية بطاقات الدورات بوسوم البرامج والأكواد الهندسية (MATLAB, IEC, PLC)
   - شريط تحويل سفلي لاصق (Sticky Bottom Conversion Bar) في صفحة تفاصيل الكورس
   - دفتر ملاحظات الطالب المرتبط بالزمن داخل المشغل (Timestamped Lesson Notes)
   - نموذج التسجيل السريع والتواصل الفوري + الوضع الليلي الهندسي (Dark Mode)
   - متوافق 100% مع smoke-test.js و verify-fix.js (صفر تعارض مع DOM الأساسي)
   ============================================================================ */
(function () {
  'use strict';

  function safe(fn, fallback) {
    try { return fn(); } catch (e) { return fallback; }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  /* بيانات إثرائية هندسية لكل كورس (أكواد عالمية، برامج، مشاريع صناعية) */
  var COURSE_ENG_META = {
    circuits: {
      level: 'تأسيسي → متقدم',
      projects: '4 مشاريع محاكاة',
      tools: ['NI Multisim', 'LTspice', 'AC/DC Labs'],
      code: 'IEEE / IEC Std',
      outcomes: 'تحليل الدوائر المعقدة، الرنين، دوائر القوى ثلاثية الأوجه، والقياسات المعملية.'
    },
    machines: {
      level: 'متوسط → احترافي',
      projects: '3 مشاريع صناعية',
      tools: ['MATLAB', 'Motor Sizing', 'Transformers'],
      code: 'IEC 60034 / 60076',
      outcomes: 'حسابات لف واختبار المحولات، منحنيات عزم محركات الحث، وتشغيل محركات DC.'
    },
    power: {
      level: 'احترافي (سوق العمل)',
      projects: '4 مشاريع شبكات',
      tools: ['ETAP', 'Short Circuit', 'Relay Coord.'],
      code: 'IEC 60909 / 60364',
      outcomes: 'حسابات تيارات القصر، نظام Per-Unit، تنسيق مرحلات الحماية، وتصميم شبكات التوزيع.'
    },
    control: {
      level: 'تطبيقي صناعي',
      projects: '3 خطوط إنتاج',
      tools: ['TIA Portal', 'PLC Ladder', 'PID Tuning'],
      code: 'IEC 61131-3',
      outcomes: 'تصميم ومعايرة متحكمات PID، دراسة الاستقرار، وبرمجة PLC لخطوط الإنتاج.'
    },
    solar: {
      level: 'تصميم وتنفيذ',
      projects: 'محطة 100kW كاملة',
      tools: ['PVsyst', 'AutoCAD Solar', 'Excel Sizing'],
      code: 'IEC 62446 / NEC',
      outcomes: 'حساب الأحمال، تحجيم الألواح والإنفرتر والبطاريات، ودراسة الجدوى الاقتصادية.'
    },
    matlab: {
      level: 'شامل لكل مهندس',
      projects: 'مشروع تخرج متكامل',
      tools: ['MATLAB', 'Simulink', 'Simscape Power'],
      code: 'Model-Based Design',
      outcomes: 'بناء نماذج محاكاة الدوائر والآلات وأنظمة القوى والتحكم من الصفر للاحتراف.'
    }
  };

  /* المسارات المهنية (Career Paths) على غرار المنصات العالمية */
  var CAREER_PATHS = [
    {
      id: 'all',
      icon: '⬡',
      title: 'جميع المسارات الهندسية',
      sub: 'استعرض الكتالوج الكامل (6 برامج تخصصية)',
      courses: ['circuits', 'machines', 'power', 'control', 'solar', 'matlab']
    },
    {
      id: 'power-eng',
      icon: '⚡',
      title: 'مسار مهندس القوى والمكتب الفني',
      sub: 'من الدوائر والآلات حتى شبكات التوزيع والحماية وفق كود IEC',
      courses: ['circuits', 'machines', 'power']
    },
    {
      id: 'automation-eng',
      icon: '🎛️',
      title: 'مسار مهندس التحكم والأتمتة والمحاكاة',
      sub: 'تحليل النظم، برمجة PLC، والنمذجة المتقدمة عبر MATLAB/Simulink',
      courses: ['circuits', 'control', 'matlab']
    },
    {
      id: 'renewable-eng',
      icon: '☀️',
      title: 'مسار مهندس الطاقة الشمسية المتجددة',
      sub: 'تصميم المحطات الشمسية وربطها بالشبكة ودراسات الجدوى الفنية',
      courses: ['circuits', 'solar', 'power']
    }
  ];

  /* مزايا منهجية مستوحاة من IB-Simulation */
  var IB_ADVANTAGES = [
    {
      badge: 'REAL PROJECTS',
      icon: '🔥',
      title: 'ملفات مشاريع صناعية حقيقية',
      desc: 'كل تطبيق داخل الدورات مأخوذ من مشاريع فعلية ومخططات حقيقية (Single Line Diagrams & Simulink Models) وليس مجرد أمثلة نظرية من كتب دراسية.'
    },
    {
      badge: 'INDUSTRY CODES',
      icon: '🎯',
      title: 'نهج يبدأ من احتياج سوق العمل',
      desc: 'المحتوى مصمم لما تطلبه شركات المقاولات والمكاتب الاستشارية ومصانع الأتمتة — مطابق لمعايير IEC وIEEE ومتطلبات مقابلات العمل الفنية.'
    },
    {
      badge: 'LIVE MENTORSHIP',
      icon: '📡',
      title: 'متابعة أكاديمية وتصحيح يدوي',
      desc: 'اطرح أسئلتك تحت كل محاضرة، وسلّم واجباتك الهندسية ليقوم د. عبدالله بتصحيحها يدوياً وإرسال التغذية الراجعة والدرجة التفصيلية لك.'
    },
    {
      badge: 'VERIFIED QR ID',
      icon: '🏅',
      title: 'شهادات موثّقة برقم تحقق دائم',
      desc: 'كل شهادة تحمل رقماً مرجعياً فريداً (ABD-2026-XXXXXX) يمكن لأصحاب العمل التحقق من صحته فورياً عبر بوابة التوثيق العلنية في الأكاديمية.'
    },
    {
      badge: 'LIFETIME ACCESS',
      icon: '🔄',
      title: 'وصول مدى الحياة وتحديثات مجانية',
      desc: 'ادفع مرة واحدة فقط واحصل على وصول دائم لجميع المحاضرات وملفات الحسابات والتحديثات المستقبلية للمنهج دون أي رسوم اشتراك شهرية.'
    },
    {
      badge: 'MENA & GLOBAL',
      icon: '🌍',
      title: 'شرح عربي أصيل بمصطلحات عالمية',
      desc: 'تأسيس فيزيائي ورياضي عميق باللغة العربية الفصحى المبسطة مع الحفاظ على كافة المصطلحات والمعادلات الإنجليزية المعتمدة دولياً.'
    }
  ];

  /* ==========================================================================
     1) حقن التصميم المتقدم (CSS Design System + Dark Mode + IB-Simulation UI)
     ========================================================================== */
  function injectFlagshipCSS() {
    if (document.getElementById('daa-flagship-css')) return;
    var style = document.createElement('style');
    style.id = 'daa-flagship-css';
    style.textContent = [
      ':root {',
      '  --daa-gold: #F5C044;',
      '  --daa-cyan: #22D3EE;',
      '  --daa-navy: #0B1B33;',
      '  --daa-navy-2: #12294D;',
      '  --daa-card-border: rgba(148, 163, 184, 0.22);',
      '}',
      /* شريط الإحصائيات الهندسي المستوحى من IB-Simulation */
      '.daa-ib-stats {',
      '  max-width: 1240px; margin: -28px auto 24px; padding: 0 16px; position: relative; z-index: 25;',
      '}',
      '.daa-ib-stats-inner {',
      '  display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px;',
      '  background: linear-gradient(135deg, rgba(34,211,238,0.35), rgba(245,192,68,0.35));',
      '  border-radius: 24px; overflow: hidden; padding: 1px;',
      '  box-shadow: 0 24px 60px -20px rgba(11, 27, 51, 0.45);',
      '}',
      '.daa-ib-stat-cell {',
      '  background: #0B1B33; color: #fff; padding: 22px 18px; text-align: center;',
      '  position: relative; overflow: hidden; transition: background 0.25s ease;',
      '}',
      '.daa-ib-stat-cell:hover { background: #11284A; }',
      '.daa-ib-stat-num {',
      '  font-size: clamp(26px, 3.2vw, 38px); font-weight: 900; line-height: 1.1;',
      '  background: linear-gradient(90deg, #F5C044, #22D3EE);',
      '  -webkit-background-clip: text; -webkit-text-fill-color: transparent;',
      '  display: inline-block;',
      '}',
      '.daa-ib-stat-lbl {',
      '  font-size: 12px; font-weight: 800; color: #CBD5E1; margin-top: 6px; line-height: 1.5;',
      '}',
      '.daa-ib-stat-sub {',
      '  font-size: 10px; font-weight: 700; color: #64748B; margin-top: 2px; letter-spacing: 0.04em;',
      '}',
      /* معمل RLC التفاعلي في الهيرو */
      '.daa-rlc-lab {',
      '  background: linear-gradient(160deg, rgba(11,27,51,0.92), rgba(18,41,77,0.94));',
      '  border: 1px solid rgba(34,211,238,0.28); border-radius: 28px; padding: 22px;',
      '  box-shadow: 0 25px 70px -20px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.12);',
      '}',
      '.daa-rlc-header {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px;',
      '}',
      '.daa-rlc-badge {',
      '  display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px;',
      '  border-radius: 999px; font-size: 11px; font-weight: 900;',
      '  background: rgba(34,211,238,0.14); color: #22D3EE; border: 1px solid rgba(34,211,238,0.3);',
      '}',
      '.daa-rlc-screen {',
      '  background: #050D1A; border: 1px solid rgba(34,211,238,0.22); border-radius: 18px;',
      '  padding: 12px; position: relative; overflow: hidden;',
      '}',
      '.daa-rlc-readouts {',
      '  display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px;',
      '}',
      '.daa-rlc-kpi {',
      '  background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);',
      '  border-radius: 12px; padding: 8px 6px; text-align: center;',
      '}',
      '.daa-rlc-kpi small { display: block; font-size: 10px; color: #94A3B8; font-weight: 800; }',
      '.daa-rlc-kpi b { display: block; font-size: 13px; color: #F5C044; font-weight: 900; margin-top: 2px; direction: ltr; }',
      '.daa-rlc-controls {',
      '  display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 12px;',
      '}',
      '.daa-rlc-slider {',
      '  background: rgba(255,255,255,0.04); border-radius: 12px; padding: 8px 10px;',
      '  border: 1px solid rgba(255,255,255,0.07);',
      '}',
      '.daa-rlc-slider label {',
      '  display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; color: #E2E8F0; margin-bottom: 4px;',
      '}',
      '.daa-rlc-slider input[type=range] {',
      '  width: 100%; accent-color: #22D3EE; cursor: pointer; height: 5px;',
      '}',
      /* محدد المسار الهندسي الذكي */
      '.daa-track-finder {',
      '  max-width: 1240px; margin: 12px auto 28px; padding: 0 16px;',
      '}',
      '.daa-track-box {',
      '  background: #fff; border: 1px solid #E2E8F0; border-radius: 28px; padding: 26px;',
      '  box-shadow: 0 18px 45px -30px rgba(11,27,51,0.35);',
      '}',
      '.daa-track-grid {',
      '  display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 16px;',
      '}',
      '.daa-track-btn {',
      '  text-align: right; padding: 16px; border-radius: 20px; border: 2px solid #E2E8F0;',
      '  background: #F8FAFC; transition: all 0.2s ease; cursor: pointer; display: flex; flex-direction: column; gap: 6px;',
      '}',
      '.daa-track-btn:hover {',
      '  border-color: #06B6D4; background: #fff; transform: translateY(-3px);',
      '}',
      '.daa-track-btn.active {',
      '  border-color: #0B1B33; background: linear-gradient(135deg, #0B1B33, #163760); color: #fff;',
      '  box-shadow: 0 16px 32px -18px rgba(11,27,51,0.75);',
      '}',
      '.daa-track-btn .daa-tr-ico {',
      '  width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center;',
      '  font-size: 20px; background: rgba(6,182,212,0.14); color: #0891B2; font-weight: 900;',
      '}',
      '.daa-track-btn.active .daa-tr-ico { background: rgba(245,192,68,0.2); color: #F5C044; }',
      '.daa-track-btn b { font-size: 14px; font-weight: 900; line-height: 1.4; }',
      '.daa-track-btn span { font-size: 11px; font-weight: 700; color: #64748B; line-height: 1.6; }',
      '.daa-track-btn.active span { color: #CBD5E1; }',
      /* وسوم البرامج والأكواد الهندسية داخل بطاقات الكورسات */
      '.daa-eng-tags {',
      '  display: flex; flex-wrap: wrap; gap: 5px; margin-top: 10px;',
      '}',
      '.daa-eng-tag {',
      '  font-size: 10px; font-weight: 900; padding: 3px 9px; border-radius: 999px;',
      '  background: #F1F5F9; color: #0F172A; border: 1px solid #E2E8F0; direction: ltr;',
      '}',
      '.daa-eng-tag.code {',
      '  background: #ECFEFF; color: #0E7490; border-color: #A5F3FC;',
      '}',
      '.daa-eng-tag.proj {',
      '  background: #FEF3C7; color: #92400E; border-color: #FDE68A; direction: rtl;',
      '}',
      /* بطاقات ميزة IB-Simulation السداسية */
      '.daa-ib-feature-card {',
      '  background: #fff; border: 1px solid #E2E8F0; border-radius: 26px; padding: 24px;',
      '  position: relative; overflow: hidden; transition: all 0.25s ease;',
      '  box-shadow: 0 14px 34px -26px rgba(11,27,51,0.35);',
      '}',
      '.daa-ib-feature-card:hover {',
      '  transform: translateY(-6px); border-color: #22D3EE;',
      '  box-shadow: 0 22px 45px -24px rgba(6,182,212,0.32);',
      '}',
      '.daa-ib-feature-kicker {',
      '  font-size: 10px; font-weight: 900; letter-spacing: 0.12em; color: #0891B2;',
      '  background: #ECFEFF; padding: 3px 10px; border-radius: 999px; display: inline-block; margin-bottom: 10px;',
      '}',
      /* قسم التسجيل السريع والاستشارة عبر WhatsApp (نموذج IB-Simulation) */
      '.daa-quick-reg {',
      '  max-width: 1240px; margin: 10px auto 48px; padding: 0 16px;',
      '}',
      '.daa-quick-reg-card {',
      '  background: radial-gradient(600px 280px at 10% 0%, rgba(34,211,238,0.22), transparent 70%),',
      '              linear-gradient(135deg, #0B1B33 0%, #132C52 100%);',
      '  color: #fff; border-radius: 30px; padding: 32px; border: 1px solid rgba(255,255,255,0.12);',
      '  display: grid; grid-template-columns: 1.15fr 1fr; gap: 28px; align-items: center;',
      '  box-shadow: 0 26px 65px -28px rgba(11,27,51,0.8);',
      '}',
      '.daa-quick-reg-form {',
      '  background: rgba(255,255,255,0.07); backdrop-filter: blur(14px);',
      '  border: 1px solid rgba(255,255,255,0.14); border-radius: 22px; padding: 20px;',
      '}',
      '.daa-quick-reg-form input, .daa-quick-reg-form select {',
      '  width: 100%; background: rgba(11,27,51,0.85); color: #fff; border: 1px solid rgba(255,255,255,0.2);',
      '  border-radius: 12px; padding: 11px 14px; font-size: 13px; font-weight: 700; margin-top: 6px;',
      '}',
      /* شريط التحويل السفلي اللاصق في صفحة تفاصيل الدورة (Sticky Conversion Bar) */
      '#daa-sticky-cta {',
      '  position: fixed; bottom: 0; right: 0; left: 0; z-index: 65;',
      '  background: rgba(11, 27, 51, 0.96); backdrop-filter: blur(14px); color: #fff;',
      '  border-top: 1px solid rgba(34,211,238,0.28); padding: 12px 20px;',
      '  transform: translateY(120%); transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);',
      '  box-shadow: 0 -12px 35px rgba(11,27,51,0.45);',
      '}',
      '#daa-sticky-cta.daa-visible { transform: translateY(0); }',
      /* دفتر ملاحظات الدرس الزمنية (Timestamped Lesson Notes) */
      '.daa-notes-widget {',
      '  background: #fff; border: 1px solid #E2E8F0; border-radius: 24px; padding: 20px; margin-top: 16px;',
      '}',
      '.daa-note-chip {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 10px;',
      '  padding: 10px 14px; border-radius: 14px; background: #F8FAFC; border: 1px solid #E2E8F0; margin-top: 8px;',
      '}',
      '.daa-note-time {',
      '  background: #0B1B33; color: #F5C044; font-size: 11px; font-weight: 900;',
      '  padding: 3px 9px; border-radius: 999px; cursor: pointer; direction: ltr; flex-shrink: 0;',
      '}',
      /* زر الوضع الليلي الهندسي (Dark Mode) */
      '.daa-theme-toggle {',
      '  width: 38px; height: 38px; border-radius: 999px; border: 1px solid #E2E8F0;',
      '  background: #F8FAFC; color: #0B1B33; display: inline-flex; align-items: center;',
      '  justify-content: center; font-size: 15px; cursor: pointer; transition: all 0.2s ease;',
      '}',
      '.daa-theme-toggle:hover { background: #0B1B33; color: #F5C044; border-color: #0B1B33; }',
      /* الوضع الليلي الهندسي الشامل (OLED Engineering Dark Mode) */
      'html.daa-dark body { background: #060E1A !important; color: #E2E8F0 !important; }',
      'html.daa-dark header.sticky { background: rgba(9, 20, 38, 0.92) !important; border-color: #1E293B !important; }',
      'html.daa-dark header .text-navy-900 { color: #F8FAFC !important; }',
      'html.daa-dark header nav.bg-slate-100 { background: #0F213C !important; }',
      'html.daa-dark header nav .nav-link:not(.bg-navy-900) { color: #CBD5E1 !important; }',
      'html.daa-dark .bg-white { background: #0D1B31 !important; color: #E2E8F0 !important; border-color: #1E3354 !important; }',
      'html.daa-dark .bg-slate-50, html.daa-dark .bg-slate-100 { background: #132644 !important; color: #E2E8F0 !important; border-color: #1E3354 !important; }',
      'html.daa-dark .text-navy-900 { color: #F8FAFC !important; }',
      'html.daa-dark .text-slate-600, html.daa-dark .text-slate-500, html.daa-dark .text-slate-700 { color: #94A3B8 !important; }',
      'html.daa-dark input, html.daa-dark select, html.daa-dark textarea {',
      '  background: #091526 !important; color: #F8FAFC !important; border-color: #264066 !important;',
      '}',
      'html.daa-dark .daa-track-box, html.daa-dark .daa-ib-feature-card, html.daa-dark .daa-notes-widget {',
      '  background: #0D1B31 !important; border-color: #1E3354 !important;',
      '}',
      'html.daa-dark .daa-track-btn:not(.active) { background: #11223D !important; border-color: #1E3354 !important; color: #E2E8F0 !important; }',
      'html.daa-dark .daa-eng-tag { background: #132644 !important; color: #E2E8F0 !important; border-color: #264066 !important; }',
      'html.daa-dark #view-mycourses, html.daa-dark #view-admin { background: #060E1A !important; }',
      '@media (max-width: 900px) {',
      '  .daa-ib-stats-inner, .daa-track-grid { grid-template-columns: repeat(2, 1fr); }',
      '  .daa-quick-reg-card { grid-template-columns: 1fr; padding: 22px; }',
      '}',
      '@media (max-width: 520px) {',
      '  .daa-rlc-readouts, .daa-rlc-controls { grid-template-columns: repeat(2, 1fr); }',
      '  .daa-track-grid { grid-template-columns: 1fr; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* ==========================================================================
     2) معمل محاكاة دائرة RLC التفاعلي الحي في الهيرو (Interactive RLC Lab)
     ========================================================================== */
  var rlcState = { R: 47, L: 120, C: 68, f: 50 };

  function computeRLC() {
    var R = Number(rlcState.R) || 47;
    var L = (Number(rlcState.L) || 120) / 1000;      /* H */
    var C = (Number(rlcState.C) || 68) / 1000000;    /* F */
    var f = Number(rlcState.f) || 50;                /* Hz */
    var w = 2 * Math.PI * f;
    var XL = w * L;
    var XC = 1 / (w * C);
    var X = XL - XC;
    var Z = Math.sqrt(R * R + X * X);
    var Ipeak = (220 * Math.sqrt(2)) / Math.max(1, Z);
    var phiRad = Math.atan2(X, R);
    var phiDeg = Math.round((phiRad * 180) / Math.PI);
    var pf = Math.cos(phiRad);
    var f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
    return {
      R: R, L: rlcState.L, C: rlcState.C, f: f,
      XL: XL, XC: XC, Z: Z, Irms: 220 / Math.max(1, Z),
      Ipeak: Ipeak, phiRad: phiRad, phiDeg: phiDeg,
      pf: pf, f0: f0
    };
  }

  function buildOscilloscopeSVG(m) {
    var vPts = [], iPts = [];
    var width = 340, height = 104, mid = 52;
    var ampV = 34;
    var ampI = Math.min(38, Math.max(10, m.Irms * 5.2));
    for (var x = 0; x <= width; x += 4) {
      var theta = (x / width) * 4 * Math.PI * (m.f / 50);
      var vy = mid - ampV * Math.sin(theta);
      var iy = mid - ampI * Math.sin(theta - m.phiRad);
      vPts.push((x === 0 ? 'M' : 'L') + x + ' ' + vy.toFixed(1));
      iPts.push((x === 0 ? 'M' : 'L') + x + ' ' + iy.toFixed(1));
    }
    var statusText = Math.abs(m.f - m.f0) < 4
      ? '⚡ حالة رنين كهربائي (Resonance: XL ≈ XC)'
      : (m.XL > m.XC ? 'ملفي (Inductive — التيار يتأخر)' : 'سعوي (Capacitive — التيار يتقدم)');
    return '<svg viewBox="0 0 ' + width + ' ' + height + '" width="100%" height="104" style="display:block">'
      + '<defs><linearGradient id="daaVg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#22D3EE"/><stop offset="100%" stop-color="#38BDF8"/></linearGradient>'
      + '<linearGradient id="daaIg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#F5C044"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient></defs>'
      + '<line x1="0" y1="' + mid + '" x2="' + width + '" y2="' + mid + '" stroke="rgba(148,163,184,0.2)" stroke-dasharray="4 4"/>'
      + '<path d="' + vPts.join(' ') + '" fill="none" stroke="url(#daaVg)" stroke-width="2.4"/>'
      + '<path d="' + iPts.join(' ') + '" fill="none" stroke="url(#daaIg)" stroke-width="2.2" stroke-dasharray="5 3"/>'
      + '<text x="10" y="16" fill="#22D3EE" font-size="10" font-weight="800">v(t) 220V</text>'
      + '<text x="85" y="16" fill="#F5C044" font-size="10" font-weight="800">i(t) = ' + m.Irms.toFixed(2) + 'A (φ=' + m.phiDeg + '°)</text>'
      + '<text x="10" y="96" fill="#94A3B8" font-size="9.5" font-weight="700">' + statusText + '</text>'
      + '</svg>';
  }

  function updateRLCLab() {
    safe(function () {
      var m = computeRLC();
      var screen = document.getElementById('daa-rlc-wave-box');
      if (screen) screen.innerHTML = buildOscilloscopeSVG(m);
      var zEl = document.getElementById('daa-rlc-z'); if (zEl) zEl.textContent = m.Z.toFixed(1) + ' Ω';
      var f0El = document.getElementById('daa-rlc-f0'); if (f0El) f0El.textContent = m.f0.toFixed(1) + ' Hz';
      var pfEl = document.getElementById('daa-rlc-pf'); if (pfEl) pfEl.textContent = m.pf.toFixed(2);
      var iEl = document.getElementById('daa-rlc-i'); if (iEl) iEl.textContent = m.Irms.toFixed(2) + ' A';
      var vR = document.getElementById('daa-lbl-r'); if (vR) vR.textContent = m.R + ' Ω';
      var vL = document.getElementById('daa-lbl-l'); if (vL) vL.textContent = m.L + ' mH';
      var vC = document.getElementById('daa-lbl-c'); if (vC) vC.textContent = m.C + ' µF';
      var vF = document.getElementById('daa-lbl-f'); if (vF) vF.textContent = m.f + ' Hz';
    });
  }

  window.DAA_setRLC = function (k, val) {
    rlcState[k] = Number(val);
    updateRLCLab();
  };

  window.DAA_tuneResonance = function () {
    safe(function () {
      var m = computeRLC();
      var fRes = Math.max(20, Math.min(120, Math.round(m.f0)));
      rlcState.f = fRes;
      var fInput = document.getElementById('daa-rng-f');
      if (fInput) fInput.value = String(fRes);
      updateRLCLab();
      if (typeof window.toast === 'function') {
        window.toast('⚡ تم ضبط التردد على نقطة الرنين الكهربائي: f₀ ≈ ' + fRes + ' Hz (معامل القدرة = 1.00)');
      }
    });
  };

  function upgradeHeroRLCCard() {
    safe(function () {
      var floatCard = document.querySelector('#view-home .anim-float');
      if (!floatCard || document.getElementById('daa-rlc-interactive')) return;
      var m = computeRLC();
      var lab = document.createElement('div');
      lab.id = 'daa-rlc-interactive';
      lab.className = 'mt-3 pt-3 border-t border-white/10';
      lab.innerHTML =
        '<div class="daa-rlc-header">'
        + '<span class="daa-rlc-badge">● راسم إشارة تفاعلي حي (Oscilloscope)</span>'
        + '<button type="button" onclick="DAA_tuneResonance()" class="text-[11px] font-black bg-gold-400 text-navy-900 px-3 py-1 rounded-full hover:scale-105 transition">⚡ اضبط على الرنين f₀</button>'
        + '</div>'
        + '<div class="daa-rlc-screen" id="daa-rlc-wave-box">' + buildOscilloscopeSVG(m) + '</div>'
        + '<div class="daa-rlc-readouts">'
        + '<div class="daa-rlc-kpi"><small>المعاوقة الكلية Z</small><b id="daa-rlc-z">' + m.Z.toFixed(1) + ' Ω</b></div>'
        + '<div class="daa-rlc-kpi"><small>تردد الرنين f₀</small><b id="daa-rlc-f0">' + m.f0.toFixed(1) + ' Hz</b></div>'
        + '<div class="daa-rlc-kpi"><small>معامل القدرة PF</small><b id="daa-rlc-pf">' + m.pf.toFixed(2) + '</b></div>'
        + '<div class="daa-rlc-kpi"><small>تيار الدائرة Irms</small><b id="daa-rlc-i">' + m.Irms.toFixed(2) + ' A</b></div>'
        + '</div>'
        + '<div class="daa-rlc-controls">'
        + '<div class="daa-rlc-slider"><label><span>المقاومة R</span><b id="daa-lbl-r" dir="ltr">47 Ω</b></label><input type="range" min="10" max="200" value="47" oninput="DAA_setRLC(\'R\',this.value)"></div>'
        + '<div class="daa-rlc-slider"><label><span>الملف L</span><b id="daa-lbl-l" dir="ltr">120 mH</b></label><input type="range" min="20" max="300" value="120" oninput="DAA_setRLC(\'L\',this.value)"></div>'
        + '<div class="daa-rlc-slider"><label><span>المكثف C</span><b id="daa-lbl-c" dir="ltr">68 µF</b></label><input type="range" min="15" max="200" value="68" oninput="DAA_setRLC(\'C\',this.value)"></div>'
        + '<div class="daa-rlc-slider"><label><span>التردد f</span><b id="daa-lbl-f" dir="ltr">50 Hz</b></label><input id="daa-rng-f" type="range" min="20" max="120" value="50" oninput="DAA_setRLC(\'f\',this.value)"></div>'
        + '</div>';
      floatCard.appendChild(lab);
    });
  }

  /* ==========================================================================
     3) شريط إحصائيات IB-Simulation + محدد المسار الهندسي + بطاقات المنهجية
     ========================================================================== */
  function injectIBStatsAndTrackFinder() {
    safe(function () {
      var home = document.getElementById('view-home');
      if (!home) return;
      var heroSec = home.querySelector('section.hero-bg');
      if (heroSec && !document.getElementById('daa-ib-stats')) {
        var statsBar = document.createElement('section');
        statsBar.id = 'daa-ib-stats';
        statsBar.className = 'daa-ib-stats';
        statsBar.setAttribute('aria-label', 'إحصائيات الأكاديمية الهندسية');
        statsBar.innerHTML =
          '<div class="daa-ib-stats-inner">'
          + '<div class="daa-ib-stat-cell"><div class="daa-ib-stat-num">154+</div><div class="daa-ib-stat-lbl">محاضرة هندسية بجودة 4K</div><div class="daa-ib-stat-sub">في جميع البرامج التخصصية</div></div>'
          + '<div class="daa-ib-stat-cell"><div class="daa-ib-stat-num">18</div><div class="daa-ib-stat-lbl">مشروعاً صناعياً حقيقياً</div><div class="daa-ib-stat-sub">ملفات MATLAB • Simulink • IEC</div></div>'
          + '<div class="daa-ib-stat-cell"><div class="daa-ib-stat-num">100%</div><div class="daa-ib-stat-lbl">تصحيح يدوي واختبارات فورية</div><div class="daa-ib-stat-sub">متابعة مباشرة من د. عبدالله</div></div>'
          + '<div class="daa-ib-stat-cell"><div class="daa-ib-stat-num">∞</div><div class="daa-ib-stat-lbl">وصول مدى الحياة للمحتوى</div><div class="daa-ib-stat-sub">شهادات موثقة برمز QR دائم</div></div>'
          + '</div>';
        heroSec.insertAdjacentElement('afterend', statsBar);
      }

      /* ترقية بطاقات المميزات في الرئيسية إلى معيار IB-Simulation الصناعي */
      var featGrid = document.getElementById('features-grid');
      if (featGrid && !featGrid.getAttribute('data-ib-upgraded')) {
        featGrid.setAttribute('data-ib-upgraded', '1');
        featGrid.innerHTML = IB_ADVANTAGES.map(function (item) {
          return '<article class="daa-ib-feature-card cursor-pointer" onclick="go(\'courses\')">'
            + '<div class="flex items-center justify-between"><span class="daa-ib-feature-kicker">' + esc(item.badge) + '</span><span class="text-3xl">' + item.icon + '</span></div>'
            + '<h3 class="font-black text-lg text-navy-900 mt-1">' + esc(item.title) + '</h3>'
            + '<p class="text-sm text-slate-600 font-semibold leading-7 mt-2">' + esc(item.desc) + '</p>'
            + '<div class="mt-4 text-xs font-black text-electric-600 flex items-center gap-1"><span>استكشف المسارات المرتبطة</span><span>←</span></div>'
            + '</article>';
        }).join('');
      }

      /* محدد المسار الهندسي الذكي في الصفحة الرئيسية */
      if (!document.getElementById('daa-track-finder')) {
        var anchor = document.getElementById('daa-ib-stats') || heroSec;
        if (anchor) {
          var finder = document.createElement('section');
          finder.id = 'daa-track-finder';
          finder.className = 'daa-track-finder';
          finder.innerHTML =
            '<div class="daa-track-box">'
            + '<div class="flex flex-wrap items-center justify-between gap-3">'
            + '<div><span class="text-xs font-black text-electric-600 bg-electric-500/10 px-3 py-1 rounded-full">⬡ اختر مسارك الهندسي المناسب</span>'
            + '<h2 class="text-2xl font-black text-navy-900 mt-2">خريطة التعلم المهنية — من الأساسيات إلى مشاريع الصناعة</h2></div>'
            + '<button type="button" onclick="go(\'courses\')" class="btn-gold text-navy-900 font-black text-xs px-5 py-2.5 rounded-full">عرض جميع الدورات (6) ←</button>'
            + '</div>'
            + '<div class="daa-track-grid" id="daa-track-buttons">'
            + CAREER_PATHS.map(function (p, idx) {
              return '<button type="button" class="daa-track-btn' + (idx === 0 ? ' active' : '') + '" data-track="' + p.id + '" onclick="DAA_selectCareerTrack(\'' + p.id + '\', this)">'
                + '<div class="daa-tr-ico">' + p.icon + '</div>'
                + '<b>' + esc(p.title) + '</b>'
                + '<span>' + esc(p.sub) + '</span>'
                + '</button>';
            }).join('')
            + '</div>'
            + '<div id="daa-track-preview" class="grid md:grid-cols-3 gap-4 mt-5"></div>'
            + '</div>';
          anchor.insertAdjacentElement('afterend', finder);
          renderTrackPreview('all');
        }
      }
    });
  }

  function getAllCoursesList() {
    return safe(function () {
      return typeof window.allCoursesAdmin === 'function' ? window.allCoursesAdmin() : (window.COURSES || []);
    }, []);
  }

  function renderTrackPreview(trackId) {
    safe(function () {
      var box = document.getElementById('daa-track-preview');
      if (!box) return;
      var pathObj = CAREER_PATHS.filter(function (t) { return t.id === trackId; })[0] || CAREER_PATHS[0];
      var all = getAllCoursesList().filter(function (c) {
        return !c.archived && c.status !== 'draft' && pathObj.courses.indexOf(c.id) > -1;
      }).slice(0, 3);
      var fmtFn = typeof window.fmt === 'function' ? window.fmt : function (v) { return v + ' ج.م'; };
      box.innerHTML = all.map(function (c, stepIdx) {
        var meta = COURSE_ENG_META[c.id] || { level: 'تخصصي', projects: 'مشروع تطبيقي', tools: ['Engineering'], code: 'IEC Std' };
        return '<div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between card-hover">'
          + '<div>'
          + '<div class="flex items-center justify-between text-xs font-black text-slate-400 mb-2">'
          + '<span class="bg-navy-900 text-gold-400 px-2.5 py-0.5 rounded-full">الخطوة ' + (stepIdx + 1) + '</span>'
          + '<span dir="ltr" class="text-electric-600">' + esc(meta.code) + '</span>'
          + '</div>'
          + '<div class="flex items-center gap-2.5">'
          + '<span class="text-2xl">' + (c.icon || '⚡') + '</span>'
          + '<h4 class="font-black text-sm text-navy-900 leading-6">' + esc(c.title) + '</h4>'
          + '</div>'
          + '<div class="daa-eng-tags">'
          + '<span class="daa-eng-tag proj">🛠 ' + esc(meta.projects) + '</span>'
          + meta.tools.slice(0, 2).map(function (t) { return '<span class="daa-eng-tag">' + esc(t) + '</span>'; }).join('')
          + '</div>'
          + '</div>'
          + '<div class="flex items-center justify-between mt-4 pt-3 border-t border-slate-200">'
          + '<strong class="text-navy-900 font-black text-sm">' + esc(fmtFn(c.price)) + '</strong>'
          + '<button type="button" onclick="openCourse(\'' + esc(c.id) + '\')" class="text-xs font-black bg-navy-900 text-white px-4 py-2 rounded-xl hover:bg-electric-600 transition">تفاصيل المنهج ←</button>'
          + '</div>'
          + '</div>';
      }).join('');
    });
  }

  window.DAA_selectCareerTrack = function (trackId, btn) {
    safe(function () {
      var holder = document.getElementById('daa-track-buttons');
      if (holder) {
        Array.prototype.forEach.call(holder.querySelectorAll('.daa-track-btn'), function (b) {
          b.classList.toggle('active', b === btn);
        });
      }
      renderTrackPreview(trackId);
    });
  };

  /* ==========================================================================
     4) قسم التسجيل السريع والاستشارة عبر WhatsApp (نموذج IB-Simulation)
     ========================================================================== */
  function injectQuickRegistrationSection() {
    safe(function () {
      var home = document.getElementById('view-home');
      if (!home || document.getElementById('daa-quick-reg')) return;
      var courses = getAllCoursesList().filter(function (c) { return !c.archived && c.status !== 'draft'; });
      var sec = document.createElement('section');
      sec.id = 'daa-quick-reg';
      sec.className = 'daa-quick-reg';
      sec.innerHTML =
        '<div class="daa-quick-reg-card">'
        + '<div>'
        + '<span class="inline-flex items-center gap-2 bg-gold-400/20 text-gold-400 text-xs font-black px-3.5 py-1.5 rounded-full">⚡ جاهز للتسجيل؟ ابدأ من هنا</span>'
        + '<h2 class="text-2xl md:text-3xl font-black mt-3 leading-snug">سجّل في مسارك الهندسي فوراً أو اطلب استشارة أكاديمية مباشرة</h2>'
        + '<p class="text-sm text-slate-300 font-semibold leading-7 mt-2">اختر الدورة وطريقة الدفع المناسبة لك للانتقال الفوري إلى التفعيل، أو أرسل بياناتك مباشرة لفريق د. عبدالله عبر WhatsApp لمساعدتك في اختيار المسار الأنسب لتخصصك.</p>'
        + '<div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-5 text-xs font-black text-slate-200">'
        + '<div class="bg-white/5 border border-white/10 rounded-xl p-3">✓ تفعيل فوري للحساب</div>'
        + '<div class="bg-white/5 border border-white/10 rounded-xl p-3">✓ ضمان استرداد 14 يوماً</div>'
        + '<div class="bg-white/5 border border-white/10 rounded-xl p-3">✓ دعم فني وأكاديمي</div>'
        + '</div>'
        + '</div>'
        + '<div class="daa-quick-reg-form">'
        + '<div class="font-black text-sm text-gold-400 mb-2">📋 نموذج التسجيل السريع في الأكاديمية</div>'
        + '<label class="block text-xs font-bold text-slate-300">الاسم الكامل للمهندس / الطالب<input id="daa-qr-name" type="text" placeholder="مثال: م. أحمد محمد الشريف"></label>'
        + '<label class="block text-xs font-bold text-slate-300 mt-2.5">اختر البرنامج التدريبي<select id="daa-qr-course">'
        + courses.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.title) + ' (' + c.price + ' ج.م)</option>'; }).join('')
        + '</select></label>'
        + '<label class="block text-xs font-bold text-slate-300 mt-2.5">طريقة الدفع المفضلة<select id="daa-qr-pay">'
        + '<option value="card">بطاقة بنكية (VISA / Mastercard / Meeza)</option>'
        + '<option value="instapay">InstaPay — تحويل بنكي لحظي</option>'
        + '<option value="vodafone">فودافون كاش / محفظة إلكترونية</option>'
        + '<option value="fawry">فوري Fawry</option>'
        + '<option value="paypal">PayPal — دفع دولي</option>'
        + '</select></label>'
        + '<div class="grid sm:grid-cols-2 gap-2 mt-4">'
        + '<button type="button" onclick="DAA_submitQuickEnroll(\'checkout\')" class="btn-gold text-navy-900 font-black py-3 px-4 rounded-xl text-xs">تفعيل الكورس الآن ←</button>'
        + '<button type="button" onclick="DAA_submitQuickEnroll(\'whatsapp\')" class="bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5"><i class="fa-brands fa-whatsapp text-base"></i> إرسال عبر WhatsApp</button>'
        + '</div>'
        + '</div>'
        + '</div>';
      home.appendChild(sec);
    });
  }

  window.DAA_submitQuickEnroll = function (mode) {
    safe(function () {
      var cid = (document.getElementById('daa-qr-course') || {}).value || 'circuits';
      var pay = (document.getElementById('daa-qr-pay') || {}).value || 'card';
      var nm = ((document.getElementById('daa-qr-name') || {}).value || '').trim();
      var course = getAllCoursesList().filter(function (c) { return c.id === cid; })[0];
      if (mode === 'whatsapp') {
        var text = 'مرحباً فريق أكاديمية د. عبدالله، أرغب في التسجيل في دورة: «'
          + (course ? course.title : cid) + '»'
          + (nm ? ' — الاسم: ' + nm : '')
          + ' — طريقة الدفع المفضلة: ' + pay;
        if (typeof window.toast === 'function') {
          window.toast('💬 تم تجهيز طلب التسجيل عبر WhatsApp لدورة: ' + (course ? course.title : cid));
        }
        window.open('https://wa.me/201002345678?text=' + encodeURIComponent(text), '_blank', 'noopener');
        return;
      }
      if (window.state) {
        if (pay === 'card' || pay === 'paypal') window.state.payMethod = pay;
        else { window.state.payMethod = 'local'; window.state.localChoice = pay; }
      }
      if (typeof window.quickEnroll === 'function') window.quickEnroll(cid);
    });
  };

  /* ==========================================================================
     5) إثراء بطاقات الدورات بوسوم البرامج والأكواد الهندسية (بدون كسر الأزرار)
     ========================================================================== */
  function enrichCourseCards() {
    safe(function () {
      var grid = document.getElementById('courses-grid');
      if (!grid) return;
      Array.prototype.forEach.call(grid.children, function (card) {
        var cid = card.getAttribute('data-course-id');
        if (!cid || card.querySelector('.daa-eng-tags')) return;
        var meta = COURSE_ENG_META[cid];
        if (!meta) return;
        var h3 = card.querySelector('h3');
        if (!h3) return;
        var tags = document.createElement('div');
        tags.className = 'daa-eng-tags';
        tags.innerHTML =
          '<span class="daa-eng-tag code">' + esc(meta.code) + '</span>'
          + '<span class="daa-eng-tag proj">🛠 ' + esc(meta.projects) + '</span>'
          + meta.tools.slice(0, 2).map(function (t) { return '<span class="daa-eng-tag">' + esc(t) + '</span>'; }).join('');
        var descP = h3.nextElementSibling;
        if (descP) descP.insertAdjacentElement('afterend', tags);
        else h3.insertAdjacentElement('afterend', tags);
      });
    });
  }

  /* ==========================================================================
     6) شريط التحويل السفلي اللاصق في صفحة تفاصيل الدورة (Sticky Conversion Bar)
     ========================================================================== */
  function ensureStickyDetailBar() {
    safe(function () {
      var bar = document.getElementById('daa-sticky-cta');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'daa-sticky-cta';
        bar.setAttribute('aria-label', 'شريط التسجيل السريع في الدورة');
        document.body.appendChild(bar);
      }
      var isDetail = window.CURRENT_VIEW === 'detail' || (location.hash || '').replace('#', '') === 'detail';
      if (!isDetail) {
        bar.classList.remove('daa-visible');
        return;
      }
      var cid = (window.state && window.state.lastCourse) || 'circuits';
      var c = getAllCoursesList().filter(function (x) { return x.id === cid; })[0];
      if (!c) return;
      var enrolled = safe(function () { return window.DAA_enrolled ? window.DAA_enrolled(cid) : false; }, false);
      var pct = safe(function () { return window.DAA23 && window.DAA23.pctOf ? window.DAA23.pctOf(cid) : 0; }, 0);
      var fmtFn = typeof window.fmt === 'function' ? window.fmt : function (v) { return v + ' ج.م'; };
      var meta = COURSE_ENG_META[cid] || { code: 'IEC Standard', projects: 'مشاريع تطبيقية' };
      var sig = [cid, enrolled ? 1 : 0, pct, c.price, (window.state && window.state.currency) || 'EGP'].join('|');
      if (bar.getAttribute('data-sig') !== sig) {
        bar.setAttribute('data-sig', sig);
        bar.innerHTML =
          '<div class="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">'
          + '<div class="flex items-center gap-3 min-w-0">'
          + '<span class="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-xl shrink-0">' + (c.icon || '⚡') + '</span>'
          + '<div class="min-w-0">'
          + '<div class="font-black text-sm truncate">' + esc(c.title) + '</div>'
          + '<div class="text-[11px] font-bold text-slate-300 flex items-center gap-2 flex-wrap">'
          + '<span class="text-gold-400">★ ' + esc(c.rating || '4.9') + '</span><span>•</span>'
          + '<span dir="ltr" class="text-electric-400">' + esc(meta.code) + '</span><span>•</span>'
          + '<span>' + esc(meta.projects) + '</span>'
          + '</div></div></div>'
          + '<div class="flex items-center gap-3 shrink-0">'
          + (enrolled
            ? '<span class="text-xs font-black text-emerald-400">تقدمك: ' + pct + '%</span>'
              + '<button type="button" onclick="window.scrollTo({top:220,behavior:\'smooth\'})" class="bg-emerald-600 text-white font-black text-xs px-5 py-2.5 rounded-full">▶ متابعة المحاضرات</button>'
            : '<div class="text-left"><span class="text-lg font-black text-gold-400">' + esc(fmtFn(c.price)) + '</span> <s class="text-xs text-slate-400">' + esc(fmtFn(c.old || c.price)) + '</s></div>'
              + '<button type="button" onclick="quickEnroll(\'' + esc(cid) + '\')" class="btn-gold text-navy-900 font-black text-xs px-6 py-2.5 rounded-full">اشترك الآن وافتح الدورة</button>')
          + '</div></div>';
      }
      var show = (window.scrollY || 0) > 360;
      bar.classList.toggle('daa-visible', show);
    });
  }

  /* ==========================================================================
     7) دفتر ملاحظات الطالب الزمنية داخل صفحة الدورة (Timestamped Lesson Notes)
     ========================================================================== */
  var NOTES_KEY = 'daa_lesson_notes_v1';

  function readNotes() {
    return safe(function () { return JSON.parse(localStorage.getItem(NOTES_KEY) || '{}') || {}; }, {});
  }

  function writeNotes(obj) {
    safe(function () { localStorage.setItem(NOTES_KEY, JSON.stringify(obj)); });
  }

  function currentNoteScope() {
    var em = safe(function () { return (window.state && window.state.user && window.state.user.email || 'guest').toLowerCase(); }, 'guest');
    var cid = safe(function () { return (window.state && window.state.lastCourse) || 'circuits'; }, 'circuits');
    return em + '::' + cid;
  }

  function formatSec(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  window.DAA_addTimestampNote = function () {
    safe(function () {
      var inp = document.getElementById('daa-note-input');
      if (!inp || !inp.value.trim()) {
        if (typeof window.toast === 'function') window.toast('اكتب ملاحظتك الهندسية أولاً قبل الحفظ.');
        return;
      }
      var vid = document.querySelector('#player-open video');
      var sec = vid && vid.currentTime ? Math.floor(vid.currentTime) : 0;
      var lessonTitle = (document.getElementById('player-lesson-title') || {}).textContent || 'الدرس الحالي';
      var store = readNotes();
      var scope = currentNoteScope();
      store[scope] = store[scope] || [];
      store[scope].unshift({
        id: 'n' + Date.now(),
        sec: sec,
        lesson: lessonTitle.replace('الدرس الحالي:', '').trim(),
        text: inp.value.trim().slice(0, 300),
        at: Date.now()
      });
      writeNotes(store);
      inp.value = '';
      renderLessonNotesWidget();
      if (typeof window.toast === 'function') window.toast('📌 تم حفظ الملاحظة عند الزمن ' + formatSec(sec));
    });
  };

  window.DAA_jumpToNoteTime = function (sec) {
    safe(function () {
      var vid = document.querySelector('#player-open video');
      if (vid) {
        vid.currentTime = Number(sec) || 0;
        vid.play()['catch'](function () {});
      }
      window.scrollTo({ top: 180, behavior: 'smooth' });
    });
  };

  window.DAA_deleteNote = function (id) {
    safe(function () {
      var store = readNotes();
      var scope = currentNoteScope();
      store[scope] = (store[scope] || []).filter(function (n) { return n.id !== id; });
      writeNotes(store);
      renderLessonNotesWidget();
    });
  };

  function renderLessonNotesWidget() {
    safe(function () {
      var playerNav = document.getElementById('player-nav');
      if (!playerNav || !playerNav.parentNode) return;
      var box = document.getElementById('daa-notes-widget');
      if (!box) {
        box = document.createElement('div');
        box.id = 'daa-notes-widget';
        box.className = 'daa-notes-widget';
        playerNav.parentNode.insertAdjacentElement('afterend', box);
      }
      var list = readNotes()[currentNoteScope()] || [];
      box.innerHTML =
        '<div class="flex items-center justify-between flex-wrap gap-2 mb-2">'
        + '<div class="font-black text-sm text-navy-900">📌 دفتر ملاحظاتي الهندسية الزمنية (Timestamped Notes)</div>'
        + '<span class="text-[11px] font-bold text-slate-400">' + list.length + ' ملاحظة محفوظة لهذه الدورة</span>'
        + '</div>'
        + '<div class="flex gap-2">'
        + '<input id="daa-note-input" type="text" placeholder="دوّن قانوناً أو ملاحظة مهمة عند هذه اللحظة من الفيديو…" class="flex-1 border-2 border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold">'
        + '<button type="button" onclick="DAA_addTimestampNote()" class="bg-navy-900 text-gold-400 font-black text-xs px-4 py-2 rounded-xl shrink-0">+ حفظ مع الزمن</button>'
        + '</div>'
        + (list.length
          ? '<div class="mt-2">' + list.slice(0, 6).map(function (n) {
              return '<div class="daa-note-chip">'
                + '<button type="button" onclick="DAA_jumpToNoteTime(' + Number(n.sec || 0) + ')" class="daa-note-time" title="انتقل لهذه الثانية">▶ ' + formatSec(n.sec) + '</button>'
                + '<div class="flex-1 text-xs font-bold text-slate-700"><span class="text-slate-400 font-black">[' + esc(n.lesson) + ']</span> ' + esc(n.text) + '</div>'
                + '<button type="button" onclick="DAA_deleteNote(\'' + esc(n.id) + '\')" class="text-xs font-black text-rose-500 px-2">×</button>'
                + '</div>';
            }).join('') + '</div>'
          : '');
    });
  }

  /* ==========================================================================
     8) زر الوضع الليلي الهندسي في الهيدر (OLED Engineering Dark Mode)
     ========================================================================== */
  function installDarkModeToggle() {
    safe(function () {
      var saved = localStorage.getItem('daa_dark_mode_v1') === '1';
      document.documentElement.classList.toggle('daa-dark', saved);
      var curSelect = document.getElementById('currency-top');
      if (!curSelect || !curSelect.parentNode || document.getElementById('daa-dark-btn')) return;
      var btn = document.createElement('button');
      btn.id = 'daa-dark-btn';
      btn.type = 'button';
      btn.className = 'daa-theme-toggle';
      btn.title = 'تبديل الوضع الليلي الهندسي / النهاري';
      btn.setAttribute('aria-label', 'تبديل المظهر الليلي والنهاري');
      btn.innerHTML = saved ? '☀️' : '🌙';
      btn.onclick = function () {
        var next = !document.documentElement.classList.contains('daa-dark');
        document.documentElement.classList.toggle('daa-dark', next);
        safe(function () { localStorage.setItem('daa_dark_mode_v1', next ? '1' : '0'); });
        btn.innerHTML = next ? '☀️' : '🌙';
        if (typeof window.toast === 'function') {
          window.toast(next ? '🌙 تم تفعيل الوضع الليلي الهندسي المريح للعين' : '☀️ تم تفعيل الوضع النهاري الأكاديمي');
        }
      };
      curSelect.parentNode.insertBefore(btn, curSelect);
    });
  }

  /* ==========================================================================
     9) التهيئة الموحدة وربط الخطافات (Boot & Lifecycle Hooks)
     ========================================================================== */
  function runAllEnhancements() {
    injectFlagshipCSS();
    installDarkModeToggle();
    upgradeHeroRLCCard();
    injectIBStatsAndTrackFinder();
    injectQuickRegistrationSection();
    enrichCourseCards();
    renderLessonNotesWidget();
    ensureStickyDetailBar();
  }

  safe(function () {
    var origRenderCourses = window.renderCourses;
    if (typeof origRenderCourses === 'function' && !origRenderCourses.__daaFlagship) {
      var wrappedRC = function () {
        var r = origRenderCourses.apply(this, arguments);
        enrichCourseCards();
        return r;
      };
      wrappedRC.__daaFlagship = true;
      window.renderCourses = wrappedRC;
    }

    var origRenderDetail = window.renderDetail;
    if (typeof origRenderDetail === 'function' && !origRenderDetail.__daaFlagship) {
      var wrappedRD = function () {
        var r = origRenderDetail.apply(this, arguments);
        setTimeout(function () {
          renderLessonNotesWidget();
          ensureStickyDetailBar();
        }, 80);
        return r;
      };
      wrappedRD.__daaFlagship = true;
      window.renderDetail = wrappedRD;
    }

    window.addEventListener('scroll', ensureStickyDetailBar, { passive: true });
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(runAllEnhancements, 160); });
  } else {
    setTimeout(runAllEnhancements, 160);
  }
  setInterval(function () {
    safe(enrichCourseCards);
    safe(ensureStickyDetailBar);
  }, 1800);

  window.DAA_FLAGSHIP = {
    version: '24.0',
    refresh: runAllEnhancements,
    computeRLC: computeRLC
  };
})();
