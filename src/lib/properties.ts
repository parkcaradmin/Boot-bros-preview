import { SUPPORT_PHONE } from "@/lib/constants";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";
import { isEmail, isPhone, isPlate, normalizePlate, requiredText } from "@/lib/validation";

export type PropertyType = "COMMERCIAL" | "RESIDENTIAL";
export type ServiceMode = "BOOTING_ONLY" | "BOOTING_PLUS_PARKCAR";

export type ManagedProperty = {
  id: string;
  name: string;
  propertyType: PropertyType;
  lotAddress: string;
  city: string;
  spaces: number;
  patrolPreference: string;
  serviceMode: ServiceMode;
  parkcarOptional: boolean;
  revenueSplitBps: number;
};

type PropertyRow = {
  id: string;
  name: string;
  property_type: PropertyType;
  lot_address: string;
  city: string;
  spaces: number;
  patrol_preference: string;
  service_mode: ServiceMode;
  parkcar_optional: boolean;
  revenue_split_bps: number;
};

function mapProperty(row: PropertyRow): ManagedProperty {
  return {
    id: row.id,
    name: row.name,
    propertyType: row.property_type,
    lotAddress: row.lot_address,
    city: row.city,
    spaces: Number(row.spaces),
    patrolPreference: row.patrol_preference,
    serviceMode: row.service_mode,
    parkcarOptional: Boolean(row.parkcar_optional),
    revenueSplitBps: Number(row.revenue_split_bps),
  };
}

