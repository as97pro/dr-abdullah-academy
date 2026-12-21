/* ============================================================
   daa-paymethods.js — وسائل الدفع + تحكم الأدمن بظهورها
   ⚡ طبقة مستقلة آمنة: كل قسم داخل safe() — أي فشل لا يُسقط الموقع
   🗄️ كل البيانات عبر window.DAA_DB (جدول pay_methods) — لا localStorage مباشرة
   🎯 نمط Best Practice (Teachable/Baymard): data-driven methods + Feature Toggle
   ============================================================ */
(function () {
'use strict';
function safe(fn) { try { fn(); } catch (e) { console.warn('[daa-pm]', e && e.message); } }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
    return { '\u0026': '\u0026amp;', '\u003c': '\u0026lt;', '\u003e': '\u0026gt;', '\u0022': '\u0026quot;', "'": '\u0026#39;' }[m];
  });
}
function toast2(m) { try { toast(m); } catch (e) { } }

/* ---------- 1) سجل الوسائل (مصدر واحد للحقيقة) ---------- */
var DEFS = [
  { id: 'card',     group: 'card',   icon: 'fa-credit-card',      color: 'bg-navy-900',    label: 'بطاقة بنكية',    sub: 'VISA \u2022 Mastercard \u2022 Meeza — 3D Secure' },
  { id: 'paypal',   group: 'paypal', icon: 'fa-paypal',           color: 'bg-[#0079C1]',   label: 'PayPal',         sub: 'دفع دولي — تحويل آمن' },
  { id: 'fawry',    group: 'local',  icon: 'fa-store',            color: 'bg-red-500',     label: 'فوري Fawry',     sub: '200 ألف منفذ — كود دفع' },
  { id: 'vodafone', group: 'local',  icon: 'fa-mobile-screen',    color: 'bg-green-600',   label: 'فودافون كاش',    sub: 'محفظة موبايل — تحويل فوري' },
  { id: 'instapay', group: 'local',  icon: 'fa-building-columns', color: 'bg-violet-600', label: 'InstaPay',       sub: 'تحويل بنكي فوري عبر عنوان الدفع' },
  { id: 'ewallet',  group: 'local',  icon: 'fa-wallet',          color: 'bg-orange-500',  label: 'محفظة إلكترونية', sub: 'أورنج كاش \u2022 اتصالات كاش \u2022 وي كاش' }
];
var GW = { card: 'paymob_card', paypal: 'paypal_order', fawry: 'fawry_charge', vodafone: 'vodafone_ussd', instapay: 'instapay_transfer', ewallet: 'ewallet_charge' };

function rows() { var a = []; safe(function () { a = window.DAA_DB.read('pay_methods', []) || []; }); return a.filter(function (r) { return r && r.id; }); }
function activeMap() {
  var m = {}; DEFS.forEach(function (d) { m[d.id] = true; });            /* الافتراضي: كل الوسائل ظاهرة */
  rows().forEach(function (r) { if (r.id in m) m[r.id] = !!r.active; });
  return m;
}
function countActive(m) { var n = 0; DEFS.forEach(function (d) { if (m[d.id]) n++; }); return n; }
function saveOne(id, active) {
  var a = rows(), found = false;
  a = a.map(function (r) { if (r.id === id) { found = true; r.active = active; r.at = Date.now(); } return r; });
  if (!found) a.push({ id: id, active: active, at: Date.now() });
  safe(function () { window.DAA_DB.saveAll('pay_methods', a); });
}
window.DAA_PM = { defs: DEFS, gw: GW, active: activeMap, set: saveOne, visible: function (id) { return !!activeMap()[id]; } };
safe(function () { if (window.DAA_PAY_METHODS) Object.keys(GW).forEach(function (k) { window.DAA_PAY_METHODS[k] = GW[k]; }); });

