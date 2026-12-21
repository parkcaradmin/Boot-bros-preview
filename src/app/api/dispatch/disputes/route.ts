import { requireDispatchSession, requireFullDispatchSession } from "@/lib/auth";
import { listDisputes, updateDisputeStatus } from "@/lib/appeals";
import { assertSameOriginWrite, jsonError } from "@/lib/http";
import { readyDb } from "@/lib/ready";
import { isFieldTech } from "@/lib/roles";
import { listDispatchQueue } from "@/lib/records";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await readyDb();
    const session = await requireDispatchSession(request);
    const disputes = await listDisputes();
    if (!isFieldTech(session.role)) {
      return Response.json({ disputes }, { headers: { "cache-control": "private, no-store" } });
    }
    const queue = await listDispatchQueue();
    const assigned = new Set(
      queue.filter((record) => record.technicianId === session.technicianId).map((record) => record.reference),
    );
    return Response.json(
      { disputes: disputes.filter((dispute) => dispute.reference && assigned.has(dispute.reference)) },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return jsonError(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    await readyDb();
    await requireFullDispatchSession(request);
    const body = (await request.json()) as { appealCode?: string; status?: string };
    if (!body.appealCode || !body.status) throw new Error("Dispute confirmation number and status are required.");
    const dispute = await updateDisputeStatus(body.appealCode, body.status);
    return Response.json({ dispute });
  } catch (error) {
    return jsonError(error);
  }
}
