const STEPS = [
  { title: "Sign up online", detail: "Submit the property enrollment with the lot, contact, and services requested." },
  { title: "Site and signage compliance check", detail: "Boot Bros. reviews the lot and posted notice before enforcement starts." },
  {
    title: "Direct agreement and permit whitelist",
    detail: "The property signs a direct immobilization agreement and sets authorized plates.",
  },
  { title: "Active enforcement", detail: "Boot Bros. protects the lot and keeps unauthorized vehicles from taking reserved spaces." },
] as const;

export function OnboardingSteps() {
  return (
    <section className="card min-w-0 p-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">How onboarding works</p>
      <h2 className="display mt-2 text-2xl font-extrabold">From sign-up to active enforcement</h2>
      <ol className="mt-5 grid gap-4 md:grid-cols-2">
        {STEPS.map((step, index) => (
          <li key={step.title} className="rounded-2xl border border-line bg-[#f8f9fa] p-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-yellow">Step {index + 1}</p>
            <h3 className="display mt-2 text-lg font-extrabold">{step.title}</h3>
            <p className="mt-2 text-sm text-muted">{step.detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
