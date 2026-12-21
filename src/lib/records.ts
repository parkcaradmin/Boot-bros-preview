import { RELEASE_FEE_CENTS } from "@/lib/constants";
import { sql, withTransaction, type QueryFn } from "@/lib/db";
import { assertBaseFee, assertFeeInvariant } from "@/lib/fees";
import { newId, newPhysicalReceiptNumber, newReceiptCode, newReference } from "@/lib/ids";
import { detectCardFunding, type CardFunding } from "@/lib/bin";
import { evaluateServerPaymentToken, paymentAmounts, type PaymentMethod } from "@/lib/payments";
import { plateHasActivePermit } from "@/lib/properties";
import { computeSlaDeadline } from "@/lib/sla";
import { isPlate, isReference, normalizeLookup, normalizePlate } from "@/lib/validation";

export type BootStatus = "BOOTED" | "DISPATCHED" | "TECH_ON_SITE" | "RELEASED";
export type ReleasePath = "ONLINE" | "ON_SITE";
export type PaymentStatus = "UNPAID" | "PAID_ONLINE" | "PAID_ON_SITE";

export type ImmobilizationRecord = {
  id: string;
  reference: string;
  plate: string;
  plateState: string;
  lotName: string;
  zone: string;
  address: string;
  status: BootStatus;
  bootedAt: string;
  notes: string | null;
  photoNotes: string | null;
  feeCents: number;
  surchargeCents: number;
  releasePath: ReleasePath | null;
  dispatchedAt: string | null;
  slaDeadline: string | null;
  technicianId: string | null;
  technicianName: string | null;
  technicianPhone: string | null;
  techEtaMinutes: number | null;
  onSiteAt: string | null;
  releasedAt: string | null;
  paymentStatus: PaymentStatus;
  receiptCode: string | null;
  driverId: string | null;
  paidAt: string | null;
  physicalReceiptIssued: boolean;
  physicalReceiptNumber: string | null;
  disputeStatus: string | null;
  disputeCode: string | null;
  vehicleMake: string | null;
  vehicleModel: string | null;
  vehicleColor: string | null;
  immobilizationReason: string | null;
  paymentFunding: string | null;
  cardBin: string | null;
};

type ImmRow = {
  id: string;
  reference: string;
  plate: string;
  plate_state: string;
  lot_name: string;
  zone: string;
  address: string;
  status: BootStatus;
  booted_at: string | Date;
  notes: string | null;
  photo_notes: string | null;
  fee_cents: number;
  surcharge_cents: number;
  release_path: ReleasePath | null;
  dispatched_at: string | Date | null;
  sla_deadline: string | Date | null;
  technician_id: string | null;
  technician_name: string | null;
  technician_phone: string | null;
  tech_eta_minutes: number | null;
  on_site_at: string | Date | null;
  released_at: string | Date | null;
  payment_status: PaymentStatus;
  receipt_code: string | null;
  driver_id: string | null;
  paid_at: string | Date | null;
  physical_receipt_issued: boolean | null;
  physical_receipt_number: string | null;
  dispute_status: string | null;
  dispute_code: string | null;
  vehicle_make: string | null;
  vehicle_model: string | null;
  vehicle_color: string | null;
  immobilization_reason: string | null;
  payment_funding: string | null;
  card_bin: string | null;
};

const SELECT_IMM = `
  select i.*, t.name as technician_name, t.phone as technician_phone,
    (select a.status from appeals a where a.immobilization_id = i.id order by a.created_at desc limit 1) as dispute_status,
    (select a.appeal_code from appeals a where a.immobilization_id = i.id order by a.created_at desc limit 1) as dispute_code
  from immobilizations i
  left join technicians t on t.id = i.technician_id
`;

