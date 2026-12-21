"use client";

import { FormEvent, useState } from "react";

export function AppealForm() {
  const [lookup, setLookup] = useState("");
  const [reason, setReason] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [evidenceNotes, setEvidenceNotes] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult("");
    try {
      const response = await fetch("/api/appeals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lookup, reason, contactName, contactEmail, contactPhone, evidenceNotes }),
      });
      const data = (await response.json()) as { appeal?: { appealCode: string }; error?: string };
      if (!response.ok || !data.appeal) throw new Error(data.error ?? "Appeal failed");
      setResult(`Appeal ${data.appeal.appealCode} submitted. Boot Bros. will review the immobilization record.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Appeal failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card grid gap-4 p-6">
      <div>
        <label className="label" htmlFor="appeal-lookup">Plate or reference</label>
        <input id="appeal-lookup" className="field plate uppercase" value={lookup} onChange={(e) => setLookup(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="reason">Reason for appeal</label>
        <textarea id="reason" className="field min-h-28" value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="contact-name">Contact name</label>
          <input id="contact-name" className="field" value={contactName} onChange={(e) => setContactName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="contact-email">Email</label>
          <input id="contact-email" className="field" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="contact-phone">Phone</label>
          <input id="contact-phone" className="field" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="evidence">Evidence notes</label>
        <textarea id="evidence" className="field min-h-24" value={evidenceNotes} onChange={(e) => setEvidenceNotes(e.target.value)} />
      </div>
      <button className="btn btn-yellow" disabled={busy} type="submit">
        {busy ? "Submitting…" : "Submit appeal"}
      </button>
      {result ? <p className="text-sm text-[#047857]">{result}</p> : null}
      {error ? <p className="text-sm text-[#ff5a4f]">{error}</p> : null}
    </form>
  );
}
