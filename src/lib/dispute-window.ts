export const DISPUTE_WINDOW_DAYS = 15;

export const DISPUTE_REASONS = [
  { code: "VALID_PERMIT", label: "Valid permit/resident pass" },
  { code: "SIGNAGE", label: "Signage not visible/compliant" },
  { code: "PAID_PARKING", label: "Paid parking session active" },
  { code: "WRONG_VEHICLE", label: "Wrong vehicle/plate" },
  { code: "OVERCHARGE", label: "Overcharge/fee issue" },
  { code: "OTHER", label: "Other" },
] as const;

export type DisputeReasonCode = (typeof DISPUTE_REASONS)[number]["code"];

export const DISPUTE_STATUSES = ["SUBMITTED", "UNDER_REVIEW", "APPROVED_REFUNDED", "DENIED"] as const;
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];

export const DISPUTE_STATUS_LABELS: Record<DisputeStatus, string> = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under Review",
  APPROVED_REFUNDED: "Approved / Refunded",
  DENIED: "Denied",
};

export function isDisputeReason(value: string): value is DisputeReasonCode {
  return DISPUTE_REASONS.some((reason) => reason.code === value);
}

export function isDisputeStatus(value: string): value is DisputeStatus {
  return DISPUTE_STATUSES.includes(value as DisputeStatus);
}

export function disputeReasonLabel(code: string | null | undefined): string {
  return DISPUTE_REASONS.find((reason) => reason.code === code)?.label ?? "Dispute";
}

export function disputeStatusLabel(status: string | null | undefined): string {
  if (status && isDisputeStatus(status)) return DISPUTE_STATUS_LABELS[status];
  return status?.replaceAll("_", " ") ?? "Submitted";
}

export type DisputeWindow = {
  startsAt: string;
  deadline: string;
  daysRemaining: number;
  open: boolean;
};

export function disputeWindow(startsAt: Date, now = new Date()): DisputeWindow {
  const deadline = new Date(startsAt.getTime() + DISPUTE_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const remainingMs = deadline.getTime() - now.getTime();
  const open = remainingMs > 0;
  return {
    startsAt: startsAt.toISOString(),
    deadline: deadline.toISOString(),
    daysRemaining: open ? Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000))) : 0,
    open,
  };
}

export function disputeStart(paidAt: string | null | undefined, bootedAt: string): Date {
  return new Date(paidAt || bootedAt);
}
