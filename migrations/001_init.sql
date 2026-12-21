create table if not exists operators (
  id text primary key,
  email text unique not null,
  name text not null,
  role text not null check (role in ('operator', 'tech', 'admin')),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id text primary key,
  operator_id text not null references operators(id),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists technicians (
  id text primary key,
  name text not null,
  phone text not null,
  active boolean not null default true
);

create table if not exists immobilizations (
  id text primary key,
  reference text unique not null,
  plate text not null,
  plate_state text not null default 'FL',
  lot_name text not null,
  zone text not null,
  address text not null,
  status text not null check (status in ('BOOTED', 'DISPATCHED', 'TECH_ON_SITE', 'RELEASED')),
  booted_at timestamptz not null,
  notes text,
  photo_notes text,
  fee_cents integer not null default 7800,
  surcharge_cents integer not null default 0,
  release_path text check (release_path in ('ONLINE', 'ON_SITE')),
  dispatched_at timestamptz,
  sla_deadline timestamptz,
  technician_id text references technicians(id),
  tech_eta_minutes integer,
  on_site_at timestamptz,
  released_at timestamptz,
  payment_status text not null default 'UNPAID' check (payment_status in ('UNPAID', 'PAID_ONLINE', 'PAID_ON_SITE')),
  receipt_code text unique,
  created_at timestamptz not null default now()
);

create index if not exists immobilizations_plate_idx on immobilizations (plate);
create index if not exists immobilizations_status_idx on immobilizations (status);

create table if not exists payments (
  id text primary key,
  immobilization_id text not null references immobilizations(id),
  idempotency_key text unique not null,
  amount_cents integer not null,
  surcharge_cents integer not null default 0,
  method text not null check (method in ('CARD_ONLINE', 'CASH_ON_SITE', 'CARD_ON_SITE')),
  status text not null check (status in ('SUCCEEDED', 'DECLINED', 'PENDING')),
  card_last4 text,
  processor text not null default 'north_epx_sandbox',
  processor_ref text,
  decline_reason text,
  created_at timestamptz not null default now()
);

create table if not exists appeals (
  id text primary key,
  appeal_code text unique not null,
  immobilization_id text references immobilizations(id),
  plate text not null,
  reference text,
  reason text not null,
  contact_name text not null,
  contact_email text not null,
  contact_phone text not null,
  evidence_notes text,
  status text not null default 'SUBMITTED',
  created_at timestamptz not null default now()
);

create table if not exists property_inquiries (
  id text primary key,
  property_name text not null,
  contact_name text not null,
  contact_email text not null,
  contact_phone text not null,
  city text not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);
