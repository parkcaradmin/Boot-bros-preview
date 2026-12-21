alter table immobilizations add column if not exists vehicle_make text;
alter table immobilizations add column if not exists vehicle_model text;
alter table immobilizations add column if not exists vehicle_color text;
alter table immobilizations add column if not exists immobilization_reason text;
alter table immobilizations add column if not exists payment_funding text;
alter table immobilizations add column if not exists card_bin text;

alter table payments add column if not exists card_bin text;
alter table payments add column if not exists card_funding text;

update immobilizations
set immobilization_reason = notes
where immobilization_reason is null and notes is not null;

update immobilizations
set vehicle_make = 'Toyota', vehicle_model = 'Camry', vehicle_color = 'Silver',
    immobilization_reason = coalesce(immobilization_reason, 'Unauthorized overnight parking after posted hours.')
where id = 'imm-boot78';

update immobilizations
set vehicle_make = 'Honda', vehicle_model = 'Civic', vehicle_color = 'Blue',
    immobilization_reason = coalesce(immobilization_reason, 'Parked in a reserved stall without a permit.')
where id = 'imm-mia404';

update immobilizations
set vehicle_make = 'Ford', vehicle_model = 'F-150', vehicle_color = 'White',
    immobilization_reason = coalesce(immobilization_reason, 'Blocking a marked fire lane.')
where id = 'imm-ftl911';
