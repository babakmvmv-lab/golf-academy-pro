# انتشار لاگ فعالیت و خطاهای آکادمی

این تغییر نیازمند **مهاجرت SQL، انتشار Edge Function و اصلاح تابع SQL شروع آزمون** است؛ انتشار پنل به‌تنهایی کافی نیست.

## ترتیب انتشار

1. در Supabase پروژهٔ `iultwqtzvrysugfxwshw` → SQL Editor، فایل `supabase/ga_rules_activity_log_v1.sql` را یک‌بار اجرا کنید. جدول فقط از Edge Function با service role نوشته/خوانده می‌شود؛ دسترسی `anon` و `authenticated` عمداً بسته است.
2. Edge Functions → `ga-rules`، کد `supabase/functions/ga-rules/index.ts` را جایگزین و Deploy کنید (یا از CLI متصل به همان پروژه اجرا کنید: `supabase functions deploy ga-rules --project-ref iultwqtzvrysugfxwshw`). هیچ secret یا JWT setting را تغییر ندهید.
3. **رفع خطای شروع آزمون:** فایل `supabase/ga_rules_start_attempt_insert_fix_v1.sql` را هم در SQL Editor اجرا کنید. تعریف قبلی تابع `ga_rules_start_attempt` یک مقدار اضافه (`p_question_seconds`) را بدون ستون مقصد در `INSERT` می‌فرستاد؛ نسخهٔ اصلاحی `question_seconds_list` را به فهرست ستون‌ها اضافه می‌کند. این خطا قبل از ساخت attempt رخ می‌دهد و برای همهٔ اعضا اثر دارد.
4. این commit را به `main` ادغام کنید. گردش‌کار `.github/workflows/panel-sync.yml` بیلد را به `panel.puttclub.ir` می‌فرستد و بازسازی `/academy` در `adminpanel.puttclub.ir` را dispatch می‌کند.
5. در صفحهٔ لاگ اعضا، «به‌روزرسانی» را بزنید و یک حساب آزمایشیِ مجاز را بررسی کنید. تست بدون احراز هویت نباید بتواند دادهٔ رویدادها را بخواند.

## رویدادهای ذخیره‌شده

ورود به دوره، بازشدن بخش، شروع/مرور صفحه، تکمیل صفحه، اعلام قصد ورود به آزمون، درخواست شروع و شروع موفق آزمون، پاسخ‌های خطای HTTP/API و خطاهای مرورگر/دوربین در خط زمانی عضو ثبت می‌شوند. خطاهای پاسخ‌شدهٔ Edge Function به همراه عملیات، وضعیت HTTP و پیام خطا ثبت می‌شوند. خطاهای شبکه‌ای‌ای که اصلاً به سرور نمی‌رسند قابل ثبت سرور نیستند؛ خطاهای مرورگرِ قابل‌تشخیص به‌صورت best-effort گزارش می‌شوند.

لاگ تاریخیِ قبل از اجرای مهاجرت قابل بازسازی نیست. پیشرفت قدیمیِ `ga_rules_progress` نیز برای مدیر در گزارش نمایش داده می‌شود؛ رویدادهای جزئی قبل از روشن‌شدن logging وجود ندارند.
