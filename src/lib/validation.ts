const PLATE_RE = /^[A-Z0-9]{2,10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+().\-\s]{7,20}$/;

export function normalizePlate(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function normalizeLookup(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export function isPlate(value: string): boolean {
  return PLATE_RE.test(normalizePlate(value));
}

export function isReference(value: string): boolean {
  const token = normalizeLookup(value);
  return /^BB-[A-Z0-9-]{4,24}$/.test(token);
}

export function isEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

export function isPhone(value: string): boolean {
  return PHONE_RE.test(value.trim());
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function requiredText(value: unknown, label: string, min: number, max: number): string {
  if (typeof value !== "string") {
    throw new Error(`${label} is required`);
  }
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new Error(`${label} must be ${min}-${max} characters`);
  }
  return trimmed;
}
