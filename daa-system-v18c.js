/* DAA v18c — per-course syllabus + card fix */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
var SUB={
 machines:{sub:'من المحولات حتى محركات الحث — المسار الكامل للآلات',perks:['26 محاضرة فيديو بجودة 4K','حسابات اللف والكفاءة PDF','اختبارات آلات تفاعلية','شهادة إتمام معتمدة + QR','وصول مدى الحياة','ضمان استرداد 14 يوماً']},
 power:{sub:'من حسابات القصر حتى تصميم شبكات التوزيع وفق IEC',perks:['30 محاضرة فيديو بجودة 4K','مخططات أحادية الخط PDF','اختبارات حماية تفاعلية','شهادة إتمام معتمدة + QR','وصول مدى الحياة','ضمان استرداد 14 يوماً']},
 control:{sub:'من دوال التحويل حتى برمجة PLC بلغة Ladder',perks:['24 محاضرة فيديو بجودة 4K','ملفات Simulink + Ladder','مشروع خط إنتاج آلي','شهادة إتمام معتمدة + QR','وصول مدى الحياة','ضمان استرداد 14 يوماً']},
 solar:{sub:'من حساب الأحمال حتى دراسة جدوى محطة 100kW',perks:['20 محاضرة فيديو بجودة 4K','جداول حسابات Excel','دراسة جدوى جاهزة','شهادة إتمام معتمدة + QR','وصول مدى الحياة','ضمان استرداد 14 يوماً']},
 matlab:{sub:'من الصفر حتى مشروع تخرج كامل بالمحاكاة',perks:['22 محاضرة فيديو بجودة 4K','ملفات MATLAB + Simulink','مشروع تخرج موثق','شهادة إتمام معتمدة + QR','وصول مدى الحياة','ضمان استرداد 14 يوماً']}
};
try{
  var _rd=window.refreshDetail;
  window.refreshDetail=function(){
    try{ _rd(); }catch(e){}
    safe(function(){
      var id=null;
      try{ id=state.pendingCourse||state.lastCourse||'circuits'; }catch(e){ id='circuits'; }
      if(id==='circuits') return;
      var c=null;
      try{ var l=(typeof allCoursesAdmin==='function')?allCoursesAdmin():COURSES; for(var i=0;i<l.length;i++){ if(l[i].id===id) c=l[i]; } }catch(e){}
      if(!c) return;
      var hero=document.querySelector('#view-detail .bg-navy-900');
      if(hero){
        var ps=hero.querySelectorAll('p, span.text-white\\/60');
        ps.forEach(function(p){ if(p.textContent.indexOf('قانون أوم')>-1 && SUB[id]) p.textContent=SUB[id].sub; });
      }
      var ul=document.getElementById('detail-perks');
      if(ul && SUB[id]) ul.innerHTML=SUB[id].perks.map(function(x){ return '<li>✓ '+x+'</li>'; }).join('');
    });
  };
}catch(e){}
try{
  var _rc=window.renderCourses;
  window.renderCourses=function(f,k){
    try{ _rc(f,k); }catch(e){}
    safe(function(){
      var grid=document.getElementById('courses-grid'); if(!grid||!state.user) return;
      Array.prototype.forEach.call(grid.children,function(card){
        var cid=null;
        card.querySelectorAll('button').forEach(function(b){
          var oc=b.getAttribute('onclick')||'';
          var m=oc.match(/'(circuits|machines|power|control|solar|matlab)'/);
          if(m) cid=m[1];
        });
        if(!cid) return;
        var en=false, pct=0;
        try{
          en=!!DB.one('enroll',function(x){ return (x.email||'').toLowerCase()===(state.user.email||'').toLowerCase()&&(x.courseId===cid||x.course_id===cid); });
          if(en){ var p=DB.one('progress',function(x){ return (x.email||'').toLowerCase()===(state.user.email||'').toLowerCase()&&x.courseId===cid; }); if(p&&p.pct!=null) pct=p.pct; }
        }catch(e2){}
        if(en){
          card.querySelectorAll('button').forEach(function(b){
            if((b.getAttribute('onclick')||'').indexOf('quickEnroll')>-1){
              b.textContent='تم الاشتراك ('+pct+'%) — أكمل التعلم';
              b.className='font-black py-3 rounded-2xl bg-green-600 text-white';
              b.setAttribute('onclick',"openCourse('"+cid+"')");
            }
          });
        }
      });
    });
  };
}catch(e){}
})();
