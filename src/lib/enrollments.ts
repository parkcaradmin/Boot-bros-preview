import { newCode, newId } from "@/lib/ids";
import { sql } from "@/lib/db";
import {
  COMMERCIAL_SUBTYPES,
  CONTACT_ROLES,
  ENROLLMENT_SERVICES,
  RESIDENTIAL_SUBTYPES,
  type EnrollmentService,
  type PropertyCategory,
} from "@/lib/enrollment-options";
import { isEmail, isPhone, requiredText } from "@/lib/validation";

export type { EnrollmentService, PropertyCategory };

export type PropertyEnrollment = {
  id: string;
  reference: string;
  propertyName: string;
  propertyType: PropertyCategory;
  propertySubtype: string;
  lotAddress: string;
  city: string;
  zip: string;
  spaces: number;
  contactName: string;
  contactRole: string;
  contactEmail: string;
  contactPhone: string;
  services: EnrollmentService[];
  notes: string | null;
  status: string;
  createdAt: string;
};

type EnrollmentRow = {
  id: string;
  reference_code: string;
  property_name: string;
  property_type: PropertyCategory;
  property_subtype: string;
  lot_address: string;
  city: string;
  zip: string;
  spaces: number;
  contact_name: string;
  contact_role: string;
  contact_email: string;
  contact_phone: string;
  services: string;
  notes: string | null;
  status: string;
  created_at: string | Date;
};

const ZIP_RE = /^\d{5}(?:-\d{4})?$/;

function subtypesFor(category: PropertyCategory): readonly string[] {
  return category === "COMMERCIAL" ? COMMERCIAL_SUBTYPES : RESIDENTIAL_SUBTYPES;
}

function parseServices(value: unknown): EnrollmentService[] {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  const allowed = new Set<string>(ENROLLMENT_SERVICES.map((service) => service.code));
  const services = [...new Set(raw.map((item) => String(item).trim()).filter(Boolean))];
  if (services.length === 0) throw new Error("Choose at least one service.");
  if (services.some((service) => !allowed.has(service))) {
    throw new Error("Choose services from the Boot Bros. enrollment list.");
  }
  return services as EnrollmentService[];
}

function mapEnrollment(row: EnrollmentRow): PropertyEnrollment {
  return {
    id: row.id,
    reference: row.reference_code,
    propertyName: row.property_name,
    propertyType: row.property_type,
    propertySubtype: row.property_subtype,
    lotAddress: row.lot_address,
    city: row.city,
    zip: row.zip,
    spaces: Number(row.spaces),
    contactName: row.contact_name,
    contactRole: row.contact_role,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    services: parseServices(row.services),
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
  };
}

export async function submitPropertyEnrollment(input: {
  propertyName: string;
  propertyType: string;
  propertySubtype: string;
  lotAddress: string;
  city: string;
  zip: string;
  spaces: number | string;
  contactName: string;
  contactRole: string;
  contactEmail: string;
  contactPhone: string;
  services: unknown;
  notes?: string;
}): Promise<PropertyEnrollment> {
  const propertyName = requiredText(input.propertyName, "Property or community name", 2, 120);
  const propertyType = input.propertyType === "RESIDENTIAL" ? "RESIDENTIAL" : input.propertyType === "COMMERCIAL" ? "COMMERCIAL" : "";
  if (!propertyType) throw new Error("Choose Commercial or Residential.");
  const propertySubtype = requiredText(input.propertySubtype, "Property subtype", 2, 80);
  if (!subtypesFor(propertyType).includes(propertySubtype)) {
    throw new Error("Choose a property subtype that matches the commercial or residential category.");
  }
  const lotAddress = requiredText(input.lotAddress, "Street address", 8, 180);
  const city = requiredText(input.city, "City", 2, 80);
  const zip = requiredText(input.zip, "ZIP", 5, 10);
  if (!ZIP_RE.test(zip)) throw new Error("Enter a 5-digit ZIP code.");
  const spaces = Number(input.spaces);
  if (!Number.isInteger(spaces) || spaces < 1 || spaces > 20000) {
    throw new Error("Enter the approximate number of parking spaces.");
  }
  const contactName = requiredText(input.contactName, "Primary contact name", 2, 80);
  const contactRole = requiredText(input.contactRole, "Role or title", 2, 80);
  if (!CONTACT_ROLES.includes(contactRole as (typeof CONTACT_ROLES)[number])) {
    throw new Error("Choose the contact role or title.");
  }
  const contactEmail = requiredText(input.contactEmail, "Contact email", 5, 120);
  const contactPhone = requiredText(input.contactPhone, "Contact phone", 7, 20);
  if (!isEmail(contactEmail)) throw new Error("Enter a valid contact email.");
  if (!isPhone(contactPhone)) throw new Error("Enter a valid contact phone.");
  const services = parseServices(input.services);
  const notes = input.notes?.trim() ? requiredText(input.notes, "Parking challenge notes", 2, 1000) : null;
  const id = newId("enr");
  const reference = newCode("ENR");
  await sql(
    `insert into property_inquiries (
       id, property_name, contact_name, contact_email, contact_phone, city, notes,
       property_type, lot_address, spaces, patrol_preference, parkcar_interest,
       reference_code, property_subtype, zip, contact_role, services, status
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'SUBMITTED')`,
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
      services.includes("PARKCAR_ADDON") ? "Optional ParkCar add-on requested" : "Direct immobilization agreement",
      services.includes("PARKCAR_ADDON"),
      reference,
      propertySubtype,
      zip,
      contactRole,
      services.join(","),
    ],
  );
  const rows = await sql<EnrollmentRow>(
    `select id, reference_code, property_name, property_type, property_subtype, lot_address, city, zip, spaces,
            contact_name, contact_role, contact_email, contact_phone, services, notes, status, created_at
     from property_inquiries where id = $1`,
    [id],
  );
  if (!rows[0]) throw new Error("Unable to save the property enrollment.");
  return mapEnrollment(rows[0]);
}

export async function listPropertyEnrollments(): Promise<PropertyEnrollment[]> {
  const rows = await sql<EnrollmentRow>(
    `select id, reference_code, property_name, property_type, property_subtype, lot_address, city, zip, spaces,
            contact_name, contact_role, contact_email, contact_phone, services, notes, status, created_at
     from property_inquiries
     where reference_code is not null
     order by created_at desc`,
  );
  return rows.map(mapEnrollment);
}
