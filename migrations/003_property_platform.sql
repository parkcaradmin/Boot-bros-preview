do $$
declare
  constraint_name text;
begin
  select conname into constraint_name
  from pg_constraint
  where conrelid = 'operators'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) ilike '%role%';
  if constraint_name is not null then
    execute format('alter table operators drop constraint %I', constraint_name);
  end if;
end $$;

alter table operators
  add constraint operators_role_check check (
    role in (
      'operator',
      'tech',
      'field_tech',
      'admin',
      'property_manager',
      'leasing_agent',
      'hoa_manager'
    )
  );

alter table operators add column if not exists technician_id text references technicians(id);

create table if not exists app_settings (
  key text primary key,
  value text not null
);

create table if not exists managed_properties (
  id text primary key,
  name text not null,
  property_type text not null check (property_type in ('COMMERCIAL', 'RESIDENTIAL')),
  lot_address text not null,
  city text not null,
  spaces integer not null,
  patrol_preference text not null,
  service_mode text not null default 'BOOTING_ONLY' check (service_mode in ('BOOTING_ONLY', 'BOOTING_PLUS_PARKCAR')),
  parkcar_optional boolean not null default false,
  revenue_split_bps integer not null default 0 check (revenue_split_bps = 0),
  created_at timestamptz not null default now()
);

create table if not exists property_memberships (
  property_id text not null references managed_properties(id),
  operator_id text not null references operators(id),
  primary key (property_id, operator_id)
);

create table if not exists property_contracts (
  id text primary key,
  property_id text not null references managed_properties(id),
  property_type text not null,
  signer_name text not null,
  signer_title text not null,
  signed_at timestamptz not null,
  revenue_split_bps integer not null default 0 check (revenue_split_bps = 0),
  accepted boolean not null default true
);

alter table property_inquiries add column if not exists property_type text;
alter table property_inquiries add column if not exists lot_address text;
alter table property_inquiries add column if not exists spaces integer;
alter table property_inquiries add column if not exists patrol_preference text;
alter table property_inquiries add column if not exists parkcar_interest boolean not null default false;

create table if not exists property_permits (
  id text primary key,
  property_id text not null references managed_properties(id),
  plate text not null,
  unit text,
  vehicle_note text,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists property_permits_active_plate_idx
  on property_permits (property_id, plate)
  where revoked_at is null;

create table if not exists boot_authorizations (
  id text primary key,
  property_id text not null references managed_properties(id),
  plate text not null,
  signer_name text not null,
  signer_title text not null,
  authorized_on date not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists payment_intents (
  token text primary key,
  reference text not null,
  created_at timestamptz not null default now(),
  consumed_at timestamptz
);

alter table immobilizations add column if not exists property_id text references managed_properties(id);
