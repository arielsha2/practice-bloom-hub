-- Receipt tracking for coaching payments. Receipts are issued by hand in the accountant's system (WeBenefit has no
-- public API), so the admin records here that a receipt was issued and its number; a paid payment without a receipt
-- shows on the /admin/coaching attention list. Rows that existed before this column count as "no receipt yet".
alter table public.coaching_payments add column if not exists receipt_issued boolean not null default false;
alter table public.coaching_payments add column if not exists receipt_number text;
