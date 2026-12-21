import { BrandLogo } from "@/components/BrandLogo";
import { EnrollForm } from "@/components/EnrollForm";
import { OnboardingSteps } from "@/components/OnboardingSteps";
import { businessAddress } from "@/lib/company";

export default async function EnrollPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const initialCategory = category === "residential" ? "RESIDENTIAL" : "COMMERCIAL";
  return (
    <div className="shell py-10">
      <div className="mb-6 flex items-center gap-4">
        <BrandLogo size={96} />
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Property enrollment</p>
          <h1 className="display text-3xl font-extrabold">Sign up for Boot Bros. services</h1>
        </div>
      </div>
      <div className="grid min-w-0 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <OnboardingSteps />
        <EnrollForm initialCategory={initialCategory} businessAddress={businessAddress()} />
      </div>
    </div>
  );
}
