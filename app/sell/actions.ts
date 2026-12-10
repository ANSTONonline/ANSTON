"use server";

import { canShip, isContactOnly, readDetails, uiSlugOf } from "@/lib/listing-details";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getLocale } from "@/i18n/server";
import { MAX_PHOTOS, PHOTO_BUCKET, getCategories, type DbMode } from "@/lib/catalog";
import { requireMember } from "@/lib/member";
import { checkLocation } from "@/lib/places";
import { WEEKDAYS, isTimeZone, minutesFromTime, type Availability } from "@/lib/availability";
import { checkBrands, luxuryPriceTooLow } from "@/lib/counterfeit";
import { findProhibited } from "@/lib/prohibited";
import { AUCTION_DAYS, CONDITIONS, CURRENCIES, RATE_UNITS, BOOST_OPTIONS, REFUND_DAYS, SESSION_MINUTES } from "@/lib/sell-options";

export type SellErrorCode =
  | "title"
  | "category"
  | "description"
  | "modes"
  | "price"
  | "photos"
  | "food"
  | "license"
  | "location"
  | "region"
  | "cityMismatch"
  | "refund"
  | "availability"
  | "rentalDates"
  | "details"
  | "confirm"
  | "counterfeit"
  | "authenticity"
  | "prohibited"
  | "generic";

// `field`: which detail was wrong (for "details" / "confirm").
export type SellState = { error?: SellErrorCode; field?: string; values?: Record<string, string> };

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const checked = (fd: FormData, key: string) => fd.get(key) === "on";

// "12.50" -> 1250. Returns null for empty, zero or invalid amounts.
function cents(value: string): number | null {
  if (!value) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 1_000_000_000) return null;
  return Math.round(n * 100);
}

// How much each new bid must beat the last one by, based on the starting bid.
function bidStep(startCents: number) {
  const dollars = startCents / 100;
  if (dollars < 100) return 100; // 1.00
  if (dollars < 500) return 500;
  if (dollars < 1000) return 1000;
  if (dollars < 2500) return 2500;
  if (dollars < 5000) return 5000;
  return 10000; // 100.00
}

// Every column a listing_modes row can have, so an update also clears
// values a mode no longer uses (for example a removed buy-it-now price).
type ModeRow = {
  mode: DbMode;
  price_cents: number | null;
  accepts_offers: boolean;
  start_price_cents: number | null;
  buy_now_price_cents: number | null;
  min_increment_cents: number;
  ends_at: string | null;
  rate_cents: number | null;
  rate_unit: string | null;
  deposit_cents: number | null;
  session_minutes: number | null;
  availability: Availability | null;
  time_zone: string | null;
  rental_dates: { from: string; to: string }[] | null;
};

const emptyMode = (mode: DbMode): ModeRow => ({
  mode,
  price_cents: null,
  accepts_offers: false,
  start_price_cents: null,
  buy_now_price_cents: null,
  min_increment_cents: 100,
  ends_at: null,
  rate_cents: null,
  rate_unit: null,
  deposit_cents: null,
  session_minutes: null,
  availability: null,
  time_zone: null,
  rental_dates: null,
});

// Rental available dates arrive as JSON from the form: [{from, to}, ...],
// first and last available nights. Empty means available any time.
function parseRentalDates(raw: string): { from: string; to: string }[] | null | "bad" {
  if (!raw) return null;
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    return "bad";
  }
  if (!Array.isArray(list) || list.length > 20) return "bad";
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  const today = new Date().toISOString().slice(0, 10);
  const latest = new Date(Date.now() + 730 * 86400000).toISOString().slice(0, 10);
  const out: { from: string; to: string }[] = [];
  for (const r of list) {
    const from = String((r as { from?: unknown })?.from ?? "");
    const to = String((r as { to?: unknown })?.to ?? "");
    if (!from && !to) continue;
    if (!DATE.test(from) || !DATE.test(to) || to < from || to < today || to > latest) return "bad";
    out.push({ from, to });
  }
  out.sort((a, b) => a.from.localeCompare(b.from));
  return out.length ? out : null;
}

type ParsedListing = {
  hold: boolean; // luxury brand at a too-low price: hide it until an admin checks
  fields: Record<string, unknown>;
  modes: ModeRow[];
  photos: string[];
};

