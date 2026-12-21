/* DAA v14c — syllabus enhance: visited badge + current highlight + row click */
(function(){
'use strict';
function P(){ return window.DAA_player||null; }
try{
  var orig=null; try{ orig=(typeof renderSyllabus==='function')?renderSyllabus:null; }catch(e){}
  if(orig){
    window.renderSyllabus=function(){
      orig();
      try{
        var p=P(); if(!p) return;
        var cur=p.getCur(), curKey=cur&&cur.key?cur.key:null;
        var accs=document.querySelectorAll('#syllabus-box .accordion-item');
        accs.forEach(function(acc,si){
          var rows=acc.querySelectorAll('.flex.items-center.gap-3.py-3');
          rows.forEach(function(r,li){
            var key=si+'-'+li;
            r.setAttribute('data-lkey',key);
            try{
              if(p.isVisited(key)&&!r.querySelector('.vis-badge')){
                var tt=r.querySelector('.flex-1'); if(tt){ var b=document.createElement('span'); b.className='vis-badge text-[10px] font-black bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full mr-2'; b.textContent='شوهد'; tt.appendChild(b); }
              }
            }catch(e){}
            if(curKey===key){ r.classList.add('bg-electric-50','rounded-xl','px-2'); }
            try{
              if(!r.getAttribute('data-bound')){ r.setAttribute('data-bound','1'); r.style.cursor='pointer';
                r.addEventListener('click',function(ev){ if(ev.target.closest('button')) return; try{ playLesson(key); }catch(e){} });
              }
            }catch(e){}
          });
        });
        try{ if(window.renderResumeBar) renderResumeBar(); }catch(e){}
        try{ if(curKey&&window.renderPlayerNav) renderPlayerNav(curKey); }catch(e){}
      }catch(e){}
    };
  }
}catch(e){}
console.log('DAA v14c loaded');
})();