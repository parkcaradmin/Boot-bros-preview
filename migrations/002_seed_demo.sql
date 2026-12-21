insert into technicians (id, name, phone, active) values
  ('tech-marcus', 'Marcus Hale', '954-555-0142', true),
  ('tech-elena', 'Elena Ruiz', '954-555-0188', true),
  ('tech-andre', 'Andre Cole', '954-555-0194', true)
on conflict (id) do nothing;

insert into immobilizations (
  id, reference, plate, plate_state, lot_name, zone, address, status, booted_at,
  notes, photo_notes, fee_cents, surcharge_cents, release_path, dispatched_at,
  sla_deadline, technician_id, tech_eta_minutes, payment_status
) values
  (
    'imm-boot78',
    'BB-BOOT78',
    'BOOT78',
    'FL',
    'Las Olas Riverfront Lot',
    'Zone B-12',
    '200 Las Olas Circle, Fort Lauderdale, FL',
    'BOOTED',
    now() - interval '38 minutes',
    'Unauthorized overnight parking after posted hours. Boot installed on driver-side front wheel.',
    'Photo set: plate close-up, boot latch, posted lot signage, and vehicle overview.',
    7800,
    0,
    null,
    null,
    null,
    null,
    null,
    'UNPAID'
  ),
  (
    'imm-mia404',
    'BB-MIA404',
    'MIA404',
    'FL',
    'Galleria East Garage',
    'Zone G-4',
    '2414 E Sunrise Blvd, Fort Lauderdale, FL',
    'BOOTED',
    now() - interval '21 minutes',
    'Parked in a reserved commercial stall without a permit. Notice left under the wiper.',
    'Photo set: reserved stall stencil, permit board, boot placement, and VIN plate.',
    7800,
    0,
    null,
    null,
    null,
    null,
    null,
    'UNPAID'
  ),
  (
    'imm-ftl911',
    'BB-FTL911',
    'FTL911',
    'FL',
    'Hollywood Beach Pavilion',
    'Zone H-2',
    '101 Johnson St, Hollywood, FL',
    'DISPATCHED',
    now() - interval '54 minutes',
    'Blocking a marked fire lane. Driver requested on-site release; technician already en route.',
    'Photo set: fire-lane marking, boot serial tag, and posted enforcement notice.',
    7800,
    0,
    'ON_SITE',
    now() - interval '12 minutes',
    now() + interval '48 minutes',
    'tech-elena',
    18,
    'UNPAID'
  )
on conflict (id) do nothing;
