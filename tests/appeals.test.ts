import { beforeEach, describe, expect, it } from "vitest";
import { submitAppeal } from "@/lib/appeals";
import { sql } from "@/lib/db";
import { freshDb } from "./helpers";

describe("boot refund appeals", () => {
  beforeEach(async () => {
    await freshDb();
  });

  it("looks up by plate and stores a wrongful immobilization appeal", async () => {
    const appeal = await submitAppeal({
      lookup: "BOOT78",
      reason: "The stall was not posted and the vehicle was authorized by the tenant.",
      contactName: "Jordan Hale",
      contactEmail: "jordan@example.com",
      contactPhone: "954-555-0100",
      evidenceNotes: "Photo of the missing posted notice and tenant authorization email.",
    });
    expect(appeal.appealCode).toMatch(/^APL-/);
    expect(appeal.plate).toBe("BOOT78");
    expect(appeal.reference).toBe("BB-BOOT78");
    expect(appeal.status).toBe("SUBMITTED");
    const rows = await sql<{ n: string | number }>("select count(*) as n from appeals where plate = $1", ["BOOT78"]);
    expect(Number(rows[0]?.n)).toBe(1);
  });

  it("rejects an appeal for an unknown plate", async () => {
    await expect(
      submitAppeal({
        lookup: "NONE99",
        reason: "This plate was never immobilized in Broward County.",
        contactName: "Jordan Hale",
        contactEmail: "jordan@example.com",
        contactPhone: "954-555-0100",
      }),
    ).rejects.toThrow(/No immobilization record/);
  });
});
