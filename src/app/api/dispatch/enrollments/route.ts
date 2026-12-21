import { requireFullDispatchSession } from "@/lib/auth";
import { listPropertyEnrollments } from "@/lib/enrollments";
import { jsonError } from "@/lib/http";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await readyDb();
    await requireFullDispatchSession(request);
    const enrollments = await listPropertyEnrollments();
    return Response.json({ enrollments }, { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    return jsonError(error, 401);
  }
}
