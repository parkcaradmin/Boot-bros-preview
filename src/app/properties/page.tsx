import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { OnboardingSteps } from "@/components/OnboardingSteps";

export default function PropertiesPage() {
  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Commercial & residential</p>
          <h1 className="display text-3xl font-extrabold">Property services with Boot Bros.</h1>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="display text-2xl font-extrabold">Commercial properties</h2>
          <p className="mt-3 text-muted">
            Retail plazas, office parks, medical centers, restaurants, mixed-use developments, and private lots can
            protect customer, patient, and tenant spaces under a direct immobilization agreement.
          </p>
          <Link href="/commercial" className="btn btn-ghost mt-5">
            Commercial Properties
          </Link>
        </section>
        <section className="card p-6">
          <h2 className="display text-2xl font-extrabold">Residential properties</h2>
          <p className="mt-3 text-muted">
            HOAs, condominium associations, apartment communities, and townhomes can keep resident, visitor, and fire
            lane parking fair, with permit whitelists and a licensed property service agreement.
          </p>
          <Link href="/residential" className="btn btn-ghost mt-5">
            Residential Properties
          </Link>
        </section>
      </div>
      <div className="mt-6">
        <OnboardingSteps />
      </div>
      <section className="card mt-6 p-6">
        <h2 className="display text-2xl font-extrabold">Optional ParkCar add-on</h2>
        <p className="mt-3 text-muted">
          A property that signs a Boot Bros. immobilization contract can run Boot Bros. Standalone, or optionally add
          ParkCar Paid Parking, Patrol & FL § 715.075 Citations. ParkCar is optional and is not required to boot with
          Boot Bros.
        </p>
        <div className="mt-5 rounded-2xl border border-yellow/40 bg-yellow/10 p-4">
          <p className="font-bold text-yellow">Service agreement</p>
          <p className="mt-2 text-sm">
            Boot Bros. provides licensed Broward immobilization under a direct property service agreement.
          </p>
        </div>
        <Link href="/enroll" className="btn btn-yellow mt-5">
          Enroll your property
        </Link>
      </section>
    </div>
  );
}
