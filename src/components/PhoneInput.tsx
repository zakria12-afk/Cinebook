"use client";

import { useMemo, useState } from "react";

export const PHONE_REGIONS = [
  { code: "PK", dial: "92", label: "Pakistan" },
  { code: "IN", dial: "91", label: "India" },
  { code: "AE", dial: "971", label: "UAE" },
  { code: "SA", dial: "966", label: "Saudi Arabia" },
  { code: "GB", dial: "44", label: "United Kingdom" },
  { code: "US", dial: "1", label: "US / Canada" },
  { code: "BD", dial: "880", label: "Bangladesh" },
  { code: "AF", dial: "93", label: "Afghanistan" },
  { code: "TR", dial: "90", label: "Turkey" },
  { code: "DE", dial: "49", label: "Germany" },
  { code: "AU", dial: "61", label: "Australia" },
] as const;

function splitPhone(full?: string) {
  const raw = (full || "").replace(/[^\d+]/g, "");
  const digits = raw.replace(/^\+/, "");
  if (!digits) {
    return { dial: "92", local: "" };
  }
  const sorted = [...PHONE_REGIONS].sort(
    (a, b) => b.dial.length - a.dial.length,
  );
  for (const region of sorted) {
    if (digits.startsWith(region.dial)) {
      return { dial: region.dial, local: digits.slice(region.dial.length) };
    }
  }
  return { dial: "92", local: digits };
}

function buildE164(dial: string, local: string) {
  let localDigits = local.replace(/\D/g, "");
  if (localDigits.startsWith("0")) localDigits = localDigits.slice(1);
  if (!localDigits) return "";
  return `+${dial}${localDigits}`;
}

type Props = {
  id?: string;
  name?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
  /** Uncontrolled default (signup / profile) */
  defaultValue?: string;
  /** Controlled full E.164 value (seat booking) */
  value?: string;
  onChange?: (fullPhone: string) => void;
};

export function PhoneInput({
  id = "phone",
  name = "phone",
  label = "Phone (WhatsApp)",
  required,
  disabled,
  hint,
  defaultValue,
  value,
  onChange,
}: Props) {
  const controlled = value !== undefined;
  const initial = useMemo(
    () => splitPhone(controlled ? value : defaultValue),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- init once from defaults
    [],
  );
  const [dial, setDial] = useState(initial.dial);
  const [local, setLocal] = useState(
    controlled ? splitPhone(value).local : initial.local,
  );

  const full = buildE164(dial, local);

  function emit(nextDial: string, nextLocal: string) {
    const next = buildE164(nextDial, nextLocal);
    onChange?.(next);
  }

  // Keep local in sync when parent resets controlled value
  const displayLocal = controlled ? splitPhone(value).local || local : local;

  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className="flex gap-2">
        <select
          id={`${id}-region`}
          aria-label="Country / region"
          className="input !w-auto min-w-[9.5rem] shrink-0"
          value={dial}
          disabled={disabled}
          onChange={(e) => {
            const nextDial = e.target.value;
            setDial(nextDial);
            emit(nextDial, local);
          }}
        >
          {PHONE_REGIONS.map((r) => (
            <option key={r.code} value={r.dial}>
              {r.label} (+{r.dial})
            </option>
          ))}
        </select>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          required={required}
          disabled={disabled}
          className="input"
          placeholder="3xxxxxxxxx"
          value={controlled ? displayLocal : local}
          onChange={(e) => {
            const nextLocal = e.target.value.replace(/[^\d]/g, "");
            setLocal(nextLocal);
            emit(dial, nextLocal);
          }}
        />
      </div>
      <input type="hidden" name={name} value={full} />
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
