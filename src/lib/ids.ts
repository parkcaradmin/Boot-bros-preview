import { randomBytes, randomUUID } from "node:crypto";

export function newId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

export function newCode(prefix: string): string {
  return `${prefix}-${randomBytes(12).toString("hex").toUpperCase()}`;
}

export function newReceiptCode(): string {
  return `BB-${randomBytes(12).toString("hex").toUpperCase()}`;
}

export function newReference(): string {
  return `BB-${randomBytes(8).toString("hex").toUpperCase()}`;
}

export function newPhysicalReceiptNumber(): string {
  return `PR-${randomBytes(8).toString("hex").toUpperCase()}`;
}
