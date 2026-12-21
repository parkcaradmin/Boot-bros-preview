export function StatusBadge({ status }: { status: string }) {
  return (
    <span className="inline-flex rounded-full border border-[#f5c400] bg-[#fff8d6] px-3 py-1 text-xs font-bold tracking-[0.14em] text-[#6b5200]">
      {status.replaceAll("_", " ")}
    </span>
  );
}
