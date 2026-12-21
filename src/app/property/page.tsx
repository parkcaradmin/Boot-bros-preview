import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { PropertyPortal } from "@/components/PropertyPortal";
import { getCurrentSession } from "@/lib/auth";
import { readyDb } from "@/lib/ready";
import { canAccessPropertyPortal } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function PropertyPage() {
  await readyDb();
  const session = await getCurrentSession();
  if (!session || !canAccessPropertyPortal(session.role)) redirect("/property-login");

  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Property portal</p>
          <h1 className="display text-3xl font-extrabold">Commercial & Residential Property Login</h1>
          <p className="text-sm text-muted">
            Signed in as {session.name} · {session.role.replaceAll("_", " ")}
          </p>
        </div>
      </div>
      <PropertyPortal />
    </div>
  );
}
