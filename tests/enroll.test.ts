import { beforeEach, describe, expect, it } from "vitest";
import { GET as listEnrollments } from "@/app/api/dispatch/enrollments/route";
import { POST as enroll } from "@/app/api/enroll/route";
import { createSession } from "@/lib/auth";
import { listPropertyEnrollments, submitPropertyEnrollment } from "@/lib/enrollments";
import { freshDb } from "./helpers";

function sameOrigin(url: string, body: unknown, cookie?: string) {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://127.0.0.1:3000",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

const commercial = {
  propertyName: "Las Olas Medical Plaza",
  propertyType: "COMMERCIAL",
  propertySubtype: "Office/Medical",
  lotAddress: "100 Las Olas Blvd, Fort Lauderdale, FL",
  city: "Fort Lauderdale",
  zip: "33301",
  spaces: 90,
  contactName: "Avery Cole",
  contactRole: "Facilities Director",
  contactEmail: "avery@example.com",
  contactPhone: "954-555-0101",
  services: ["DIRECT_IMMOBILIZATION", "PERMIT_WHITELISTS", "SIGNAGE_REVIEW"],
  notes: "Commuter overflow is taking patient spaces.",
};

describe("property service enrollment", () => {
  beforeEach(async () => {
    await freshDb();
  });

  it("stores a commercial enrollment and returns a confirmation reference", async () => {
    const enrollment = await submitPropertyEnrollment(commercial);
    expect(enrollment.reference).toMatch(/^ENR-[A-F0-9]{24}$/);
    expect(enrollment.propertySubtype).toBe("Office/Medical");
    expect(enrollment.services).toContain("DIRECT_IMMOBILIZATION");
    const listed = await listPropertyEnrollments();
    expect(listed).toHaveLength(1);
    expect(listed[0]?.contactRole).toBe("Facilities Director");
  });

  it("rejects a residential subtype on a commercial enrollment", async () => {
    await expect(
      submitPropertyEnrollment({
        ...commercial,
        propertySubtype: "HOA/Condo",
      }),
    ).rejects.toThrow(/subtype/);
  });

  it("accepts the public enrollment API and keeps the operator list signed-in", async () => {
    const response = await enroll(sameOrigin("http://127.0.0.1:3000/api/enroll", commercial));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { enrollment?: { reference: string }; nextSteps?: string[] };
    expect(body.enrollment?.reference).toMatch(/^ENR-/);
    expect(body.nextSteps?.length).toBe(4);

    const anonymous = await listEnrollments(new Request("http://127.0.0.1:3000/api/dispatch/enrollments"));
    expect(anonymous.status).toBe(401);

    const cookie = await createSession("op-dispatch");
    const operator = await listEnrollments(
      new Request("http://127.0.0.1:3000/api/dispatch/enrollments", {
        headers: { cookie: `bb_session=${encodeURIComponent(cookie)}` },
      }),
    );
    expect(operator.status).toBe(200);
    const listed = (await operator.json()) as { enrollments: Array<{ reference: string }> };
    expect(listed.enrollments[0]?.reference).toBe(body.enrollment?.reference);
  });
});
