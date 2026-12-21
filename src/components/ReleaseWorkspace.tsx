"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { DriverCheckoutAccount, type DriverAccount } from "@/components/DriverCheckoutAccount";
import { SlaCountdown } from "@/components/SlaCountdown";
import { StatusBadge } from "@/components/StatusBadge";
import { FeeBreakdown } from "@/components/FeeBreakdown";
import { PHYSICAL_RECEIPT_NOTICE, SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_TEL } from "@/lib/constants";
import { PRICING_LINE } from "@/lib/company";
import { disputeStart, disputeWindow } from "@/lib/dispute-window";
import { DisputeWindowNotice } from "@/components/DisputeWindowNotice";
import { formatUsd } from "@/lib/fees";
import { formatBrowardStamp } from "@/lib/format";
import type { ImmobilizationRecord } from "@/lib/records";
import { tokenizeSandboxCard } from "@/lib/tokenize";

export function ReleaseWorkspace({ initial }: { initial: ImmobilizationRecord }) {
  const [record, setRecord] = useState(initial);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cardNumber, setCardNumber] = useState("4242424242424242");
  const [cardName, setCardName] = useState("Demo Driver");
  const [expiry, setExpiry] = useState("12/28");
  const [cvc, setCvc] = useState("424");
  const [driver, setDriver] = useState<DriverAccount | null>(null);
  const [cardTotalCents, setCardTotalCents] = useState<number | null>(null);
  const [cardFunding, setCardFunding] = useState<string | null>(null);
  const idempotencyKey = useMemo(() => `pay-${record.reference}-${crypto.randomUUID()}`, [record.reference]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data: { driver?: DriverAccount | null }) => setDriver(data.driver ?? null))
      .catch(() => setDriver(null));
  }, []);

  useEffect(() => {
    if (!driver) return;
    const digits = cardNumber.replace(/\D/g, "");
    if (digits.length < 13) {
      setCardFunding(null);
      setCardTotalCents(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      fetch("/api/pay/bin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cardBin: digits.slice(0, 6), cardLast4: digits.slice(-4) }),
      })
        .then(async (response) => {
          const data = (await response.json()) as { totalCents?: number; funding?: string };
          if (cancelled) return;
          if (!response.ok || !data.totalCents || !data.funding) {
            setCardFunding(null);
            setCardTotalCents(null);
            return;
          }
          setCardFunding(data.funding);
          setCardTotalCents(data.totalCents);
        })
        .catch(() => {
          if (!cancelled) {
            setCardFunding(null);
            setCardTotalCents(null);
          }
        });
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [driver, cardNumber]);

  async function payOnline(event: FormEvent) {
    event.preventDefault();
    if (!driver) {
      setError("Create or sign in to a driver account before paying online.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const tokenized = tokenizeSandboxCard({ cardNumber, expiry, cvc });
      const binResponse = await fetch("/api/pay/bin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cardBin: tokenized.cardBin, cardLast4: tokenized.cardLast4 }),
      });
      const bin = (await binResponse.json()) as { totalCents?: number; funding?: string; error?: string };
      if (!binResponse.ok || !bin.totalCents) throw new Error(bin.error ?? "North.com EPX BIN detection failed");
      setCardTotalCents(bin.totalCents);
      setCardFunding(bin.funding ?? null);
      const intentResponse = await fetch("/api/pay/intent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reference: record.reference }),
      });
      const intent = (await intentResponse.json()) as { paymentToken?: string; error?: string };
      if (!intentResponse.ok || !intent.paymentToken) throw new Error(intent.error ?? "Unable to start checkout");
      const response = await fetch("/api/release/online", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reference: record.reference,
          paymentToken: intent.paymentToken,
          cardLast4: tokenized.cardLast4,
          cardBin: tokenized.cardBin,
          cardName,
          idempotencyKey,
        }),
      });
      const data = (await response.json()) as {
        record?: ImmobilizationRecord;
        message?: string;
        error?: string;
      };
      if (data.record) setRecord(data.record);
      if (!response.ok) throw new Error(data.message ?? data.error ?? "Payment failed");
      setMessage(data.message ?? "Payment approved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  async function dispatchOnSite() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/release/onsite", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reference: record.reference }),
      });
      const data = (await response.json()) as { record?: ImmobilizationRecord; message?: string; error?: string };
      if (!response.ok || !data.record) throw new Error(data.error ?? "Dispatch failed");
      setRecord(data.record);
      setMessage(data.message ?? "Technician dispatched.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dispatch failed");
    } finally {
      setBusy(false);
    }
  }

  const unpaidBooted = record.status === "BOOTED";

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-[0.16em] text-muted">Boot reference</div>
            <div className="mono text-2xl font-bold text-yellow">{record.reference}</div>
          </div>
          <StatusBadge status={record.status} />
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-[0.14em] text-muted">License plate</dt>
            <dd className="plate text-2xl font-bold">{record.plate}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.14em] text-muted">Lot / zone</dt>
            <dd className="font-semibold">
              {record.lotName} · {record.zone}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-[0.14em] text-muted">Location</dt>
            <dd>{record.address}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.14em] text-muted">Immobilized</dt>
            <dd className="mono text-sm">{formatBrowardStamp(record.bootedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.14em] text-muted">Release fee</dt>
            <dd className="font-bold text-yellow">
              {formatUsd(record.feeCents)}
              {record.paymentStatus === "UNPAID"
                ? ` · ${PRICING_LINE}`
                : ` · paid ${formatUsd(record.feeCents + record.surchargeCents)}`}
            </dd>
          </div>
        </dl>
        <p className="mt-5 text-sm text-muted">{record.notes}</p>
        <p className="mt-2 text-sm text-muted">{record.photoNotes}</p>
        <div className="mt-6 rounded-2xl border border-line bg-[#f8f9fa] p-4">
          <SlaCountdown deadline={record.status === "RELEASED" ? null : record.slaDeadline} released={record.status === "RELEASED"} />
          {record.technicianName ? (
            <p className="mt-3 text-sm">
              Assigned technician <span className="font-bold text-[#1f2937]">{record.technicianName}</span>
              {record.techEtaMinutes ? ` · ETA ${record.techEtaMinutes} min` : ""}
              {record.technicianPhone ? ` · ${record.technicianPhone}` : ""}
            </p>
          ) : null}
        </div>
        {record.receiptCode ? (
          <div className="mt-4 space-y-2">
            <p>
              Digital receipt:{" "}
              <Link className="mono text-yellow underline" href={`/receipt/${record.receiptCode}`}>
                {record.receiptCode}
              </Link>
              {record.driverId ? (
                <>
                  {" "}
                  · <Link className="text-yellow underline" href="/my-account">Saved in My Account</Link>
                </>
              ) : null}
            </p>
            <DisputeWindowNotice window={disputeWindow(disputeStart(record.paidAt, record.bootedAt))} />
          </div>
        ) : null}
        {record.status !== "BOOTED" ? <p className="mt-3 text-sm text-muted">{PHYSICAL_RECEIPT_NOTICE}</p> : null}
        {record.physicalReceiptNumber ? (
          <p className="mt-2 text-sm">Physical receipt {record.physicalReceiptNumber}</p>
        ) : null}
        <p className="mt-4 text-sm text-muted">
          SMS / phone support:{" "}
          <a className="mono text-[#1f2937] hover:underline" href={`tel:${SUPPORT_PHONE_TEL}`}>
            {SUPPORT_PHONE}
          </a>
          {" · "}
          <a className="text-[#1f2937] hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </p>
      </section>

      <section className="space-y-4">
        {unpaidBooted ? (
          <>
            <form onSubmit={payOnline} className="card p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-yellow">Option 1</p>
              <h2 className="display mt-1 text-xl font-extrabold">Pay Online Now</h2>
              <p className="mt-2 text-sm font-semibold text-[#1f2937]">{PRICING_LINE}</p>
              <p className="mt-2 text-sm text-muted">
                North.com EPX sandbox checkout. The browser tokenizes the card, and the server uses BIN detection so the 3% fee applies only to credit cards. Credit test card ending 4242 succeeds at $80.34. Debit test card ending 5556 succeeds at $78.00. Ending 0002 declines.
              </p>
              <p className="mt-2 text-sm text-muted">{PHYSICAL_RECEIPT_NOTICE}</p>
              <div className="mt-3 rounded-xl border border-line bg-[#f8f9fa] p-3">
                {cardFunding ? (
                  <>
                    <FeeBreakdown
                      tender={cardFunding === "CREDIT" ? "CARD" : "DEBIT"}
                      surchargeCents={cardFunding === "CREDIT" ? 234 : 0}
                    />
                    <p className="mt-2 text-sm text-muted">
                      North.com EPX BIN detection: {cardFunding.toLowerCase()} · {formatUsd(cardTotalCents ?? 7800)}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted">
                    Sign in and enter the card so North.com EPX BIN detection can set the credit card fee.
                  </p>
                )}
              </div>
              <div className="mt-4 grid gap-3">
                <DriverCheckoutAccount driver={driver} onSignedIn={setDriver} />
                <input className="field" value={cardName} onChange={(e) => setCardName(e.target.value)} placeholder="Name on card" />
                <input
                  className="field plate"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, "").slice(0, 19))}
                  placeholder="Card number"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  maxLength={19}
                />
                <div className="grid grid-cols-2 gap-3">
                  <input className="field" value={expiry} onChange={(e) => setExpiry(e.target.value)} placeholder="MM/YY" />
                  <input className="field" value={cvc} onChange={(e) => setCvc(e.target.value)} placeholder="CVC" />
                </div>
                <button className="btn btn-yellow" disabled={busy || !driver} type="submit">
                  {cardTotalCents ? `Pay ${formatUsd(cardTotalCents)} and dispatch tech` : "Pay and dispatch tech"}
                </button>
              </div>
            </form>
            <div className="card p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-yellow">Option 2</p>
              <h2 className="display mt-1 text-xl font-extrabold">Dispatch Tech Now & Pay On-Site</h2>
              <p className="mt-2 text-sm text-muted">
                No upfront online payment. A technician is dispatched immediately. {PRICING_LINE}. Pay the technician
                on-site right before boot removal. {PHYSICAL_RECEIPT_NOTICE}
              </p>
              <button className="btn btn-yellow mt-4 w-full" disabled={busy} type="button" onClick={dispatchOnSite}>
                Dispatch tech now
              </button>
            </div>
          </>
        ) : (
          <div className="card p-5">
            <h2 className="display text-xl font-extrabold">
              {record.status === "RELEASED" ? "Boot released" : "Release in progress"}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {record.status === "RELEASED"
                ? `This immobilization is released. Open the digital receipt for the paid total. ${PHYSICAL_RECEIPT_NOTICE}`
                : record.releasePath === "ON_SITE" && record.paymentStatus === "UNPAID"
                  ? `${PRICING_LINE}. Pay the technician on-site right before boot removal. ${PHYSICAL_RECEIPT_NOTICE}`
                  : `A Boot Bros. technician is assigned. Track the release on this page. ${PHYSICAL_RECEIPT_NOTICE}`}
            </p>
          </div>
        )}
        {message ? <p className="text-sm text-[#047857]">{message}</p> : null}
        {error ? <p className="text-sm text-[#ff5a4f]">{error}</p> : null}
      </section>
    </div>
  );
}
