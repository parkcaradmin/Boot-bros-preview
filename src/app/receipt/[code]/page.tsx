import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { ReceiptManifest } from "@/components/ReceiptManifest";
import { getCurrentDriverSession } from "@/lib/auth";
import { COUNTY, ORDINANCE, PHYSICAL_RECEIPT_NOTICE, SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_TEL } from "@/lib/constants";
import { disputeStart, disputeStatusLabel, disputeWindow } from "@/lib/dispute-window";
import { readyDb } from "@/lib/ready";
import { getByReceipt } from "@/lib/records";

export const dynamic = "force-dynamic";

export default async function ReceiptPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  await readyDb();
  const record = await getByReceipt(decodeURIComponent(code));
  if (!record || !record.receiptCode) notFound();
  const driver = await getCurrentDriverSession();
  const window = disputeWindow(disputeStart(record.paidAt, record.bootedAt));
  const ownsReceipt = Boolean(driver && record.driverId === driver.id);

  return (
    <div className="shell py-10">
      <article className="card mx-auto max-w-xl p-8">
        <div className="flex justify-center">
          <BrandLogo size={180} priority />
        </div>
        <h1 className="display mt-4 text-center text-3xl font-extrabold">Digital receipt</h1>
        <p className="mono mt-2 text-center text-yellow">{record.receiptCode}</p>
        <ReceiptManifest record={record} />
        {record.physicalReceiptNumber ? (
          <p className="mt-3 text-sm">Physical receipt {record.physicalReceiptNumber}</p>
        ) : null}
        <p className="mt-4 text-sm text-muted">{PHYSICAL_RECEIPT_NOTICE}</p>
        {record.disputeCode ? (
          <p className="mt-3 text-sm">
            Dispute {record.disputeCode}: <span className="font-bold">{disputeStatusLabel(record.disputeStatus)}</span>
          </p>
        ) : null}
        {ownsReceipt && window.open && !record.disputeCode ? (
          <Link className="btn btn-yellow mt-5" href="/my-account">
            File a Dispute
          </Link>
        ) : null}
        {ownsReceipt ? (
          <p className="mt-3 text-sm">
            <Link className="text-yellow underline" href="/my-account">
              View this receipt in My Account
            </Link>
          </p>
        ) : null}
        <p className="mt-6 text-xs text-muted">
          {COUNTY} · {ORDINANCE}. Support{" "}
          <a className="hover:underline" href={`tel:${SUPPORT_PHONE_TEL}`}>
            {SUPPORT_PHONE}
          </a>
          {" · "}
          <a className="hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </article>
    </div>
  );
}
