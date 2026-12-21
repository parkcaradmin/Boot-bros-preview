import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export default function NotFound() {
  return (
    <div className="shell flex flex-col items-center py-16 text-center">
      <BrandLogo size={140} />
      <h1 className="display mt-6 text-3xl font-extrabold">Record not found</h1>
      <p className="mt-2 text-muted">Check the plate or boot reference and try the lookup again.</p>
      <Link href="/" className="btn btn-yellow mt-6">
        Release Boot
      </Link>
    </div>
  );
}
