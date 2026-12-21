"use client";

import { FormEvent, useState } from "react";

export function LoginForm({
  endpoint = "/api/auth/login",
  redirectTo = "/dispatch",
  emailLabel = "Operator email",
}: {
  endpoint?: string;
  redirectTo?: string;
  emailLabel?: string;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Sign-in failed");
      window.location.href = redirectTo;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card grid gap-4 p-6">
      <div>
        <label className="label" htmlFor="email">{emailLabel}</label>
        <input id="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input
          id="password"
          className="field"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
      </div>
      <button className="btn btn-yellow" disabled={busy} type="submit">
        {busy ? "Signing in…" : "Sign in"}
      </button>
      {error ? <p className="text-sm text-[#ff5a4f]">{error}</p> : null}
    </form>
  );
}
