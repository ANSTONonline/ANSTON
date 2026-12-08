import type { CategorySlug } from "./listings";

// ---------------------------------------------------------------------------
// Category-specific listing details (what a car, a home, a business for sale...
// needs that a lamp doesn't). Stored in listings.attributes, shown on the
// listing page, and some of them can be filtered on Browse.
// ---------------------------------------------------------------------------

// Sold by meeting the seller, not checkout: buyers message the seller, and the
// deal closes off Anston (title transfer at the county, a title company, a
// business attorney...). Rentals still use the booking calendar.
export const CONTACT_ONLY: readonly CategorySlug[] = ["vehicles", "homes", "businesses-for-sale"];

// Things that can't be put in a box.
export const NO_SHIPPING: readonly CategorySlug[] = ["vehicles", "homes", "businesses-for-sale", "services"];

// "Condition: like new" means nothing for a house or a business.
export const NO_CONDITION: readonly CategorySlug[] = ["homes", "businesses-for-sale", "services", "food"];

export const isContactOnly = (c: CategorySlug | undefined) => Boolean(c && CONTACT_ONLY.includes(c));
export const canShip = (c: CategorySlug | undefined) => !c || !NO_SHIPPING.includes(c);

type Mode = "sale" | "rental";

export type DetailField = {
  key: string;
  kind: "text" | "number" | "select" | "date" | "yesno";
  options?: readonly string[];
  // Required when the listing is offered this way ("sale", "rental"), or always.
  required?: boolean | Mode;
  // Not asked, and not required, for these property types (land has no bedrooms).
  skipFor?: { field: string; values: readonly string[] };
  // Only asked when the listing is offered this way.
  only?: Mode;
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  money?: boolean;
};

const YEAR_NOW = new Date().getUTCFullYear();
const NO_ROOMS = { field: "property_type", values: ["land", "commercial"] } as const;

export const VEHICLE_TYPES = ["car", "truck", "suv", "van", "motorcycle", "rv", "boat", "trailer", "other"] as const;
export const PROPERTY_TYPES = ["house", "apartment", "condo", "townhouse", "room", "mobile_home", "land", "commercial"] as const;
export const BUSINESS_INDUSTRIES = [
  "food", "retail", "beauty", "health", "home", "auto", "professional", "events", "education", "pets", "online", "other",
] as const;

export const DETAIL_FIELDS: Partial<Record<CategorySlug, readonly DetailField[]>> = {
  vehicles: [
    { key: "vehicle_type", kind: "select", options: VEHICLE_TYPES, required: true },
    { key: "year", kind: "number", required: true, min: 1900, max: YEAR_NOW + 1 },
    { key: "make", kind: "text", required: true, maxLength: 40 },
    { key: "model", kind: "text", required: true, maxLength: 60 },
    { key: "trim", kind: "text", maxLength: 60 },
    { key: "mileage", kind: "number", required: true, min: 0, max: 2000000 },
    { key: "vin", kind: "text", maxLength: 17 },
    { key: "title_status", kind: "select", options: ["clean", "rebuilt", "salvage", "lien", "no_title"], required: "sale" },
    { key: "transmission", kind: "select", options: ["automatic", "manual", "other"] },
    { key: "fuel", kind: "select", options: ["gasoline", "diesel", "hybrid", "electric", "other"] },
    { key: "drivetrain", kind: "select", options: ["fwd", "rwd", "awd", "4wd"] },
    { key: "exterior_color", kind: "text", maxLength: 30 },
    { key: "owners", kind: "number", min: 0, max: 20 },
  ],
  homes: [
    { key: "property_type", kind: "select", options: PROPERTY_TYPES, required: true },
    { key: "bedrooms", kind: "number", required: true, min: 0, max: 50, skipFor: NO_ROOMS },
    { key: "bathrooms", kind: "number", required: true, min: 0, max: 50, step: 0.5, skipFor: NO_ROOMS },
    { key: "square_feet", kind: "number", min: 0, max: 10000000 },
    { key: "lot_acres", kind: "number", min: 0, max: 100000, step: 0.01 },
    { key: "year_built", kind: "number", min: 1800, max: YEAR_NOW + 2 },
    { key: "parking", kind: "select", options: ["garage", "carport", "driveway", "street", "none"] },
    { key: "laundry", kind: "select", options: ["in_unit", "hookups", "on_site", "none"] },
    { key: "furnished", kind: "yesno" },
    { key: "hoa_monthly", kind: "number", min: 0, max: 100000, money: true, only: "sale" },
    { key: "available_from", kind: "date", only: "rental" },
    { key: "lease_length", kind: "select", options: ["month_to_month", "6_months", "12_months", "flexible"], only: "rental" },
    { key: "pets", kind: "select", options: ["allowed", "cats_only", "dogs_only", "none"], only: "rental" },
    { key: "utilities", kind: "text", maxLength: 100, only: "rental" },
  ],
  "businesses-for-sale": [
    { key: "industry", kind: "select", options: BUSINESS_INDUSTRIES, required: true },
    { key: "established_year", kind: "number", required: true, min: 1800, max: YEAR_NOW },
    { key: "annual_revenue", kind: "number", required: true, min: 0, max: 10000000000, money: true },
    { key: "cash_flow", kind: "number", min: -1000000000, max: 10000000000, money: true },
    { key: "employees", kind: "number", min: 0, max: 100000 },
    { key: "real_estate", kind: "select", options: ["included", "leased", "none"], required: true },
    { key: "inventory_included", kind: "yesno" },
    { key: "equipment_included", kind: "yesno" },
    { key: "seller_financing", kind: "yesno" },
    { key: "reason", kind: "text", maxLength: 200 },
  ],
  clothes: [
    { key: "brand", kind: "text", maxLength: 40 },
    { key: "size", kind: "text", maxLength: 20 },
  ],
  accessories: [{ key: "brand", kind: "text", maxLength: 40 }],
  jewelry: [
    { key: "brand", kind: "text", maxLength: 40 },
    { key: "metal", kind: "text", maxLength: 40 },
  ],
  equipment: [
    { key: "brand", kind: "text", maxLength: 40 },
    { key: "model", kind: "text", maxLength: 60 },
  ],
  instruments: [
    { key: "brand", kind: "text", maxLength: 40 },
    { key: "model", kind: "text", maxLength: 60 },
  ],
  furniture: [{ key: "brand", kind: "text", maxLength: 40 }],
};

