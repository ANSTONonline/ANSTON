import type { Dictionary } from "@/i18n/server";
import type { Listing } from "@/lib/listings";
import { detailFields } from "@/lib/listing-details";

// The category's details (year, mileage, bedrooms, revenue...) as a list.
export default function ListingDetails({
  listing,
  text,
  locale,
}: {
  listing: Listing;
  text: Dictionary["details"];
  locale: string;
}) {
  const attributes = listing.attributes ?? {};
  const labels = text.labels as Record<string, string>;
  const options = text.options as Record<string, Record<string, string>>;
  const number = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: listing.currency || "USD", maximumFractionDigits: 0 });

  const rows = detailFields(listing.category).flatMap((f) => {
    const v = attributes[f.key];
    if (v === undefined || v === null || v === "") return [];
    let shown: string;
    if (typeof v === "boolean") shown = v ? text.yes : text.no;
    else if (f.kind === "select") shown = options[f.key]?.[String(v)] ?? String(v);
    else if (f.kind === "number" && typeof v === "number") {
      // Years read as years (2019, not 2,019).
      shown = f.money ? money.format(v) : /year/.test(f.key) ? String(v) : number.format(v);
      if (f.key === "mileage") shown += " mi";
    } else if (f.kind === "date") {
      shown = new Date(`${v}T12:00:00Z`).toLocaleDateString(locale, { dateStyle: "medium", timeZone: "UTC" });
    } else shown = String(v);
    return [{ key: f.key, label: labels[f.key] ?? f.key, value: shown }];
  });
  if (rows.length === 0) return null;

  return (
    <section className="mb-4">
      <h2 className="font-semibold mb-2">{text.title}</h2>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm border rounded-xl p-4">
        {rows.map((r) => (
          <div key={r.key}>
            <dt className="text-gray-500">{r.label}</dt>
            <dd className={r.key === "vin" ? "font-mono" : "font-medium"} dir={r.key === "vin" ? "ltr" : undefined}>{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
