export const CONSUMER_PROTECTION_PHONE = "954-357-5350";
export const PRICING_LINE = "Cash & Debit: $78.00 ($0 fee) · Credit Card: $80.34 (3% credit card fee)";
export const DISPUTE_POLICY_NOTICE =
  "Boot Bros.' 15-day online dispute window is a Boot Bros. policy and does not limit a driver's right to contact the Broward County Consumer Protection Division (954-357-5350).";

export function browardLicenseNumber(
  env: Record<string, string | undefined> = process.env,
): string {
  return env.BOOTBROS_BROWARD_LICENSE?.trim() || "TL #PENDING";
}

export function businessAddress(env: Record<string, string | undefined> = process.env): string {
  return env.BOOTBROS_ADDRESS?.trim() || "TBD";
}
