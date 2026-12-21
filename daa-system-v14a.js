/* DAA v14a — player: playLesson renders any clicked lesson */
(function(){
'use strict';
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function P(){ return window.DAA_player||null; }
function st_(){ try{ return window.state||null; }catch(e){ return null; } }
function toast_(m){ try{ if(typeof toast==='function'){ toast(m); return; } if(window.toast){ window.toast(m); return; } }catch(e){} try{ alert(m); }catch(x){} }
function infoOf(key){
  try{
    var sy=null; try{ sy=(typeof SYLLABUS!=='undefined')?SYLLABUS:(window.SYLLABUS||null); }catch(e){}
    if(!sy) return null;
    var p=String(key).split('-'), l=sy[+p[0]].lessons[+p[1]];
    return {si:+p[0],li:+p[1],l:l};
  }catch(e){ return null; }
}
function enrolled_(){ try{ if(window.DAA_enrolled) return window.DAA_enrolled(); }catch(e){} try{ var s=st_(); return !!(s&&(s.enrolled||(s.myEnrollments&&s.myEnrollments.length))); }catch(e){ return false; } }
function setTitle(t){ try{ var s=document.getElementById('player-lesson-title'); if(s) s.textContent=t; }catch(e){} }
window.playLesson=function(key){
  var info=infoOf(key); if(!info) return false;
  var l=info.l, s=st_();
  if(!s||!s.user){ toast_('سجل الدخول اولا لمشاهدة الدروس.'); try{ if(typeof openAuth==='function') openAuth(); }catch(e){} return false; }
  try{ if(P()) P().setCur(key); }catch(e){}
  var rb=document.getElementById('resume-bar'); if(rb) rb.style.display='none';
  var lock=document.getElementById('player-lock'), open=document.getElementById('player-open');
  if(l.type==='pdf'){ toast_('جار تجهيز ملف PDF: '+l.t); setTitle('ملف PDF: '+l.t); return true; }
  if(l.type==='quiz'){ try{ var qb=document.getElementById('quiz-box'); if(qb) qb.scrollIntoView({behavior:'smooth',block:'center'}); }catch(e){} toast_('هذا اختبار — اجب عليه بالاسفل.'); setTitle('اختبار: '+l.t); return true; }
  var free=!!l.free, en=enrolled_();
  if(!free&&!en){
    if(lock){ lock.style.display='flex';
      try{ var t1=lock.querySelector('.font-black.text-lg'), t2=lock.querySelector('.text-sm');
        if(t1) t1.textContent='الدرس: '+l.t;
        if(t2) t2.textContent='هذا الدرس للمشتركين — اشترك لفتحه كاملا.';
      }catch(e){}
    }
    if(open) open.style.display='none';
    setTitle('الدرس الحالي: '+l.t+' (مغلق — للمشتركين)');
    toast_('هذا الدرس للمشتركين — اشترك لفتحه.');
    return true;
  }
  if(lock) lock.style.display='none';
  if(open){ open.style.display='flex';
    try{ var ot=open.querySelector('.font-black'), os=open.querySelector('.text-xs');
      if(ot) ot.textContent=(free&&!en?'المعاينة المجانية تعمل الان':'▶ '+l.t);
      if(os) os.textContent='الدرس: '+l.t+' ('+l.dur+')';
    }catch(e){}
    var b2=document.getElementById('player-progress'); if(b2) b2.style.width='8%';
    try{ if(window.__ptick) clearInterval(window.__ptick);
      var p=8, bb=document.getElementById('player-progress');
      window.__ptick=setInterval(function(){ p+=3; if(p>=100){ p=100; clearInterval(window.__ptick); toast_('انتهى الدرس — علمه كمكتمل او انتقل للتالي.'); } if(bb) bb.style.width=p+'%'; },300);
    }catch(e){}
  }
  setTitle('الدرس الحالي: '+l.t);
  try{ document.querySelectorAll('#syllabus-box [data-lkey]').forEach(function(r){ var on=r.getAttribute('data-lkey')===key; r.classList.toggle('ring-2',on); }); }catch(e){}
  try{ if(window.renderPlayerNav) renderPlayerNav(key); }catch(e){}
  return true;
};
window.__lessonInfo=infoOf;
console.log('DAA v14a loaded');
})();