function iso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapImm(row: ImmRow): ImmobilizationRecord {
  assertBaseFee(Number(row.fee_cents));
  assertFeeInvariant(Number(row.fee_cents), Number(row.surcharge_cents));
  return {
    id: row.id,
    reference: row.reference,
    plate: row.plate,
    plateState: row.plate_state,
    lotName: row.lot_name,
    zone: row.zone,
    address: row.address,
    status: row.status,
    bootedAt: iso(row.booted_at) ?? new Date().toISOString(),
    notes: row.notes,
    photoNotes: row.photo_notes,
    feeCents: Number(row.fee_cents),
    surchargeCents: Number(row.surcharge_cents),
    releasePath: row.release_path,
    dispatchedAt: iso(row.dispatched_at),
    slaDeadline: iso(row.sla_deadline),
    technicianId: row.technician_id,
    technicianName: row.technician_name,
    technicianPhone: row.technician_phone,
    techEtaMinutes: row.tech_eta_minutes,
    onSiteAt: iso(row.on_site_at),
    releasedAt: iso(row.released_at),
    paymentStatus: row.payment_status,
    receiptCode: row.receipt_code,
    driverId: row.driver_id,
    paidAt: iso(row.paid_at),
    physicalReceiptIssued: Boolean(row.physical_receipt_issued),
    physicalReceiptNumber: row.physical_receipt_number,
    disputeStatus: row.dispute_status,
    disputeCode: row.dispute_code,
    vehicleMake: row.vehicle_make,
    vehicleModel: row.vehicle_model,
    vehicleColor: row.vehicle_color,
    immobilizationReason: row.immobilization_reason ?? row.notes,
    paymentFunding: row.payment_funding,
    cardBin: row.card_bin,
  };
}

export function paymentMethodLabel(record: ImmobilizationRecord): string {
  if (record.paymentFunding === "CREDIT") return "Credit card";
  if (record.paymentFunding === "DEBIT") return "Debit card";
  if (record.paymentFunding === "PREPAID") return "Prepaid card";
  if (record.paymentFunding === "CASH") return "Cash";
  if (record.paymentStatus === "UNPAID") return "Unpaid";
  if (record.surchargeCents > 0) return "Credit card";
  if (record.paymentStatus === "PAID_ON_SITE") return "Cash";
  return "Card";
}

async function issuePhysicalReceipt(query: QueryFn, record: ImmobilizationRecord): Promise<void> {
  if (record.physicalReceiptIssued && record.physicalReceiptNumber) return;
  const number = record.physicalReceiptNumber ?? newPhysicalReceiptNumber();
  await query(
    `update immobilizations
     set physical_receipt_issued = true, physical_receipt_number = $2
     where id = $1`,
    [record.id, number],
  );
}

async function queryImm(query: QueryFn, where: string, params: unknown[]): Promise<ImmobilizationRecord | null> {
  const rows = await query<ImmRow>(`${SELECT_IMM} ${where} limit 1`, params);
  return rows[0] ? mapImm(rows[0]) : null;
}

export async function lookupImmobilization(raw: string): Promise<ImmobilizationRecord | null> {
  const token = normalizeLookup(raw);
  if (!token) throw new Error("Enter a license plate or boot reference number.");
  if (isReference(token) || token.startsWith("BB-")) {
    return queryImm(sql, "where i.reference = $1", [token]);
  }
  const plate = normalizePlate(token);
  if (!isPlate(plate)) {
    throw new Error("Enter a valid Florida plate or a Boot Bros. reference such as BB-BOOT78.");
  }
  const active = await queryImm(
    sql,
    "where i.plate = $1 and i.status <> 'RELEASED' order by i.booted_at desc",
    [plate],
  );
  if (active) return active;
  return queryImm(sql, "where i.plate = $1 order by i.booted_at desc", [plate]);
}

export async function getByReference(reference: string): Promise<ImmobilizationRecord | null> {
  return queryImm(sql, "where i.reference = $1", [normalizeLookup(reference)]);
}

export async function getByReceipt(code: string): Promise<ImmobilizationRecord | null> {
  return queryImm(sql, "where i.receipt_code = $1", [normalizeLookup(code)]);
}

