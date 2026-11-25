-- Where a shop ships from (promotion: "From Addis Ababa", "From abroad"). Default: Sodo, so every existing shop is unchanged.
alter table shops add column origin varchar(20) not null default 'SODO';
alter table shops add column origin_city varchar(80);
alter table shops add constraint shops_origin_check check (origin in ('SODO', 'ADDIS_ABABA', 'OTHER_ETHIOPIA', 'ABROAD'));