// Reads and checks the List an item / Edit listing form. `existingAuctionEnd`
// lets an edit keep the auction's current end time ("keep" in the length menu).
async function readListingForm(
  fd: FormData,
  userId: string,
  existingAuctionEnd: string | null,
): Promise<{ error: SellErrorCode; field?: string } | ParsedListing> {
  const locale = await getLocale();
  const categories = await getCategories(locale);
  const category = categories.find((c) => String(c.id) === text(fd, "category"));
  if (!category || category.slug === "services") return { error: "category" };
  const isFood = category.slug === "food";
  const parentSlug = categories.find((c) => c.id === category.parentId)?.slug ?? null;
  const ui = uiSlugOf(category.slug, parentSlug);
  const contactOnly = isContactOnly(ui);

  const title = text(fd, "title");
  if (title.length < 3 || title.length > 140) return { error: "title" };
  const description = text(fd, "description");
  if (description.length > 10000) return { error: "description" };

  // The state/region must be in the country, and the city in the region.
  const country = text(fd, "country").toUpperCase();
  const place = checkLocation(country, text(fd, "region"), text(fd, "city"));
  if (!place.ok) return { error: place.error };

  const refund = text(fd, "refund");
  if (refund !== "refundable" && refund !== "non_refundable") return { error: "refund" };
  const refundDays = REFUND_DAYS.includes(Number(text(fd, "refund_days"))) ? Number(text(fd, "refund_days")) : 7;
  const boostBps = BOOST_OPTIONS.includes(Number(text(fd, "boost"))) ? Number(text(fd, "boost")) : 0;

  const currency = CURRENCIES.includes(text(fd, "currency")) ? text(fd, "currency") : "USD";
  const condition = (CONDITIONS as readonly string[]).includes(text(fd, "condition")) ? text(fd, "condition") : "not_applicable";
  const quantity = Math.min(Math.max(parseInt(text(fd, "quantity"), 10) || 1, 1), 10000);

  // Photos were uploaded straight to storage by the form; only accept files
  // in this person's own folder.
  const photos = fd
    .getAll("photo")
    .map(String)
    .filter((p) => p.startsWith(`${userId}/`) && !p.includes(".."));
  if (photos.length > MAX_PHOTOS) return { error: "photos" };

  if (category.requiresLicense && !checked(fd, "license_confirm")) return { error: "license" };
  const attributes: Record<string, unknown> = {};
  if (isFood) {
    if (!checked(fd, "food_rules")) return { error: "food" };
    attributes.homemade = checked(fd, "homemade");
    const allergens = text(fd, "allergens").slice(0, 300);
    if (allergens) attributes.allergens = allergens;
  }

  // Ways to offer it.
  const modes: ModeRow[] = [];
  const allowed = (m: DbMode) => category.allowedModes.includes(m) && checked(fd, `mode_${m}`);
  if (allowed("sale")) {
    const price = cents(text(fd, "sale_price"));
    if (!price) return { error: "price" };
    modes.push({ ...emptyMode("sale"), price_cents: price, accepts_offers: !contactOnly && checked(fd, "sale_offers") });
  }
  if (allowed("auction")) {
    const start = cents(text(fd, "auction_start"));
    if (!start) return { error: "price" };
    const buyNow = cents(text(fd, "auction_buy_now"));
    if (buyNow !== null && buyNow <= start) return { error: "price" };
    const daysText = text(fd, "auction_days");
    const endsAt =
      daysText === "keep" && existingAuctionEnd
        ? existingAuctionEnd
        : new Date(Date.now() + (AUCTION_DAYS.includes(Number(daysText)) ? Number(daysText) : 7) * 86400000).toISOString();
    modes.push({
      ...emptyMode("auction"),
      start_price_cents: start,
      buy_now_price_cents: buyNow,
      min_increment_cents: bidStep(start),
      ends_at: endsAt,
    });
  }
  if (allowed("rental")) {
    const rate = cents(text(fd, "rental_rate"));
    if (!rate) return { error: "price" };
    const unit = (RATE_UNITS as readonly string[]).includes(text(fd, "rental_unit")) ? text(fd, "rental_unit") : "day";
    const depositText = text(fd, "rental_deposit");
    const dates = unit === "hour" ? null : parseRentalDates(text(fd, "rental_dates"));
    if (dates === "bad") return { error: "rentalDates" };
    modes.push({ ...emptyMode("rental"), rate_cents: rate, rate_unit: unit, deposit_cents: depositText ? cents(depositText) : null, rental_dates: dates });
  }
  if (allowed("booking")) {
    const price = cents(text(fd, "booking_price"));
    if (!price) return { error: "price" };
    const minutes = SESSION_MINUTES.includes(Number(text(fd, "booking_minutes"))) ? Number(text(fd, "booking_minutes")) : 60;
    // Weekly hours: one time range per ticked day, in the seller's time zone.
    const availability: Availability = {};
    for (const day of WEEKDAYS) {
      if (!checked(fd, `avail_${day}_on`)) continue;
      const from = minutesFromTime(text(fd, `avail_${day}_from`));
      const to = minutesFromTime(text(fd, `avail_${day}_to`));
      if (from === null || to === null || to - from < minutes) return { error: "availability" };
      availability[String(day)] = [[from, to]];
    }
    if (Object.keys(availability).length === 0) return { error: "availability" };
    const tz = isTimeZone(text(fd, "time_zone")) ? text(fd, "time_zone") : "UTC";
    modes.push({ ...emptyMode("booking"), price_cents: price, session_minutes: minutes, availability, time_zone: tz });
  }

  // The category's own details (mileage, bedrooms, revenue...) and promises.
  const offered = modes.map((m) => m.mode).filter((m): m is "sale" | "rental" => m === "sale" || m === "rental");
  if (ui) {
    const values: Record<string, string> = {};
    for (const [k, val] of fd.entries()) if (typeof val === "string") values[k] = val;
    const details = readDetails(ui, offered, values);
    if ("error" in details) return { error: details.error, field: details.field };
    Object.assign(attributes, details.attributes);
  }
  // Homemade food is local only: picked up or delivered in person, never shipped.
  const ships = canShip(ui) && checked(fd, "ships") && attributes.homemade !== true;

  // Counterfeit checks (see lib/counterfeit.ts): words that describe a fake
  // block the listing; a brand that's often faked needs the seller to confirm
  // it's authentic; a luxury brand priced far too low is held for review.
  // Items Anston doesn't allow at all (Terms section 4), like fireworks.
  const prohibited = findProhibited(title, description);
  if (prohibited) return { error: "prohibited", field: prohibited };

  const brandCheck = checkBrands(title, description);
  if (brandCheck.fakeTerm) return { error: "counterfeit", field: brandCheck.fakeTerm };
  const authenticityConfirmed = checked(fd, "authenticity_confirm");
  if (brandCheck.brands.length > 0 && !authenticityConfirmed) return { error: "authenticity", field: brandCheck.brands.join(", ") };
  const prices = modes.flatMap((m) => [m.price_cents, m.start_price_cents]).filter((c): c is number => c !== null);
  const lowest = prices.length > 0 ? Math.min(...prices) : null;
  const hold = luxuryPriceTooLow(brandCheck, currency, lowest);

  return {
    hold,
    fields: {
      category_id: category.id,
      title,
      description,
      condition: category.allowedModes.includes("booking") || isFood ? "not_applicable" : condition,
      currency,
      quantity: modes.some((m) => m.mode === "sale") && !contactOnly ? quantity : 1,
      attributes,
      country_code: country,
      region: place.regionName,
      city: place.city,
      refund_policy: refund,
      refund_days: refund === "refundable" ? refundDays : null,
      boost_bps: contactOnly ? 0 : boostBps,
      ships,
      shipping_cents: ships ? cents(text(fd, "shipping_price")) ?? 0 : 0,
      local_pickup: canShip(ui) && attributes.homemade !== true ? checked(fd, "local_pickup") : true,
      brand_flags: brandCheck.brands,
      authenticity_confirmed: brandCheck.brands.length > 0 && authenticityConfirmed,
    },
    modes,
    photos,
  };
}

