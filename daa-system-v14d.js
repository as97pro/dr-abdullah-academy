/* DAA v14d — Udemy rule: clicking a lesson OPENS it, never auto-completes */
(function(){
'use strict';
window.lessonAction=function(key,si){
  try{ if(window.playLesson) return window.playLesson(key); }catch(e){}
  return false;
};
console.log('DAA v14d loaded');
})();