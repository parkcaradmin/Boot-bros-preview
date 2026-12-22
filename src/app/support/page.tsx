import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { CompanyContact } from "@/components/CompanyContact";
import { COUNTY, SUPPORT_PHONE, SUPPORT_PHONE_TEL } from "@/lib/constants";
import { PRICING_LINE } from "@/lib/company";
import { formatUsd } from "@/lib/fees";
import { RELEASE_FEE_CENTS } from "@/lib/constants";

export default function SupportPage() {
  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Customer service support</p>
          <h1 className="display text-3xl font-extrabold">SMS and phone help</h1>
        </div>
      </div>
      <section className="card max-w-2xl p-6">
        <p className="text-muted">
          For release status, technician ETA, or a receipt question in {COUNTY}, call or text Boot Bros.
        </p>
        <a className="mono mt-4 block text-3xl font-bold text-[#1f2937]" href={`tel:${SUPPORT_PHONE_TEL}`}>
          {SUPPORT_PHONE}
        </a>
        <CompanyContact className="mt-4" />
        <ul className="mt-6 space-y-2 text-sm text-muted">
          <li>Flat release fee: {formatUsd(RELEASE_FEE_CENTS)}</li>
          <li>{PRICING_LINE}</li>
          <li>
            Release timing and ordinance disclosures are in{" "}
            <Link href="/terms" className="text-yellow underline">
              Terms & Conditions
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
