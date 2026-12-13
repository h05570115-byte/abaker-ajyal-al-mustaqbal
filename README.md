# عباقرة أجيال المستقبل — ملفات المشروع الكاملة

حزمة مشروع متكاملة بواجهة عربية RTL وتصميم مظلم بلمسات ذهبية (`#fbbf24`) وسماوية (`#22d3ee`)، مع ربط مباشر بـ **Supabase** عبر `VITE_SUPABASE_URL` و `VITE_SUPABASE_PUBLISHABLE_KEY` والاشتراك في التحديثات اللحظية لجدول `competition_settings`.

## خطوات التشغيل السريعة
1. ثبّت الحزم:
   ```bash
   npm install
   ```
2. أنشئ ملف `.env` انطلاقاً من `.env.example` وضع قيم مشروعك على Supabase:
   ```bash
   VITE_SUPABASE_URL=https://cphibvbmzuyhfssdqoxf.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=ضع_المفتاح_العام_هنا
   ```
3. نفّذ أوامر `supabase/schema.sql` داخل SQL Editor في Supabase لضمان وجود جدول `competition_settings` وسياسة `SELECT` وتفعيل Realtime.
4. شغّل المشروع محلياً:
   ```bash
   npm run dev
   ```
