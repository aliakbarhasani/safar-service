# Auth Management

این ماژول احراز هویت، ثبت‌نام، OTP، نشست‌ها، JWT، پروفایل و تنظیمات کاربر را پیاده‌سازی می‌کند. لایه‌های domain، application، infrastructure و presentation از هم جدا هستند.

ورودی HTTP در `run-server.js` است. endpointها در `presentation/routes` و آزمون‌های خودکار در `tests` قرار دارند. امضای توکن فقط با کلیدهای RS256 پیکربندی‌شده انجام می‌شود.
