import { BrandLogo } from "@/components/BrandLogo";
import { LookupForm } from "@/components/LookupForm";
import { SlaCountdown } from "@/components/SlaCountdown";
import { StatusBadge } from "@/components/StatusBadge";
import { PHYSICAL_RECEIPT_NOTICE } from "@/lib/constants";
import { PRICING_LINE } from "@/lib/company";
import { readyDb } from "@/lib/ready";
import { getByReference } from "@/lib/records";

export const dynamic = "force-dynamic";

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;
  await readyDb();
  const record = ref ? await getByReference(ref) : null;

  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Live dispatch</p>
          <h1 className="display text-3xl font-extrabold">Track technician</h1>
        </div>
      </div>
      <LookupForm actionLabel="Track tech" nextPath="track" />
      {record ? (
        <section className="card mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="plate text-2xl font-bold">{record.plate}</div>
            <StatusBadge status={record.status} />
          </div>
          <p className="mt-2 text-muted">
            {record.lotName} · {record.zone}
          </p>
          <div className="mt-5">
            <SlaCountdown deadline={record.status === "RELEASED" ? null : record.slaDeadline} released={record.status === "RELEASED"} />
          </div>
          <p className="mt-4">
            {record.technicianName
              ? `${record.technicianName} is assigned${record.techEtaMinutes ? ` · ETA ${record.techEtaMinutes} min` : ""}`
              : "A technician is assigned after you choose a release path."}
          </p>
          <p className="mt-3 text-sm text-muted">
            {PRICING_LINE}.{" "}
            {PHYSICAL_RECEIPT_NOTICE}
          </p>
          {record.physicalReceiptNumber ? (
            <p className="mt-2 text-sm">Physical receipt {record.physicalReceiptNumber}</p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
