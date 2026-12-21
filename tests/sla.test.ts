import { describe, expect, it } from "vitest";
import { SLA_MINUTES } from "@/lib/constants";
import { computeSlaDeadline, formatSlaCountdown, remainingSlaMs, slaTone } from "@/lib/sla";

describe("60-minute SLA helper", () => {
  it("sets the deadline exactly 60 minutes after dispatch", () => {
    const dispatched = new Date("2026-12-21T12:00:00.000Z");
    const deadline = computeSlaDeadline(dispatched);
    expect(SLA_MINUTES).toBe(60);
    expect(deadline.toISOString()).toBe("2026-12-21T13:00:00.000Z");
    expect(remainingSlaMs(deadline, new Date("2026-12-21T12:15:00.000Z"))).toBe(45 * 60_000);
    expect(formatSlaCountdown(45 * 60_000)).toBe("45:00");
    expect(slaTone(45 * 60_000)).toBe("on_track");
    expect(slaTone(8 * 60_000)).toBe("warning");
    expect(slaTone(-1000)).toBe("breached");
    expect(formatSlaCountdown(-65_000)).toBe("+01:05 over");
  });
});