export async function submitPropertyInquiry(input: {
  propertyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  city: string;
  notes?: string;
  propertyType?: string;
  lotAddress?: string;
  spaces?: number | string;
  patrolPreference?: string;
  parkcarInterest?: boolean;
}): Promise<{ id: string }> {
  const propertyName = requiredText(input.propertyName, "Property name", 2, 120);
  const contactName = requiredText(input.contactName, "Contact name", 2, 80);
  const contactEmail = requiredText(input.contactEmail, "Contact email", 5, 120);
  const contactPhone = requiredText(input.contactPhone, "Contact phone", 7, 20);
  const city = requiredText(input.city, "City", 2, 80);
  if (!isEmail(contactEmail)) throw new Error("Enter a valid contact email.");
  if (!isPhone(contactPhone)) throw new Error("Enter a valid contact phone.");
  const propertyType = input.propertyType === "RESIDENTIAL" ? "RESIDENTIAL" : input.propertyType === "COMMERCIAL" ? "COMMERCIAL" : "";
  if (!propertyType) throw new Error("Choose Commercial or Residential / HOA / Condo / Apartment.");
  const lotAddress = requiredText(input.lotAddress ?? "", "Lot address", 8, 180);
  const spaces = Number(input.spaces);
  if (!Number.isInteger(spaces) || spaces < 1 || spaces > 20000) {
    throw new Error("Enter the number of parking spaces.");
  }
  const patrolPreference = requiredText(input.patrolPreference ?? "", "Patrol preference", 2, 80);
  const notes = input.notes?.trim() ? requiredText(input.notes, "Notes", 2, 1000) : null;
  const id = newId("prop");
  await sql(
    `insert into property_inquiries (
       id, property_name, contact_name, contact_email, contact_phone, city, notes,
       property_type, lot_address, spaces, patrol_preference, parkcar_interest
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      id,
      propertyName,
      contactName,
      contactEmail,
      contactPhone,
      city,
      notes,
      propertyType,
      lotAddress,
      spaces,
      patrolPreference,
      Boolean(input.parkcarInterest),
    ],
  );
  return { id };
}

export async function listManagedProperties(operatorId: string): Promise<ManagedProperty[]> {
  const rows = await sql<PropertyRow>(
    `select p.*
     from managed_properties p
     join property_memberships m on m.property_id = p.id
     where m.operator_id = $1
     order by p.name`,
    [operatorId],
  );
  return rows.map(mapProperty);
}

export async function requirePropertyAccess(operatorId: string, propertyId: string): Promise<ManagedProperty> {
  const rows = await sql<PropertyRow>(
    `select p.*
     from managed_properties p
     join property_memberships m on m.property_id = p.id
     where m.operator_id = $1 and p.id = $2
     limit 1`,
    [operatorId, propertyId],
  );
  if (!rows[0]) {
    throw Object.assign(new Error("This property is not assigned to your account."), { status: 403 });
  }
  return mapProperty(rows[0]);
}

export async function signPropertyContract(input: {
  operatorId: string;
  propertyId: string;
  signerName: string;
  signerTitle: string;
}): Promise<{ id: string; signedAt: string; revenueSplitBps: number }> {
  const property = await requirePropertyAccess(input.operatorId, input.propertyId);
  const signerName = requiredText(input.signerName, "Signer name", 2, 80);
  const signerTitle = requiredText(input.signerTitle, "Signer title", 2, 80);
  const existing = await sql<{ id: string; signed_at: string | Date }>(
    "select id, signed_at from property_contracts where property_id = $1 order by signed_at desc limit 1",
    [property.id],
  );
  if (existing[0]) {
    const signedAt = existing[0].signed_at instanceof Date ? existing[0].signed_at.toISOString() : new Date(existing[0].signed_at).toISOString();
    return { id: existing[0].id, signedAt, revenueSplitBps: 0 };
  }
  const id = newId("ctr");
  const signedAt = new Date().toISOString();
  await sql(
    `insert into property_contracts (
       id, property_id, property_type, signer_name, signer_title, signed_at, revenue_split_bps, accepted
     ) values ($1,$2,$3,$4,$5,$6,0,true)`,
    [id, property.id, property.propertyType, signerName, signerTitle, signedAt],
  );
  return { id, signedAt, revenueSplitBps: 0 };
}

export async function listContracts(propertyId: string) {
  return sql<{
    id: string;
    signer_name: string;
    signer_title: string;
    signed_at: string | Date;
    property_type: string;
    revenue_split_bps: number;
  }>(
    `select id, signer_name, signer_title, signed_at, property_type, revenue_split_bps
     from property_contracts where property_id = $1 order by signed_at desc`,
    [propertyId],
  );
}

export async function setServiceMode(operatorId: string, propertyId: string, serviceMode: string): Promise<ManagedProperty> {
  await requirePropertyAccess(operatorId, propertyId);
  if (serviceMode !== "BOOTING_ONLY" && serviceMode !== "BOOTING_PLUS_PARKCAR") {
    throw new Error("Choose Booting Only — Standalone or the optional ParkCar add-on.");
  }
  await sql(
    "update managed_properties set service_mode = $2, parkcar_optional = $3 where id = $1",
    [propertyId, serviceMode, serviceMode === "BOOTING_PLUS_PARKCAR"],
  );
  return requirePropertyAccess(operatorId, propertyId);
}

export async function addPermit(input: {
  operatorId: string;
  propertyId: string;
  plate: string;
  unit?: string;
  vehicleNote?: string;
  expiresAt?: string;
}): Promise<{ id: string; plate: string }> {
  await requirePropertyAccess(input.operatorId, input.propertyId);
  const plate = normalizePlate(input.plate);
  if (!isPlate(plate)) throw new Error("Enter a valid license plate.");
  const existing = await sql<{ id: string }>(
    "select id from property_permits where property_id = $1 and plate = $2 and revoked_at is null",
    [input.propertyId, plate],
  );
  if (existing[0]) throw new Error("That plate is already on the active permit list.");
  const id = newId("prm");
  const expires = input.expiresAt?.trim() ? new Date(input.expiresAt).toISOString() : null;
  if (input.expiresAt?.trim() && Number.isNaN(Date.parse(input.expiresAt))) {
    throw new Error("Enter a valid permit expiration date.");
  }
  await sql(
    `insert into property_permits (id, property_id, plate, unit, vehicle_note, expires_at)
     values ($1,$2,$3,$4,$5,$6)`,
    [id, input.propertyId, plate, input.unit?.trim() || null, input.vehicleNote?.trim() || null, expires],
  );
  return { id, plate };
}

export async function importPermitsCsv(operatorId: string, propertyId: string, csv: string): Promise<{ imported: number }> {
  await requirePropertyAccess(operatorId, propertyId);
  const lines = csv.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error("Paste a CSV with at least one plate.");
  const start = lines[0].toLowerCase().startsWith("plate") ? 1 : 0;
  let imported = 0;
  for (const line of lines.slice(start)) {
    const [plate, unit, note, expires] = line.split(",").map((part) => part.trim());
    await addPermit({
      operatorId,
      propertyId,
      plate: plate ?? "",
      unit,
      vehicleNote: note,
      expiresAt: expires,
    });
    imported += 1;
  }
  return { imported };
}

export async function revokePermit(operatorId: string, propertyId: string, permitId: string): Promise<void> {
  await requirePropertyAccess(operatorId, propertyId);
  const updated = await sql<{ id: string }>(
    `update property_permits
     set revoked_at = $3
     where id = $1 and property_id = $2 and revoked_at is null
     returning id`,
    [permitId, propertyId, new Date().toISOString()],
  );
  if (!updated[0]) throw new Error("That permit is not active on this property.");
}

export async function searchPermits(operatorId: string, propertyId: string, query: string) {
  await requirePropertyAccess(operatorId, propertyId);
  const needle = `%${query.trim().toUpperCase()}%`;
  return sql<{
    id: string;
    plate: string;
    unit: string | null;
    vehicle_note: string | null;
    expires_at: string | Date | null;
    revoked_at: string | Date | null;
  }>(
    `select id, plate, unit, vehicle_note, expires_at, revoked_at
     from property_permits
     where property_id = $1
       and ($2 = '%%' or plate like $2 or upper(coalesce(unit, '')) like $2)
     order by created_at desc`,
    [propertyId, query.trim() ? needle : "%%"],
  );
}

export async function plateHasActivePermit(plate: string, lotName: string, address: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `select p.id
     from property_permits p
     join managed_properties m on m.id = p.property_id
     where p.plate = $1
       and p.revoked_at is null
       and (p.expires_at is null or p.expires_at > now())
       and (lower(m.name) = lower($2) or lower(m.lot_address) = lower($3))
     limit 1`,
    [normalizePlate(plate), lotName.trim(), address.trim()],
  );
  return Boolean(rows[0]);
}

export async function addBootAuthorization(input: {
  operatorId: string;
  propertyId: string;
  plate: string;
  signerName: string;
  signerTitle: string;
  authorizedOn: string;
  notes?: string;
}): Promise<{ id: string }> {
  await requirePropertyAccess(input.operatorId, input.propertyId);
  const plate = normalizePlate(input.plate);
  if (!isPlate(plate)) throw new Error("Enter a valid license plate.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.authorizedOn)) throw new Error("Authorization date must be YYYY-MM-DD.");
  const id = newId("authz");
  await sql(
    `insert into boot_authorizations (
       id, property_id, plate, signer_name, signer_title, authorized_on, notes
     ) values ($1,$2,$3,$4,$5,$6,$7)`,
    [
      id,
      input.propertyId,
      plate,
      requiredText(input.signerName, "Signer name", 2, 80),
      requiredText(input.signerTitle, "Signer title", 2, 80),
      input.authorizedOn,
      input.notes?.trim() || null,
    ],
  );
  return { id };
}

export async function listAuthorizations(propertyId: string) {
  return sql<{
    id: string;
    plate: string;
    signer_name: string;
    signer_title: string;
    authorized_on: string | Date;
    notes: string | null;
  }>(
    `select id, plate, signer_name, signer_title, authorized_on, notes
     from boot_authorizations where property_id = $1 order by authorized_on desc, created_at desc`,
    [propertyId],
  );
}

export async function listPropertyBoots(property: ManagedProperty) {
  return sql<{
    reference: string;
    plate: string;
    status: string;
    payment_status: string;
    booted_at: string | Date;
    released_at: string | Date | null;
  }>(
    `select reference, plate, status, payment_status, booted_at, released_at
     from immobilizations
     where property_id = $1
        or lower(lot_name) = lower($2)
        or lower(address) = lower($3)
     order by booted_at desc`,
    [property.id, property.name, property.lotAddress],
  );
}

export function warningSignageSpec(property: ManagedProperty): string {
  return [
    "BOOT BROS. VEHICLE IMMOBILIZATION",
    "WARNING SIGNAGE SPECIFICATION",
    "",
    `Property: ${property.name}`,
    `Type: ${property.propertyType === "COMMERCIAL" ? "Commercial" : "Residential / HOA / Condo / Apartment"}`,
    `Lot address: ${property.lotAddress}, ${property.city}`,
    "",
    "Required posting:",
    "- Place signs at every vehicle entrance and at conspicuous points inside the lot.",
    "- Minimum sign size: 18 inches by 24 inches.",
    "- Background: black. Lettering: safety yellow and white.",
    "- Headline: UNAUTHORIZED VEHICLES WILL BE BOOTED.",
    "- State that immobilization follows Broward County Ordinance § 20-176.19.",
    "- Release fee: Cash & Debit: $78.00 ($0 fee) · Credit Card: $80.34 (3% credit card fee).",
    `- Support: ${SUPPORT_PHONE}.`,
    "",
    "ParkCar Paid Parking, Patrol & FL § 715.075 Citations are optional and are not required to boot with Boot Bros.",
    `Current service mode: ${property.serviceMode === "BOOTING_PLUS_PARKCAR" ? "Booting + Optional ParkCar Patrol & Citations" : "Booting Only — Standalone"}.`,
  ].join("\n");
}
