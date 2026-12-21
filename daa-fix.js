/* ============================================================
   daa-fix.js — إصلاح Refresh: البقاء على الكورس المُشاهد
   السبب الجذري: boot23 → restoreSession يضبط state.lastCourse
   على «آخر اشتراك» فيرسم #detail كورسًا خاطئًا بعد التحديث.
   الحل: حفظ الكورس المُشاهد في sessionStorage عند كل فتح،
   وإعادة فرضه بعد كل موجات الاستعادة (500/1500/3000ms + load).
   ============================================================ */
(function () {
  'use strict';
  function safe(fn) { try { fn(); } catch (e) { } }
  var KEY = 'daa_viewing_v1';

  /* 1) حفظ الكورس المُشاهد عند فتحه/استئنافه */
  safe(function () {
    var oc = window.openCourse;
    if (typeof oc === 'function') window.openCourse = function (id) {
      try { if (id) sessionStorage.setItem(KEY, id); } catch (e) { }
      return oc(id);
    };
    var rc = window.resumeCourse;
    if (typeof rc === 'function') window.resumeCourse = function (id) {
      try { if (id) sessionStorage.setItem(KEY, id); } catch (e) { }
      return rc(id);
    };
  });

  /* 2) إعادة فرض الكورس المُشاهد عند #detail — بعد كل استعادة */
  function viewing() {
    var h = '';
    try { h = (location.hash || '').replace('#', ''); } catch (e) { }
    if (h !== 'detail') return;
    var cid = '';
    try { cid = sessionStorage.getItem(KEY) || ''; } catch (e) { }
    if (!cid) return;
    var c = (window.DAA23 && window.DAA23.findC) ? window.DAA23.findC(cid) : null;
    if (!c) return;
    if (window.state && state.lastCourse === cid) {
      /* صحيح بالفعل — فقط تأكيد الرسم */
      try { window.renderDetail(); } catch (e) { }
      return;
    }
    state.lastCourse = cid;
    state.enrolled = (window.DAA23 && window.DAA23.isEnrolled) ? window.DAA23.isEnrolled(cid) : false;
    try { window.loadProgressNow(); } catch (e) { }
    try { window.renderDetail(); } catch (e) { }
  }

  /* 3) جدول التوكيد — يغلب boot23 (300ms) وrestoreSession وكل الرقع */
  [500, 1200, 2000, 3200].forEach(function (ms) { setTimeout(viewing, ms); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(viewing, 500); });
  else setTimeout(viewing, 500);
  window.addEventListener('load', function () { setTimeout(viewing, 400); });
  safe(function () { window.addEventListener('pageshow', function () { setTimeout(viewing, 300); }); });
  safe(function () { console.log('DAA fix loaded — refresh يحترم الكورس المُشاهد'); });
})();
