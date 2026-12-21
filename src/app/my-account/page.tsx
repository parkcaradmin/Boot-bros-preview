import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { DriverAccountPortal } from "@/components/DriverAccountPortal";
import { getCurrentDriverSession } from "@/lib/auth";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export default async function MyAccountPage() {
  await readyDb();
  const driver = await getCurrentDriverSession();
  if (!driver) redirect("/release-account");

  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Driver account</p>
          <h1 className="display text-3xl font-extrabold">My receipts</h1>
          <p className="text-sm text-muted">Signed in as {driver.name}</p>
        </div>
      </div>
      <DriverAccountPortal />
    </div>
  );
}
