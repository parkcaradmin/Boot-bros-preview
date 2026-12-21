import { BrandLogo } from "@/components/BrandLogo";
import { DriverAccountSignIn } from "@/components/DriverAccountSignIn";

export default function ReleaseAccountPage() {
  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Driver account</p>
          <h1 className="display text-3xl font-extrabold">Saved receipts</h1>
        </div>
      </div>
      <p className="mb-6 max-w-2xl text-muted">
        Sign in to the driver account created during online checkout to view digital receipts and file a dispute
        within 15 days.
      </p>
      <DriverAccountSignIn />
    </div>
  );
}
