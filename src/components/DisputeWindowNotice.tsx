import { DISPUTE_WINDOW_DAYS } from "@/lib/constants";
import type { DisputeWindow } from "@/lib/dispute-window";
import { formatBrowardStamp } from "@/lib/format";

export function DisputeWindowNotice({ window }: { window: DisputeWindow }) {
  const deadline = formatBrowardStamp(window.deadline);
  return (
    <p className="text-sm text-muted">
      {DISPUTE_WINDOW_DAYS}-day dispute window: file by <span className="text-[#1f2937]">{deadline}</span>
      {window.open ? ` · ${window.daysRemaining} day${window.daysRemaining === 1 ? "" : "s"} remaining` : " · window closed"}.
    </p>
  );
}
