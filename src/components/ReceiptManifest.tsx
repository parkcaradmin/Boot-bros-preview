import { DisputeWindowNotice } from "@/components/DisputeWindowNotice";
import { businessAddress, browardLicenseNumber, DISPUTE_POLICY_NOTICE } from "@/lib/company";
import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_TEL } from "@/lib/constants";
import { disputeStart, disputeWindow } from "@/lib/dispute-window";
import { formatUsd } from "@/lib/fees";
import { formatBrowardStamp } from "@/lib/format";
import type { ImmobilizationRecord } from "@/lib/records";

function paymentMethodLabel(record: ImmobilizationRecord): string {
  if (record.paymentFunding === "CREDIT") return "Credit card";
  if (record.paymentFunding === "DEBIT") return "Debit card";
  if (record.paymentFunding === "PREPAID") return "Prepaid card";
  if (record.paymentFunding === "CASH") return "Cash";
  if (record.paymentStatus === "UNPAID") return "Unpaid";
  if (record.surchargeCents > 0) return "Credit card";
  if (record.paymentStatus === "PAID_ON_SITE") return "Cash";
  return "Card";
}

function stamp(value: string | null): string {
  return value ? formatBrowardStamp(value) : "Pending";
}

export function ReceiptManifest({ record }: { record: ImmobilizationRecord }) {
  const paid = record.paymentStatus !== "UNPAID";
  const contactedOrPaid = record.paidAt ?? record.dispatchedAt;
  return (
    <dl className="mt-6 space-y-3 text-sm">
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Broward operating license number</dt>
        <dd className="mono">{browardLicenseNumber()}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Boot Bros. business address</dt>
        <dd className="text-right">{businessAddress()}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Boot Bros. phone</dt>
        <dd>
          <a className="mono hover:underline" href={`tel:${SUPPORT_PHONE_TEL}`}>
            {SUPPORT_PHONE}
          </a>
        </dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Boot Bros. email</dt>
        <dd className="text-right">
          <a className="hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Plate</dt>
        <dd className="plate font-bold">{record.plate}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Make, model, and color</dt>
        <dd className="text-right">
          {[record.vehicleMake, record.vehicleModel, record.vehicleColor].filter(Boolean).join(" · ") || "Pending"}
        </dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Reason for immobilization</dt>
        <dd className="max-w-[60%] text-right">{record.immobilizationReason ?? record.notes}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Time immobilized</dt>
        <dd>{stamp(record.bootedAt)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Time owner contacted / paid</dt>
        <dd>{stamp(contactedOrPaid)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Time removed</dt>
        <dd>{stamp(record.releasedAt)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Technician full name</dt>
        <dd>{record.technicianName ?? "Technician pending"}</dd>
      </div>
      {paid ? (
        <>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Payment method</dt>
            <dd>{paymentMethodLabel(record)}</dd>
          </div>
          <div className="flex justify-between gap-4 text-base font-bold">
            <dt>Total paid</dt>
            <dd className="text-yellow">{formatUsd(record.feeCents + record.surchargeCents)}</dd>
          </div>
        </>
      ) : (
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Payment</dt>
          <dd>Not yet collected</dd>
        </div>
      )}
      <div className="pt-2">
        <DisputeWindowNotice window={disputeWindow(disputeStart(record.paidAt, record.bootedAt))} />
        <p className="mt-2 text-xs text-muted">{DISPUTE_POLICY_NOTICE}</p>
      </div>
    </dl>
  );
}
