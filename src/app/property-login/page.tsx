import { BrandLogo } from "@/components/BrandLogo";
import { LoginForm } from "@/components/LoginForm";
import { shouldSeedDevOperators } from "@/lib/seed";

export default function PropertyLoginPage() {
  const devSeed = shouldSeedDevOperators();
  return (
    <div className="shell py-10">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo size={120} priority />
          <h1 className="display mt-4 text-3xl font-extrabold">Property Login</h1>
          <p className="mt-2 text-sm text-muted">
            Property managers, leasing agents, and HOA managers sign in here. This portal is separate from Boot Bros. dispatch.
          </p>
        </div>
        <LoginForm endpoint="/api/property/login" redirectTo="/property" emailLabel="Property email" />
        {devSeed ? (
          <p className="mt-4 text-center text-xs text-muted">
            Non-production demo property accounts: property@bootbros.local, leasing@bootbros.local, and hoa@bootbros.local. The generated password is in the local .bootbros-dev-password file.
          </p>
        ) : (
          <p className="mt-4 text-center text-xs text-muted">
            Production does not auto-create property manager accounts.
          </p>
        )}
      </div>
    </div>
  );
}
