import { AppealForm } from "@/components/AppealForm";
import { BrandLogo } from "@/components/BrandLogo";
import { DISPUTE_WINDOW_DAYS, ORDINANCE } from "@/lib/constants";
import { DISPUTE_POLICY_NOTICE } from "@/lib/company";

export default function AppealsPage() {
  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Refund appeals</p>
          <h1 className="display text-3xl font-extrabold">Wrongful immobilization appeal</h1>
        </div>
      </div>
      <p className="mb-6 max-w-3xl text-muted">
        Look up the boot by plate or reference, then submit a refund or wrongful immobilization appeal with your
        reason, contact details, and evidence notes. Appeals must be filed within {DISPUTE_WINDOW_DAYS} days of the
        boot or payment date. Signed-in drivers can also file a dispute from a saved receipt in My Account. Boot Bros.
        reviews appeals under {ORDINANCE}. {DISPUTE_POLICY_NOTICE}
      </p>
      <AppealForm />
    </div>
  );
}
