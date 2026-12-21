<div dir="rtl">

# أكاديمية د. عبدالله — Dr. Abdullah Academy

واجهة ويب عربية (RTL) متكاملة لبرامج الهندسة الكهربائية بإشراف **د. عبدالله محمود — جامعة القاهرة**.
صفحة واحدة تفاعلية تعرض البرامج الأكاديمية، المحاضرات، الاختبارات المصححة، شهادة إتمام برمز تحقق،
لوحة تحكم للمدرّس، ومعامل تفاعلية — بواجهة هادئة بألوان الكحلي والذهبي والورقي.

**الرابط المباشر:** https://as97pro.github.io/dr-abdullah-academy/

![أكاديمية د. عبدالله](screenshot.jpg)

## البرامج (6)
| الكود | البرنامج |
| --- | --- |
| EE 201 | تحليل الدوائر الكهربائية — AC/DC |
| EE 305 | الآلات الكهربائية |
| EE 410 | أنظمة القوى والحماية |
| EE 320 | التحكم الآلي (Classic + PLC) |
| EE 415 | الطاقة الشمسية |
| EE 210 | MATLAB و Simulink |

## أبرز ما في الموقع
- صفحة رئيسية بلوحة دائرة RLC متوالية (الممانعة، الرنين، معامل القدرة).
- 6 برامج أكاديمية بتفاصيل المحاضرات والاختبارات والشهادات.
- اختبارات تفاعلية مصححة، وشهادة إتمام مع رمز QR صفحة تحقق عامة.
- معمل محاكاة RLC، ومحدد المسار المهني (Career Track Finder).
- سلة رغبات، متابعة المشاهدة، والوضع الليلي.
- لوحة تحكم تجريبية للمدرّس (10 تبويبات لإدارة المحتوى والطلاب).

## تنويه مهم
هذا المشروع **نموذج أولي تفاعلي للواجهة الأمامية (Front-end Prototype)**:
- الدفع، تسجيل الدخول بحساب Google، الشهادات، ولوحة التحكم كلها **محاكاة تعمل في المتصفح** ولا تتصل بأي خادم حقيقي.
- جميع البيانات تُحفظ محليًا في `localStorage` الخاص بالمتصفح فقط، ولا تُرسل إلى أي جهة.
- لا توجد مفاتيح أو أسرار؛ إعدادات Supabase فارغة (`engine: 'local'`).

## التشغيل محليًا
افتح `index.html` مباشرة في المتصفح، أو شغّل خادمًا ثابتًا بسيطًا:

```bash
python -m http.server 8080
# ثم افتح http://localhost:8080
```

> يحتاج المتصفح إلى اتصال بالإنترنت لتحميل الخطوط (IBM Plex Sans Arabic + Noto Naskh Arabic) وأيقونات Font Awesome و Tailwind CDN.

## التقنيات
HTML5 · CSS3 (متغيرات Design Tokens) · JavaScript (Vanilla) · Tailwind Play CDN · Font Awesome 6 · Google Fonts.

## بنية الملفات
```
index.html            # الصفحة الرئيسية (SPA — توجيه بالهاش)
academy-ui.css        # التصميم الأساسي (Design System)
daa-*.js              # وحدات التطبيق (البيانات، الطلاب، المدرّس، المدفوعات التجريبية، الشهادات، …)
screenshot.jpg        # لقطة من الموقع
tests/smoke.test.mjs  # اختبارات دخان (node --test)
.nojekyll             # لتعطيل Jekyll على GitHub Pages
```

## الاختبارات

```bash
node --test tests/smoke.test.mjs
```

## الترخيص
© 2026 د. عبدالله محمود — جميع الحقوق محفوظة. المشروع معروض لأغراض العرض في معرض الأعمال (Portfolio)؛ يُرجى عدم إعادة النشر أو الاستخدام التجاري دون إذن.

</div>

---

## English overview

**Dr. Abdullah Academy** is an Arabic-first, RTL single-page web app for electrical engineering programs
(supervised by Dr. Abdullah Mahmoud, Cairo University): six programs, interactive exams, simulated
checkout/enrollment, certificates with a public verification page, an RLC simulation lab, a career
track finder, dark mode, and a demo instructor dashboard.

> **Note:** This is a front-end prototype. Payments, Google sign-in, certificates, and the admin console
> are simulated in the browser; all data is stored in `localStorage` only. No backend, no secrets.

**Live:** https://as97pro.github.io/dr-abdullah-academy/

Run locally by opening `index.html` or serving the folder (`python -m http.server 8080`).
