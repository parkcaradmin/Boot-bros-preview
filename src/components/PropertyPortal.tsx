"use client";

import { FormEvent, useEffect, useState } from "react";

type PropertyDetail = {
  property: {
    id: string;
    name: string;
    propertyType: string;
    lotAddress: string;
    city: string;
    spaces: number;
    serviceMode: string;
    revenueSplitBps: number;
  };
  contracts: Array<{ id: string; signer_name: string; signer_title: string; signed_at: string; revenue_split_bps: number }>;
  permits: Array<{ id: string; plate: string; unit: string | null; vehicle_note: string | null; revoked_at: string | null }>;
  authorizations: Array<{ id: string; plate: string; signer_name: string; authorized_on: string }>;
  boots: Array<{ reference: string; plate: string; status: string; payment_status: string }>;
};

export function PropertyPortal() {
  const [properties, setProperties] = useState<PropertyDetail[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [signerName, setSignerName] = useState("");
  const [signerTitle, setSignerTitle] = useState("");
  const [plate, setPlate] = useState("");
  const [unit, setUnit] = useState("");
  const [note, setNote] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [query, setQuery] = useState("");
  const [csv, setCsv] = useState("plate,unit,note,expires\n");
  const [authPlate, setAuthPlate] = useState("");
  const [authDate, setAuthDate] = useState("");

  async function load() {
    const response = await fetch("/api/property/dashboard");
    const data = (await response.json()) as { properties?: PropertyDetail[]; error?: string };
    if (!response.ok) {
      setError(data.error ?? "Unable to load the property portal");
      return;
    }
    setProperties(data.properties ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function post(url: string, body: Record<string, unknown>) {
    setError("");
    setMessage("");
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) throw new Error(data.error ?? "Request failed");
    await load();
  }

  async function onContract(event: FormEvent, propertyId: string) {
    event.preventDefault();
    try {
      await post("/api/property/contract", { propertyId, signerName, signerTitle });
      setMessage("Vehicle immobilization agreement accepted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign the agreement");
    }
  }

  return (
    <div className="grid gap-6">
      {properties.map((detail) => {
        const property = detail.property;
        const visiblePermits = detail.permits.filter((permit) => {
          const needle = query.trim().toUpperCase();
          if (!needle) return true;
          return permit.plate.includes(needle) || (permit.unit ?? "").toUpperCase().includes(needle);
        });
        return (
          <section key={property.id} className="grid gap-4">
            <article className="card p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-yellow">
                {property.propertyType === "COMMERCIAL" ? "Commercial" : "Residential / HOA / Condo / Apartment"}
              </p>
              <h2 className="display mt-2 text-2xl font-extrabold">{property.name}</h2>
              <p className="mt-2 text-sm text-muted">
                {property.lotAddress}, {property.city} · {property.spaces} spaces
              </p>
            </article>

            <article className="card p-6">
              <h3 className="display text-xl font-extrabold">Vehicle immobilization agreement</h3>
              <p className="mt-2 text-sm text-muted">
                Sign the {property.propertyType === "COMMERCIAL" ? "Commercial" : "Residential"} Vehicle Immobilization
                Agreement directly with Boot Bros. The agreement records the signer, title, timestamp, and property type.
              </p>
              {detail.contracts[0] ? (
                <p className="mt-3 text-sm text-[#047857]">
                  Signed by {detail.contracts[0].signer_name}, {detail.contracts[0].signer_title}.
                </p>
              ) : (
                <form className="mt-4 grid gap-3" onSubmit={(event) => void onContract(event, property.id)}>
                  <input className="field" placeholder="Signer name" value={signerName} onChange={(e) => setSignerName(e.target.value)} />
                  <input className="field" placeholder="Title" value={signerTitle} onChange={(e) => setSignerTitle(e.target.value)} />
                  <button className="btn btn-yellow" type="submit">Accept agreement</button>
                </form>
              )}
            </article>

            <article className="card p-6">
              <h3 className="display text-xl font-extrabold">Resident, tenant, and employee permits</h3>
              <p className="mt-2 text-sm text-muted">
                Active permits protect authorized plates from booting at this property. Boot Bros. patrol checks honor these permits.
              </p>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <input className="field" placeholder="Search plate or unit" value={query} onChange={(e) => setQuery(e.target.value)} />
                <input className="field plate uppercase" placeholder="Plate" value={plate} onChange={(e) => setPlate(e.target.value)} />
                <input className="field" placeholder="Unit or suite" value={unit} onChange={(e) => setUnit(e.target.value)} />
                <input className="field" placeholder="Vehicle note" value={note} onChange={(e) => setNote(e.target.value)} />
                <input className="field" placeholder="Expiration YYYY-MM-DD" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="btn btn-yellow"
                  type="button"
                  onClick={() =>
                    void post("/api/property/permits", { propertyId: property.id, plate, unit, vehicleNote: note, expiresAt })
                      .then(() => setMessage("Permit added."))
                      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Unable to add permit"))
                  }
                >
                  Add permit
                </button>
              </div>
              <textarea className="field mt-4 min-h-24" value={csv} onChange={(e) => setCsv(e.target.value)} />
              <button
                className="btn btn-ghost mt-3"
                type="button"
                onClick={() =>
                  void post("/api/property/permits", { propertyId: property.id, csv })
                    .then(() => setMessage("CSV permits imported."))
                    .catch((err: unknown) => setError(err instanceof Error ? err.message : "CSV import failed"))
                }
              >
                Import CSV
              </button>
              <ul className="mt-4 space-y-2 text-sm">
                {visiblePermits.map((permit) => (
                  <li key={permit.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                    <span className="plate">{permit.plate}</span>
                    <span className="text-muted">{permit.unit ?? "No unit"} · {permit.revoked_at ? "Revoked" : "Active"}</span>
                    {!permit.revoked_at ? (
                      <button
                        className="btn btn-ghost"
                        type="button"
                        onClick={() =>
                          void post("/api/property/permits", { propertyId: property.id, revokeId: permit.id })
                            .then(() => setMessage("Permit revoked."))
                            .catch((err: unknown) => setError(err instanceof Error ? err.message : "Unable to revoke permit"))
                        }
                      >
                        Revoke
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </article>

            <article className="card p-6">
              <h3 className="display text-xl font-extrabold">Per-vehicle boot authorizations</h3>
              <p className="mt-2 text-sm text-muted">
                Submit a dated, signed authorization for a specific vehicle under Broward County Ordinance § 20-176.19.
              </p>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <input className="field plate uppercase" placeholder="Plate" value={authPlate} onChange={(e) => setAuthPlate(e.target.value)} />
                <input className="field" placeholder="Authorization date YYYY-MM-DD" value={authDate} onChange={(e) => setAuthDate(e.target.value)} />
              </div>
              <button
                className="btn btn-yellow mt-3"
                type="button"
                onClick={() =>
                  void post("/api/property/authorizations", {
                    propertyId: property.id,
                    plate: authPlate,
                    signerName: signerName || "Property signer",
                    signerTitle: signerTitle || "Property manager",
                    authorizedOn: authDate,
                  })
                    .then(() => setMessage("Boot authorization recorded."))
                    .catch((err: unknown) => setError(err instanceof Error ? err.message : "Unable to record authorization"))
                }
              >
                Submit authorization
              </button>
              <ul className="mt-4 space-y-2 text-sm text-muted">
                {detail.authorizations.map((item) => (
                  <li key={item.id}>
                    {item.plate} · {item.signer_name} · {String(item.authorized_on).slice(0, 10)}
                  </li>
                ))}
              </ul>
            </article>

            <article className="card p-6">
              <h3 className="display text-xl font-extrabold">Property boot activity</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {detail.boots.map((boot) => (
                  <li key={boot.reference}>
                    {boot.plate} · {boot.reference} · {boot.status} · {boot.payment_status}
                  </li>
                ))}
              </ul>
              <a className="btn btn-ghost mt-4" href={`/api/property/signage?propertyId=${property.id}`}>
                Download warning signage specs
              </a>
            </article>

            <article className="card p-6">
              <h3 className="display text-xl font-extrabold">Optional ParkCar add-on</h3>
              <p className="mt-2 text-sm text-muted">
                ParkCar Paid Parking, Patrol & FL § 715.075 Citations are optional. Booting with Boot Bros. does not require ParkCar.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  className="btn btn-yellow"
                  type="button"
                  onClick={() =>
                    void post("/api/property/service-mode", { propertyId: property.id, serviceMode: "BOOTING_ONLY" })
                      .then(() => setMessage("Service mode set to Booting Only — Standalone."))
                      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Unable to update service mode"))
                  }
                >
                  Booting Only — Standalone
                </button>
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() =>
                    void post("/api/property/service-mode", { propertyId: property.id, serviceMode: "BOOTING_PLUS_PARKCAR" })
                      .then(() => setMessage("Optional ParkCar patrol and citations enabled."))
                      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Unable to update service mode"))
                  }
                >
                  Booting + Optional ParkCar Patrol & Citations
                </button>
              </div>
              <p className="mt-3 text-sm">
                Current setting: {property.serviceMode === "BOOTING_PLUS_PARKCAR" ? "Booting + Optional ParkCar Patrol & Citations" : "Booting Only — Standalone"}
              </p>
            </article>
          </section>
        );
      })}
      {message ? <p className="text-sm text-[#047857]">{message}</p> : null}
      {error ? <p className="text-sm text-[#ff5a4f]">{error}</p> : null}
    </div>
  );
}
