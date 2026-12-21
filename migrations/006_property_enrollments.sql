alter table property_inquiries add column if not exists reference_code text;
alter table property_inquiries add column if not exists property_subtype text;
alter table property_inquiries add column if not exists zip text;
alter table property_inquiries add column if not exists contact_role text;
alter table property_inquiries add column if not exists services text;
alter table property_inquiries add column if not exists status text not null default 'SUBMITTED';

create unique index if not exists property_inquiries_reference_idx
  on property_inquiries (reference_code)
  where reference_code is not null;
