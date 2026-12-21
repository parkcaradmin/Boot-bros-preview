import { sql } from "@/lib/db";
import {
  disputeReasonLabel,
  disputeStart,
  disputeWindow,
  isDisputeReason,
  isDisputeStatus,
  type DisputeReasonCode,
  type DisputeStatus,
} from "@/lib/dispute-window";
import { newCode, newId } from "@/lib/ids";
import { getByReceipt, lookupImmobilization, type ImmobilizationRecord } from "@/lib/records";
import { isEmail, isPhone, requiredText } from "@/lib/validation";

export type AppealRecord = {
  id: string;
  appealCode: string;
  plate: string;
  reference: string | null;
  reason: string;
  reasonCode: string | null;
  details: string | null;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  evidenceNotes: string | null;
  evidenceReference: string | null;
  status: string;
  createdAt: string;
  driverId: string | null;
  receiptCode: string | null;
};

type AppealRow = {
  id: string;
  appeal_code: string;
  plate: string;
  reference: string | null;
  reason: string;
  reason_code: string | null;
  details: string | null;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  evidence_notes: string | null;
  evidence_reference: string | null;
  status: string;
  created_at: string | Date;
  driver_id: string | null;
  receipt_code: string | null;
};

function mapAppeal(row: AppealRow): AppealRecord {
  return {
    id: row.id,
    appealCode: row.appeal_code,
    plate: row.plate,
    reference: row.reference,
    reason: row.reason,
    reasonCode: row.reason_code,
    details: row.details,
    contactName: row.contact_name,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    evidenceNotes: row.evidence_notes,
    evidenceReference: row.evidence_reference,
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
    driverId: row.driver_id,
    receiptCode: row.receipt_code,
  };
}

const SELECT_APPEAL = `
  select a.*, i.receipt_code
  from appeals a
  left join immobilizations i on i.id = a.immobilization_id
`;

function assertDisputeOpen(record: ImmobilizationRecord): void {
  const window = disputeWindow(disputeStart(record.paidAt, record.bootedAt));
  if (!window.open) {
    throw new Error(
      `The 15-day dispute window closed on ${new Date(window.deadline).toLocaleDateString("en-US")}. New disputes cannot be submitted.`,
    );
  }
}

async function insertAppeal(input: {
  record: ImmobilizationRecord;
  reason: string;
  reasonCode: string | null;
  details: string | null;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  evidenceNotes: string | null;
  evidenceReference: string | null;
  driverId: string | null;
}): Promise<AppealRecord> {
  const id = newId("apl");
  const appealCode = newCode("APL");
  await sql(
    `insert into appeals (
       id, appeal_code, immobilization_id, plate, reference, reason, contact_name,
       contact_email, contact_phone, evidence_notes, status, driver_id, reason_code, details, evidence_reference
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'SUBMITTED',$11,$12,$13,$14)`,
    [
      id,
      appealCode,
      input.record.id,
      input.record.plate,
      input.record.reference,
      input.reason,
      input.contactName,
      input.contactEmail,
      input.contactPhone,
      input.evidenceNotes,
      input.driverId,
      input.reasonCode,
      input.details,
      input.evidenceReference,
    ],
  );
  return {
    id,
    appealCode,
    plate: input.record.plate,
    reference: input.record.reference,
    reason: input.reason,
    reasonCode: input.reasonCode,
    details: input.details,
    contactName: input.contactName,
    contactEmail: input.contactEmail,
    contactPhone: input.contactPhone,
    evidenceNotes: input.evidenceNotes,
    evidenceReference: input.evidenceReference,
    status: "SUBMITTED",
    createdAt: new Date().toISOString(),
    driverId: input.driverId,
    receiptCode: input.record.receiptCode,
  };
}