// What the person typed, so the form can show it again after an error.
function typedValues(fd: FormData) {
  const values: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && k !== "photo") values[k] = v;
  return values;
}

// Services: the provider can share their gender (or not); it's saved on their profile.
async function saveProviderGender(supabase: Awaited<ReturnType<typeof requireMember>>["supabase"], userId: string, fd: FormData) {
  if (!fd.has("provider_gender")) return;
  const g = text(fd, "provider_gender");
  await supabase.from("profiles").update({ gender: g === "female" || g === "male" ? g : null }).eq("id", userId);
}

export async function createListing(_prev: SellState, fd: FormData): Promise<SellState> {
  const { supabase, user, profile } = await requireMember();
  const values = typedValues(fd);
  if (profile?.is_suspended) return { error: "generic", values };

  const parsed = await readListingForm(fd, user.id, null);
  if ("error" in parsed) return { error: parsed.error, field: parsed.field, values };
  if (parsed.modes.length === 0) return { error: "modes", values };

  const { data: listing, error } = await supabase
    .from("listings")
    .insert({ ...parsed.fields, seller_id: user.id, language: await getLocale(), status: parsed.hold ? "suspended" : "active" })
    .select("id")
    .single();
  if (error || !listing) {
    console.error("createListing", error?.message);
    return { error: "generic", values };
  }

  const { error: modeError } = await supabase
    .from("listing_modes")
    .insert(parsed.modes.map((m) => ({ ...m, listing_id: listing.id })));
  if (modeError) {
    console.error("createListing modes", modeError.message);
    await supabase.from("listings").delete().eq("id", listing.id);
    return { error: "generic", values };
  }

  if (parsed.photos.length > 0) {
    const { error: photoError } = await supabase
      .from("listing_images")
      .insert(parsed.photos.map((path, position) => ({ listing_id: listing.id, storage_path: path, position })));
    if (photoError) console.error("createListing photos", photoError.message);
  }

  revalidatePath("/");
  revalidatePath("/browse");
  await saveProviderGender(supabase, user.id, fd);
  redirect(`/listing/${listing.id}?created=1${parsed.hold ? "&held=1" : ""}`);
}

