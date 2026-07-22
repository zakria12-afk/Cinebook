"use client";

import { useState } from "react";

type Props = {
  id: string;
  name?: string;
  label: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  placeholder?: string;
};

export function PasswordInput({
  id,
  name = "password",
  label,
  required,
  minLength = 6,
  autoComplete,
  placeholder,
}: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="input pr-16"
        />
        <button
          type="button"
          className="absolute inset-y-0 right-2 my-auto h-8 rounded px-2 text-xs font-semibold text-amber hover:text-fg"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