async function pickTechnician(query: QueryFn): Promise<{ id: string; name: string }> {
  const rows = await query<{ id: string; name: string }>(
    "select id, name from technicians where active = true order by name asc",
  );
  if (!rows[0]) throw new Error("No field technician is available.");
  const open = await query<{ technician_id: string; n: string | number }>(
    `select technician_id, count(*) as n
     from immobilizations
     where status in ('DISPATCHED', 'TECH_ON_SITE') and technician_id is not null
     group by technician_id`,
  );
  const load = new Map(open.map((row) => [row.technician_id, Number(row.n)]));
  return [...rows].sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0) || a.name.localeCompare(b.name))[0];
}

async function dispatchRecord(
  query: QueryFn,
  record: ImmobilizationRecord,
  path: ReleasePath,
): Promise<ImmobilizationRecord> {
  if (record.status === "RELEASED") {
    throw new Error("This boot has already been released.");
  }
  if (record.status !== "BOOTED") {
    const current = await queryImm(query, "where i.id = $1", [record.id]);
    if (!current) throw new Error("Immobilization record not found.");
    return current;
  }
  const tech = await pickTechnician(query);
  const dispatchedAt = new Date();
  const deadline = computeSlaDeadline(dispatchedAt);
  await query(
    `update immobilizations
     set status = 'DISPATCHED',
         release_path = $2,
         dispatched_at = $3,
         sla_deadline = $4,
         technician_id = $5,
         tech_eta_minutes = $6
     where id = $1 and status = 'BOOTED'`,
    [record.id, path, dispatchedAt.toISOString(), deadline.toISOString(), tech.id, 22],
  );
  const updated = await queryImm(query, "where i.id = $1", [record.id]);
  if (!updated) throw new Error("Unable to dispatch a technician.");
  return updated;
}

export async function dispatchPayOnSite(reference: string): Promise<ImmobilizationRecord> {
  return withTransaction(async (query) => {
    const record = await queryImm(query, "where i.reference = $1", [normalizeLookup(reference)]);
    if (!record) throw new Error("No immobilization record matches that reference.");
    if (record.releasePath === "ONLINE" && record.paymentStatus === "PAID_ONLINE") {
      return record;
    }
    return dispatchRecord(query, record, record.releasePath ?? "ON_SITE");
  });
}

export type OnlinePayInput = {
  reference: string;
  paymentToken: string;
  cardLast4: string;
  cardName: string;
  idempotencyKey: string;
  driverId: string;
  cardBin: string;
};

