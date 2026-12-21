/* DAA v12c — DAA_DB adapter + Supabase migration SQL (part 3 of 3) */
(function(){
'use strict';
function safe(fn){ try{ var r=fn(); return (typeof r==="function" ? r : function(){}); }catch(e){ return function(){}; } }
safe(function(){
  var KNOWN={}; try{ if(typeof TBL!=='undefined'){ for(var k in TBL) KNOWN[k]=TBL[k]; } }catch(e){}
  window.DAA_DB={
    backend:'localStorage', tables:KNOWN,
    sqlTables:{users:'users',session:'sessions',enroll:'enrollments',progress:'progress',exams:'exams',attempts:'attempts',grades:'grades',reqs:'cert_requests',courses:'courses_custom',overrides:'course_overrides',audit:'audit_log',verify:'verify_codes'},
    setBackend:function(n){ this.backend=n; return this.backend; },
    migrateSQL:function(){
      return '-- DAA Supabase schema (user_id = auth.uid())\n'
      +'create table users (id uuid primary key default gen_random_uuid(), email text unique not null, name text, provider text, verified boolean default false, joined bigint);\n'
      +'create table enrollments (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id), email text, course_id text, at bigint);\n'
      +'create table progress (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id), email text, course_id text, done jsonb, pct int default 0, at bigint, unique(user_id,course_id));\n'
      +'create table attempts (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id), exam_id text, answers jsonb, score int, at bigint);\n'
      +'create table grades (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id), exam_id text, score int, reviewed boolean default false, at bigint);\n'
      +'create table cert_requests (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id), email text, progress int, quiz_score int, status text default \'pending\', date bigint);';
    }
  };
  });
console.log('DAA v12c loaded');
})();
