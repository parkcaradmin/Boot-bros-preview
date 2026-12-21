import { requireDriverSession } from "@/lib/auth";
import { listDriverDisputes } from "@/lib/appeals";
import { disputeStart, disputeWindow } from "@/lib/dispute-window";
import { jsonError } from "@/lib/http";
import { readyDb } from "@/lib/ready";
import { listDriverReceipts } from "@/lib/records";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await readyDb();
    const driver = await requireDriverSession(request);
    const receipts = await listDriverReceipts(driver.id);
    const disputes = await listDriverDisputes(driver.id);
    return Response.json(
      {
        driver,
        receipts: receipts.map((record) => ({
          ...record,
          disputeWindow: disputeWindow(disputeStart(record.paidAt, record.bootedAt)),
        })),
        disputes,
      },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return jsonError(error, 401);
  }
}
