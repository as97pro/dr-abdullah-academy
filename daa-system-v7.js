/* DAA v7 - FIX enroll+progress persistence */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
if(typeof TBL!=='undefined'){ TBL.progress='daa_progress_v1'; }
function cid(){ return (typeof state!=='undefined'&&(state.pendingCourse||state.lastCourse))||'circuits'; }
function em(){ return (state.user&&state.user.email||'').toLowerCase(); }
function isEn(email,c){ return !!DB.one('enroll',function(e){ return (e.email||'').toLowerCase()===email&&(e.courseId===c||e.course_id===c); }); }
function saveEnroll(email,c,via){
  if(!DB.one('enroll',function(e){ return (e.email||'').toLowerCase()===email&&(e.courseId===c||e.course_id===c); })){
    DB.insert('enroll',{email:email,courseId:c,course_id:c,at:Date.now(),via:via||'checkout'});
  }
}
function persistProgress(){
  safe(function(){
    if(!state.user) return;
    var c=cid(),arr=[]; try{ state.doneLessons.forEach(function(k){arr.push(k);}); }catch(e){ arr=Array.from(state.doneLessons||[]); }
    var pct=0; try{ pct=(typeof courseProgressPct==='function')?courseProgressPct():0; }catch(e){}
    var ex=DB.one('progress',function(x){ return (x.email||'').toLowerCase()===em()&&x.courseId===c; });
    if(ex) DB.update('progress',ex.id,{done:arr,pct:pct,at:Date.now()});
    else DB.insert('progress',{email:em(),courseId:c,done:arr,pct:pct,at:Date.now()});
  });
}
function loadProgress(){
  safe(function(){
    if(!state.user) return;
    var ens=DB.find('enroll',function(e){ return (e.email||'').toLowerCase()===em(); });
    state.enrolled=ens.length>0; state.myEnrollments=ens;
    if(ens.length){ var last=ens[ens.length-1]; state.lastCourse=last.courseId||last.course_id||'circuits'; }
    var c=cid(),p=DB.one('progress',function(x){ return (x.email||'').toLowerCase()===em()&&x.courseId===c; });
    if(!p) p=DB.one('progress',function(x){ return (x.email||'').toLowerCase()===em()&&x.course_id===c; });
    /* عزل الكورسات: أُلغي fallback بلا courseId — كان يسرب دروس كورس إلى آخر */
    if(p&&p.done&&p.done.length){ state.doneLessons=new Set(p.done); if(p.courseId) state.lastCourse=p.courseId; }
  });
}
window.DAA7={persist:persistProgress,load:loadProgress,isEn:isEn,save:saveEnroll,cid:cid};
function refreshDetail(){
  safe(function(){
    var enrolled=state.user&&isEn(em(),'circuits');
    var btns=document.querySelectorAll('#view-detail button');
    for(var i=0;i<btns.length;i++){
      var b=btns[i],t=(b.textContent||''),oc=b.getAttribute('onclick')||'';
      if(oc.indexOf('goCheckout')>-1||t.indexOf('اشترك الآن')>-1){
        if(enrolled){ b.textContent='✅ تم الاشتراك — أكمل التعلم'; b.setAttribute('onclick',"go('detail');toast('أهلاً بعودتك! أكمل من حيث توقفت.')"); b.className='w-full font-black text-white py-3.5 rounded-2xl mt-4 text-lg bg-green-600'; }
        else{ b.textContent='اشترك الآن'; b.setAttribute('onclick','goCheckout()'); b.className='btn-gold w-full font-black text-navy-900 py-3.5 rounded-2xl mt-4 text-lg'; }
      }
      if(t.indexOf('حساب مجاني')>-1&&enrolled){ b.style.display='none'; }
    }
    var hero=document.querySelector('#view-detail .max-w-6xl'),badge=document.getElementById('enroll-badge');
    if(hero&&state.user){
      if(enrolled&&!badge){ var d=document.createElement('div'); d.id='enroll-badge'; d.className='mb-4 bg-green-50 border-2 border-green-500 rounded-2xl px-5 py-3 font-black text-green-700 text-sm'; d.textContent='🎓 أنت مشترك في الدورة — تقدمك محفوظ تلقائياً.'; hero.insertBefore(d,hero.firstChild); }
      else if(!enrolled&&badge){ badge.remove(); }
    }
  });
}
window.refreshDetailEnroll=refreshDetail;
function refreshCards(){
  safe(function(){
    var grid=document.getElementById('courses-grid'); if(!grid) return;
    for(var i=0;i<grid.children.length;i++){
      (function(card){
        var titleEl=card.querySelector('h3'),title=titleEl?titleEl.textContent:'',id='circuits';
        try{ var list=(typeof allCoursesAdmin==='function')?allCoursesAdmin():COURSES; for(var k=0;k<list.length;k++){ if(title&&title.indexOf(list[k].title.slice(0,12))>-1){ id=list[k].id; break; } } }catch(e){}
        var enrolled=state.user&&isEn(em(),id);
        var btns=card.querySelectorAll('button');
        for(var b=0;b<btns.length;b++){
          var t=btns[b].textContent||'';
          if(t.indexOf('اشترك')>-1||t.indexOf('تم الاشتراك')>-1){
            if(enrolled){ var pct=0; try{ pct=myProgress(id).pct||0; }catch(e){ try{ pct=courseProgressPct(); }catch(e2){} } btns[b].textContent='✅ تم الاشتراك ('+pct+'%) — أكمل التعلم'; btns[b].className='font-black py-3 rounded-2xl bg-green-600 text-white col-span-2'; btns[b].setAttribute('onclick',"go('detail')"); }
          }
        }
      })(grid.children[i]);
    }
  });
}
window.completePayment=function(){
  if(!state.user){ toast('أنشئ حسابك أولاً لإتمام الاشتراك.'); openAuth(); return; }
  var m=state.payMethod||'card';
  if(m==='card'){
    var n=document.getElementById('cc-name').value.trim();
    var num=document.getElementById('cc-num').value.replace(/\s/g,'');
    var exp=document.getElementById('cc-exp').value,cvv=document.getElementById('cc-cvv').value;
    if(n.length<3){ toast('أدخل اسم حامل البطاقة.'); return; }
    if(num.length!==16){ toast('رقم البطاقة يجب أن يكون 16 رقماً.'); return; }
    if(!/^(0[1-9]|1[0-2])\/\d{2}$/.test(exp)){ toast('تاريخ الانتهاء بصيغة MM/YY.'); return; }
    if(cvv.length<3){ toast('أدخل رمز CVV.'); return; }
  } else if(m==='paypal'){
    var e2=document.getElementById('pp-email').value.trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e2)){ toast('أدخل بريد PayPal صحيحاً.'); return; }
  } else {
    var ph=document.getElementById('local-phone').value.trim();
    if(!/^01[0-9]{9}$/.test(ph)){ toast('أدخل رقم موبايل مصري صحيح.'); return; }
  }
  var btn=document.getElementById('pay-btn');
  btn.textContent='جارٍ معالجة الدفع الآمن...'; btn.disabled=true;
  var c=cid(); state.lastCourse=c;
  setTimeout(function(){
    saveEnroll(em(),c,m);
    try{ var ex=DB.one('progress',function(x){ return (x.email||'').toLowerCase()===em()&&x.courseId===c; }); if(!ex) DB.insert('progress',{email:em(),courseId:c,done:[],pct:0,at:Date.now()}); }catch(e){}
    state.enrolled=true; state.pendingCourse=null;
    try{ persistSession(em()); }catch(e2){}
    btn.textContent='إتمام الدفع وتفعيل الكورس'; btn.disabled=false;
    try{ updateDash(); }catch(e){} try{ refreshCards(); }catch(e){} try{ refreshDetail(); }catch(e){}
    document.getElementById('success-modal').classList.remove('hidden');
    var bar=document.getElementById('cert-bar'); bar.style.transition='none'; bar.style.width='0%';
    setTimeout(function(){ bar.style.transition='width 2.2s ease'; bar.style.width='100%'; },100);
    toast('✅ تم الدفع والاشتراك بنجاح! الكورس اتفعل على حسابك.');
    setTimeout(function(){
      document.getElementById('success-modal').classList.add('hidden');
      if(certStatus()!=='approved'){ go('my-certs'); toast('الشهادة مقفلة: اطلب مراجعة الدكتور.'); return; }
      var nm=state.user?state.user.name:'الطالب المتميز';
      document.getElementById('cert-name').textContent=nm;
      document.getElementById('cert-code').textContent='رقم التوثيق: ABD-2026-'+Math.floor(100000+Math.random()*899999);
      go('cert'); toast('مبروك '+nm+'! تم إصدار شهادتك.');
    },2600);
  },1200);
};
var _tg7=window.toggleLesson;
window.toggleLesson=function(key){ _tg7(key); safe(function(){ persistProgress(); refreshCards(); }); };
var _la7=window.lessonAction;
window.lessonAction=function(key,si){ _la7(key,si); safe(function(){ persistProgress(); }); };
var _ref7=window.refreshAuthUI;
window.refreshAuthUI=function(){ _ref7(); safe(function(){ if(state.user) loadProgress(); }); };
var _rc7=window.renderCourses;
window.renderCourses=function(f,k){ _rc7(f,k); safe(function(){ refreshCards(); }); };
try{ var _rs7=window.restoreSession; window.restoreSession=function(){ _rs7(); safe(function(){ if(state.user) loadProgress(); }); }; }catch(e){}
document.addEventListener('DOMContentLoaded',function(){ setTimeout(function(){ safe(function(){ if(state.user) loadProgress(); refreshDetail(); refreshCards(); }); },400); });
var _go7=window.go;
window.go=function(v){ _go7(v); if(v==='detail') setTimeout(refreshDetail,80); if(v==='courses') setTimeout(refreshCards,80); };
})();

