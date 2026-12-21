"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { DisputeWindowNotice } from "@/components/DisputeWindowNotice";
import { DISPUTE_POLICY_NOTICE } from "@/lib/company";
import { PHYSICAL_RECEIPT_NOTICE } from "@/lib/constants";
import { DISPUTE_REASONS, disputeStatusLabel, type DisputeWindow } from "@/lib/dispute-window";
import { formatUsd } from "@/lib/fees";
import type { ImmobilizationRecord } from "@/lib/records";

type Receipt = ImmobilizationRecord & { disputeWindow: DisputeWindow };
type Dispute = {
  appealCode: string;
  receiptCode: string | null;
  reason: string;
  status: string;
  createdAt: string;
};

export function DriverAccountPortal() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [openCode, setOpenCode] = useState<string | null>(null);
  const [reasonCode, setReasonCode] = useState("VALID_PERMIT");
  const [details, setDetails] = useState("");
  const [evidenceNotes, setEvidenceNotes] = useState("");
  const [evidenceReference, setEvidenceReference] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  async function load() {
    const response = await fetch("/api/driver/receipts");
    const data = (await response.json()) as { receipts?: Receipt[]; disputes?: Dispute[]; error?: string };
    if (!response.ok) {
      setError(data.error ?? "Sign in to view saved receipts.");
      setLoaded(true);
      return;
    }
    setReceipts(data.receipts ?? []);
    setDisputes(data.disputes ?? []);
    setLoaded(true);
  }

  useEffect(() => {
    void load();
  }, []);

  async function submitDispute(event: FormEvent, receiptCode: string) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/driver/disputes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ receiptCode, reasonCode, details, evidenceNotes, evidenceReference }),
      });
      const data = (await response.json()) as { dispute?: { appealCode: string }; error?: string };
      if (!response.ok || !data.dispute) throw new Error(data.error ?? "Dispute failed");
      setMessage(`Dispute ${data.dispute.appealCode} submitted.`);
      setOpenCode(null);
      setDetails("");
      setEvidenceNotes("");
      setEvidenceReference("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dispute failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      {!loaded ? <p className="text-muted">Loading saved receipts…</p> : null}
      {loaded && receipts.length === 0 ? <p className="text-muted">No digital receipts are saved to this account yet.</p> : null}
      {receipts.map((receipt) => {
        const dispute = disputes.find((item) => item.receiptCode === receipt.receiptCode);
        return (
          <article key={receipt.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="mono text-yellow">{receipt.receiptCode}</p>
                <p className="plate text-2xl font-bold">{receipt.plate}</p>
                <p className="text-sm text-muted">{receipt.reference} · {receipt.lotName}</p>
              </div>
              <p className="font-bold text-yellow">{formatUsd(receipt.feeCents + receipt.surchargeCents)}</p>
            </div>
            <p className="mt-3 text-sm">
              {receipt.paymentFunding === "CREDIT"
                ? "Credit card"
                : receipt.paymentFunding === "DEBIT"
                  ? "Debit card"
                  : receipt.paymentFunding === "PREPAID"
                    ? "Prepaid card"
                    : receipt.paymentFunding === "CASH"
                      ? "Cash"
                      : "Paid"}{" "}
              · Total paid {formatUsd(receipt.feeCents + receipt.surchargeCents)}
            </p>
            <p className="mt-1 text-sm text-muted">
              {[receipt.vehicleMake, receipt.vehicleModel, receipt.vehicleColor].filter(Boolean).join(" · ")}
              {receipt.immobilizationReason ? ` · ${receipt.immobilizationReason}` : ""}
            </p>
            <p className="mt-3 text-sm text-muted">{PHYSICAL_RECEIPT_NOTICE}</p>
            {receipt.physicalReceiptNumber ? (
              <p className="mt-1 text-sm">Physical receipt {receipt.physicalReceiptNumber}</p>
            ) : null}
            <div className="mt-3">
              <DisputeWindowNotice window={receipt.disputeWindow} />
              <p className="mt-2 text-xs text-muted">{DISPUTE_POLICY_NOTICE}</p>
            </div>
            {dispute ? (
              <p className="mt-3 text-sm">
                Dispute {dispute.appealCode}: <span className="font-bold text-[#1f2937]">{disputeStatusLabel(dispute.status)}</span>
              </p>
            ) : receipt.disputeWindow.open ? (
              <button className="btn btn-yellow mt-4" type="button" onClick={() => setOpenCode(receipt.receiptCode)}>
                File a Dispute
              </button>
            ) : (
              <p className="mt-3 text-sm text-muted">The 15-day dispute window for this receipt is closed.</p>
            )}
            {receipt.receiptCode ? (
              <p className="mt-3 text-sm">
                <Link className="text-yellow underline" href={`/receipt/${receipt.receiptCode}`}>
                  Open digital receipt
                </Link>
              </p>
            ) : null}
            {openCode === receipt.receiptCode && receipt.receiptCode ? (
              <form className="mt-4 grid gap-3" onSubmit={(event) => submitDispute(event, receipt.receiptCode!)}>
                <DisputeWindowNotice window={receipt.disputeWindow} />
                <select className="field" value={reasonCode} onChange={(e) => setReasonCode(e.target.value)}>
                  {DISPUTE_REASONS.map((reason) => (
                    <option key={reason.code} value={reason.code}>
                      {reason.label}
                    </option>
                  ))}
                </select>
                <textarea className="field min-h-24" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Dispute details" />
                <textarea className="field min-h-20" value={evidenceNotes} onChange={(e) => setEvidenceNotes(e.target.value)} placeholder="Optional photo or evidence note" />
                <input className="field" value={evidenceReference} onChange={(e) => setEvidenceReference(e.target.value)} placeholder="Optional attachment reference" />
                <button className="btn btn-yellow" disabled={busy} type="submit">
                  Submit dispute
                </button>
              </form>
            ) : null}
          </article>
        );
      })}
      {message ? <p className="text-sm text-[#047857]">{message}</p> : null}
      {error ? <p className="text-sm text-[#ff5a4f]">{error}</p> : null}
    </div>
  );
}