export async function payOnlineAndDispatch(input: OnlinePayInput): Promise<{
  record: ImmobilizationRecord;
  paymentStatus: "SUCCEEDED" | "DECLINED";
  message: string;
}> {
  const key = input.idempotencyKey.trim();
  if (key.length < 8 || key.length > 80) {
    throw new Error("A valid payment idempotency key is required.");
  }
  if (!input.driverId?.trim()) throw new Error("Create or sign in to a driver account before paying online.");
  if (!input.cardName.trim()) throw new Error("Cardholder name is required.");
  if (!input.paymentToken.trim() || !/^\d{4}$/.test(input.cardLast4.trim())) {
    throw new Error("A North.com EPX BRIC payment token and card last4 are required.");
  }

  return withTransaction(async (query) => {
    const existing = await query<{
      status: "SUCCEEDED" | "DECLINED";
      immobilization_id: string;
      decline_reason: string | null;
    }>("select status, immobilization_id, decline_reason from payments where idempotency_key = $1", [key]);
    if (existing[0]) {
      const record = await queryImm(query, "where i.id = $1", [existing[0].immobilization_id]);
      if (!record) throw new Error("Payment ledger is missing its immobilization record.");
      if (record.driverId && record.driverId !== input.driverId) {
        throw new Error("This payment belongs to another driver account.");
      }
      return {
        record,
        paymentStatus: existing[0].status,
        message:
          existing[0].status === "SUCCEEDED"
            ? "Payment already recorded. A technician is assigned to the 60-minute release SLA. You will also receive a physical receipt from the technician upon arrival and boot removal."
            : existing[0].decline_reason ?? "This sandbox payment was declined.",
      };
    }

    const record = await queryImm(query, "where i.reference = $1", [normalizeLookup(input.reference)]);
    if (!record) throw new Error("No immobilization record matches that reference.");
    if (record.status === "RELEASED") throw new Error("This boot has already been released.");
    if (record.paymentStatus === "PAID_ONLINE" || record.paymentStatus === "PAID_ON_SITE") {
      throw new Error("This release fee is already paid.");
    }
    const driver = await query<{ id: string }>("select id from drivers where id = $1", [input.driverId]);
    if (!driver[0]) throw new Error("Create or sign in to a driver account before paying online.");

    const decision = await evaluateServerPaymentToken(input.paymentToken, input.cardLast4, input.reference, query);
    const detected = await detectCardFunding(input.cardBin, input.cardLast4);
    const amounts = paymentAmounts("CARD_ONLINE", detected.funding);
    assertFeeInvariant(amounts.amountCents, amounts.surchargeCents);
    const paymentId = newId("pay");

    if (!decision.approved) {
      await query(
        `insert into payments (
           id, immobilization_id, idempotency_key, amount_cents, surcharge_cents, method, status,
           card_last4, processor, processor_ref, decline_reason, driver_id, card_bin, card_funding
         ) values ($1,$2,$3,$4,$5,'CARD_ONLINE','DECLINED',$6,$7,$8,$9,$10,$11,$12)`,
        [
          paymentId,
          record.id,
          key,
          amounts.amountCents,
          amounts.surchargeCents,
          decision.last4,
          amounts.processor,
          decision.processorRef,
          decision.reason ?? "Declined",
          input.driverId,
          detected.bin,
          detected.funding,
        ],
      );
      return {
        record,
        paymentStatus: "DECLINED" as const,
        message: decision.reason ?? "Card declined.",
      };
    }

    const receipt = record.receiptCode ?? newReceiptCode();
    await query(
      `insert into payments (
         id, immobilization_id, idempotency_key, amount_cents, surcharge_cents, method, status,
         card_last4, processor, processor_ref, driver_id, card_bin, card_funding
       ) values ($1,$2,$3,$4,$5,'CARD_ONLINE','SUCCEEDED',$6,$7,$8,$9,$10,$11)`,
      [
        paymentId,
        record.id,
        key,
        amounts.amountCents,
        amounts.surchargeCents,
        decision.last4,
        amounts.processor,
        decision.processorRef,
        input.driverId,
        detected.bin,
        detected.funding,
      ],
    );
    await query(
      `update immobilizations
       set payment_status = 'PAID_ONLINE', receipt_code = $2, release_path = 'ONLINE', surcharge_cents = $3,
           driver_id = $4, paid_at = $5, payment_funding = $6, card_bin = $7
       where id = $1`,
      [record.id, receipt, amounts.surchargeCents, input.driverId, new Date().toISOString(), detected.funding, detected.bin],
    );
    const paid = await queryImm(query, "where i.id = $1", [record.id]);
    if (!paid) throw new Error("Unable to record the online payment.");
    const dispatched = await dispatchRecord(query, paid, "ONLINE");
    return {
      record: dispatched,
      paymentStatus: "SUCCEEDED" as const,
      message:
        "Payment approved. A Boot Bros. technician is dispatched for removal within 60 minutes. Your digital receipt is saved to your driver account. You will also receive a physical receipt from the technician upon arrival and boot removal.",
    };
  });
}

const NEXT_STATUS: Record<BootStatus, BootStatus | null> = {
  BOOTED: "DISPATCHED",
  DISPATCHED: "TECH_ON_SITE",
  TECH_ON_SITE: "RELEASED",
  RELEASED: null,
};

