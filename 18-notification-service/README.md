# Notification Service

این سرویس رویدادهای مهم سفر را به کانال‌های اعلان از جمله push و SMS مسیریابی می‌کند. انتخاب template و کانال در `application/NotificationRouter.js` انجام می‌شود.

Providerها در `infrastructure/providers` و handlerهای رویداد در `handlers` قرار دارند؛ آزمون router در `tests` است. secrets ارائه‌دهندگان اعلان فقط از environment خوانده شوند.