/* ---------- 2) واجهة الطالب: تطبيق الظهور في صفحة الدفع ---------- */
function styleFor(id) {
  var map = { fawry: ['border-red-500', 'bg-red-50'], vodafone: ['border-green-600', 'bg-green-50'], instapay: ['border-violet-600', 'bg-violet-50'], ewallet: ['border-orange-500', 'bg-orange-50'] };
  return map[id] || ['border-slate-200', ''];
}
function localOptBtn(d, selected) {
  var st = styleFor(d.id);
  var cls = 'local-opt border-2 rounded-2xl p-4 font-black text-center transition ' + (selected ? st[0] + ' ' + st[1] : 'border-slate-200');
  return '<button type="button" onclick="pickLocal(this)" data-l="' + d.id + '" class="' + cls + '">'
    + '<i class="fa-solid ' + d.icon + ' ml-1"></i> ' + esc(d.label)
    + '<div class="text-xs font-bold text-slate-500 mt-1">' + esc(d.sub) + '</div></button>';
}
function selectFirstVisible() {
  safe(function () {
    var tabs = document.querySelectorAll('#pay-tabs .pay-tab');
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].style.display !== 'none') {
        var m = (i === 0) ? 'card' : (i === 1) ? 'paypal' : 'local';
        if (typeof window.setPayMethod === 'function') window.setPayMethod(m, tabs[i]);
        break;
      }
    }
  });
}
function applyCheckout() {
  var v = document.getElementById('view-checkout'); if (!v) return;
  if (!v.classList.contains('active')) return;
  var on = activeMap();
  var tabs = document.querySelectorAll('#pay-tabs .pay-tab');
  if (tabs.length < 3) return;
  var anyLocal = DEFS.some(function (d) { return d.group === 'local' && on[d.id]; });
  tabs[0].style.display = on.card ? '' : 'none';
  tabs[1].style.display = on.paypal ? '' : 'none';
  tabs[2].style.display = anyLocal ? '' : 'none';
  /* إعادة بناء خيارات الدفع المحلي من الوسائل الظاهرة فقط — بلا تشويش إن لم يتغير شيء */
  var grid = v.querySelector('#pay-local .grid');
  if (grid) {
    var vis = DEFS.filter(function (d) { return d.group === 'local' && on[d.id]; });
    var sel = (window.state && state.localChoice) || 'fawry';
    if (vis.length && !vis.some(function (d) { return d.id === sel; })) { sel = vis[0].id; if (window.state) state.localChoice = sel; }
    var sig = vis.map(function (d) { return d.id; }).join(',') + '|' + sel;
    if (grid.getAttribute('data-pm-sig') !== sig) {
      grid.setAttribute('data-pm-sig', sig);
      grid.innerHTML = vis.map(function (d) { return localOptBtn(d, d.id === sel); }).join('');
      grid.className = 'grid gap-3 ' + (vis.length >= 4 ? 'grid-cols-2 md:grid-cols-4' : vis.length === 3 ? 'grid-cols-3' : 'grid-cols-2');
    }
  }
  /* صحة الاختيار: لو الوسيلة المختارة مخفية → أول وسيلة ظاهرة */
  if (window.state) {
    var bad = (state.payMethod === 'card' && !on.card) || (state.payMethod === 'paypal' && !on.paypal) || (state.payMethod === 'local' && !anyLocal);
    if (bad) selectFirstVisible();
  }
}
safe(function () {
  setInterval(applyCheckout, 1200);
  window.addEventListener('hashchange', function () { setTimeout(applyCheckout, 60); });
});

