"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { SlaCountdown } from "@/components/SlaCountdown";
import { StatusBadge } from "@/components/StatusBadge";
import { FeeBreakdown } from "@/components/FeeBreakdown";
import { PHYSICAL_RECEIPT_NOTICE } from "@/lib/constants";
import { PRICING_LINE } from "@/lib/company";
import { DISPUTE_STATUSES, disputeStatusLabel } from "@/lib/dispute-window";
import { formatUsd } from "@/lib/fees";
import { serviceLabel } from "@/lib/enrollment-options";
import type { BootStatus, ImmobilizationRecord } from "@/lib/records";

type Dispute = {
  appealCode: string;
  plate: string;
  reference: string | null;
  reason: string;
  status: string;
};

type Enrollment = {
  reference: string;
  propertyName: string;
  propertyType: string;
  propertySubtype: string;
  city: string;
  contactName: string;
  contactRole: string;
  contactEmail: string;
  contactPhone: string;
  services: string[];
  status: string;
};

const NEXT: Partial<Record<BootStatus, BootStatus>> = {
  BOOTED: "DISPATCHED",
  DISPATCHED: "TECH_ON_SITE",
  TECH_ON_SITE: "RELEASED",
};

export function DispatchConsole({ role }: { role: string }) {
  const fullDispatch = role === "operator" || role === "admin";
  const [queue, setQueue] = useState<ImmobilizationRecord[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [plate, setPlate] = useState("");
  const [lotName, setLotName] = useState("");
  const [zone, setZone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [vehicleMake, setVehicleMake] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleColor, setVehicleColor] = useState("");
  const [cardBins, setCardBins] = useState<Record<string, string>>({});

  async function load() {
    const response = await fetch("/api/dispatch");
    const data = (await response.json()) as { queue?: ImmobilizationRecord[]; error?: string };
    if (!response.ok) {
      setError(data.error ?? "Unable to load dispatch queue");
      return;
    }
    setQueue(data.queue ?? []);
    const disputeResponse = await fetch("/api/dispatch/disputes");
    const disputeData = (await disputeResponse.json()) as { disputes?: Dispute[] };
    if (disputeResponse.ok) setDisputes(disputeData.disputes ?? []);
    if (fullDispatch) {
      const enrollmentResponse = await fetch("/api/dispatch/enrollments");
      const enrollmentData = (await enrollmentResponse.json()) as { enrollments?: Enrollment[] };
      if (enrollmentResponse.ok) setEnrollments(enrollmentData.enrollments ?? []);
    }
  }

  async function updateDispute(appealCode: string, status: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/dispatch/disputes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ appealCode, status }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Dispute update failed");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dispute update failed");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 15000);
    return () => window.clearInterval(timer);
  }, []);

  async function advance(reference: string, status: BootStatus) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/dispatch/status", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reference, status }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Status update failed");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed");
    } finally {
      setBusy(false);
    }
  }

  async function collect(reference: string, method: "CASH_ON_SITE" | "CARD_ON_SITE") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/dispatch/collect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reference,
          method,
          cardBin: method === "CARD_ON_SITE" ? cardBins[reference] ?? "" : undefined,
          idempotencyKey: `collect-${reference}-${method}-${cardBins[reference] ?? "cash"}`,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Collection failed");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Collection failed");
    } finally {
      setBusy(false);
    }
  }

  async function issue(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/dispatch/issue", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          plate,
          lotName,
          zone,
          address,
          notes,
          reason: notes,
          vehicleMake,
          vehicleModel,
          vehicleColor,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to issue boot");
      setPlate("");
      setLotName("");
      setZone("");
      setAddress("");
      setNotes("");
      setVehicleMake("");
      setVehicleModel("");
      setVehicleColor("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to issue boot");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="space-y-4">
        {queue.map((record) => (
          <article key={record.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="plate text-2xl font-bold">{record.plate}</div>
                <div className="mono text-sm text-yellow">{record.reference}</div>
              </div>
              <StatusBadge status={record.status} />
            </div>
            <p className="mt-2 text-sm text-muted">
              {record.lotName} · {record.zone} · {formatUsd(record.feeCents)} fee · {record.paymentStatus.replaceAll("_", " ")}
            </p>
            <div className="mt-3">
              <SlaCountdown deadline={record.status === "RELEASED" ? null : record.slaDeadline} released={record.status === "RELEASED"} />
            </div>
            {record.technicianName ? (
              <p className="mt-2 text-sm">
                Tech {record.technicianName} · ETA {record.techEtaMinutes ?? "—"} min
              </p>
            ) : null}
            <p className="mt-2 text-sm text-muted">{PHYSICAL_RECEIPT_NOTICE}</p>
            <p className="mt-1 text-sm">
              Physical receipt:{" "}
              {record.physicalReceiptIssued && record.physicalReceiptNumber
                ? record.physicalReceiptNumber
                : "Issued when the technician arrives or removes the boot"}
            </p>
            {record.disputeCode ? (
              <p className="mt-1 text-sm">
                Dispute {record.disputeCode}: {disputeStatusLabel(record.disputeStatus)}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              {NEXT[record.status] && record.status !== "TECH_ON_SITE" ? (
                <button
                  className="btn btn-ghost"
                  disabled={busy}
                  type="button"
                  onClick={() => advance(record.reference, NEXT[record.status]!)}
                >
                  Mark {NEXT[record.status]?.replaceAll("_", " ")}
                </button>
              ) : null}
              {record.status === "TECH_ON_SITE" && record.paymentStatus === "PAID_ONLINE" ? (
                <button
                  className="btn btn-yellow"
                  disabled={busy}
                  type="button"
                  onClick={() => advance(record.reference, "RELEASED")}
                >
                  Release boot
                </button>
              ) : null}
              {fullDispatch && record.status !== "BOOTED" && record.status !== "RELEASED" && record.paymentStatus === "UNPAID" ? (
                <div className="w-full space-y-3">
                  <p className="text-sm font-semibold">{PRICING_LINE}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-line bg-[#f8f9fa] p-3">
                      <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-yellow">Cash & Debit</p>
                      <FeeBreakdown tender="DEBIT" />
                    </div>
                    <div className="rounded-xl border border-line bg-[#f8f9fa] p-3">
                      <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-yellow">Credit Card</p>
                      <FeeBreakdown tender="CARD" />
                    </div>
                  </div>
                  <input
                    className="field"
                    placeholder="Card BIN, first 6 digits"
                    value={cardBins[record.reference] ?? ""}
                    onChange={(e) => setCardBins((current) => ({ ...current, [record.reference]: e.target.value }))}
                  />
                  <p className="text-xs text-muted">
                    Sandbox BIN 424242 is credit. BIN 400005 is debit and 510510 is prepaid.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="btn btn-yellow"
                      disabled={busy}
                      type="button"
                      onClick={() => collect(record.reference, "CASH_ON_SITE")}
                    >
                      Cash $78.00
                    </button>
                    <button
                      className="btn btn-ghost"
                      disabled={busy}
                      type="button"
                      onClick={() => collect(record.reference, "CARD_ON_SITE")}
                    >
                      Collect card after BIN detection
                    </button>
                  </div>
                </div>
              ) : null}
              <Link className="btn btn-ghost" href={`/dispatch/print/${record.reference}`}>
                Zebra print preview
              </Link>
              <Link className="btn btn-ghost" href={`/dispatch/receipt/${record.reference}`}>
                Physical receipt
              </Link>
            </div>
          </article>
        ))}
      </section>
      <div className="space-y-4">
      {fullDispatch ? (
      <form onSubmit={issue} className="card grid h-fit gap-3 p-5">
        <h2 className="display text-xl font-extrabold">Issue new boot</h2>
        <input className="field plate uppercase" placeholder="Plate" value={plate} onChange={(e) => setPlate(e.target.value)} />
        <input className="field" placeholder="Lot name" value={lotName} onChange={(e) => setLotName(e.target.value)} />
        <input className="field" placeholder="Zone" value={zone} onChange={(e) => setZone(e.target.value)} />
        <input className="field" placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
        <input className="field" placeholder="Make" value={vehicleMake} onChange={(e) => setVehicleMake(e.target.value)} />
        <input className="field" placeholder="Model" value={vehicleModel} onChange={(e) => setVehicleModel(e.target.value)} />
        <input className="field" placeholder="Color" value={vehicleColor} onChange={(e) => setVehicleColor(e.target.value)} />
        <textarea className="field min-h-24" placeholder="Reason for immobilization" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button className="btn btn-yellow" disabled={busy} type="submit">
          Issue immobilization
        </button>
        {error ? <p className="text-sm text-[#ff5a4f]">{error}</p> : null}
      </form>
      ) : (
        <aside className="card h-fit p-5">
          <h2 className="display text-xl font-extrabold">Assigned dispatches</h2>
          <p className="mt-2 text-sm text-muted">
            Field technicians can update assigned dispatches. Boot issuance and on-site collection stay with operators and admins.
          </p>
          {error ? <p className="mt-3 text-sm text-[#ff5a4f]">{error}</p> : null}
        </aside>
      )}
      {fullDispatch ? (
      <section className="card p-5">
        <h2 className="display text-xl font-extrabold">Property enrollments</h2>
        {enrollments.length === 0 ? <p className="mt-2 text-sm text-muted">No property enrollments are on file.</p> : null}
        <div className="mt-3 grid gap-3">
          {enrollments.map((enrollment) => (
            <article key={enrollment.reference} className="rounded-xl border border-line bg-[#f8f9fa] p-3">
              <p className="mono text-sm text-yellow">{enrollment.reference}</p>
              <p className="text-sm font-bold">{enrollment.propertyName}</p>
              <p className="text-sm text-muted">
                {enrollment.propertyType === "RESIDENTIAL" ? "Residential" : "Commercial"} · {enrollment.propertySubtype} · {enrollment.city}
              </p>
              <p className="mt-1 text-sm">
                {enrollment.contactName}, {enrollment.contactRole}
              </p>
              <p className="text-sm text-muted">
                {enrollment.contactEmail} · {enrollment.contactPhone}
              </p>
              <p className="mt-1 text-sm text-muted">{enrollment.services.map(serviceLabel).join(" · ")}</p>
              <p className="mt-1 text-sm font-bold">{enrollment.status}</p>
            </article>
          ))}
        </div>
      </section>
      ) : null}
      <section className="card p-5">
        <h2 className="display text-xl font-extrabold">Disputes</h2>
        {disputes.length === 0 ? <p className="mt-2 text-sm text-muted">No disputes are on file.</p> : null}
        <div className="mt-3 grid gap-3">
          {disputes.map((dispute) => (
            <article key={dispute.appealCode} className="rounded-xl border border-line bg-[#f8f9fa] p-3">
              <p className="mono text-sm text-yellow">{dispute.appealCode}</p>
              <p className="text-sm">
                {dispute.plate} · {dispute.reference ?? "No reference"}
              </p>
              <p className="mt-1 text-sm text-muted">{dispute.reason}</p>
              <p className="mt-1 text-sm font-bold">{disputeStatusLabel(dispute.status)}</p>
              {fullDispatch ? (
                <select
                  className="field mt-2"
                  value={dispute.status}
                  disabled={busy}
                  onChange={(event) => updateDispute(dispute.appealCode, event.target.value)}
                >
                  {DISPUTE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {disputeStatusLabel(status)}
                    </option>
                  ))}
                </select>
              ) : null}
            </article>
          ))}
        </div>
      </section>
      </div>
    </div>
  );
}
