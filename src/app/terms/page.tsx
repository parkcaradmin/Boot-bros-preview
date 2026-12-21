import { BrandLogo } from "@/components/BrandLogo";
import { FeeBreakdown } from "@/components/FeeBreakdown";
import { CompanyContact } from "@/components/CompanyContact";
import { COUNTY, DISPUTE_WINDOW_DAYS, ORDINANCE, PHYSICAL_RECEIPT_NOTICE, RELEASE_FEE_CENTS, SLA_MINUTES } from "@/lib/constants";
import { DISPUTE_POLICY_NOTICE, PRICING_LINE } from "@/lib/company";
import { creditCardFeeCents, formatUsd, totalDueCents } from "@/lib/fees";

export default function TermsPage() {
  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Legal disclosures</p>
          <h1 className="display text-3xl font-extrabold">Terms & Conditions</h1>
        </div>
      </div>

      <div className="grid gap-4">
        <section className="card p-6">
          <h2 className="display text-xl font-extrabold">Broward County technician release SLA</h2>
          <p className="mt-3 text-muted">
            After a driver pays the release fee online or requests a technician for on-site payment, Boot Bros.
            dispatches a field technician to remove the boot. In {COUNTY}, the operational release SLA is{" "}
            {SLA_MINUTES} minutes from dispatch. Live countdown timers appear on Track Tech, the release record, and
            the Dispatch Console while a technician is assigned.
          </p>
        </section>

        <section className="card p-6">
          <h2 className="display text-xl font-extrabold">{ORDINANCE}</h2>
          <p className="mt-3 text-muted">
            Non-consent immobilization and release in Broward County follow {ORDINANCE} and Chapter 715, Florida
            Statutes. The maximum non-consent immobilization release fee is {formatUsd(RELEASE_FEE_CENTS)}. {PRICING_LINE}.
            The 3% fee of {formatUsd(creditCardFeeCents())} applies to credit cards only, after North.com EPX BIN
            detection. Debit cards, prepaid cards, and cash stay {formatUsd(RELEASE_FEE_CENTS)}.
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted">
            <li>{PRICING_LINE}.</li>
            <li>A credit card total is {formatUsd(totalDueCents("CARD"))}: {formatUsd(RELEASE_FEE_CENTS)} release fee plus {formatUsd(creditCardFeeCents())} credit card fee.</li>
          </ul>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-[#f8f9fa] p-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-yellow">Cash & Debit $78.00</p>
              <FeeBreakdown tender="DEBIT" />
            </div>
            <div className="rounded-xl border border-line bg-[#f8f9fa] p-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-yellow">Credit Card $80.34</p>
              <FeeBreakdown tender="CARD" />
            </div>
          </div>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted">
            <li>A digital receipt is saved to the driver account created during online card checkout, and the immediate confirmation receipt stays available after payment.</li>
            <li>{PHYSICAL_RECEIPT_NOTICE}</li>
            <li>
              Disputes and wrongful immobilization appeals must be filed within {DISPUTE_WINDOW_DAYS} days of the boot
              or payment date. The receipt and dispute form show the exact deadline and days remaining. New
              submissions close after {DISPUTE_WINDOW_DAYS} days.
            </li>
            <li>Signed-in drivers can file a dispute from My Account. Other drivers can use the Appeals page during the same {DISPUTE_WINDOW_DAYS}-day window.</li>
            <li>{DISPUTE_POLICY_NOTICE}</li>
          </ul>
        </section>

        <section className="card p-6">
          <h2 className="display text-xl font-extrabold">Support</h2>
          <p className="mt-3 text-muted">
            Questions about a release, receipt, or appeal can be directed to Boot Bros.
          </p>
          <CompanyContact className="mt-4" />
        </section>
      </div>
    </div>
  );
}
