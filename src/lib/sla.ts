import { SLA_MINUTES } from "@/lib/constants";

export type SlaTone = "on_track" | "warning" | "breached" | "idle";

export function computeSlaDeadline(dispatchedAt: Date): Date {
  return new Date(dispatchedAt.getTime() + SLA_MINUTES * 60_000);
}

export function remainingSlaMs(deadline: Date, now: Date = new Date()): number {
  return deadline.getTime() - now.getTime();
}

export function formatSlaCountdown(remainingMs: number): string {
  const overdue = remainingMs < 0;
  const totalSeconds = Math.floor(Math.abs(remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const clock = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  return overdue ? `+${clock} over` : clock;
}

export function slaTone(remainingMs: number | null): SlaTone {
  if (remainingMs === null) return "idle";
  if (remainingMs <= 0) return "breached";
  if (remainingMs <= 10 * 60_000) return "warning";
  return "on_track";
}
