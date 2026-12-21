import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { getCurrentSession } from "@/lib/auth";
import { COUNTY, ORDINANCE, SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_TEL } from "@/lib/constants";
import { formatUsd } from "@/lib/fees";
import { readyDb } from "@/lib/ready";
import { getByReference } from "@/lib/records";
import { canAccessDispatch } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function PrintNoticePage({ params }: { params: Promise<{ reference: string }> }) {
  await readyDb();
  const session = await getCurrentSession();
  if (!session || !canAccessDispatch(session.role)) redirect("/login");
  const { reference } = await params;
  const record = await getByReference(decodeURIComponent(reference));
  if (!record) redirect("/dispatch");

  return (
    <div className="shell py-10">
      <article className="print-sheet card mx-auto max-w-md p-6">
        <div className="flex justify-center">
          <BrandLogo size={140} />
        </div>
        <h1 className="display mt-3 text-center text-xl font-extrabold">Zebra ZQ520 / ZQ521 notice</h1>
        <p className="mt-4 text-sm">Immobilization notice · {COUNTY}</p>
        <p className="plate mt-2 text-2xl font-bold">{record.plate}</p>
        <p className="mono text-sm">{record.reference}</p>
        <p className="mt-3 text-sm">
          {record.lotName} · {record.zone}
        </p>
        <p className="text-sm">{record.address}</p>
        <p className="mt-3 text-sm">{record.notes}</p>
        <p className="mt-4 font-bold">Release fee {formatUsd(record.feeCents)}</p>
        <p className="text-sm">Cash & Debit: $78.00 ($0 fee) · Credit Card: $80.34 (3% credit card fee)</p>
        <p className="mt-2 text-sm">
          {[record.vehicleMake, record.vehicleModel, record.vehicleColor].filter(Boolean).join(" · ")}
        </p>
        <p className="text-sm">Reason: {record.immobilizationReason ?? record.notes}</p>
        <p className="mt-4 text-xs">
          Pay online or request a technician. On-site payment is collected immediately before boot removal. {ORDINANCE}.
          Support{" "}
          <a href={`tel:${SUPPORT_PHONE_TEL}`}>{SUPPORT_PHONE}</a>
          {" · "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </article>
    </div>
  );
}