export async function listDispatchQueue(): Promise<ImmobilizationRecord[]> {
  const rows = await sql<ImmRow>(
    `${SELECT_IMM} order by case i.status
        when 'BOOTED' then 1
        when 'DISPATCHED' then 2
        when 'TECH_ON_SITE' then 3
        else 4 end, i.booted_at desc`,
  );
  return rows.map(mapImm);
}

export async function advanceStatus(
  reference: string,
  next: BootStatus,
  actor?: { role: string; technicianId: string | null },
): Promise<ImmobilizationRecord> {
  return withTransaction(async (query) => {
    const record = await queryImm(query, "where i.reference = $1", [normalizeLookup(reference)]);
    if (!record) throw new Error("No immobilization record matches that reference.");
    if (actor && (actor.role === "tech" || actor.role === "field_tech")) {
      if (!actor.technicianId || record.technicianId !== actor.technicianId) {
        throw Object.assign(new Error("Field technicians can update only their assigned dispatches."), { status: 403 });
      }
    }
    if (NEXT_STATUS[record.status] !== next) {
      throw new Error(`Cannot move ${record.status} to ${next}.`);
    }
    if (next === "DISPATCHED") {
      return dispatchRecord(query, record, record.releasePath ?? "ON_SITE");
    }
    if (next === "TECH_ON_SITE") {
      await query(
        "update immobilizations set status = 'TECH_ON_SITE', on_site_at = $2 where id = $1",
        [record.id, new Date().toISOString()],
      );
      await issuePhysicalReceipt(query, record);
    }
    if (next === "RELEASED") {
      if (record.paymentStatus === "UNPAID") {
        throw new Error("Collect the $78.00 release fee before removing the boot.");
      }
      await query(
        "update immobilizations set status = 'RELEASED', released_at = $2 where id = $1",
        [record.id, new Date().toISOString()],
      );
      await issuePhysicalReceipt(query, record);
    }
    const updated = await queryImm(query, "where i.id = $1", [record.id]);
    if (!updated) throw new Error("Unable to update status.");
    return updated;
  });
}

export async function collectOnSiteAndRelease(
  reference: string,
  method: PaymentMethod,
  idempotencyKey: string,
  cardBin?: string,
): Promise<ImmobilizationRecord> {
  const key = idempotencyKey.trim();
  if (key.length < 8) throw new Error("A valid collection idempotency key is required.");
  return withTransaction(async (query) => {
    const existing = await query<{ immobilization_id: string; status: string }>(
      "select immobilization_id, status from payments where idempotency_key = $1",
      [key],
    );
    if (existing[0]) {
      const record = await queryImm(query, "where i.id = $1", [existing[0].immobilization_id]);
      if (!record) throw new Error("Payment ledger is missing its immobilization record.");
      return record;
    }
    const record = await queryImm(query, "where i.reference = $1", [normalizeLookup(reference)]);
    if (!record) throw new Error("No immobilization record matches that reference.");
    if (record.status === "RELEASED" && record.paymentStatus !== "UNPAID") return record;
    if (record.status === "BOOTED") {
      throw new Error("Dispatch a technician before collecting the on-site fee.");
    }
    if (record.paymentStatus === "PAID_ONLINE") {
      throw new Error("This release was already paid online.");
    }
    if (method === "CARD_ONLINE") {
      throw new Error("On-site collection cannot use the online card method.");
    }
    const detected = method === "CARD_ON_SITE" ? await detectCardFunding(cardBin ?? "") : null;
    const funding: CardFunding | "CASH" = detected?.funding ?? "CASH";
    const amounts = paymentAmounts(method, funding);
    assertFeeInvariant(amounts.amountCents, amounts.surchargeCents);
    const receipt = record.receiptCode ?? newReceiptCode();
    await query(
      `insert into payments (
         id, immobilization_id, idempotency_key, amount_cents, surcharge_cents, method, status, processor,
         card_bin, card_funding
       ) values ($1,$2,$3,$4,$5,$6,'SUCCEEDED','on_site',$7,$8)`,
      [
        newId("pay"),
        record.id,
        key,
        amounts.amountCents,
        amounts.surchargeCents,
        method,
        detected?.bin ?? null,
        funding,
      ],
    );
    await query(
      `update immobilizations
       set payment_status = 'PAID_ON_SITE',
           receipt_code = $2,
           surcharge_cents = $4,
           status = 'RELEASED',
           released_at = $3,
           paid_at = $3,
           on_site_at = coalesce(on_site_at, $3),
           payment_funding = $5,
           card_bin = $6
       where id = $1`,
      [record.id, receipt, new Date().toISOString(), amounts.surchargeCents, funding, detected?.bin ?? null],
    );
    await issuePhysicalReceipt(query, record);
    const updated = await queryImm(query, "where i.id = $1", [record.id]);
    if (!updated) throw new Error("Unable to record the on-site collection.");
    return updated;
  });
}

