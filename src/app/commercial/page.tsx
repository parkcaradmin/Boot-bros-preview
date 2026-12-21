import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { CompanyContact } from "@/components/CompanyContact";
import { OnboardingSteps } from "@/components/OnboardingSteps";
import { PRICING_LINE } from "@/lib/company";

const BENEFITS = [
  {
    title: "Protect customer, patient, and tenant spaces",
    detail:
      "Keep unauthorized overflow, commuter abuse, and non-patron parking out of customer, patient, and tenant spaces so turnover stays high and tenant complaints go down.",
  },
  {
    title: "Licensed Broward Enforcement",
    detail: "Boot Bros. protects the lot under a direct immobilization agreement and a licensed property service agreement.",
  },
  {
    title: "Faster resolution than towing",
    detail: `Vehicles stay on-site. Drivers can pay online or through an on-site technician. ${PRICING_LINE}. Broward County's 60-minute release SLA backs the removal.`,
  },
  {
    title: "Tenant and employee permit whitelists",
    detail: "Authorized tenant and employee plates stay protected, and the digital property portal reports permits and boot activity.",
  },
  {
    title: "Optional ParkCar patrol and citations",
    detail: "Properties can add ParkCar patrol and citations for broader parking management. ParkCar is optional and is not required to boot with Boot Bros.",
  },
] as const;

export default function CommercialPage() {
  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Commercial properties</p>
          <h1 className="display text-3xl font-extrabold">Lot protection for plazas, offices, and private lots</h1>
        </div>
      </div>
      <p className="max-w-3xl text-muted">
        Retail plazas, office parks, medical centers, restaurants, mixed-use developments, and private lots can enroll
        directly with Boot Bros.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {BENEFITS.map((benefit) => (
          <article key={benefit.title} className="card p-6">
            <h2 className="display text-xl font-extrabold">{benefit.title}</h2>
            <p className="mt-3 text-muted">{benefit.detail}</p>
          </article>
        ))}
      </div>
      <div className="mt-6">
        <OnboardingSteps />
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/enroll?category=commercial" className="btn btn-yellow">
          Enroll your property
        </Link>
        <Link href="/residential" className="btn btn-ghost">
          Residential Properties
        </Link>
      </div>
      <section className="card mt-6 p-6">
        <h2 className="display text-xl font-extrabold">Contact Boot Bros.</h2>
        <CompanyContact className="mt-3" />
      </section>
    </div>
  );
}
