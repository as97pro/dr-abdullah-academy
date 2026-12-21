/* ============================================================
   daa-config.js — إعدادات المحرك (يُحمَّل قبل v23)
   Engine selection: 'local' (localStorage) | 'supabase'
   لا يحتوي هذا الملف على أي منطق بيانات — فقط إعدادات.
   ============================================================ */
window.DAA_CONFIG = {
  engine: 'local',                 // غيّر إلى 'supabase' بعد إنشاء المشروع وتعبئة المفاتيح
  supabase: {
    url: '',                       // مثال: https://xxxx.supabase.co
    anonKey: ''                    // مفتاح anon العام (آمن مع RLS) — ممنوع service_role
  },
  dualWrite: true,                 // في وضع supabase: اكتب محلياً أيضاً كنسخة احتياطية مؤقتة
  loadSupabaseCDN: true,           // تحميل supabase-js تلقائياً عند اختيار المحرك السحابي
  currency: 'EGP',
  version: 23
};
