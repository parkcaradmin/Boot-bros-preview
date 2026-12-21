import { BrandLogo } from "@/components/BrandLogo";
import { LoginForm } from "@/components/LoginForm";
import { shouldSeedDevOperators } from "@/lib/seed";

export default function LoginPage() {
  const devSeed = shouldSeedDevOperators();
  return (
    <div className="shell py-10">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo size={120} priority />
          <h1 className="display mt-4 text-3xl font-extrabold">Operator Login</h1>
          <p className="mt-2 text-sm text-muted">
            Dispatch Console access is limited to Boot Bros. operators, field techs, and admins.
          </p>
        </div>
        <LoginForm />
        {devSeed ? (
          <p className="mt-4 text-center text-xs text-muted">
            Non-production dev seed is on. Sign in with a local demo operator account. The generated password is in the local .bootbros-dev-password file.
          </p>
        ) : (
          <p className="mt-4 text-center text-xs text-muted">
            Fresh production databases do not auto-create administrator accounts.
          </p>
        )}
      </div>
    </div>
  );
}
