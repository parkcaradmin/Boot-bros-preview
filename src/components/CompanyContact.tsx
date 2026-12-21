import { businessAddress } from "@/lib/company";
import { COUNTY, SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_TEL } from "@/lib/constants";

export function CompanyContact({
  address = businessAddress(),
  className = "",
}: {
  address?: string;
  className?: string;
}) {
  return (
    <div className={`space-y-1 text-sm text-[#4b5563] ${className}`.trim()}>
      <p>
        Phone:{" "}
        <a className="mono font-semibold text-[#1f2937] hover:underline" href={`tel:${SUPPORT_PHONE_TEL}`}>
          {SUPPORT_PHONE}
        </a>
      </p>
      <p>
        Email:{" "}
        <a className="font-semibold text-[#1f2937] hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
          {SUPPORT_EMAIL}
        </a>
      </p>
      <p>Address: {address}</p>
      <p>{COUNTY}</p>
    </div>
  );
}
