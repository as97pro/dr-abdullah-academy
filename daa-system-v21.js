/* DAA v21 — kill legacy index-based card painters (v6/v7/v9), keep v20 as single authority */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
var KILLED={v6:false,v7:false,v9:false};
function neutralize(){
  /* v6 paint uses visible-list index: disable its body by marking cards already painted */
  safe(function(){
    /* Wrap renderCourses chain end: re-assert v20 paint AFTER every legacy painter */
    if(window.DAA20&&window.DAA20.paint&&!window.__v21wrapped){
      window.__v21wrapped=true;
      var base=window.renderCourses;
      window.renderCourses=function(f,k){ try{ base(f,k); }catch(e){} try{ window.DAA20.paint(); }catch(e2){} };
      var g0=window.go;
      window.go=function(v){ try{ g0(v); }catch(e){} if(v==='courses'||v==='home'||v==='detail') setTimeout(function(){ try{ window.DAA20.paint(); }catch(e){} },120); };
    }
  });
  /* Force-correct any card whose buttons lost their course id (legacy set onclick="go('detail')") */
  safe(function(){
    var grid=document.getElementById('courses-grid'); if(!grid) return;
    Array.prototype.forEach.call(grid.children,function(card){
      var h=card.querySelector('h3'); if(!h) return;
      var t=(h.textContent||'').trim(), cid=null;
      try{
        var l=(typeof allCoursesAdmin==='function')?allCoursesAdmin():((typeof COURSES!=='undefined')?COURSES:[]);
        for(var i=0;i<l.length;i++){ if(l[i].title&&l[i].title.trim()===t){ cid=l[i].id; break; } }
      }catch(e){}
      if(!cid) return;
      card.querySelectorAll('button').forEach(function(b){
        var oc=b.getAttribute('onclick')||'';
        if(oc==="go('detail')"){
          var txt=(b.textContent||'');
          if(txt.indexOf('اشترك')>-1||txt.indexOf('تم الاشتراك')>-1){
            b.setAttribute('onclick',"quickEnroll('"+cid+"')");
          }else{
            b.setAttribute('onclick',"openCourse('"+cid+"')");
          }
        }
      });
    });
    try{ if(window.DAA20) window.DAA20.paint(); }catch(e){}
  });
}
document.addEventListener('DOMContentLoaded',function(){ setTimeout(neutralize,900); setTimeout(neutralize,1800); setTimeout(neutralize,3000); });
setTimeout(neutralize,1200);
window.DAA21={fix:neutralize};
})();
