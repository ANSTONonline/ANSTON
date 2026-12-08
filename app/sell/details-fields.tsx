"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/server";
import type { CategorySlug } from "@/lib/listings";
import { CONFIRMS, confirmApplies, detailFields, fieldApplies, fieldRequired, type DetailField } from "@/lib/listing-details";

const label = "block text-sm font-medium mb-1";
const input = "w-full border rounded-lg px-3 py-2";

// The category's own questions: mileage and VIN for a car, bedrooms for a
// home, revenue for a business... plus the promises the seller ticks.
export default function DetailsFields({
  category,
  modes,
  initial,
  text,
  className,
}: {
  category: CategorySlug;
  modes: ("sale" | "rental")[];
  initial: Record<string, string>;
  text: Dictionary["details"];
  className?: string;
}) {
  const [values, setValues] = useState<Record<string, string>>(initial);
  const fields = detailFields(category).filter((f) => fieldApplies(f, modes, values));
  const confirms = (CONFIRMS[category] ?? []).filter((c) => confirmApplies(c, modes, values));
  if (fields.length === 0 && confirms.length === 0) return null;

  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));
  const labels = text.labels as Record<string, string>;
  const hints = text.hints as Record<string, string>;
  const options = text.options as Record<string, Record<string, string>>;
  const confirmText = text.confirms as Record<string, string>;

  const control = (f: DetailField) => {
    const name = `d_${f.key}`;
    const required = fieldRequired(f, modes);
    const common = {
      id: name,
      name,
      required,
      value: values[name] ?? "",
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set(name, e.target.value),
      className: input,
      "aria-describedby": hints[f.key] ? `${name}-hint` : undefined,
    };
    if (f.kind === "select" || f.kind === "yesno") {
      const opts = f.kind === "yesno" ? ["yes", "no"] : f.options ?? [];
      return (
        <select {...common}>
          <option value="">{text.choose}</option>
          {opts.map((o) => (
            <option key={o} value={o}>
              {f.kind === "yesno" ? (o === "yes" ? text.yes : text.no) : options[f.key]?.[o] ?? o}
            </option>
          ))}
        </select>
      );
    }
    if (f.kind === "number") {
      return (
        <input
          {...common}
          type="number"
          inputMode="decimal"
          min={f.min}
          max={f.max}
          step={f.step ?? 1}
          dir="ltr"
        />
      );
    }
    if (f.kind === "date") return <input {...common} type="date" dir="ltr" />;
    return (
      <input
        {...common}
        maxLength={f.maxLength}
        dir={f.key === "vin" ? "ltr" : undefined}
        className={f.key === "vin" ? `${input} uppercase` : input}
        autoComplete="off"
      />
    );
  };

  return (
    <div className={className ?? "space-y-4"}>
      <h2 className="font-semibold">{text.title}</h2>
      {fields.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-3">
          {fields.map((f) => (
            <div key={f.key}>
              <label className={label} htmlFor={`d_${f.key}`}>
                {labels[f.key] ?? f.key}
                {fieldRequired(f, modes) && <span aria-hidden="true" className="text-red-700"> *</span>}
                {f.money && <span className="text-gray-500 font-normal"> ($)</span>}
              </label>
              {control(f)}
              {hints[f.key] && <p id={`d_${f.key}-hint`} className="text-xs text-gray-500 mt-1">{hints[f.key]}</p>}
            </div>
          ))}
        </div>
      )}
      {confirms.map((c) => (
        <label key={c.key} className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name={c.key}
            required
            checked={values[c.key] === "on"}
            onChange={(e) => set(c.key, e.target.checked ? "on" : "")}
            className="w-4 h-4 mt-0.5 accent-[#7A1E2B] shrink-0"
          />
          {confirmText[c.key]}
        </label>
      ))}
    </div>
  );
}
