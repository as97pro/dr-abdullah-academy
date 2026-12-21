/* DAA v20 — authoritative card painter matched by TITLE (immune to sort/index bugs) */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
function allC(){ try{ if(typeof allCoursesAdmin==='function') return allCoursesAdmin(); }catch(e){} try{ if(typeof COURSES!=='undefined') return COURSES; }catch(e){} return []; }
function em(){ try{ return (state.user&&state.user.email||'').toLowerCase(); }catch(e){ return ''; } }
function enrolledIn(cid){
  if(!state.user) return false;
  try{ return !!DB.one('enroll',function(x){ return (x.email||'').toLowerCase()===em()&&(x.courseId===cid||x.course_id===cid); }); }catch(e){ return false; }
}
function pctOf(cid){
  try{ var q=DB.one('progress',function(x){ return (x.email||'').toLowerCase()===em()&&x.courseId===cid; }); if(q&&q.pct!=null) return q.pct; }catch(e){}
  return 0;
}
function idByTitle(t){
  t=(t||'').trim(); var l=allC();
  for(var i=0;i<l.length;i++){ if(l[i].title&&l[i].title.trim()===t) return l[i].id; }
  for(var j=0;j<l.length;j++){ if(t&&l[j].title&&t.indexOf(l[j].title.slice(0,10))>-1) return l[j].id; }
  return null;
}
function paint(){
  safe(function(){
    var grid=document.getElementById('courses-grid'); if(!grid) return;
    Array.prototype.forEach.call(grid.children,function(card){
      var h=card.querySelector('h3'); if(!h) return;
      var cid=idByTitle(h.textContent); if(!cid) return;
      var en=!!(state.user&&enrolledIn(cid));
      var pct=en?pctOf(cid):0;
      var btns=card.querySelectorAll('button');
      Array.prototype.forEach.call(btns,function(b){
        var txt=(b.textContent||'');
        var isView=(b.getAttribute('onclick')||'').indexOf('openCourse')>-1||txt.indexOf('المنهج')>-1;
        var isSub=!isView;
        if(isView){ b.setAttribute('onclick',"openCourse('"+cid+"')"); return; }
        if(isSub){
          if(en){ b.textContent='تم الاشتراك ('+pct+'%) — أكمل التعلم';
            b.className='font-black py-3 rounded-2xl bg-green-600 text-white';
            b.setAttribute('onclick',"openCourse('"+cid+"')"); }
          else { b.textContent='اشترك سريع';
            b.className='font-black py-3 rounded-2xl border-2 border-navy-900 text-navy-900';
            b.setAttribute('onclick',"quickEnroll('"+cid+"')"); }
        }
      });
    });
  });
}
try{ var _rc=window.renderCourses; window.renderCourses=function(f,k){ try{ _rc(f,k); }catch(e){} paint(); }; }catch(e){}
try{ var _go=window.go; window.go=function(v){ try{ _go(v); }catch(e){} if(v==='courses'||v==='home'||v==='detail') setTimeout(paint,70); }; }catch(e){}
document.addEventListener('DOMContentLoaded',function(){ setTimeout(paint,700); setTimeout(paint,1600); });
window.DAA20={paint:paint};
})();
