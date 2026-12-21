import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { LookupForm } from "@/components/LookupForm";
import { PRICING_LINE } from "@/lib/company";
import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_TEL } from "@/lib/constants";

const METRICS = [
  { value: "Licensed", label: "Broward County Compliant" },
  { value: "60-Min", label: "Broward Release SLA" },
  { value: "24/7", label: "Online & On-Site Release" },
  { value: "15-Day", label: "In-Account Dispute Process" },
] as const;

const SERVICES = [
  {
    title: "Commercial Property Enforcement",
    detail: "Protect customer, patient, and tenant spaces at retail plazas, offices, medical centers, restaurants, and private lots.",
    href: "/commercial",
  },
  {
    title: "Residential & HOA Communities",
    detail: "Keep assigned resident spaces, visitor parking, and fire lanes clear for HOAs, condominiums, apartments, and townhomes.",
    href: "/residential",
  },
  {
    title: "Permit & Guest Whitelists",
    detail: "Authorized resident, tenant, employee, and guest plates stay protected, including CSV upload in the property portal.",
    href: "/enroll",
  },
  {
    title: "Online & On-Site Driver Release",
    detail: `Drivers can look up a boot, pay online, or pay an on-site technician. ${PRICING_LINE}.`,
    href: "/#lookup",
  },
  {
    title: "Broward Signage & Manifest Compliance",
    detail: "Posted notice, signage review, and digital and physical receipts with the required Broward manifest fields.",
    href: "/terms",
  },
  {
    title: "Optional ParkCar Patrol & Citations Add-On",
    detail: "ParkCar patrol and citations are optional and never required to boot with Boot Bros.",
    href: "/enroll",
  },
] as const;

const SECTORS = [
  { label: "Retail Plazas", href: "/commercial" },
  { label: "Office & Medical Parks", href: "/commercial" },
  { label: "Mixed-Use Centers", href: "/commercial" },
  { label: "HOAs & Condominiums", href: "/residential" },
  { label: "Apartment Communities", href: "/residential" },
  { label: "Restaurants & Hospitality", href: "/commercial" },
  { label: "Private Lots", href: "/commercial" },
] as const;

const ADVANTAGES = [
  { n: "01", title: "Direct Immobilization Agreement", detail: "Properties contract directly with Boot Bros. under a licensed property service agreement." },
  { n: "02", title: "60-Minute Broward Release SLA", detail: "After payment or an on-site request, a technician is dispatched against the Broward 60-minute release SLA." },
  { n: "03", title: "Transparent Digital & Physical Receipts", detail: "Drivers receive a digital receipt and a physical technician receipt with the required manifest fields." },
  { n: "04", title: "Digital Property Portal + Whitelists", detail: "Signed-in property teams manage agreements, permits, and boot activity from the property portal." },
] as const;

export default function HomePage() {
  return (
    <div>
      <section className="shell grid items-center gap-10 py-12 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="eyebrow">BROWARD COUNTY · LICENSED VEHICLE IMMOBILIZATION</p>
          <div className="yellow-rule mt-4 w-16" />
          <h1 className="display mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
            Lot enforcement for properties. A clear release for drivers.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Boot Bros. protects commercial properties and residential communities with direct immobilization
            agreements, permit whitelists, and Broward-compliant release. {PRICING_LINE}.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/#lookup" className="btn btn-ghost">
              Look Up / Pay a Boot
            </Link>
          </div>
        </div>
        <div className="flex justify-center lg:justify-end">
          <BrandLogo variant="stacked-full" priority className="hero-logo" />
        </div>
      </section>

      <section className="band">
        <div className="shell grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {METRICS.map((metric) => (
            <div key={metric.label}>
              <p className="display text-3xl font-extrabold">{metric.value}</p>
              <p className="mt-1 text-sm text-muted">{metric.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="lookup" className="shell py-12">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="eyebrow">Driver lookup</p>
            <h2 className="display mt-3 text-3xl font-extrabold">Look up a boot and pay to release it</h2>
            <p className="mt-3 text-muted">
              Enter a license plate or boot reference. Lookup stays open without a driver sign-in. Online card payment
              asks the driver to create or sign in to an account so the digital receipt is saved.
            </p>
          </div>
          <LookupForm />
        </div>
      </section>

      <section className="band">
        <div className="shell py-12">
          <p className="eyebrow">Services</p>
          <h2 className="display mt-3 text-3xl font-extrabold">One partner. Every layer of lot enforcement.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((service) => (
              <Link key={service.title} href={service.href} className="card block p-6 hover:border-[#f5c400]">
                <h3 className="display text-xl font-extrabold">{service.title}</h3>
                <p className="mt-3 text-sm text-muted">{service.detail}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="shell py-12">
        <p className="eyebrow">Property sectors</p>
        <h2 className="display mt-3 text-3xl font-extrabold">Trusted across property sectors.</h2>
        <div className="mt-6 flex flex-wrap gap-3">
          {SECTORS.map((sector) => (
            <Link key={sector.label} href={sector.href} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold hover:border-[#f5c400]">
              {sector.label}
            </Link>
          ))}
          <Link href="/enroll" className="rounded-full border border-[#f5c400] bg-[#fff8d6] px-4 py-2 text-sm font-semibold">
            Enroll a property
          </Link>
        </div>
      </section>

      <section className="band">
        <div className="shell py-12">
          <p className="eyebrow">Why Boot Bros.</p>
          <h2 className="display mt-3 text-3xl font-extrabold">The advantages that separate us.</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {ADVANTAGES.map((item) => (
              <article key={item.n} className="border-t-2 border-[#f5c400] pt-4">
                <p className="display text-2xl font-extrabold text-accent">{item.n}</p>
                <h3 className="display mt-2 text-xl font-extrabold">{item.title}</h3>
                <p className="mt-2 text-muted">{item.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="shell py-12">
        <div className="rounded-[24px] border border-line bg-[#f4f5f7] px-6 py-10 md:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6b5200]">Property enrollment</p>
          <h2 className="display mt-3 text-3xl font-extrabold">Enroll your property and start with a compliance check.</h2>
          <p className="mt-3 max-w-2xl text-muted">
            Sign up online, complete a site and signage compliance check, sign a direct immobilization agreement, set
            the permit whitelist, and begin active enforcement.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/enroll" className="btn btn-yellow">
              Enroll Your Property
            </Link>
            <Link href="/commercial" className="btn btn-ghost">
              Commercial Properties
            </Link>
            <Link href="/residential" className="btn btn-ghost">
              Residential Properties
            </Link>
          </div>
        </div>
        <p className="mt-6 text-sm text-muted">
          Need help at the lot? Call or text{" "}
          <a className="mono font-semibold text-[#1f2937] hover:underline" href={`tel:${SUPPORT_PHONE_TEL}`}>
            {SUPPORT_PHONE}
          </a>{" "}
          or email{" "}
          <a className="font-semibold text-[#1f2937] hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>
    </div>
  );
}
