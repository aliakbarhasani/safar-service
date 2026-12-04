# Dispatch Service

این ماژول رانندگان نزدیک و واجد شرایط را پیدا کرده و پیشنهاد سفر را از طریق صف BullMQ به‌ترتیب زمان‌بندی می‌کند. handlerها در `handlers` و queue در `infrastructure` هستند.

آزمون workflow در `tests/dispatch-workflow.test.js` قرار دارد. توقف پیشنهادها با رویدادهای پذیرش یا لغو انجام می‌شود.
