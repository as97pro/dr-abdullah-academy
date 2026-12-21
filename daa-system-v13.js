/* DAA v13 — Udemy-style lesson player: current-lesson, resume, prev/next, visited (part 1) */
(function(){
'use strict';
function normE(e){ try{ return window.__normE12?window.__normE12(e):String(e||'').trim().toLowerCase(); }catch(x){ return String(e||'').trim().toLowerCase(); } }
function G(k,fb){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):fb; }catch(e){ return fb; } }
function S(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
var K_CUR='daa_current_lesson_v1', K_VIS='daa_visited_lessons_v1', K_MODE='daa_resume_mode_v1';
// visited: {email:{courseId:{key:timestamp}}} — "شوهد" ≠ "مكتمل"
function readVis(){ return G(K_VIS,{}); }
function writeVis(o){ S(K_VIS,o); }
function markVisited(key,cid){
  try{
    var st=null; try{ st=window.state||null; }catch(e){}
    if(!st||!st.user||!st.user.email) return;
    var em=normE(st.user.email), c=cid||curCid();
    var o=readVis(); if(!o[em]) o[em]={}; if(!o[em][c]) o[em][c]={};
    o[em][c][key]=Date.now(); writeVis(o);
  }catch(e){}
}
function isVisited(key,cid){
  try{
    var st=null; try{ st=window.state||null; }catch(e){}
    if(!st||!st.user||!st.user.email) return false;
    var em=normE(st.user.email), c=cid||curCid(), o=readVis();
    return !!(o[em]&&o[em][c]&&o[em][c][key]);
  }catch(e){ return false; }
}
function curCid(){
  try{ var st=window.state||null; if(st) return st.pendingCourse||st.lastCourse||'circuits'; }catch(e){}
  return 'circuits';
}
// flatten syllabus → ordered list of keys
function flatKeys(){
  try{
    var out=[], sy=null;
    try{ sy=(typeof SYLLABUS!=='undefined')?SYLLABUS:(window.SYLLABUS||null); }catch(e){}
    if(!sy) return out;
    for(var si=0;si<sy.length;si++){ var ls=sy[si].lessons||[]; for(var li=0;li<ls.length;li++) out.push({key:si+'-'+li,si:si,li:li,t:ls[li].t,type:ls[li].type,dur:ls[li].dur,free:!!ls[li].free}); }
    return out;
  }catch(e){ return []; }
}
function getCur(){
  try{
    var st=null; try{ st=window.state||null; }catch(e){}
    var em=(st&&st.user&&st.user.email)?normE(st.user.email):'guest', c=curCid();
    var o=G(K_CUR,{});
    if(o[em]&&o[em][c]) return o[em][c];
  }catch(e){}
  return null;
}
function setCur(key){
  try{
    var st=null; try{ st=window.state||null; }catch(e){}
    var em=(st&&st.user&&st.user.email)?normE(st.user.email):'guest', c=curCid();
    var o=G(K_CUR,{}); if(!o[em]) o[em]={}; o[em][c]={key:key,at:Date.now()}; S(K_CUR,o);
    markVisited(key,c);
  }catch(e){}
}
function getResumeMode(){ try{ return localStorage.getItem(K_MODE)||'auto-resume'; }catch(e){ return 'auto-resume'; } }
function setResumeMode(m){ try{ localStorage.setItem(K_MODE,m); }catch(e){} }
// expose
window.DAA_player={
  getCur:getCur,setCur:setCur,markVisited:markVisited,isVisited:isVisited,
  flatKeys:flatKeys,curCid:curCid,getResumeMode:getResumeMode,setResumeMode:setResumeMode,
  next:function(key){
    var f=flatKeys(), i=-1;
    for(var k=0;k<f.length;k++){ if(f[k].key===key){ i=k; break; } }
    return (i>=0&&i+1<f.length)?f[i+1]:null;
  },
  prev:function(key){
    var f=flatKeys(), i=-1;
    for(var k=0;k<f.length;k++){ if(f[k].key===key){ i=k; break; } }
    return (i>0)?f[i-1]:null;
  }
};
console.log('DAA v13 loaded');
})();