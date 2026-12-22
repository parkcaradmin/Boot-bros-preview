import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { CompanyContact } from "@/components/CompanyContact";
import { browardLicenseNumber, CONSUMER_PROTECTION_PHONE } from "@/lib/company";
import { COUNTY, ORDINANCE, SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_TEL } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="no-print mt-16 border-t border-line bg-[#f4f5f7] text-[#334155]">
      <div className="shell grid gap-8 py-10 md:grid-cols-[1.2fr_0.8fr]">
        <div>
          <BrandLogo variant="stacked-full" className="footer-logo" />
          <p className="mt-4 max-w-md text-sm text-[#4b5563]">
            {COUNTY} vehicle immobilization for commercial properties, residential communities, and drivers.
            Broward release records include the required manifest fields.
          </p>
          <p className="mt-3 text-sm text-[#4b5563]">
            {ORDINANCE}. Operating license {browardLicenseNumber()}.
          </p>
          <CompanyContact className="mt-3" />
          <p className="mt-2 text-sm text-[#4b5563]">
            Broward County Consumer Protection Division {CONSUMER_PROTECTION_PHONE}.
          </p>
        </div>
        <div className="flex flex-col gap-2 text-sm text-[#4b5563] md:items-end">
          <div>
            Customer service support{" "}
            <a className="mono text-[#1f2937] hover:underline" href={`tel:${SUPPORT_PHONE_TEL}`}>
              {SUPPORT_PHONE}
            </a>
          </div>
          <a className="hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          <Link href="/commercial" className="hover:underline">
            Commercial Properties
          </Link>
          <Link href="/residential" className="hover:underline">
            Residential Properties
          </Link>
          <Link href="/enroll" className="font-semibold text-[#6b5200] hover:underline">
            Enroll Your Property
          </Link>
          <Link href="/#lookup" className="hover:underline">
            Boot Lookup
          </Link>
          <Link href="/my-account" className="hover:underline">
            My Account
          </Link>
          <Link href="/terms" className="font-semibold text-[#6b5200] hover:underline">
            Terms & Conditions
          </Link>
          <Link href="/login" className="hover:underline">
            Operator Login
          </Link>
          <Link href="/property-login" className="hover:underline">
            Property Login
          </Link>
        </div>
      </div>
    </footer>
  );
}
