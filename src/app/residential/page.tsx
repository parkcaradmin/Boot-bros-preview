import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { CompanyContact } from "@/components/CompanyContact";
import { OnboardingSteps } from "@/components/OnboardingSteps";

const BENEFITS = [
  {
    title: "Keep assigned spaces, visitor parking, and fire lanes clear",
    detail: "Assigned resident spaces, visitor parking, and fire lanes stay available and fair for the community.",
  },
  {
    title: "Resident and guest permit whitelists",
    detail:
      "Property managers can add resident and guest plates in the property portal, including CSV upload, so authorized residents and registered guests are not booted.",
  },
  {
    title: "Flexible Service Agreements",
    detail: "HOAs and property managers can use a direct immobilization agreement tailored to the community.",
  },
  {
    title: "Compliant, transparent Broward enforcement",
    detail:
      "Boot Bros. provides signage guidance, documented manifest and receipt records, and a 15-day in-account driver dispute process so management and HOA boards stay out of driver arguments.",
  },
  {
    title: "Optional ParkCar patrol and citations",
    detail: "Communities can add ParkCar patrol and citations. ParkCar is optional and is not required to boot with Boot Bros.",
  },
] as const;

export default function ResidentialPage() {
  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Residential properties</p>
          <h1 className="display text-3xl font-extrabold">Fair parking for HOAs, condos, apartments, and townhomes</h1>
        </div>
      </div>
      <p className="max-w-3xl text-muted">
        HOAs, condominium associations, apartment communities, and townhomes can enroll directly with Boot Bros.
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
        <Link href="/enroll?category=residential" className="btn btn-yellow">
          Enroll your property
        </Link>
        <Link href="/commercial" className="btn btn-ghost">
          Commercial Properties
        </Link>
      </div>
      <section className="card mt-6 p-6">
        <h2 className="display text-xl font-extrabold">Contact Boot Bros.</h2>
        <CompanyContact className="mt-3" />
      </section>
    </div>
  );
}
