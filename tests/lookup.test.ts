import { beforeEach, describe, expect, it } from "vitest";
import { lookupImmobilization } from "@/lib/records";
import { freshDb } from "./helpers";

describe("driver boot lookup", () => {
  beforeEach(async () => {
    await freshDb();
  });

  it("finds seeded Broward demo plates and references", async () => {
    const byPlate = await lookupImmobilization("boot78");
    expect(byPlate?.plate).toBe("BOOT78");
    expect(byPlate?.reference).toBe("BB-BOOT78");
    expect(byPlate?.feeCents).toBe(7800);
    expect(byPlate?.surchargeCents).toBe(0);
    expect(byPlate?.lotName).toMatch(/Las Olas/);

    const byRef = await lookupImmobilization("BB-MIA404");
    expect(byRef?.plate).toBe("MIA404");
    expect(byRef?.status).toBe("BOOTED");

    const dispatched = await lookupImmobilization("FTL911");
    expect(dispatched?.status).toBe("DISPATCHED");
    expect(dispatched?.technicianName).toBe("Elena Ruiz");
  });

  it("returns null for an unknown plate", async () => {
    await expect(lookupImmobilization("ZZZZ99")).resolves.toBeNull();
  });
});
