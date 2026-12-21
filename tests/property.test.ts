import { beforeEach, describe, expect, it } from "vitest";
import { getOperatorByEmail } from "@/lib/auth";
import { sql } from "@/lib/db";
import {
  addPermit,
  importPermitsCsv,
  listManagedProperties,
  requirePropertyAccess,
  setServiceMode,
  signPropertyContract,
  submitPropertyInquiry,
} from "@/lib/properties";
import { advanceStatus, issueBoot } from "@/lib/records";
import { canAccessDispatch, canAccessPropertyPortal, canIssueBoot, canManageDispatch } from "@/lib/roles";
import { freshDb } from "./helpers";

describe("commercial and residential property platform", () => {
  beforeEach(async () => {
    await freshDb();
  });

  it("stores commercial and residential contract requests", async () => {
    const commercial = await submitPropertyInquiry({
      propertyName: "Las Olas Plaza",
      propertyType: "COMMERCIAL",
      contactName: "Avery Cole",
      contactEmail: "avery@example.com",
      contactPhone: "954-555-0101",
      city: "Fort Lauderdale",
      lotAddress: "100 Las Olas Blvd, Fort Lauderdale, FL",
      spaces: 80,
      patrolPreference: "Overnight commercial patrol",
      parkcarInterest: false,
    });
    const residential = await submitPropertyInquiry({
      propertyName: "Harborview HOA",
      propertyType: "RESIDENTIAL",
      contactName: "Morgan Hale",
      contactEmail: "morgan@example.com",
      contactPhone: "954-555-0102",
      city: "Hollywood",
      lotAddress: "50 Harbor Drive, Hollywood, FL",
      spaces: 140,
      patrolPreference: "Resident guest lot protection",
      parkcarInterest: true,
    });
    const rows = await sql<{ property_type: string; parkcar_interest: boolean }>(
      "select property_type, parkcar_interest from property_inquiries where id in ($1, $2) order by property_type",
      [commercial.id, residential.id],
    );
    expect(rows.map((row) => row.property_type)).toEqual(["COMMERCIAL", "RESIDENTIAL"]);
    expect(rows.find((row) => row.property_type === "RESIDENTIAL")?.parkcar_interest).toBe(true);
  });

  it("signs a direct Boot Bros. immobilization agreement", async () => {
    const manager = await getOperatorByEmail("property@bootbros.local");
    const contract = await signPropertyContract({
      operatorId: manager!.id,
      propertyId: "prop-lasolas",
      signerName: "Avery Cole",
      signerTitle: "Property Manager",
    });
    expect(contract.revenueSplitBps).toBe(0);
    const stored = await sql<{ revenue_split_bps: number; signer_title: string }>(
      "select revenue_split_bps, signer_title from property_contracts where id = $1",
      [contract.id],
    );
    expect(Number(stored[0]?.revenue_split_bps)).toBe(0);
    expect(stored[0]?.signer_title).toBe("Property Manager");
  });

  it("creates, searches, and CSV-imports permits and blocks booting a permitted plate", async () => {
    const hoa = await getOperatorByEmail("hoa@bootbros.local");
    await addPermit({
      operatorId: hoa!.id,
      propertyId: "prop-galleria",
      plate: "GUEST12",
      unit: "4A",
      vehicleNote: "Guest sedan",
    });
    const imported = await importPermitsCsv(
      hoa!.id,
      "prop-galleria",
      "plate,unit,note,expires\nSTAFF9,Office,Staff SUV,",
    );
    expect(imported.imported).toBe(1);
    await expect(
      issueBoot({
        plate: "RESIDENT",
        lotName: "Galleria East Garage",
        zone: "G-4",
        address: "2414 E Sunrise Blvd, Fort Lauderdale, FL",
        notes: "Unauthorized stall without a permit.",
        reason: "Unauthorized stall without a permit.",
        vehicleMake: "Honda",
        vehicleModel: "Civic",
        vehicleColor: "Blue",
      }),
    ).rejects.toThrow(/active property permit/);
  });

  it("persists the optional ParkCar add-on without requiring it", async () => {
    const manager = await getOperatorByEmail("property@bootbros.local");
    const standalone = await setServiceMode(manager!.id, "prop-lasolas", "BOOTING_ONLY");
    expect(standalone.serviceMode).toBe("BOOTING_ONLY");
    const optional = await setServiceMode(manager!.id, "prop-lasolas", "BOOTING_PLUS_PARKCAR");
    expect(optional.serviceMode).toBe("BOOTING_PLUS_PARKCAR");
    expect(optional.parkcarOptional).toBe(true);
  });

  it("keeps property managers on their own properties and off dispatch", async () => {
    const manager = await getOperatorByEmail("property@bootbros.local");
    const hoa = await getOperatorByEmail("hoa@bootbros.local");
    const tech = await getOperatorByEmail("tech@bootbros.local");
    const operator = await getOperatorByEmail("operator@bootbros.local");
    expect(canAccessPropertyPortal(manager!.role)).toBe(true);
    expect(canAccessDispatch(manager!.role)).toBe(false);
    expect(canIssueBoot(tech!.role)).toBe(false);
    expect(canManageDispatch(operator!.role)).toBe(true);
    const assigned = await listManagedProperties(manager!.id);
    expect(assigned.map((property) => property.id)).toEqual(["prop-lasolas"]);
    await expect(requirePropertyAccess(manager!.id, "prop-galleria")).rejects.toThrow(/not assigned/);
    await expect(requirePropertyAccess(hoa!.id, "prop-lasolas")).rejects.toThrow(/not assigned/);
  });

  it("lets a field tech update only an assigned dispatch", async () => {
    const tech = await getOperatorByEmail("tech@bootbros.local");
    await expect(
      advanceStatus("BB-FTL911", "TECH_ON_SITE", { role: tech!.role, technicianId: tech!.technician_id }),
    ).resolves.toMatchObject({ status: "TECH_ON_SITE" });
    await expect(
      advanceStatus("BB-BOOT78", "DISPATCHED", { role: tech!.role, technicianId: tech!.technician_id }),
    ).rejects.toThrow(/assigned dispatches/);
  });
});
