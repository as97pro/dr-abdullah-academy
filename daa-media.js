/* ============================================================
   daa-media.js — طبقة الصور والـ Thumbnails (Udemy-style)
   مبنية على RESEARCH-REPORT (بطاقة 16:9 + object-fit:cover +
   معاينة objectURL + accept=image/* + أبعاد محجوزة تمنع CLS +
   loading=lazy + alt وصفي).
   - صورة لكل كورس: course.image (رفع فعلي IndexedDB أو رابط)
   - صورة مصغرة لكل درس: lesson.thumb (poster في المشغل)
   - التخزين: نفس متجر daa-media (IndexedDB) بمفاتيح img-*
     → الترحيل لاحقاً: نفس المفتاح يُرفع إلى Supabase Storage.
   ============================================================ */
(function () {
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn('[daa-media]', e && e.message); } }

  /* ===== 1) حل مرجع الصورة → URL قابل للعرض (كاش objectURL) ===== */
  var URLC = {};
  function refToUrl(ref) {
    return new Promise(function (resolve) {
      safe(function () {
        if (!ref) { resolve(''); return; }
        var t = String(ref).trim();
        if (t.indexOf('{') === 0) {
          var m = null; try { m = JSON.parse(t); } catch (e) { }
          if (m && m.kind === 'idb' && m.lessonId) {
            if (URLC[m.lessonId]) { resolve(URLC[m.lessonId]); return; }
            if (!window.DAA_MEDIA) { resolve(''); return; }
            window.DAA_MEDIA.get(m.lessonId).then(function (rec) {
              if (!rec || !rec.blob) { resolve(''); return; }
              var u = URL.createObjectURL(rec.blob);
              URLC[m.lessonId] = u; resolve(u);
            }).catch(function () { resolve(''); });
            return;
          }
          resolve(''); return;
        }
        resolve(/^https?:|^data:image/.test(t) ? t : '');
      });
    });
  }
  function refIsIdb(ref) { return ref && String(ref).indexOf('"kind":"idb"') > -1; }
  function idbRef(key, name) { return JSON.stringify({ kind: 'idb', lessonId: key, name: name || '' }); }

  /* رفع صورة فعلياً إلى IndexedDB — يعيد Promise للمرجع */
  function imgUpload(key, input) {
    return new Promise(function (resolve, reject) {
      safe(function () {
        var f = input && input.files && input.files[0];
        if (!f) { reject(new Error('لم يتم اختيار ملف.')); return; }
        if (!/^image\//.test(f.type)) { reject(new Error('الملف ليس صورة.')); return; }
        if (f.size > 4 * 1024 * 1024) { reject(new Error('حجم الصورة يتجاوز 4MB.')); return; }
        window.DAA_MEDIA.put(key, f, { name: f.name, type: f.type }).then(function () {
          resolve(idbRef(key, f.name));
        }).catch(reject);
      });
    });
  }
  window.DAA_IMG = { refToUrl: refToUrl, imgUpload: imgUpload, refIsIdb: refIsIdb, idbRef: idbRef };

  /* ===== 2) CSS (أبعاد محجوزة تمنع CLS + object-fit:cover) ===== */
  safe(function () {
    var s = document.createElement('style'); s.textContent =
      '.daa-card-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1}' +
      '.daa-card-img-wrap{position:absolute;inset:0;overflow:hidden}' +
      '.daa-thumb-prev{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;border:2px dashed #cbd5e1;display:block;background:#f1f5f9}' +
      '.daa-poster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
      '.daa-poster-wrap{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#0B1B33}' +
      '.daa-poster-play{position:absolute;z-index:2;width:72px;height:72px;border-radius:9999px;background:rgba(245,158,11,.92);color:#0B1B33;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;box-shadow:0 10px 30px rgba(0,0,0,.4)}' +
      /* مفتاح التبديل (NN/g: حالتا on/off فقط + تأثير فوري + تباين عالٍ) */
      '.daa-switch{position:relative;display:inline-block;width:44px;height:24px;flex:none}' +
      '.daa-switch input{opacity:0;width:0;height:0}' +
      '.daa-switch .daa-track{position:absolute;inset:0;background:#cbd5e1;border-radius:9999px;transition:.2s}' +
      '.daa-switch .daa-track:before{content:"";position:absolute;width:18px;height:18px;right:3px;top:3px;background:#fff;border-radius:50%;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.3)}' +
      '.daa-switch input:checked + .daa-track{background:#16a34a}' +
      '.daa-switch input:checked + .daa-track:before{transform:translateX(-20px)}' +
      '.daa-thumb-prev.daa-dim{filter:grayscale(1) brightness(.55)}' +
      '.daa-hidden-tag{position:absolute;top:8px;right:8px;background:#dc2626;color:#fff;font-size:10px;font-weight:900;padding:2px 10px;border-radius:9999px;z-index:3}';
    document.head.appendChild(s);
  });

  /* حَلّ الدوال الداخلية — v23/ux مغلفان بـ IIFE: المصدر الموثوق هو window.DAA23 */
  var __findC = function (id) {
    if (window.DAA23 && window.DAA23.findC) return window.DAA23.findC(id);
    if (typeof findC === 'function') return findC(id);
    return null;
  };
  var __syllabusOf = function (c) {
    if (window.DAA23 && window.DAA23.syllabusOf) return window.DAA23.syllabusOf(c);
    if (typeof syllabusOf === 'function') return syllabusOf(c);
    return [];
  };
  var __curCourse = function () {
    try { return __findC(state.lastCourse || 'circuits'); } catch (e) { return null; }
  };

  /* ===== 3) بطاقات الكورسات: حقن الصورة 16:9 فوق رأس البطاقة ===== */
  function injectCardThumbs() {
    safe(function () {
      var grid = document.getElementById('courses-grid'); if (!grid) return;
      Array.prototype.forEach.call(grid.children, function (card) {
        var cid = card.getAttribute('data-course-id');
        var h = card.querySelector('.h-44');
        if (!cid || !h) return;
        var c = __findC(cid);
        var shouldShow = !!(c && c.image && c.imageVisible !== false);
        var wrap = h.querySelector('.daa-card-img-wrap');
        if (!shouldShow) { if (wrap) wrap.remove(); return; } /* إزالة فورية عند الإخفاء */
        if (wrap) return; /* ظاهرة ومحقونة بالفعل */
        var img = document.createElement('img');
        img.className = 'daa-card-img'; img.loading = 'lazy'; img.alt = 'غلاف دورة: ' + (c.title || '');
        wrap = document.createElement('div');
        wrap.className = 'daa-card-img-wrap';
        wrap.appendChild(img); h.appendChild(wrap);
        refToUrl(c.image).then(function (u) {
          if (u) img.src = u; else wrap.remove();
        });
      });
    });
  }
  safe(function () {
    var orig = window.paintCards;
    if (typeof orig === 'function') {
      window.paintCards = function () { orig(); injectCardThumbs(); };
      if (window.DAA_paint) window.DAA_paint = function () { orig(); injectCardThumbs(); try { window.renderDetail(); } catch (e) { } try { updateDash(); } catch (e) { } };
    }
    if (window.DAA20) window.DAA20.paint = window.paintCards;
    if (window.DAA19) window.DAA19.paint = window.paintCards;
    if (window.DAA21) window.DAA21.fix = window.paintCards;
  });

  /* ===== 4) صفحة التفاصيل: Poster في المشغل قبل أول درس + poster للفيديو ===== */
  safe(function () {
    var origDetail = window.renderDetail;
    if (typeof origDetail !== 'function') return;
    window.renderDetail = function (c) {
      origDetail(c);
      safe(function () {
        var cc = c || __curCourse();
        var open = document.getElementById('player-open');
        if (!cc || !open) return;
        var pw = open.querySelector('.daa-poster-wrap');
        /* درس نشط؟ (حارس مزدوج: العلم + فيديو/iframe فعلي داخل المشغل)
           لا يمسح العلم أبداً هنا — كان مسحه يسمح للـ poster غير المتزامن
           بابتلاع الفيديو المستأنف بعد الـ refresh (سطر data-playing=''). */
        var playing = open.getAttribute('data-playing') === '1' || !!open.querySelector('video, iframe');
        if ((!cc.image || cc.imageVisible === false)) {
          if (pw && !playing) pw.remove();
          return;
        }
        if (playing) return;          /* درس نشط — لا poster أبداً */
        if (pw) return; /* الـ poster ظاهر بالفعل */
        refToUrl(cc.image).then(function (u) {
          if (!u) return;
          /* إعادة الفحص داخل الوعد: المشغل الفعلي الآن + العلم + حالة الصورة */
          var o2 = document.getElementById('player-open');
          if (!o2) return;
          if (o2.getAttribute('data-playing') === '1' || o2.querySelector('video, iframe')) return;
          var c2 = __curCourse();
          if (c2 && (c2.imageVisible === false || !c2.image)) return; /* تغيّرت الحالة أثناء حل الرابط */
          o2.style.display = 'flex';
          o2.innerHTML = '<div class="daa-poster-wrap">'
            + '<img class="daa-poster" src="' + u + '" alt="' + (cc.title || '') + '">'
            + '<div class="daa-poster-play">▶</div></div>';
        });
      });
    };
    var origPlay = window.playLesson2;
    if (typeof origPlay === 'function') {
      window.playLesson2 = function (key, si, li) {
        var open0 = document.getElementById('player-open');
        if (open0) open0.setAttribute('data-playing', '1');
        origPlay(key, si, li);
        safe(function () {
          var cc = __curCourse();
          var sy = cc ? __syllabusOf(cc) : [];
          var l = sy[si] && sy[si].lessons ? sy[si].lessons[li] : null;
          if (!l) return;
          var lid = l.id || l.key || (si + '-' + li);
          var row = window.DAA_DB ? window.DAA_DB.one('lessons', function (x) { return x.id === lid; }) : null;
          var ref = (row && row.thumb) || l.thumb;
          if (!ref) return;
          refToUrl(ref).then(function (u) {
            if (!u) return;
            var vid = document.getElementById('daa-secure-video');
            if (vid) vid.setAttribute('poster', u);
            var any = document.querySelector('#player-open video');
            if (any && any !== vid) any.setAttribute('poster', u);
          });
        });
      };
    }
  });

  /* ===== 5) لوحة الأدمن: حقن واجهة الصور (الأساسيات + محرر الدرس) ===== */
  function adminFindCourse() {
    safe(function () {
      var t = document.getElementById('eb-title');
      var zone = document.getElementById('daa-img-zone');
      if (!t || zone) return;
      var c = (typeof ADM !== 'undefined' && ADM && ADM.courseId) ? __findC(ADM.courseId) : null;
      if (!c) return;
      var host = t.closest('div.bg-white') || t.parentNode;
      zone = document.createElement('div');
      zone.id = 'daa-img-zone';
      zone.className = 'mt-4 p-4 rounded-2xl border-2 border-dashed border-slate-200';
      zone.innerHTML = '<div class="font-black text-sm mb-1">🖼 صورة الكورس (Thumbnail)</div>'
        + '<p class="text-[11px] font-bold text-slate-400 mb-2">تظهر على بطاقة الكورس وصفحة التفاصيل — 16:9 يُقص تلقائياً (الحد 4MB)</p>'
        + '<div class="relative">'
        + '<img id="daa-img-prev" class="daa-thumb-prev" alt="معاينة صورة الكورس" style="display:none">'
        + '<span id="daa-img-hidden-tag" class="daa-hidden-tag" style="display:none">👁 مخفية عن الطلاب</span>'
        + '</div>'
        + '<div class="flex gap-2 flex-wrap mt-2">'
        + '<button onclick="daaImgPickCourse()" class="bg-navy-900 text-white font-black text-[11px] px-4 py-2 rounded-full">⬆ رفع صورة</button>'
        + '<button onclick="daaImgClearCourse()" class="text-[11px] font-black text-red-500 px-3 py-2 rounded-full">إزالة الصورة</button>'
        + '<input id="daa-img-url" dir="ltr" placeholder="أو الصق رابط صورة https://..." class="flex-1 min-w-[180px] border rounded-full px-3 py-2 text-xs font-bold">'
        + '</div>'
        + '<label class="flex items-center gap-2 mt-3 cursor-pointer select-none" title="تبديل فوري — لا يحتاج حفظ">'
        + '<span class="daa-switch"><input type="checkbox" id="daa-img-visible" onchange="daaImgToggleVisible(this.checked)" ' + (c.imageVisible === false ? '' : 'checked') + '><span class="daa-track"></span></span>'
        + '<span class="text-xs font-black" id="daa-img-visible-txt">' + (c.imageVisible === false ? '⛔ الصورة مخفية عن الطلاب — اضغط لإظهارها (الصورة محفوظة ولن تُحذف)' : '✅ الصورة ظاهرة للطلاب — اضغط للإخفاء مؤقتاً') + '</span>'
        + '</label>'
        + '<div id="daa-img-msg" class="text-[11px] font-black text-slate-400 mt-1"></div>';
      host.appendChild(zone);
      if (c.image && c.imageVisible === false) {
        var pv0 = document.getElementById('daa-img-prev');
        if (pv0) { pv0.classList.add('daa-dim'); }
        var tag0 = document.getElementById('daa-img-hidden-tag');
        if (tag0) tag0.style.display = 'block';
      }
      if (c.image) refToUrl(c.image).then(function (u) {
        var p = document.getElementById('daa-img-prev');
        if (p && u) { p.src = u; p.style.display = 'block'; }
      });
      var du = document.getElementById('daa-img-url');
      if (du) du.value = refIsIdb(c.image) ? '' : (c.image || '');
    });
  }
  function adminFindLesson() {
    safe(function () {
      var u = document.getElementById('el-url');
      var zone = document.getElementById('daa-thumb-zone');
      if (!u || zone) return;
      var lid = (typeof ADM !== 'undefined' && ADM.editingLesson) || '';
      var row = lid && window.DAA_DB ? window.DAA_DB.one('lessons', function (x) { return x.id === lid; }) : null;
      zone = document.createElement('div');
      zone.id = 'daa-thumb-zone';
      zone.className = 'mt-2 p-3 rounded-2xl border-2 border-dashed border-slate-200';
      zone.innerHTML = '<div class="font-black text-[12px] mb-1">🖼 صورة مصغرة للدرس (Thumbnail)</div>'
        + '<img id="daa-thumb-prev" class="daa-thumb-prev" style="max-width:220px;display:none" alt="معاينة صورة الدرس">'
        + '<div class="flex gap-2 mt-2 flex-wrap">'
        + '<button onclick="daaImgPickLesson()" class="bg-navy-900 text-white font-black text-[11px] px-4 py-2 rounded-full">⬆ رفع صورة الدرس</button>'
        + '<button onclick="daaImgClearLesson()" class="text-[11px] font-black text-red-500 px-3 py-2 rounded-full">إزالة</button>'
        + '</div><div id="daa-thumb-msg" class="text-[11px] font-black text-slate-400 mt-1">' + (row && row.thumb ? '📁 صورة محفوظة لهذا الدرس' : '') + '</div>';
      u.parentNode.insertBefore(zone, u.nextSibling);
      if (row && row.thumb) refToUrl(row.thumb).then(function (url) {
        var p = document.getElementById('daa-thumb-prev');
        if (p && url) { p.src = url; p.style.display = 'block'; }
      });
    });
  }
  safe(function () {
    setInterval(function () { safe(adminFindCourse); safe(adminFindLesson); }, 1200);
  });

  /* ===== 6) أوامر رفع/إزالة الصور ===== */
  function pickInput(accept) {
    var i = document.createElement('input'); i.type = 'file'; i.accept = accept || 'image/*';
    i.style.display = 'none'; document.body.appendChild(i); i.click();
    return i;
  }
  /* تبديل ظهور الصورة — تأثير فوري (NN/g) بدون حذف الصورة */
  window.daaImgToggleVisible = function (on) {
    safe(function () {
      window.setCourseField(ADM.courseId, { imageVisible: !!on });
      var pv = document.getElementById('daa-img-prev');
      if (pv) pv.classList.toggle('daa-dim', !on);
      var tag = document.getElementById('daa-img-hidden-tag');
      if (tag) tag.style.display = on ? 'none' : 'block';
      var txt = document.getElementById('daa-img-visible-txt');
      if (txt) txt.textContent = on
        ? '✅ الصورة ظاهرة للطلاب — اضغط للإخفاء مؤقتاً'
        : '⛔ الصورة مخفية عن الطلاب — اضغط لإظهارها (الصورة محفوظة ولن تُحذف)';
      var m = document.getElementById('daa-img-msg');
      if (m) m.textContent = on ? '👁 أصبحت الصورة ظاهرة للطلاب فوراً.' : '⛔ أُخفيت الصورة عن الطلاب فوراً — محفوظة ويمكن إظهارها في أي وقت.';
      /* انعكاس فوري على كل الشاشات المفتوحة: البطاقات + صفحة التفاصيل (بلا refresh) */
      try { paintCards(); } catch (e) { }
      try { if (window.CURRENT_VIEW === 'detail' || ((location.hash || '').replace('#', '') === 'detail')) window.renderDetail(); } catch (e) { }
    });
  };
  window.daaImgPickCourse = function () {
    safe(function () {
      var inp = pickInput('image/*');
      inp.onchange = function () {
        imgUpload('img-course-' + ADM.courseId, inp).then(function (ref) {
          /* صورة جديدة = ظاهرة تلقائياً (يمكن للأدمن إخفاؤها بعد ذلك) */
          window.setCourseField(ADM.courseId, { image: ref, imageVisible: true });
          var sw = document.getElementById('daa-img-visible');
          if (sw) sw.checked = true;
          var tag = document.getElementById('daa-img-hidden-tag'); if (tag) tag.style.display = 'none';
          var pv = document.getElementById('daa-img-prev'); if (pv) pv.classList.remove('daa-dim');
          var txt = document.getElementById('daa-img-visible-txt');
          if (txt) txt.textContent = '✅ الصورة ظاهرة للطلاب — اضغط للإخفاء مؤقتاً';
          refToUrl(ref).then(function (u) { if (pv && u) { pv.src = u; pv.style.display = 'block'; } });
          var m = document.getElementById('daa-img-msg'); if (m) m.textContent = '✅ رُفعت الصورة وحُفظت للكورس.';
          try { paintCards(); } catch (e) { }
          inp.remove();
        }).catch(function (err) {
          var m = document.getElementById('daa-img-msg'); if (m) m.textContent = '⚠ ' + (err.message || err);
          inp.remove();
        });
      };
    });
  };
  window.daaImgClearCourse = function () {
    safe(function () {
      window.setCourseField(ADM.courseId, { image: '' });
      var p = document.getElementById('daa-img-prev'); if (p) p.style.display = 'none';
      var du = document.getElementById('daa-img-url'); if (du) du.value = '';
      var m = document.getElementById('daa-img-msg'); if (m) m.textContent = 'أُزيلت صورة الكورس.';
      /* انعكاس فوري: البطاقات + صفحة التفاصيل */
      try { paintCards(); } catch (e) { }
      try { if ((location.hash || '').replace('#', '') === 'detail') window.renderDetail(); } catch (e) { }
    });
  };
  window.daaImgPickLesson = function () {
    safe(function () {
      var lid = ADM.editingLesson; if (!lid) return;
      var inp = pickInput('image/*');
      inp.onchange = function () {
        imgUpload('img-lesson-' + lid, inp).then(function (ref) {
          window.DAA_DB.update('lessons', lid, { thumb: ref });
          var p = document.getElementById('daa-thumb-prev');
          refToUrl(ref).then(function (u) { if (p && u) { p.src = u; p.style.display = 'block'; } });
          var m = document.getElementById('daa-thumb-msg'); if (m) m.textContent = '✅ رُفعت صورة الدرس.';
          inp.remove();
        }).catch(function (err) {
          var m = document.getElementById('daa-thumb-msg'); if (m) m.textContent = '⚠ ' + (err.message || err);
          inp.remove();
        });
      };
    });
  };
  window.daaImgClearLesson = function () {
    safe(function () {
      var lid = ADM.editingLesson; if (!lid) return;
      window.DAA_DB.update('lessons', lid, { thumb: '' });
      var p = document.getElementById('daa-thumb-prev'); if (p) p.style.display = 'none';
      var m = document.getElementById('daa-thumb-msg'); if (m) m.textContent = 'أُزيلت صورة الدرس.';
    });
  };

  /* ===== 7) الحفاظ على الصور عند الحفظ ===== */
  safe(function () {
    var ob = window.admSaveBasics;
    if (typeof ob === 'function') window.admSaveBasics = function () {
      var du = document.getElementById('daa-img-url');
      if (du) {
        var v = du.value.trim();
        var cur = (typeof ADM !== 'undefined' && ADM && ADM.courseId) ? __findC(ADM.courseId) : null;
        if (v) window.setCourseField(ADM.courseId, { image: v });
        else if (cur && cur.image && refIsIdb(cur.image)) window.setCourseField(ADM.courseId, { image: cur.image });
      }
      return ob();
    };
    var ol = window.admSaveLesson;
    if (typeof ol === 'function') window.admSaveLesson = function (lid) {
      var row = window.DAA_DB.one('lessons', function (x) { return x.id === lid; });
      var keepThumb = row && row.thumb || '';
      var r = ol(lid);
      if (keepThumb) window.DAA_DB.update('lessons', lid, { thumb: keepThumb });
      return r;
    };
  });
})();
