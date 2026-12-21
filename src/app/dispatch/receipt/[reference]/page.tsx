import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { ReceiptManifest } from "@/components/ReceiptManifest";
import { getCurrentSession } from "@/lib/auth";
import { COUNTY, ORDINANCE, PHYSICAL_RECEIPT_NOTICE, SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_TEL } from "@/lib/constants";
import { readyDb } from "@/lib/ready";
import { getByReference } from "@/lib/records";
import { canAccessDispatch } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function PhysicalReceiptPage({ params }: { params: Promise<{ reference: string }> }) {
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
        <h1 className="display mt-3 text-center text-xl font-extrabold">Physical receipt</h1>
        <p className="mt-2 text-center text-sm">Hand this copy to the driver at arrival or boot removal.</p>
        <p className="mono mt-4 text-center text-yellow">{record.physicalReceiptNumber ?? "Issued at arrival or removal"}</p>
        <p className="mono text-center text-sm">{record.reference}</p>
        <ReceiptManifest record={record} />
        <p className="mt-4 text-sm">{PHYSICAL_RECEIPT_NOTICE}</p>
        <p className="mt-4 text-xs">
          {COUNTY} · {ORDINANCE}. Support{" "}
          <a href={`tel:${SUPPORT_PHONE_TEL}`}>{SUPPORT_PHONE}</a>
          {" · "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </article>
    </div>
  );
}
