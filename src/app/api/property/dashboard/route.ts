import { requirePropertySession } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import {
  listAuthorizations,
  listContracts,
  listManagedProperties,
  listPropertyBoots,
  searchPermits,
} from "@/lib/properties";
import { readyDb } from "@/lib/ready";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await readyDb();
    const session = await requirePropertySession(request);
    const properties = await listManagedProperties(session.id);
    const details = [];
    for (const property of properties) {
      details.push({
        property,
        contracts: await listContracts(property.id),
        permits: await searchPermits(session.id, property.id, ""),
        authorizations: await listAuthorizations(property.id),
        boots: await listPropertyBoots(property),
      });
    }
    return Response.json(
      { operator: { name: session.name, email: session.email, role: session.role }, properties: details },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return jsonError(error, 401);
  }
}
