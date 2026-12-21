/* DAA v8 — DB integrity + enrollment UI + session + offer (part 1) */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
var OFFER_KEY='daa_offer_ends_v1';
function offerEnds(){
  var v=0; try{ v=+localStorage.getItem(OFFER_KEY)||0; }catch(e){}
  if(!v||v<Date.now()){ v=Date.now()+(47*3600+59*60+12)*1000;
    try{ localStorage.setItem(OFFER_KEY,String(v)); }catch(e){} }
  return v;
}
function tickOffer(){
  var el=document.getElementById('countdown'); if(!el) return;
  var s=Math.max(0,Math.floor((offerEnds()-Date.now())/1000));
  var h=String(Math.floor(s/3600)).padStart(2,'0'),
      m=String(Math.floor(s%3600/60)).padStart(2,'0'),
      ss=String(s%60).padStart(2,'0');
  el.textContent=h+':'+m+':'+ss;
}
setInterval(tickOffer,1000); setTimeout(tickOffer,300);
function normE(e){ return (e||'').trim().toLowerCase(); }
function curE(){ return (window.state&&state.user&&state.user.email)?normE(state.user.email):''; }
function curCid(){ return (state&&(state.pendingCourse||state.lastCourse))||'circuits'; }
window.DAA_enrolled=function(cid){
  if(!window.state||!state.user) return false;
  var em=curE(); cid=cid||curCid();
  return !!DB.one('enroll',function(e){ return normE(e.email)===em&&(e.courseId===cid||e.course_id===cid); });
};
window.DAA_myProgress=function(cid){
  cid=cid||curCid(); var em=curE(); if(!em) return {pct:0,done:[]};
  var p=DB.one('progress',function(x){ return normE(x.email)===em&&x.courseId===cid; });
  if(!p) p=DB.one('progress',function(x){ return normE(x.email)===em&&x.course_id===cid; });
  return p||{pct:0,done:[]};
};
function persistNow(){
  safe(function(){
    if(!state||!state.user) return;
    var c=curCid(),arr=[]; try{ state.doneLessons.forEach(function(k){arr.push(k);}); }catch(e){ arr=Array.from(state.doneLessons||[]); }
    var pct=0; try{ pct=(typeof courseProgressPct==='function')?courseProgressPct():0; }catch(e){}
    var em=curE();
    var ex=DB.one('progress',function(x){ return normE(x.email)===em&&x.courseId===c; });
    if(ex) DB.update('progress',ex.id,{done:arr,pct:pct,at:Date.now()});
    else DB.insert('progress',{email:em,courseId:c,course_id:c,done:arr,pct:pct,at:Date.now()});
  });
}
function restoreNow(){
  safe(function(){
    if(!state||!state.user) return;
    var em=curE();
    var ens=DB.find('enroll',function(e){ return normE(e.email)===em; });
    state.myEnrollments=ens; state.enrolled=ens.length>0;
    if(ens.length){ var last=ens[ens.length-1]; state.lastCourse=last.courseId||last.course_id||'circuits'; }
    state.doneLessons=new Set([]);
    var c=curCid();
    var p=DB.one('progress',function(x){ return normE(x.email)===em&&x.courseId===c; });
    if(!p) p=DB.one('progress',function(x){ return normE(x.email)===em&&x.course_id===c; });
    /* عزل الكورسات: أُلغي fallback بلا courseId — كان يسرب دروس كورس إلى آخر لنفس الحساب */
    if(p&&p.done&&p.done.length){ state.doneLessons=new Set(p.done); if(p.courseId) state.lastCourse=p.courseId; }
  });
}
window.DAA_persist=persistNow; window.DAA_restore=restoreNow;
window.DAA_PAY_METHODS={card:'paymob_card',paypal:'paypal_order',fawry:'fawry_charge',vodafone:'vodafone_ussd'};
window.DAA_sanitize=function(s){ return String(s||'').replace(/[<>"'`]/g,'').trim().slice(0,200); };
console.log('DAA v8 part1 loaded');
})();
