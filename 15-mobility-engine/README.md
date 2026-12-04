# Mobility Engine

این ماژول چرخه‌ی سفر را از ایجاد تا پذیرش، رسیدن، شروع، تکمیل و لغو مدیریت می‌کند. ماشین حالت در domain، use caseها در application و PostgreSQL/Redis adapters در infrastructure قرار دارند.

API از طریق `02-api-gateway` ارائه می‌شود. آزمون‌های واحد، یکپارچگی و concurrency در `tests` هستند؛ انتقال‌های حالت باید از ماشین حالت canonical عبور کنند.
