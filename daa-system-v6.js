/* DAA v6 - auth+enroll per course (part 1) */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
if(typeof TBL!=='undefined'){ TBL.progress = 'daa_progress_v1'; }
window.isEnrolled = function(cid){
  if(!state.user) return false;
  return !!DB.one('enroll', function(e){ return e.email===state.user.email && (e.courseId===cid || e.course_id===cid); });
};
window.myProgress = function(cid){
  if(!state.user) return {pct:0, done:[]};
  var p = DB.one('progress', function(x){ return x.email===state.user.email && x.courseId===cid; });
  if(!p) return {pct:0, done:[]};
  return p;
};
window.saveMyProgress = function(cid, doneArr){
  if(!state.user) return;
  var pct = Math.round(doneArr.length/12*100);
  var ex = DB.one('progress', function(x){ return x.email===state.user.email && x.courseId===cid; });
  if(ex) DB.update('progress', ex.id, {done:doneArr, pct:pct, at:Date.now()});
  else DB.insert('progress', {email:state.user.email, courseId:cid, done:doneArr, pct:pct, at:Date.now()});
};
window.quickEnroll = function(id){
  state.pendingCourse = id;
  var c = null;
  var list = (typeof allCoursesAdmin==='function') ? allCoursesAdmin() : COURSES;
  for(var i=0;i<list.length;i++){ if(list[i].id===id) c = list[i]; }
  if(!state.user){ toast('انشئ حسابك اولا ثم اكمل الاشتراك في: '+(c?c.title:'')); openAuth(); return; }
  if(isEnrolled(id)){ toast('انت مشترك بالفعل - اكمل التعلم!'); go('detail'); return; }
  toast('تم اختيار: '+(c?c.title:'')+' - اكمل الدفع لتفعيل الكورس.');
  go('checkout');
};

var _rc6 = window.renderCourses;
window.renderCourses = function(filter, keepTab){
  _rc6(filter, keepTab);
  safe(function(){
    var grid = document.getElementById('courses-grid'); if(!grid) return;
    var cards = grid.children;
    var list = (typeof allCoursesAdmin==='function') ? allCoursesAdmin() : COURSES;
    var f = filter || state.courseFilter || 'all';
    var vis = list.filter(function(c){ return (f==='all'||c.cat===f); });
    for(var i=0;i<cards.length && i<vis.length;i++){
      (function(card, c){
        if(isEnrolled(c.id)){
          var pr = myProgress(c.id);
          var btns = card.querySelectorAll('button');
          for(var b=0;b<btns.length;b++){
            if(btns[b].textContent.indexOf('اشترك')>-1){
              btns[b].textContent = 'تم الاشتراك ('+pr.pct+'%)';
              btns[b].className = 'font-black py-3 rounded-2xl bg-green-600 text-white';
              btns[b].setAttribute('onclick', "go('detail')");
            }
          }
        }
      })(cards[i], vis[i]);
    }
  });
};
var _ref6 = window.refreshAuthUI;
window.refreshAuthUI = function(){
  _ref6();
  safe(function(){
    if(state.user){
      var en = DB.find('enroll', function(e){ return e.email===state.user.email; });
      state.enrolled = en.length>0;
    }
  });
};
var _cp6 = window.completePayment;
window.completePayment = function(){
  if(!state.user){ toast('انشئ حسابك اولا.'); openAuth(); return; }
  var cid = state.pendingCourse || 'circuits';
  _cp6();
  setTimeout(function(){
    safe(function(){
      if(!DB.one('enroll', function(e){ return e.email===state.user.email && (e.courseId===cid||e.course_id===cid); }))
        DB.insert('enroll', {email:state.user.email, courseId:cid, course_id:cid, at:Date.now()});
      state.enrolled = true;
      state.pendingCourse = null;
      try{ updateDash(); }catch(e){}
      try{ window.renderCourses(state.courseFilter, true); }catch(e2){}
    });
  }, 2200);
};

var _tg6 = window.toggleLesson;
window.toggleLesson = function(key){
  _tg6(key);
  safe(function(){
    if(!state.user) return;
    var cid = state.pendingCourse || state.lastCourse || 'circuits';
    var arr = [];
    try{ state.doneLessons.forEach(function(k){ arr.push(k); }); }catch(e){}
    window.saveMyProgress(cid, arr);
    try{ window.renderCourses(state.courseFilter, true); }catch(e2){}
  });
};
var _rs6 = null;
try{ _rs6 = window.restoreSession; }catch(e){}
if(typeof restoreSession==='function'){
  var _origRS = restoreSession;
  restoreSession = function(){
    _origRS();
    safe(function(){
      if(state.user){
        var en = DB.find('enroll', function(e){ return e.email===state.user.email; });
        state.enrolled = en.length>0;
        state.myEnrollments = en;
        /* عزل الكورسات: آخر كورس مشترك به هو المرجع — لا fallback لأول صف progress من كورس آخر */
        if(en.length){ var lastP = en[en.length-1]; var lc = lastP.courseId || lastP.course_id || 'circuits';
          var p6 = DB.one('progress', function(x){ return x.email===state.user.email && x.courseId===lc; });
          if(p6 && p6.done){ state.doneLessons = new Set(p6.done); state.lastCourse = lc; }
        }
      }
    });
  };
}

})();
