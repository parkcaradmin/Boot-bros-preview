"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { canAccessDispatch, canAccessPropertyPortal } from "@/lib/roles";

type Account = { name: string; email: string; role: string } | null;
type Driver = { name: string } | null;

const NAV = [
  { href: "/commercial", label: "Commercial" },
  { href: "/residential", label: "Residential" },
  { href: "/#lookup", label: "Driver Lookup" },
  { href: "/property-login", label: "Property Login" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<Account>(null);
  const [driver, setDriver] = useState<Driver>(null);

  useEffect(() => {
    function loadSession() {
      fetch("/api/auth/me")
        .then((res) => res.json())
        .then((data: { operator: Account; driver?: Driver }) => {
          setAccount(data.operator);
          setDriver(data.driver ?? null);
        })
        .catch(() => {
          setAccount(null);
          setDriver(null);
        });
    }
    loadSession();
    window.addEventListener("bb-session", loadSession);
    return () => window.removeEventListener("bb-session", loadSession);
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAccount(null);
    setDriver(null);
    setOpen(false);
    window.location.href = "/";
  }

  const dispatchSignedIn = Boolean(account && canAccessDispatch(account.role));
  const propertySignedIn = Boolean(account && canAccessPropertyPortal(account.role));
  const signedIn = dispatchSignedIn || propertySignedIn || Boolean(driver);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="shell flex items-center justify-between gap-3 py-3">
        <Link href="/" className="flex min-w-0 items-center" aria-label="Boot Bros. home">
          <BrandLogo variant="horizontal" priority className="header-logo" />
        </Link>
        <nav className="hidden items-center gap-4 xl:flex">
          {NAV.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-semibold text-[#1f2937] hover:text-[#6b5200]">
              {link.label}
            </Link>
          ))}
          {dispatchSignedIn ? (
            <Link href="/dispatch" className="text-sm font-semibold text-[#6b5200]">
              Dispatch
            </Link>
          ) : null}
          {propertySignedIn ? (
            <Link href="/property" className="text-sm font-semibold text-[#6b5200]">
              Property Portal
            </Link>
          ) : null}
          {driver ? (
            <Link href="/my-account" className="text-sm font-semibold text-[#6b5200]">
              My Account
            </Link>
          ) : null}
          {signedIn ? (
            <button type="button" className="text-sm font-semibold text-muted" onClick={signOut}>
              Sign out
            </button>
          ) : null}
        </nav>
        <div className="relative xl:hidden">
          <button
            type="button"
            className="btn btn-ghost h-11 w-11 px-0 text-2xl leading-none"
            aria-expanded={open}
            aria-label="Open menu"
            onClick={() => setOpen((value) => !value)}
          >
            ≡
          </button>
          {open ? (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-line bg-white p-3 shadow-xl">
              <nav className="flex flex-col">
                {NAV.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="rounded-xl px-3 py-2 text-sm font-semibold text-[#1f2937] hover:bg-[#f4f5f7]"
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/terms"
                  className="rounded-xl px-3 py-2 text-sm font-semibold text-[#1f2937] hover:bg-[#f4f5f7]"
                  onClick={() => setOpen(false)}
                >
                  Terms & Conditions
                </Link>
                {dispatchSignedIn ? (
                  <Link href="/dispatch" className="rounded-xl px-3 py-2 text-sm font-semibold text-[#6b5200]" onClick={() => setOpen(false)}>
                    Dispatch Console
                  </Link>
                ) : null}
                {propertySignedIn ? (
                  <Link href="/property" className="rounded-xl px-3 py-2 text-sm font-semibold text-[#6b5200]" onClick={() => setOpen(false)}>
                    Property Portal
                  </Link>
                ) : null}
                {driver ? (
                  <Link href="/my-account" className="rounded-xl px-3 py-2 text-sm font-semibold text-[#6b5200]" onClick={() => setOpen(false)}>
                    My Account
                  </Link>
                ) : (
                  <Link href="/release-account" className="rounded-xl px-3 py-2 text-sm font-semibold text-[#1f2937] hover:bg-[#f4f5f7]" onClick={() => setOpen(false)}>
                    Driver Account
                  </Link>
                )}
                {signedIn ? (
                  <button type="button" className="rounded-xl px-3 py-2 text-left text-sm text-muted" onClick={signOut}>
                    Sign out {account?.name ?? driver?.name}
                  </button>
                ) : null}
              </nav>
            </div>
          ) : null}
        </div>
      </div>
      <div className="yellow-rule" />
    </header>
  );
}
