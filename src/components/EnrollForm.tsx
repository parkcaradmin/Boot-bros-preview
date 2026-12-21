"use client";

import { FormEvent, useMemo, useState } from "react";
import { CompanyContact } from "@/components/CompanyContact";
import {
  COMMERCIAL_SUBTYPES,
  CONTACT_ROLES,
  ENROLLMENT_SERVICES,
  RESIDENTIAL_SUBTYPES,
  type PropertyCategory,
} from "@/lib/enrollment-options";

export function EnrollForm({
  initialCategory = "COMMERCIAL",
  businessAddress = "TBD",
}: {
  initialCategory?: PropertyCategory;
  businessAddress?: string;
}) {
  const [propertyType, setPropertyType] = useState<PropertyCategory>(initialCategory);
  const subtypes = useMemo(
    () => (propertyType === "COMMERCIAL" ? COMMERCIAL_SUBTYPES : RESIDENTIAL_SUBTYPES),
    [propertyType],
  );
  const [propertySubtype, setPropertySubtype] = useState<string>(subtypes[0]);
  const [propertyName, setPropertyName] = useState("");
  const [lotAddress, setLotAddress] = useState("");
  const [city, setCity] = useState("");
  const [zip, setZip] = useState("");
  const [spaces, setSpaces] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactRole, setContactRole] = useState<string>(CONTACT_ROLES[1]);
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [services, setServices] = useState<string[]>(["DIRECT_IMMOBILIZATION", "PERMIT_WHITELISTS", "SIGNAGE_REVIEW"]);
  const [notes, setNotes] = useState("");
  const [reference, setReference] = useState("");
  const [nextSteps, setNextSteps] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function changeCategory(next: PropertyCategory) {
    setPropertyType(next);
    setPropertySubtype(next === "COMMERCIAL" ? COMMERCIAL_SUBTYPES[0] : RESIDENTIAL_SUBTYPES[0]);
  }

  function toggleService(code: string) {
    setServices((current) => (current.includes(code) ? current.filter((item) => item !== code) : [...current, code]));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setReference("");
    try {
      const response = await fetch("/api/enroll", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          propertyName,
          propertyType,
          propertySubtype,
          lotAddress,
          city,
          zip,
          spaces: Number(spaces),
          contactName,
          contactRole,
          contactEmail,
          contactPhone,
          services,
          notes,
        }),
      });
      const data = (await response.json()) as {
        enrollment?: { reference: string };
        nextSteps?: string[];
        error?: string;
      };
      if (!response.ok || !data.enrollment) throw new Error(data.error ?? "Enrollment failed");
      setReference(data.enrollment.reference);
      setNextSteps(data.nextSteps ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enrollment failed");
    } finally {
      setBusy(false);
    }
  }

  if (reference) {
    return (
      <section className="card min-w-0 p-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Enrollment received</p>
        <h2 className="display mt-2 break-all text-2xl font-extrabold">Confirmation {reference}</h2>
        <p className="mt-3 text-muted">
          Boot Bros. saved the enrollment for {propertyName}. Keep this reference number for follow-up.
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted">
          {nextSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <CompanyContact address={businessAddress} className="mt-5" />
      </section>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card grid gap-4 p-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">Sign up for services</p>
        <h2 className="display mt-1 text-2xl font-extrabold">Enroll your property</h2>
      </div>
      <label className="label" htmlFor="property-category">
        Property category
      </label>
      <select
        id="property-category"
        className="field"
        value={propertyType}
        onChange={(event) => changeCategory(event.target.value as PropertyCategory)}
      >
        <option value="COMMERCIAL">Commercial</option>
        <option value="RESIDENTIAL">Residential</option>
      </select>
      <label className="label" htmlFor="property-subtype">
        Property subtype
      </label>
      <select
        id="property-subtype"
        className="field"
        value={propertySubtype}
        onChange={(event) => setPropertySubtype(event.target.value)}
      >
        {subtypes.map((subtype) => (
          <option key={subtype} value={subtype}>
            {subtype}
          </option>
        ))}
      </select>
      <input className="field" placeholder="Property or community name" value={propertyName} onChange={(e) => setPropertyName(e.target.value)} />
      <input className="field" placeholder="Street address" value={lotAddress} onChange={(e) => setLotAddress(e.target.value)} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="field" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
        <input className="field" placeholder="ZIP" value={zip} onChange={(e) => setZip(e.target.value)} />
      </div>
      <input className="field" placeholder="Approximate parking spaces" value={spaces} onChange={(e) => setSpaces(e.target.value)} />
      <input className="field" placeholder="Primary contact name" value={contactName} onChange={(e) => setContactName(e.target.value)} />
      <select className="field" value={contactRole} onChange={(e) => setContactRole(e.target.value)}>
        {CONTACT_ROLES.map((role) => (
          <option key={role} value={role}>
            {role}
          </option>
        ))}
      </select>
      <input className="field" placeholder="Email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
      <input className="field" placeholder="Phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
      <fieldset className="grid gap-2">
        <legend className="label">Services requested</legend>
        {ENROLLMENT_SERVICES.map((service) => (
          <label key={service.code} className="flex items-start gap-3 text-sm text-muted">
            <input type="checkbox" checked={services.includes(service.code)} onChange={() => toggleService(service.code)} />
            <span>{service.label}</span>
          </label>
        ))}
      </fieldset>
      <textarea
        className="field min-h-24"
        placeholder="Current parking challenges"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <button className="btn btn-yellow" disabled={busy} type="submit">
        {busy ? "Submitting…" : "Submit enrollment"}
      </button>
      {error ? <p className="text-sm text-[#ff5a4f]">{error}</p> : null}
    </form>
  );
}
