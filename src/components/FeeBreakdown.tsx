import { formatUsd, processingFeeCents, type PaymentTender } from "@/lib/fees";
import { RELEASE_FEE_CENTS } from "@/lib/constants";

export function FeeBreakdown({
  tender,
  feeCents = RELEASE_FEE_CENTS,
  surchargeCents,
}: {
  tender: PaymentTender;
  feeCents?: number;
  surchargeCents?: number;
}) {
  const fee = surchargeCents ?? processingFeeCents(tender);
  const total = feeCents + fee;
  const feeLabel =
    tender === "CARD" ? "Credit card fee (3%)" : tender === "DEBIT" ? "Debit or prepaid fee" : "Cash fee";

  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Release fee</dt>
        <dd>{formatUsd(feeCents)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted">{feeLabel}</dt>
        <dd>{formatUsd(fee)}</dd>
      </div>
      <div className="flex justify-between gap-4 border-t border-line pt-2 font-bold">
        <dt>Total</dt>
        <dd className="text-yellow">{formatUsd(total)}</dd>
      </div>
    </dl>
  );
}