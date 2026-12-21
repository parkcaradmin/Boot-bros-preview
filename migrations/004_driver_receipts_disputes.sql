create table if not exists drivers (
  id text primary key,
  name text not null,
  email text,
  phone text,
  phone_digits text,
  password_hash text not null,
  created_at timestamptz not null default now(),
  check (email is not null or phone_digits is not null)
);

create unique index if not exists drivers_email_idx
  on drivers (lower(email))
  where email is not null;

create unique index if not exists drivers_phone_idx
  on drivers (phone_digits)
  where phone_digits is not null;

create table if not exists driver_sessions (
  id text primary key,
  driver_id text not null references drivers(id),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table immobilizations add column if not exists driver_id text references drivers(id);
alter table immobilizations add column if not exists paid_at timestamptz;
alter table immobilizations add column if not exists physical_receipt_issued boolean not null default false;
alter table immobilizations add column if not exists physical_receipt_number text;

create unique index if not exists immobilizations_physical_receipt_idx
  on immobilizations (physical_receipt_number)
  where physical_receipt_number is not null;

alter table payments add column if not exists driver_id text references drivers(id);

alter table appeals add column if not exists driver_id text references drivers(id);
alter table appeals add column if not exists reason_code text;
alter table appeals add column if not exists details text;
alter table appeals add column if not exists evidence_reference text;
