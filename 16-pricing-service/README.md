# Pricing Service

این سرویس کرایه را با داده‌های قیمت‌گذاری و وضعیت عرضه/تقاضا محاسبه می‌کند. use caseها در `application` و ذخیره‌سازی quote و tracking در `infrastructure` هستند.

آزمون‌های محاسبه کرایه و tracker در `tests` قرار دارند. نرخ‌ها و ضرایب باید از configuration/store خوانده شوند، نه از ثابت‌های داخل منطق.
