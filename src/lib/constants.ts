export const RELEASE_FEE_CENTS = 7800;
export const CARD_SURCHARGE_CENTS = 0;
export const CREDIT_CARD_FEE_RATE = 0.03;
export const SLA_MINUTES = 60;
export const SUPPORT_PHONE = "954-765-4400";
export const SUPPORT_PHONE_TEL = "+19547654400";
export const SUPPORT_EMAIL = "bootbrossupport@gmail.com";
export const COUNTY = "Broward County, FL";
export const ORDINANCE = "Broward County Ordinance § 20-176.19";
export const PROCESSOR_NAME = "North.com EPX Sandbox";
export const SESSION_COOKIE = "bb_session";
export const SESSION_HOURS = 12;
export const DISPUTE_WINDOW_DAYS = 15;
export const PHYSICAL_RECEIPT_NOTICE =
  "You will also receive a physical receipt from the Boot Bros. technician upon arrival and boot removal.";

export const DRIVER_LINKS = [
  { href: "/", label: "Release Boot" },
  { href: "/track", label: "Track Tech" },
  { href: "/appeals", label: "Appeals" },
  { href: "/commercial", label: "Commercial Properties" },
  { href: "/residential", label: "Residential Properties" },
  { href: "/enroll", label: "Enroll Your Property" },
  { href: "/properties", label: "Property Overview" },
  { href: "/support", label: "Support" },
  { href: "/terms", label: "Terms & Conditions" },
] as const;

export const DEMO_PLATES = ["BOOT78", "MIA404", "FTL911"] as const;