export type IssueBootInput = {
  plate: string;
  lotName: string;
  zone: string;
  address: string;
  notes: string;
  photoNotes?: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleColor: string;
  reason: string;
};

export async function issueBoot(input: IssueBootInput): Promise<ImmobilizationRecord> {
  const plate = normalizePlate(input.plate);
  if (!isPlate(plate)) throw new Error("Enter a valid license plate.");
  const lotName = input.lotName.trim();
  const zone = input.zone.trim();
  const address = input.address.trim();
  const notes = input.notes.trim();
  const vehicleMake = input.vehicleMake.trim();
  const vehicleModel = input.vehicleModel.trim();
  const vehicleColor = input.vehicleColor.trim();
  const reason = input.reason.trim() || notes;
  if (lotName.length < 3 || zone.length < 2 || address.length < 8 || notes.length < 8) {
    throw new Error("Lot, zone, address, and notes are required to issue a boot.");
  }
  if (vehicleMake.length < 2 || vehicleModel.length < 1 || vehicleColor.length < 3 || reason.length < 8) {
    throw new Error("Make, model, color, and reason for immobilization are required to issue a boot.");
  }
  if (await plateHasActivePermit(plate, lotName, address)) {
    throw new Error("That plate has an active property permit and cannot be booted at this lot.");
  }
  const open = await sql<{ id: string }>(
    "select id from immobilizations where plate = $1 and status <> 'RELEASED' limit 1",
    [plate],
  );
  if (open[0]) throw new Error("That plate already has an active immobilization.");
  const id = newId("imm");
  const reference = newReference();
  await sql(
    `insert into immobilizations (
       id, reference, plate, lot_name, zone, address, status, booted_at, notes, photo_notes,
       fee_cents, surcharge_cents, payment_status, vehicle_make, vehicle_model, vehicle_color, immobilization_reason
     ) values ($1,$2,$3,$4,$5,$6,'BOOTED',$7,$8,$9,$10,$11,'UNPAID',$12,$13,$14,$15)`,
    [
      id,
      reference,
      plate,
      lotName,
      zone,
      address,
      new Date().toISOString(),
      notes,
      input.photoNotes?.trim() || "Field photos captured at immobilization.",
      RELEASE_FEE_CENTS,
      0,
      vehicleMake,
      vehicleModel,
      vehicleColor,
      reason,
    ],
  );
  const created = await getByReference(reference);
  if (!created) throw new Error("Unable to issue the immobilization record.");
  return created;
}

export async function listDriverReceipts(driverId: string): Promise<ImmobilizationRecord[]> {
  const rows = await sql<ImmRow>(
    `${SELECT_IMM} where i.driver_id = $1 and i.receipt_code is not null order by i.paid_at desc nulls last, i.booted_at desc`,
    [driverId],
  );
  return rows.map(mapImm);
}
