import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { DispatchConsole } from "@/components/DispatchConsole";
import { getCurrentSession } from "@/lib/auth";
import { readyDb } from "@/lib/ready";
import { canAccessDispatch } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function DispatchPage() {
  await readyDb();
  const session = await getCurrentSession();
  if (!session || !canAccessDispatch(session.role)) {
    redirect("/login");
  }

  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Role-gated console</p>
          <h1 className="display text-3xl font-extrabold">Dispatch Console</h1>
          <p className="text-sm text-muted">
            Signed in as {session.name} · {session.role}
          </p>
        </div>
      </div>
      <DispatchConsole role={session.role} />
    </div>
  );
}
