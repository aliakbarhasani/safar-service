# RBAC Service

این ماژول permissionها، سیاست‌های authorization، middleware و audit مجوزها را مدیریت می‌کند. use caseها و entityها در domain/application، repositoryها در infrastructure و routeها در presentation قرار دارند.

آزمون‌های مجوز، امنیت JWT و audit در `tests` هستند. نقش‌ها و مجوزها باید از repository/config مدیریت شوند، نه از فهرست‌های تکراری در سرویس‌های دیگر.
