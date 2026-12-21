"use client";

import { useState } from "react";

export type DriverAccount = { id: string; name: string; email: string | null; phone: string | null };

export function DriverCheckoutAccount({
  driver,
  onSignedIn,
}: {
  driver: DriverAccount | null;
  onSignedIn: (driver: DriverAccount) => void;
}) {
  const [mode, setMode] = useState<"create" | "signin">("create");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(mode === "create" ? "/api/driver/register" : "/api/driver/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          mode === "create" ? { name, email, phone, password } : { identifier, password },
        ),
      });
      const data = (await response.json()) as { driver?: DriverAccount; error?: string };
      if (!response.ok || !data.driver) throw new Error(data.error ?? "Driver account failed");
      window.dispatchEvent(new Event("bb-session"));
      onSignedIn(data.driver);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Driver account failed");
    } finally {
      setBusy(false);
    }
  }

  if (driver) {
    return (
      <p className="rounded-xl border border-line bg-[#f8f9fa] p-3 text-sm">
        Signed in as <span className="font-bold text-[#1f2937]">{driver.name}</span>. The digital receipt will be saved to
        this driver account.
      </p>
    );
  }

  return (
    <div className="grid gap-3 rounded-xl border border-line bg-[#f8f9fa] p-3">
      <p className="text-sm text-muted">
        Create a driver account, or sign in, so this digital receipt stays in your account. Use an email or a phone
        number.
      </p>
      <div className="flex flex-wrap gap-2">
        <button className={mode === "create" ? "btn btn-yellow" : "btn btn-ghost"} type="button" onClick={() => setMode("create")}>
          Create account
        </button>
        <button className={mode === "signin" ? "btn btn-yellow" : "btn btn-ghost"} type="button" onClick={() => setMode("signin")}>
          Sign in
        </button>
      </div>
      {mode === "create" ? (
        <>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" autoComplete="name" />
          <input className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" />
          <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" autoComplete="tel" />
        </>
      ) : (
        <input
          className="field"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="Email or phone"
          autoComplete="username"
        />
      )}
      <input
        className="field"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        autoComplete={mode === "create" ? "new-password" : "current-password"}
      />
      <button className="btn btn-ghost" disabled={busy} type="button" onClick={() => void submit()}>
        {busy ? "Saving…" : mode === "create" ? "Create driver account" : "Sign in to driver account"}
      </button>
      {error ? <p className="text-sm text-[#ff5a4f]">{error}</p> : null}
    </div>
  );
}
