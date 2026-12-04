# Audit Service

این ماژول رویدادهای audit را به repository ذخیره‌سازی متصل می‌کند تا تغییرات امنیتی و عملیاتی قابل پیگیری باشند.

handlerها در `handlers`، دسترسی داده در `infrastructure` و آزمون انتقال context در `tests` قرار دارند. رکوردهای audit باید append-only بمانند.
