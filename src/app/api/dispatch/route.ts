import { requireDispatchSession } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { readyDb } from "@/lib/ready";
import { listDispatchQueue } from "@/lib/records";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await readyDb();
    const session = await requireDispatchSession(request);
    const queue = await listDispatchQueue();
    const visible =
      session.role === "tech" || session.role === "field_tech"
        ? queue.filter((record) => record.technicianId === session.technicianId)
        : queue;
    return Response.json({ queue: visible }, { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    return jsonError(error, 401);
  }
}
