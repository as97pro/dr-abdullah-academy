/* DAA v14b — resume bar + prev/next nav + openCourse resume */
(function(){
'use strict';
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function P(){ return window.DAA_player||null; }
function st_(){ try{ return window.state||null; }catch(e){ return null; } }
function toast_(m){ try{ if(typeof toast==='function'){ toast(m); return; } if(window.toast){ window.toast(m); return; } }catch(e){} try{ alert(m); }catch(x){} }
window.renderPlayerNav=function(curKey){
  var p=P(); if(!p) return;
  var host=document.getElementById('player-nav'); if(!host) return;
  var nx=p.next(curKey), pv=p.prev(curKey), h='<div class="flex items-center gap-2 flex-wrap">';
  h+=pv?'<button onclick="playLesson(\''+pv.key+'\')" class="font-black text-xs px-4 py-2 rounded-full border-2 border-navy-900 text-navy-900">→ السابق</button>':'<span class="text-xs font-bold text-slate-400">هذا اول درس</span>';
  h+='<button onclick="if(window.toggleLesson)toggleLesson(\''+curKey+'\')" class="font-black text-xs px-4 py-2 rounded-full bg-green-600 text-white">✓ تعليم كمكتمل</button>';
  h+=nx?'<button onclick="playLesson(\''+nx.key+'\')" class="btn-gold font-black text-xs px-4 py-2 rounded-full">التالي ←</button>':'<span class="text-xs font-bold text-green-600">اخر درس — احسنت!</span>';
  host.innerHTML=h+'</div>';
};
window.renderResumeBar=function(){
  var p=P(); if(!p) return;
  var host=document.getElementById('resume-bar'); if(!host) return;
  var s=st_(); if(!s||!s.user){ host.style.display='none'; return; }
  var cur=p.getCur(); if(!cur||!cur.key){ host.style.display='none'; return; }
  var info=null; try{ info=window.__lessonInfo?window.__lessonInfo(cur.key):null; }catch(e){}
  if(!info){ host.style.display='none'; return; }
  var mode=p.getResumeMode();
  host.style.display='flex';
  host.innerHTML='<div class="flex-1 text-sm font-black">اكمل من حيث توقفت: <span class="text-electric-600">'+esc(info.l.t)+'</span></div>'
    +'<div class="flex items-center gap-2">'
    +'<select onchange="if(window.DAA_player)DAA_player.setResumeMode(this.value)" class="text-xs font-bold border-2 border-slate-200 rounded-full px-3 py-1.5">'
    +'<option value="auto-resume"'+(mode==='auto-resume'?' selected':'')+'>استئناف تلقائي</option>'
    +'<option value="ask"'+(mode==='ask'?' selected':'')+'>اسالني دائما</option>'
    +'<option value="from-start"'+(mode==='from-start'?' selected':'')+'>ابدأ من الاول</option>'
    +'</select>'
    +'<button onclick="playLesson(\''+cur.key+'\')" class="btn-gold font-black text-xs px-5 py-2 rounded-full">استئناف</button>'
    +'<button onclick="document.getElementById(\'resume-bar\').style.display=\'none\'" class="text-xs font-bold text-slate-400">اخفاء</button>'
    +'</div>';
};
window.openCourse=function(id){
  try{ if(typeof go==='function') go('detail'); }catch(e){}
  setTimeout(function(){
    try{
      var p=P(); if(!p) return;
      var mode=p.getResumeMode(), cur=p.getCur();
      if(mode==='from-start'){ var f=p.flatKeys(); if(f.length) playLesson(f[0].key); return; }
      if(cur&&cur.key&&mode==='auto-resume'){ playLesson(cur.key); toast_('اهلا بعودتك — اكملنا من اخر درس فتحته.'); return; }
      if(cur&&cur.key&&mode==='ask'){ renderResumeBar(); toast_('اختر: استئناف ام ابدأ من اي درس بالاسفل.'); return; }
      var f2=p.flatKeys(); if(f2.length) playLesson(f2[0].key);
    }catch(e){}
  },250);
};
console.log('DAA v14b loaded');
})();