// Saves changes to an existing listing. An auction that already has bids
// keeps its prices and end time (the database enforces this too), and can't
// be removed, so bidders aren't treated unfairly.
export async function updateListing(listingId: string, _prev: SellState, fd: FormData): Promise<SellState> {
  const { supabase, user } = await requireMember();
  const values = typedValues(fd);
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) notFound();

  const { data: current } = await supabase
    .from("listings")
    .select("id, seller_id, status, listing_modes ( * ), listing_images ( storage_path )")
    .eq("id", listingId)
    .maybeSingle();
  if (!current || current.seller_id !== user.id) notFound();

  const existingModes = (current.listing_modes ?? []) as (ModeRow & { id: string })[];
  const existingAuction = existingModes.find((m) => m.mode === "auction") ?? null;
  const { count: bidCount } = await supabase
    .from("bids")
    .select("id", { count: "exact", head: true })
    .eq("listing_id", listingId);
  const auctionLocked = Boolean(existingAuction && (bidCount ?? 0) > 0);

  const parsed = await readListingForm(fd, user.id, existingAuction?.ends_at ?? null);
  if ("error" in parsed) return { error: parsed.error, field: parsed.field, values };

  // A locked auction stays exactly as it is.
  let modes = parsed.modes;
  if (auctionLocked && existingAuction) {
    const { id: _id, ...kept } = existingAuction;
    void _id;
    modes = [...modes.filter((m) => m.mode !== "auction"), kept as ModeRow];
  }
  if (modes.length === 0) return { error: "modes", values };

  // A luxury brand edited down to a too-low price is held for review too.
  const held = parsed.hold && current.status === "active";
  const { error } = await supabase
    .from("listings")
    .update(held ? { ...parsed.fields, status: "suspended" } : parsed.fields)
    .eq("id", listingId)
    .eq("seller_id", user.id);
  if (error) {
    console.error("updateListing", error.message);
    return { error: "generic", values };
  }

  // Ways to offer it: update the ones kept, add new ones, remove the rest.
  const keepModes = new Set(modes.map((m) => m.mode));
  const removed = existingModes.filter((m) => !keepModes.has(m.mode)).map((m) => m.id);
  if (removed.length > 0) {
    const { error: removeError } = await supabase.from("listing_modes").delete().in("id", removed);
    if (removeError) console.error("updateListing remove modes", removeError.message);
  }
  for (const m of modes) {
    if (auctionLocked && m.mode === "auction") continue;
    const existing = existingModes.find((e) => e.mode === m.mode);
    const { error: modeError } = existing
      ? await supabase.from("listing_modes").update(m).eq("id", existing.id)
      : await supabase.from("listing_modes").insert({ ...m, listing_id: listingId });
    if (modeError) {
      console.error("updateListing modes", modeError.message);
      return { error: "generic", values };
    }
  }

  // Photos: save the new order, and delete files that were taken out.
  const before = (current.listing_images ?? []).map((i: { storage_path: string }) => i.storage_path);
  await supabase.from("listing_images").delete().eq("listing_id", listingId);
  if (parsed.photos.length > 0) {
    const { error: photoError } = await supabase
      .from("listing_images")
      .insert(parsed.photos.map((path, position) => ({ listing_id: listingId, storage_path: path, position })));
    if (photoError) console.error("updateListing photos", photoError.message);
  }
  const dropped = before.filter((p: string) => !parsed.photos.includes(p) && p.startsWith(`${user.id}/`));
  if (dropped.length > 0) await supabase.storage.from(PHOTO_BUCKET).remove(dropped);

  revalidatePath(`/listing/${listingId}`);
  revalidatePath("/account/selling");
  revalidatePath("/browse");
  revalidatePath("/");
  await saveProviderGender(supabase, user.id, fd);
  redirect(`/listing/${listingId}?updated=1${held ? "&held=1" : ""}`);
}

// Removes a photo the person uploaded but then took out of the form.
export async function discardPhoto(path: string) {
  const { supabase, user } = await requireMember();
  if (!path.startsWith(`${user.id}/`) || path.includes("..")) return;
  await supabase.storage.from(PHOTO_BUCKET).remove([path]);
}
