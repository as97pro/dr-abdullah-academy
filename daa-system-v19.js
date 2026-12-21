/* DAA v19 — single authoritative per-course card+detail painter (fixes wrong-course badge) */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
function allC(){ try{ if(typeof allCoursesAdmin==='function') return allCoursesAdmin(); }catch(e){} try{ if(typeof COURSES!=='undefined') return COURSES; }catch(e){} return []; }
function findC(id){ var l=allC(); for(var i=0;i<l.length;i++){ if(l[i].id===id) return l[i]; } return null; }
function em(){ try{ return (state.user&&state.user.email||'').toLowerCase(); }catch(e){ return ''; } }
function curId(){ try{ if(state.pendingCourse) return state.pendingCourse; if(state.lastCourse) return state.lastCourse; }catch(e){} return 'circuits'; }
function enrolledIn(cid){
  if(!state.user) return false;
  try{
    if(typeof isEnrolled==='function'){ var r=isEnrolled(cid); if(r) return true; }
  }catch(e){}
  try{ return !!DB.one('enroll',function(x){ return (x.email||'').toLowerCase()===em()&&(x.courseId===cid||x.course_id===cid); }); }catch(e){ return false; }
}
function pctOf(cid){
  try{
    if(typeof myProgress==='function'){ var p=myProgress(cid); if(p&&p.pct!=null) return p.pct; }
  }catch(e){}
  try{ var q=DB.one('progress',function(x){ return (x.email||'').toLowerCase()===em()&&x.courseId===cid; }); if(q&&q.pct!=null) return q.pct; }catch(e){}
  return 0;
}
function cardId(card){
  var cid=null;
  try{
    card.querySelectorAll('button').forEach(function(b){
      var oc=b.getAttribute('onclick')||'';
      var m=oc.match(/'(circuits|machines|power|control|solar|matlab)'/);
      if(m) cid=m[1];
    });
  }catch(e){}
  return cid;
}
/* Correct painter: match by course ID parsed from the card's own buttons — never by index */
function paintAll(){
  safe(function(){
    var grid=document.getElementById('courses-grid'); if(!grid) return;
    Array.prototype.forEach.call(grid.children,function(card){
      var cid=cardId(card); if(!cid) return;
      var c=findC(cid);
      var en=!!(state.user&&enrolledIn(cid));
      var pct=en?pctOf(cid):0;
      card.querySelectorAll('button').forEach(function(b){
        var oc=b.getAttribute('onclick')||'';
        var txt=b.textContent||'';
        var isSub=(oc.indexOf('quickEnroll')>-1)||(txt.indexOf('اشترك')>-1)||(txt.indexOf('تم الاشتراك')>-1);
        var isView=(oc.indexOf('openCourse')>-1);
        if(isSub){
          if(en){
            b.textContent='تم الاشتراك ('+pct+'%) — أكمل التعلم';
            b.className='font-black py-3 rounded-2xl bg-green-600 text-white';
            b.setAttribute('onclick',"openCourse('"+cid+"')");
          }else{
            b.textContent='اشترك سريع';
            b.className='font-black py-3 rounded-2xl border-2 border-navy-900 text-navy-900';
            b.setAttribute('onclick',"quickEnroll('"+cid+"')");
          }
        }
        if(isView && c){ b.setAttribute('onclick',"openCourse('"+cid+"')"); }
      });
    });
  });
  safe(function(){
    /* detail header follows the actually-opened course */
    var id=curId(), c=findC(id); if(!c) return;
    var h=document.querySelector('#view-detail h1'); if(h) h.textContent=c.title;
    var t=document.getElementById('player-lesson-title'); if(t) t.textContent='الدرس الحالي: '+c.title;
    var hero=document.querySelector('#view-detail .bg-navy-900'); if(hero){
      var p=hero.querySelector('.price-val'); if(p){ p.setAttribute('data-egp',c.price); try{ p.textContent=(typeof fmt==='function'?fmt(c.price):c.price); }catch(e){} }
      var o=hero.querySelector('.price-old'); if(o){ try{ o.textContent=(typeof fmt==='function'?fmt(c.old):c.old); }catch(e){} }
    }
    /* discount badge per course: computed from old/price, e.g. circuits 40% */
    var disc=0; try{ if(c.old&&c.price) disc=Math.round((c.old-c.price)/c.old*100); }catch(e){}
    var db=document.getElementById('detail-disc'); if(!db){
      var img=document.querySelector('#view-detail .lg\\:col-span-1 .h-44, #view-detail .h-44.relative');
      if(img){ db=document.createElement('span'); db.id='detail-disc';
        db.className='absolute top-3 right-3 bg-red-500 text-white text-xs font-black px-3 py-1 rounded-full';
        img.style.position='relative'; img.appendChild(db); }
    }
    if(db) db.textContent='خصم '+disc+'%';
  });
}
try{
  var _rc=window.renderCourses;
  window.renderCourses=function(f,k){ try{ _rc(f,k); }catch(e){} paintAll(); };
}catch(e){}
try{
  var _go=window.go;
  window.go=function(v){ try{ _go(v); }catch(e){} if(v==='detail'||v==='courses'||v==='home') setTimeout(paintAll,60); };
}catch(e){}
document.addEventListener('DOMContentLoaded',function(){ setTimeout(paintAll,600); setTimeout(paintAll,1500); });
window.DAA19={paint:paintAll};
})();
