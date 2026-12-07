# انتشار دسترسی مرور آموزش و مجوز یک‌بارمصرف تکرار آزمون

## وضعیت انتشار

انتشار کامل انجام شد؛ برای تکرار این انتشار SQL را دوباره اجرا نکنید.

- Supabase migration با HTTP 200 اجرا شد. تابع زندهٔ قبلی پیش از مهاجرت با hotfix ۱۰ ستون/۱۰ مقدار تطبیق داده شد. پس از مهاجرت، جدول مجوز RLS فعال دارد؛ `anon` و `authenticated` دسترسی SELECT ندارند؛ `service_role` دسترسی دارد؛ و اجرای دو RPC فقط برای `service_role` مجاز است.
- `ga-rules` با نسخهٔ 11 منتشر شد؛ `verify_jwt=false` حفظ شد. درخواست unauthenticated به endpoint پاسخ 401 داد.
- PR #14 با commit `2d49230` در `main` ادغام شد. به‌علت secret قدیمی `PANEL_SYNC_TOKEN` گردش‌کار مرکزی شکست خورد؛ با همان build منتشرشده، پنل اعضا به‌صورت دستی به‌روزرسانی شد (`golf-academy-panel` commit `49ecfa1`، Pages run `47804930489` موفق) و بازسازی پنل مدیر جداگانه dispatch شد (run `47804938806` موفق).
- هر دو URL زنده HTTP 200 دادند و نشانگرهای مرور درس، کنترل لاگ ادمین و endpoint مجوز در باندل تأیید شدند.
- smoke test SQL به‌صورت rollback-only با شناسه‌های QA مصنوعی گذشت: مجوز به تلاش مبنا مقید شد، با شروع تازه مصرف شد، resume تلاش فعال را تکرار نکرد و پس از مردودی cooldown برگشت. پس از rollback تعداد user/attempt/grant آزمایشی پایدار صفر بود. هیچ تلاش واقعی عضوی دست‌کاری نشد.

این runbook اکنون سابقه و ترتیب انتشار برای تغییرهای بعدی را ثبت می‌کند. انتشار کامل شامل Supabase، پنل عضو (`panel.puttclub.ir`) و پنل مدیر (`adminpanel.puttclub.ir/academy`) است؛ push شاخهٔ feature به‌تنهایی کافی نیست.

## پیش‌نیاز بررسی

1. شاخهٔ `feature/academy-learning-review-one-time-reset` و تغییرات سه‌گانهٔ زیر را review کنید:
   - `source/js/rules-academy.js`
   - `supabase/functions/ga-rules/index.ts`
   - `supabase/ga_rules_retry_overrides_v1.sql`
2. در Supabase پروژهٔ `iultwqtzvrysugfxwshw`، تعریف زندهٔ `public.ga_rules_start_attempt` را فقط‌خواندنی بگیرید و با migration و `supabase/ga_rules_start_attempt_insert_fix_v1.sql` تطبیق دهید. امضای ورودی، نام/ترتیب ستون‌های `INSERT` (به‌ویژه `question_seconds_list`)، قفل advisory و سطح دسترسی تابع باید با نسخهٔ زنده سازگار باشد. migration تازه تابع را نیز جایگزین می‌کند.
3. تست‌های محلی را اجرا کنید. برای رفتار SQL از حساب QA جدا/آزمون rollback-only استفاده کنید؛ به هیچ‌وجه تلاش واقعی عضو، از جمله تلاش الهام طالبی، نسازید یا تغییر ندهید.

## ترتیب انتشار (فقط پس از تأیید)

1. **SQL:** فایل `supabase/ga_rules_retry_overrides_v1.sql` را یک‌بار در SQL Editor اجرا کنید. این فایل جدول مجوز، قید یکتای مجوز pending، RLS/grants و تابع `ga_rules_start_attempt` را نصب/به‌روزرسانی می‌کند. بررسی پس از اجرا باید تأیید کند: جدول وجود دارد؛ RLS روشن است؛ `anon` و `authenticated` دسترسی مستقیم ندارند؛ `service_role` دسترسی لازم دارد؛ و `EXECUTE` هر دو تابع `ga_rules_start_attempt` و `ga_rules_admin_retry_grant` فقط برای `service_role` مجاز است.
2. **Edge Function:** پس از موفقیت SQL، `supabase/functions/ga-rules/index.ts` را برای تابع `ga-rules` در همان پروژه deploy کنید. Secretها و تنظیم `verify_jwt=false` را تغییر ندهید.
3. **دو پنل زنده:** تغییرات را با PR به `main` ادغام کنید. گردش‌کار `.github/workflows/panel-sync.yml` باید build مستقل را بسازد، آن را به `golf-academy-panel` بفرستد و بازسازی `puttclub-adminpanel` را dispatch کند. هر دو اجرای انتشار و آدرس‌های زنده را جداگانه بررسی کنید؛ `index.html` ویترین عمومی را با خروجی آکادمی جایگزین نکنید.
4. **Smoke test:** ابتدا عضو QA مجاز: بعد از مردودی، مرور همان بخش و صفحات تکمیل‌شده هنگام cooldown در دسترس باشد؛ شروع آزمون بدون مجوز تا پایان cooldown رد شود؛ پس از مجوز ادمین، فقط یک تلاش تازه ساخته و مجوز اتمیک مصرف شود؛ تلاش فعال تازه فقط resume شود و مجوز را مصرف نکند؛ مردودی پس از مصرف، cooldown عادی را بازگرداند. یک درخواست هم‌زمان دوم نباید تلاش اضافی بسازد. رویدادهای `retry_override_granted` و `retry_override_used` باید در پرونده مدیر دیده شوند. درخواست non-admin برای صدور مجوز باید 403 بگیرد.
5. پس از موفقیت، وضعیت صفحات هر دو پنل، نسخهٔ Edge Function و سیاست‌های دیتابیس را ثبت کنید. فقط پس از آن دربارهٔ نشست/رویداد تازهٔ عضو نتیجه‌گیری کنید؛ دادهٔ تاریخی یا هویت کاربر را حدس نزنید.

## طراحی مصرف مجوز

مجوز با `user_id + course_id + section_id` و شناسهٔ تلاش مردودِ مبنا (`based_on_attempt_id`) محدود می‌شود. endpoint مدیر از RPC `ga_rules_admin_retry_grant` استفاده می‌کند؛ این RPC و `ga_rules_start_attempt` یک advisory lock مشترک می‌گیرند تا صدور مجوز به تلاشِ همان لحظه مقید باشد. شروع آزمون فقط مجوزی را می‌پذیرد که به آخرین تلاش ناموفق/منقضی‌شده وصل است؛ سپس آن را با `FOR UPDATE` می‌خواند و تنها پس از درج موفق attempt تازه، `consumed_at` و `attempt_id` را ثبت می‌کند. Resume کردن attempt فعال، خطا یا rollback نباید مجوز را مصرف کند. قید partial-unique اجازهٔ بیش از یک مجوز pending برای همان کاربر/دوره/بخش را نمی‌دهد. پس از مصرف، مدیر فقط با اقدام تازه می‌تواند مجوز دیگری صادر کند.
