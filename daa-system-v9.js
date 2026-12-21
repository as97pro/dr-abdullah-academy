/* DAA v9 — paint enrollment UI + session isolation + hooks (part 2) */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
function paintCards(){
  safe(function(){
    var grid=document.getElementById('courses-grid'); if(!grid) return;
    var list=(typeof allCoursesAdmin==='function')?allCoursesAdmin():((typeof COURSES!=='undefined')?COURSES:[]);
    Array.prototype.forEach.call(grid.children,function(card,i){
      var c=list[i]; if(!c) return;
      var en=window.DAA_enrolled?window.DAA_enrolled(c.id):false;
      Array.prototype.forEach.call(card.querySelectorAll('button'),function(b){
        var t=(b.textContent||'');
        if(t.indexOf('اشترك')>-1||t.indexOf('تم الاشتراك')>-1){
          if(en){
            var pct=0; try{ pct=(window.DAA_myProgress(c.id).pct||0); }catch(e){}
            b.innerHTML='تم الاشتراك ('+pct+'%) — أكمل التعلم';
            b.className='font-black py-3 rounded-2xl bg-green-600 text-white col-span-2 w-full';
            b.setAttribute('onclick',"openCourse('"+c.id+"')");
          } else {
            b.textContent='اشترك سريع';
            b.className='font-black py-3 rounded-2xl border-2 border-navy-900 text-navy-900';
            b.setAttribute('onclick',"quickEnroll('"+c.id+"')");
          }
        }
      });
    });
  });
}
function paintDetail(){
  safe(function(){
    var enrolled=window.DAA_enrolled?window.DAA_enrolled('circuits'):false;
    document.querySelectorAll('#view-detail button').forEach(function(b){
      var t=(b.textContent||''),oc=b.getAttribute('onclick')||'';
      if(oc.indexOf('goCheckout')>-1||t.indexOf('اشترك الآن')>-1||t.indexOf('تم الاشتراك')>-1){
        if(enrolled){ b.innerHTML='تم الاشتراك — أكمل التعلم';
          b.setAttribute('onclick',"go('detail');toast('أهلا بعودتك! أكمل من حيث توقفت.')");
          b.className='w-full font-black text-white py-3.5 rounded-2xl mt-4 text-lg bg-green-600'; }
        else { b.textContent='اشترك الآن'; b.setAttribute('onclick','goCheckout()');
          b.className='btn-gold w-full font-black text-navy-900 py-3.5 rounded-2xl mt-4 text-lg'; }
      }
      if(t.indexOf('حساب مجاني')>-1){ b.style.display=enrolled?'none':''; }
    });
    var hero=document.querySelector('#view-detail .max-w-6xl')||document.querySelector('#view-detail');
    var badge=document.getElementById('enroll-badge');
    if(window.state&&state.user&&enrolled&&hero&&!badge){
      var d=document.createElement('div'); d.id='enroll-badge';
      d.className='max-w-7xl mx-auto px-4 mt-4 bg-green-50 border-2 border-green-500 rounded-2xl px-5 py-3 font-black text-green-700 text-sm';
      d.textContent='أنت مشترك في الدورة — تقدمك محفوظ تلقائيا ويظهر على البطاقة.';
      hero.insertBefore(d,hero.firstChild);
    } else if(badge&&(!window.state.user||!enrolled)){ badge.remove(); }
    var lock=document.getElementById('player-lock');
    if(lock){
      var title=lock.querySelector('.font-black.text-lg'),sub=lock.querySelector('.text-sm'),btn=lock.querySelector('button');
      if(enrolled){ if(title) title.textContent='الكورس مفعل — اضغط أي درس لبدء التعلم';
        if(sub) sub.textContent='اشتراكك ساري: كل الدروس والملفات والاختبارات مفتوحة لك.';
        if(btn) btn.textContent='ابدأ التعلم الآن'; }
      else { if(title) title.textContent='محتوى محمي للطلاب المشتركين فقط'; if(btn) btn.textContent='اشترك وافتح المحتوى'; }
    }
  });
}
window.DAA_paint=function(){ paintCards(); paintDetail(); try{ updateDash(); }catch(e){} };
var _logout=window.logoutPage;
window.logoutPage=function(){
  try{ if(state&&state.examSession&&state.examSession.timer) clearInterval(state.examSession.timer); }catch(e){}
  try{ DB.write('session',null); }catch(e){}
  try{ localStorage.removeItem('daa_session_v1'); }catch(e){}
  try{ _logout(); }catch(e){}
  state.user=null; state.isAdmin=false; state.enrolled=false;
  state.doneLessons=new Set([]); state.quizAnswers={};
  state.pendingCourse=null; state.lastCourse='circuits'; state.myEnrollments=[];
  try{ refreshAuthUI(); }catch(e){} try{ updateDash(); }catch(e){}
  window.DAA_paint();
  try{ toast('تم تسجيل الخروج — بياناتك محفوظة لحسابك فقط.'); }catch(e){}
};
var _tg=window.toggleLesson;
window.toggleLesson=function(key){ _tg(key); try{ window.DAA_persist(); }catch(e){} window.DAA_paint(); };
var _la=window.lessonAction;
window.lessonAction=function(key,si){ _la(key,si); try{ window.DAA_persist(); }catch(e){} };
var _ref=window.refreshAuthUI;
window.refreshAuthUI=function(){ _ref(); try{ window.DAA_restore(); }catch(e){} };
try{ var _rs=window.restoreSession; window.restoreSession=function(){ _rs(); try{ window.DAA_restore(); }catch(e){} }; }catch(e){}
var _rc=window.renderCourses;
window.renderCourses=function(f,k){ _rc(f,k); paintCards(); };
var _go=window.go;
window.go=function(v){ _go(v); if(v==='detail'||v==='courses'||v==='home') setTimeout(window.DAA_paint,80); };
var _qe=window.quickEnroll;
window.quickEnroll=function(id){ state.pendingCourse=id; state.lastCourse=id; try{ _qe(id); }catch(e){ go('checkout'); } };
var _oc=window.openCourse;
window.openCourse=function(id){ state.lastCourse=id; try{ _oc(id); }catch(e){ go('detail'); } setTimeout(window.DAA_paint,80); };
var _cp=window.completePayment;
window.completePayment=function(){ _cp();
  setTimeout(function(){ try{ window.DAA_restore(); }catch(e){} window.DAA_paint(); },1800);
  setTimeout(function(){ try{ window.DAA_restore(); }catch(e){} window.DAA_paint(); },3200);
};
document.addEventListener('contextmenu',function(e){
  if(e.target&&e.target.closest&&e.target.closest('#player-box')) e.preventDefault();
});
document.addEventListener('DOMContentLoaded',function(){
  setTimeout(function(){ try{ window.DAA_restore(); }catch(e){} window.DAA_paint(); },500);
});
console.log('DAA v9 part2 loaded');
})();