/* ---------- 3) لوحة الأدمن: شاشة «وسائل الدفع» ---------- */
(function injectCss() {
  if (document.getElementById('daa-pm-css')) return;
  var s = document.createElement('style'); s.id = 'daa-pm-css';
  s.textContent = ''
    + '.daa-pm-sw{position:relative;display:inline-block;width:52px;height:28px;flex-shrink:0;vertical-align:middle}'
    + '.daa-pm-sw input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:pointer;z-index:1}'
    + '.daa-pm-sw .kn{position:absolute;inset:0;background:#cbd5e1;border-radius:99px;transition:background .25s;pointer-events:none}'
    + '.daa-pm-sw .kn::after{content:"";position:absolute;top:3px;right:3px;width:22px;height:22px;background:#fff;border-radius:50%;transition:transform .25s;box-shadow:0 1px 3px rgba(0,0,0,.25)}'
    + '.daa-pm-sw input:checked + .kn{background:#16a34a}'
    + '.daa-pm-sw input:checked + .kn::after{transform:translateX(-24px)}'
    + '@media(prefers-reduced-motion:reduce){.daa-pm-sw .kn,.daa-pm-sw .kn::after{transition:none}}'
    + '.daa-pm-row.daa-pm-flash{animation:daaPmFlash 1.2s ease-out}'
    + '@keyframes daaPmFlash{0%{background:#dcfce7}100%{background:transparent}}';
  document.head.appendChild(s);
})();
function pmRow(d, on) {
  var badge = on
    ? '<span class="text-[10px] font-black bg-green-100 text-green-700 px-2 py-1 rounded-full">ظاهرة للطلاب</span>'
    : '<span class="text-[10px] font-black bg-slate-200 text-slate-500 px-2 py-1 rounded-full">مخفية \u2014 محفوظة</span>';
  return '<div class="daa-pm-row bg-white rounded-2xl border p-4 flex items-center gap-4" id="pm-row-' + d.id + '">'
    + '<div class="w-12 h-12 rounded-2xl text-white flex items-center justify-center text-lg ' + d.color + '"><i class="fa-solid ' + d.icon + '"></i></div>'
    + '<div class="flex-1"><div class="font-black flex items-center gap-2 flex-wrap">' + esc(d.label) + ' ' + badge + '</div>'
    + '<div class="text-xs font-bold text-slate-500 mt-0.5">' + esc(d.sub) + '</div>'
    + '<div class="text-[11px] text-slate-400 font-bold mt-0.5">' + (on ? 'تظهر في صفحة الدفع \u2014 الطلاب يستطيعون استخدامها فوراً.' : 'لن تظهر في صفحة الدفع \u2014 إعداداتها محفوظة ولن تُحذف أبداً.') + '</div></div>'
    + '<label class="daa-pm-sw" title="' + (on ? 'إخفاء عن الطلاب' : 'إظهار للطلاب') + '">'
    + '<input type="checkbox" ' + (on ? 'checked' : '') + ' onchange="daaPmToggle(\'' + d.id + '\', this)">'
    + '<span class="kn"></span></label></div>';
}
function renderPayments(box) {
  var on = activeMap();
  box.innerHTML = '<div class="max-w-3xl space-y-4">'
    + '<div><h1 class="text-2xl font-black">\uD83D\uDCB3 وسائل الدفع</h1>'
    + '<p class="text-xs font-bold text-slate-500">تحكم كامل بما يظهر للطلاب في صفحة الدفع \u2014 التبديل فوري ولا يُحذف شيء أبداً</p></div>'
    + '<div class="bg-white rounded-3xl border p-5 space-y-3">'
    + '<div class="flex items-center justify-between"><h3 class="font-black">الوسائل المتاحة</h3>'
    + '<span class="text-[11px] font-black text-slate-400">المفعّلة: ' + countActive(on) + ' / ' + DEFS.length + '</span></div>'
    + DEFS.map(function (d) { return pmRow(d, on[d.id]); }).join('')
    + '</div>'
    + '<div class="bg-amber-50 border border-amber-200 rounded-3xl p-4 text-xs font-bold text-amber-800 leading-relaxed">'
    + '\uD83D\uDD12 <b>قاعدة حماية:</b> يجب أن تبقى وسيلة واحدة ظاهرة على الأقل \u2014 لن يُسمح بإخفاء آخر وسيلة (لا تُغلق طريق الدفع كلياً أمام الطلاب). '
    + 'الوسيلة المخفية تُحفظ بإعداداتها ويمكن إظهارها بضغطة. عند ربط الباكند الحقيقي لاحقاً كل وسيلة مرتبطة بمفتاح تعيين جاهز في DAA_PAY_METHODS.</div>'
    + '</div>';
}
window.daaPmToggle = function (id, input) {
  safe(function () {
    if (!window.state || !state.isAdmin) { toast2('هذه اللوحة للدكتور فقط'); if (input) input.checked = !input.checked; return; }
    var want = input.checked;
    var m = activeMap();
    if (!want && countActive(m) <= 1) {           /* قاعدة: لا إخفاء آخر وسيلة */
      input.checked = true;
      toast2('\u26A0\uFE0F لا يمكن إخفاء آخر وسيلة دفع \u2014 يجب بقاء طريقة واحدة على الأقل');
      return;
    }
    saveOne(id, want);
    toast2(want ? '\u2705 أصبحت الوسيلة ظاهرة للطلاب فوراً' : '\u26D3 أُخفيت الوسيلة عن الطلاب \u2014 محفوظة ولن تُحذف');
    var row = document.getElementById('pm-row-' + id);
    if (row) { row.classList.remove('daa-pm-flash'); void row.offsetWidth; row.classList.add('daa-pm-flash'); }
    setTimeout(function () {
      safe(function () { var b = document.getElementById('adm-content'); if (b && window.ADM && ADM.screen === 'payments') renderPayments(b); });
    }, 700);
    applyCheckout();
  });
};
/* حقن زر التنقل + اعتراض شاشة payments (بلا تعديل ملف اللوحة) */
var origRender = window.renderAdminStudio;
window.renderAdminStudio = function () {
  var r = origRender.apply(this, arguments);
  safe(function () {
    var nav = document.querySelector('#view-admin nav');
    if (nav && !document.getElementById('adm-nav-pm')) {
      var b = document.createElement('button');
      b.id = 'adm-nav-pm';
      b.setAttribute('onclick', "admGo('payments')");
      b.className = 'px-4 py-3 rounded-xl font-black text-sm flex items-center gap-3 transition shrink-0 ' + (window.ADM && ADM.screen === 'payments' ? 'bg-gold-400 text-navy-900' : 'text-white/70 hover:bg-white/10');
      b.innerHTML = '<i class="fa-solid fa-credit-card w-5"></i><span class="flex-1 whitespace-nowrap">وسائل الدفع</span>';
      var anchor = null;
      Array.prototype.forEach.call(nav.querySelectorAll('button'), function (x) { if ((x.getAttribute('onclick') || '').indexOf("'coupons'") > -1) anchor = x; });
      nav.insertBefore(b, anchor ? anchor.nextSibling : null);
    }
    if (window.ADM && ADM.screen === 'payments') { var box = document.getElementById('adm-content'); if (box) renderPayments(box); }
  });
  return r;
};
})();


