"use client";

import { useState } from "react";

const COUNTRY_CODES = [
  { code: "+225", label: "Côte d’Ivoire (+225)" },
  { code: "+221", label: "Sénégal (+221)" },
  { code: "+223", label: "Mali (+223)" },
  { code: "+226", label: "Burkina Faso (+226)" },
  { code: "+228", label: "Togo (+228)" },
  { code: "+229", label: "Bénin (+229)" },
  { code: "+224", label: "Guinée (+224)" },
  { code: "+227", label: "Niger (+227)" },
  { code: "+233", label: "Ghana (+233)" },
  { code: "+237", label: "Cameroun (+237)" },
  { code: "+33", label: "France (+33)" },
  { code: "+1", label: "États-Unis / Canada (+1)" },
] as const;

function splitPhone(value: string) {
  const match = COUNTRY_CODES.find((entry) => value.startsWith(entry.code));
  if (match) return { code: match.code, number: value.slice(match.code.length).trim() };
  return { code: COUNTRY_CODES[0].code, number: value };
}

export function PhoneField({ name, defaultValue = "", label = "Numéro de téléphone", required = false }: { name: string; defaultValue?: string; label?: string; required?: boolean }) {
  const initial = splitPhone(defaultValue);
  const [code, setCode] = useState<string>(initial.code);
  const [number, setNumber] = useState(initial.number);
  const combined = number.trim() ? `${code} ${number.trim()}` : "";

  return <div className="field">
    <label>{label} {!required && <small>(facultatif)</small>}</label>
    <div className="phone-field">
      <select value={code} onChange={(event) => setCode(event.target.value)} aria-label="Indicatif du pays">
        {COUNTRY_CODES.map((entry) => <option key={entry.code} value={entry.code}>{entry.label}</option>)}
      </select>
      <input type="tel" value={number} onChange={(event) => setNumber(event.target.value)} required={required} maxLength={20} placeholder="07 00 00 00 00" />
    </div>
    <input type="hidden" name={name} value={combined} />
  </div>;
}
