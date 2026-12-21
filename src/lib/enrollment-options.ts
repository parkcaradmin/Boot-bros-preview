export const PROPERTY_CATEGORIES = ["COMMERCIAL", "RESIDENTIAL"] as const;
export type PropertyCategory = (typeof PROPERTY_CATEGORIES)[number];

export const COMMERCIAL_SUBTYPES = [
  "Retail Plaza",
  "Office/Medical",
  "Mixed-Use",
  "Restaurant/Hospitality",
  "Private Lot",
] as const;

export const RESIDENTIAL_SUBTYPES = ["HOA/Condo", "Apartment Community", "Townhome Community"] as const;

export const CONTACT_ROLES = [
  "Owner",
  "Property Manager",
  "HOA Board Member",
  "Facilities Director",
  "Leasing Manager",
  "Other",
] as const;

export const ENROLLMENT_SERVICES = [
  {
    code: "DIRECT_IMMOBILIZATION",
    label: "Direct Immobilization Agreement",
  },
  {
    code: "PERMIT_WHITELISTS",
    label: "Resident/Tenant Permit Whitelists",
  },
  {
    code: "SIGNAGE_REVIEW",
    label: "Broward Signage Compliance Review",
  },
  {
    code: "PARKCAR_ADDON",
    label: "Optional ParkCar Patrol & Citations Add-on",
  },
] as const;

export type EnrollmentService = (typeof ENROLLMENT_SERVICES)[number]["code"];

export const ENROLLMENT_NEXT_STEPS = [
  "Boot Bros. reviews the enrollment and contacts the property team.",
  "A site and signage compliance check confirms posted notice for the lot.",
  "The property signs a direct immobilization agreement and sets up the permit whitelist.",
  "Active enforcement begins after the agreement and whitelist are in place.",
] as const;

export function serviceLabel(code: string): string {
  return ENROLLMENT_SERVICES.find((service) => service.code === code)?.label ?? code;
}
