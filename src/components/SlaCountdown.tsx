"use client";

import { useEffect, useState } from "react";
import { formatSlaCountdown, remainingSlaMs, slaTone } from "@/lib/sla";

export function SlaCountdown({ deadline, released = false }: { deadline: string | null; released?: boolean }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (released) {
    return <div className="mono text-muted">Release complete</div>;
  }

  if (!deadline) {
    return <div className="mono text-muted">SLA starts when a technician is dispatched</div>;
  }

  if (now == null) {
    return (
      <div>
        <div className="text-xs uppercase tracking-[0.16em] text-muted">60-minute release SLA</div>
        <div className="mono text-3xl font-bold text-[#1f2937]">--:--</div>
      </div>
    );
  }

  const remaining = remainingSlaMs(new Date(deadline), new Date(now));
  const tone = slaTone(remaining);
  const color = tone === "breached" ? "text-[#b42318]" : tone === "warning" ? "text-[#92400e]" : "text-[#1f2937]";

  return (
    <div>
      <div className="text-xs uppercase tracking-[0.16em] text-muted">60-minute release SLA</div>
      <div className={`mono text-3xl font-bold ${color}`}>{formatSlaCountdown(remaining)}</div>
    </div>
  );
}
