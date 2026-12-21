import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { ReleaseWorkspace } from "@/components/ReleaseWorkspace";
import { readyDb } from "@/lib/ready";
import { getByReference } from "@/lib/records";

export const dynamic = "force-dynamic";

export default async function ReleasePage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  await readyDb();
  const record = await getByReference(decodeURIComponent(reference));
  if (!record) notFound();

  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Driver release</p>
          <h1 className="display text-3xl font-extrabold">Immobilization record</h1>
        </div>
      </div>
      <ReleaseWorkspace initial={record} />
    </div>
  );
}
