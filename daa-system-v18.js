/* DAA v18 — fix course-context bug part1 */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
function allC(){ try{ if(typeof allCoursesAdmin==='function') return allCoursesAdmin(); }catch(e){} try{ if(typeof COURSES!=='undefined') return COURSES; }catch(e){} return []; }
function findC(id){ var l=allC(); for(var i=0;i<l.length;i++){ if(l[i].id===id) return l[i]; } return l[0]||null; }
function curId(){ try{ if(state.pendingCourse) return state.pendingCourse; if(state.lastCourse) return state.lastCourse; }catch(e){} return 'circuits'; }
function setCur(id){ try{ state.pendingCourse=id; state.lastCourse=id; }catch(e){} try{ localStorage.setItem('daa_last_course',id); }catch(e){} }
window.quickEnroll=function(id){
  if(!id) id='circuits'; setCur(id);
  var c=findC(id);
  if(!state.user){ try{ toast('انشئ حسابك اولا ثم اكمل الاشتراك في: '+(c?c.title:'')); }catch(e){} try{ openAuth(); }catch(e){} return; }
  var enrolled=false;
  try{ enrolled=(typeof isEnrolled==='function')?isEnrolled(id):!!DB.one('enroll',function(e){ return (e.email||'').toLowerCase()===(state.user.email||'').toLowerCase()&&(e.courseId===id||e.course_id===id); }); }catch(e){}
  if(enrolled){ try{ toast('انت مشترك بالفعل في: '+(c?c.title:'')); }catch(e){} try{ refreshDetail(); }catch(e){} try{ go('detail'); }catch(e){} return; }
  try{ toast('تم اختيار: '+(c?c.title:'')); }catch(e){}
  try{ refreshCheckout(); }catch(e){}
  try{ go('checkout'); }catch(e){}
};
window.openCourse=function(id){
  if(!id) id='circuits'; setCur(id);
  try{ refreshDetail(); }catch(e){}
  try{ go('detail'); }catch(e){}
};
})();