// Promises the seller ticks before the listing goes live.
export type Confirm = { key: string; only?: Mode; ifFilled?: string };
export const CONFIRMS: Partial<Record<CategorySlug, readonly Confirm[]>> = {
  vehicles: [{ key: "confirm_vehicle_title", only: "sale" }],
  homes: [{ key: "confirm_fair_housing" }, { key: "confirm_home_owner", only: "sale" }],
  "businesses-for-sale": [{ key: "confirm_business_owner" }],
  // Branded fashion: no replicas.
  clothes: [{ key: "confirm_authentic", ifFilled: "brand" }],
  accessories: [{ key: "confirm_authentic", ifFilled: "brand" }],
  jewelry: [{ key: "confirm_authentic", ifFilled: "brand" }],
};

export const detailFields = (c: CategorySlug | undefined) => (c ? DETAIL_FIELDS[c] ?? [] : []);

// Is this field asked, given how the listing is offered and what's been picked?
export function fieldApplies(f: DetailField, modes: readonly Mode[], values: Record<string, string>) {
  if (f.only && !modes.includes(f.only)) return false;
  if (f.skipFor && f.skipFor.values.includes(values[`d_${f.skipFor.field}`] ?? "")) return false;
  return true;
}

export function fieldRequired(f: DetailField, modes: readonly Mode[]) {
  return f.required === true || (typeof f.required === "string" && modes.includes(f.required));
}

export function confirmApplies(c: Confirm, modes: readonly Mode[], values: Record<string, string>) {
  if (c.only && !modes.includes(c.only)) return false;
  if (c.ifFilled && !(values[`d_${c.ifFilled}`] ?? "").trim()) return false;
  return true;
}

const VIN = /^[A-HJ-NPR-Z0-9]{5,17}$/;

// Reads the details from the form (fields named d_<key>) and checks them.
// Returns the attributes to store, or the key of the first problem.
export function readDetails(
  category: CategorySlug,
  modes: readonly Mode[],
  values: Record<string, string>,
): { attributes: Record<string, string | number | boolean> } | { error: "details" | "confirm"; field: string } {
  const attributes: Record<string, string | number | boolean> = {};
  for (const f of detailFields(category)) {
    if (!fieldApplies(f, modes, values)) continue;
    const raw = (values[`d_${f.key}`] ?? "").trim();
    if (!raw) {
      if (fieldRequired(f, modes)) return { error: "details", field: f.key };
      continue;
    }
    if (f.kind === "number") {
      const n = Number(raw.replace(/[$,\s]/g, ""));
      if (!Number.isFinite(n) || (f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) {
        return { error: "details", field: f.key };
      }
      attributes[f.key] = f.step && f.step < 1 ? Math.round(n * 100) / 100 : Math.round(n);
    } else if (f.kind === "select") {
      if (!f.options?.includes(raw)) return { error: "details", field: f.key };
      attributes[f.key] = raw;
    } else if (f.kind === "yesno") {
      if (raw !== "yes" && raw !== "no") return { error: "details", field: f.key };
      attributes[f.key] = raw === "yes";
    } else if (f.kind === "date") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(Date.parse(raw))) return { error: "details", field: f.key };
      attributes[f.key] = raw;
    } else {
      const value = raw.slice(0, f.maxLength ?? 100);
      if (f.key === "vin" && !VIN.test(value.toUpperCase())) return { error: "details", field: f.key };
      attributes[f.key] = f.key === "vin" ? value.toUpperCase() : value;
    }
  }
  for (const c of CONFIRMS[category] ?? []) {
    if (!confirmApplies(c, modes, values)) continue;
    if (values[c.key] !== "on") return { error: "confirm", field: c.key };
  }
  return { attributes };
}

// Turns stored attributes back into form values (for the Edit listing page).
export function detailValues(category: CategorySlug, attributes: Record<string, unknown>) {
  const values: Record<string, string> = {};
  for (const f of detailFields(category)) {
    const v = attributes[f.key];
    if (v === undefined || v === null) continue;
    values[`d_${f.key}`] = typeof v === "boolean" ? (v ? "yes" : "no") : String(v);
  }
  for (const c of CONFIRMS[category] ?? []) values[c.key] = "on";
  return values;
}

// The site's category name for a database category (Tutoring → services).
export function uiSlugOf(slug: string | undefined, parentSlug: string | null | undefined): CategorySlug | undefined {
  if (!slug) return undefined;
  if (parentSlug === "services" || slug === "services") return "services";
  if (slug === "real-estate") return "homes";
  return slug as CategorySlug;
}
