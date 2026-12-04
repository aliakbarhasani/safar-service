# گزارش ممیزی پروژه سفر سرویس

تاریخ بررسی: 2026-12-04

## دامنه

بازبینی مسیرهای ماژول‌ها پس از شماره‌گذاری جدید، importهای runtime، تست‌های backend، lint و build فرانت‌اند، dependency audit، READMEهای ماژول‌ها و فایل‌های سورس تکراری انجام شد. فولدرهای `node_modules`، `.next` و خروجی‌های build در مقایسه‌ی duplicateها کنار گذاشته شدند.

## یافته‌ها و اصلاحات

- مسیرهای import، اسکریپت‌های CI و اسناد اجرایی با نام فعلی پوشه‌های شماره‌دار همگام شدند. گزارش‌های تاریخ‌دار به مسیرهای زمان تهیه‌شان بازگردانده شدند تا snapshot تاریخی تغییر نکند.
- وابستگی‌های نصب‌شده به نام استاندارد `node_modules` بازگردانده شدند؛ پوشه‌ی خالی نبود و محتویات dependencyها حفظ شد.
- تاریخچه‌ی تراکنش کیف‌پول فیلتر ارز را در SQL اعمال نمی‌کرد و count صفحه‌بندی نیز ارز را نادیده می‌گرفت. هر دو query اکنون فیلترهای bind‌شده‌ی ارز/type دارند و تست مستقیم DAL اضافه شده است.
- currency validation از ارز پیکربندی‌شده و فهرست runtime استاندارد استفاده می‌کند و فهرست runtime یک بار cache می‌شود؛ ارز یا نرخ جدیدی hardcode نشده است.
- 30 پوشه‌ی شماره‌دار با README پوشش داده شدند؛ READMEهای جاافتاده مطابق entrypoint و ساختار واقعی ماژول نوشته شدند.
- دو کپی byte-identical از نمونه تنظیمات Continue حذف شد؛ یک نمونه باقی است. اسکن نهایی سورس و مستندات duplicate دقیق دیگری پیدا نکرد.
- فایل‌های `swagger-jsdoc` و `swagger-ui-express` در کد استفاده نمی‌شدند و dependencyهای زنجیره‌ی آسیب‌پذیر glob/minimatch را وارد می‌کردند؛ از root dependencies حذف شدند.
- نسخه‌ی `qs` با override سازگار وصله شد. audit ریشه به صفر vulnerability رسید.
- dependency قدیمی `next-pwa` با Serwist 9.6 جایگزین شد. worker تایپ‌شده اضافه، production build روی webpack تنظیم، artifact workbox قدیمی حذف و خروجی‌های PWA تولیدی از Git ignore شدند.
- خطاهای lint و TypeScript فرانت‌اند اصلاح شدند: `any`های غیرضروری، state sync داخل effect، component تو‌در‌تو در render، import CommonJS و تایپ‌های ناقص.

## راستی‌آزمایی

- `npm test`: **59 suite پاس، 491 تست پاس**.
- `npm audit`: **0 vulnerability** در root workspace.
- `npm --prefix 26-client-web audit`: **0 vulnerability**.
- `npm --prefix 26-client-web run lint`: بدون خطا یا هشدار.
- `npm --prefix 26-client-web run build`: موفق؛ 14 route تولید شد و worker Serwist bundle شد.
- بارگذاری `01-core-system/app` موفق بود؛ Redis و PostgreSQL محلی در آن بررسی در دسترس نبودند و پیام degraded-mode ثبت شد.
- ممیزی فولدر: **30 ماژول شماره‌دار، 0 README مفقود**.
- اسکن hash سورس: **0 گروه duplicate دقیق** پس از حذف دو کپی Continue.
- `get_errors`: بدون خطای compile/diagnostic.

## موارد باقی‌مانده

Jest پس از اجرای عادی هنوز پیام کلی «Jest did not exit one second after the test run» را چاپ می‌کند؛ اجرای `--detectOpenHandles` همه‌ی تست‌ها را پاس کرد و stack مشخصی برای handle باقی‌مانده ارائه نکرد. همچنین اتصال Redis/PostgreSQL محلی در بارگذاری core در دسترس نبود، ولی suite کامل در این اجرا پاس شد.

## محدوده مالی

تغییرات مالی به فیلتر تاریخچه و validation ارز محدود بود؛ هیچ مبلغ، نرخ، ارز یا منطق تسویه جدیدی اضافه یا تغییر داده نشد.