export async function submitAppeal(input: {
  lookup: string;
  reason: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  evidenceNotes?: string;
}): Promise<AppealRecord> {
  const record = await lookupImmobilization(input.lookup);
  if (!record) {
    throw new Error("No immobilization record matches that plate or reference.");
  }
  assertDisputeOpen(record);
  const reason = requiredText(input.reason, "Appeal reason", 12, 1000);
  const contactName = requiredText(input.contactName, "Contact name", 2, 80);
  const contactEmail = requiredText(input.contactEmail, "Contact email", 5, 120);
  const contactPhone = requiredText(input.contactPhone, "Contact phone", 7, 20);
  if (!isEmail(contactEmail)) throw new Error("Enter a valid contact email.");
  if (!isPhone(contactPhone)) throw new Error("Enter a valid contact phone.");
  const evidence = input.evidenceNotes?.trim() ? requiredText(input.evidenceNotes, "Evidence notes", 4, 1500) : null;
  return insertAppeal({
    record,
    reason,
    reasonCode: null,
    details: reason,
    contactName,
    contactEmail,
    contactPhone,
    evidenceNotes: evidence,
    evidenceReference: null,
    driverId: null,
  });
}

export async function submitDriverDispute(input: {
  driverId: string;
  driverName: string;
  driverEmail: string | null;
  driverPhone: string | null;
  receiptCode: string;
  reasonCode: string;
  details: string;
  evidenceNotes?: string;
  evidenceReference?: string;
}): Promise<AppealRecord> {
  const record = await getByReceipt(input.receiptCode);
  if (!record || record.driverId !== input.driverId) {
    throw Object.assign(new Error("That receipt is not saved to this driver account."), { status: 404 });
  }
  assertDisputeOpen(record);
  if (!isDisputeReason(input.reasonCode)) throw new Error("Choose a dispute reason.");
  const reasonCode = input.reasonCode as DisputeReasonCode;
  const details = requiredText(input.details, "Dispute details", 12, 1500);
  const evidenceNotes = input.evidenceNotes?.trim()
    ? requiredText(input.evidenceNotes, "Evidence notes", 4, 1500)
    : null;
  const evidenceReference = input.evidenceReference?.trim()
    ? requiredText(input.evidenceReference, "Attachment reference", 3, 200)
    : null;
  const existing = await sql<{ id: string }>(
    "select id from appeals where immobilization_id = $1 and driver_id = $2 limit 1",
    [record.id, input.driverId],
  );
  if (existing[0]) throw new Error("A dispute is already on file for this receipt.");
  const contactEmail = input.driverEmail ?? "not-provided@drivers.bootbros.local";
  const contactPhone = input.driverPhone ?? "not provided";
  return insertAppeal({
    record,
    reason: `${disputeReasonLabel(reasonCode)}: ${details}`,
    reasonCode,
    details,
    contactName: input.driverName,
    contactEmail,
    contactPhone,
    evidenceNotes,
    evidenceReference,
    driverId: input.driverId,
  });
}

export async function listDriverDisputes(driverId: string): Promise<AppealRecord[]> {
  const rows = await sql<AppealRow>(`${SELECT_APPEAL} where a.driver_id = $1 order by a.created_at desc`, [driverId]);
  return rows.map(mapAppeal);
}

export async function listDisputes(): Promise<AppealRecord[]> {
  const rows = await sql<AppealRow>(`${SELECT_APPEAL} order by a.created_at desc`);
  return rows.map(mapAppeal);
}

export async function updateDisputeStatus(appealCode: string, status: string): Promise<AppealRecord> {
  if (!isDisputeStatus(status)) throw new Error("Choose a valid dispute status.");
  const next = status as DisputeStatus;
  await sql("update appeals set status = $2 where appeal_code = $1", [appealCode, next]);
  const rows = await sql<AppealRow>(`${SELECT_APPEAL} where a.appeal_code = $1 limit 1`, [appealCode]);
  if (!rows[0]) throw new Error("Dispute not found.");
  return mapAppeal(rows[0]);
}
