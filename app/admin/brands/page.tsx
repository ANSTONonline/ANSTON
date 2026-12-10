import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { requireMember } from "@/lib/member";
import { ConfirmButton, LocalTime } from "../../listing/[id]/listing-actions";
import { reviewBrand } from "../actions";
import AdminNav from "../admin-nav";

// Listings that name brands that are often faked, waiting for a look.
// Held ones (luxury brand, price too low) are hidden until you decide.
export const metadata: Metadata = { title: "Brand checks | Anston", robots: { index: false } };

type Row = {
  id: string;
  title: string;
  description: string;
  status: string;
  currency: string;
  brand_flags: string[];
  authenticity_confirmed: boolean;
  created_at: string;
  seller_id: string;
  seller: { username: string | null } | null;
  listing_modes: { mode: string; price_cents: number | null; start_price_cents: number | null }[];
};

const btn = "border rounded-lg px-3 py-1.5 text-sm bg-white";

function price(r: Row) {
  const cents = r.listing_modes.flatMap((m) => [m.price_cents, m.start_price_cents]).filter((c): c is number => c !== null);
  if (cents.length === 0) return null;
  return `${(Math.min(...cents) / 100).toFixed(2)} ${r.currency}`;
}

export default async function BrandChecksPage() {
  const member = await requireMember();
  const { data: me } = await member.supabase.from("profiles").select("is_admin").eq("id", member.user.id).maybeSingle();
  if (!me?.is_admin) notFound();
  const locale = await getLocale();

  const { data, error } = await member.supabase
    .from("listings")
    .select(
      `id, title, description, status, currency, brand_flags, authenticity_confirmed, created_at, seller_id,
       seller:profiles!listings_seller_id_fkey ( username ),
       listing_modes ( mode, price_cents, start_price_cents )`,
    )
    .neq("brand_flags", "{}")
    .is("brand_reviewed_at", null)
    .in("status", ["active", "suspended", "paused"])
    .order("status", { ascending: false }) // suspended (held) first
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) console.error("admin brand checks", error.message);
  const rows = (data ?? []) as unknown as Row[];
  const heldCount = rows.filter((r) => r.status === "suspended").length;

  return (
    <main className="flex-1 px-4 sm:px-8 py-10 max-w-4xl mx-auto w-full" dir="ltr">
      <AdminNav current="brands" />
      <h1 className="text-3xl font-bold mb-2">Brand checks</h1>
      <p className="text-gray-600 mb-6">
        Listings that name brands that are often counterfeited. <strong>Held</strong> listings are luxury brands priced under $100 and
        stay hidden until you approve them. Look for: stock photos, a price far below retail, many of the same item, misspelled
        logos, or no box/receipt. If you&apos;re unsure, hold it and email the seller for proof (receipt, serial number, photos of
        tags). {heldCount > 0 && <strong>{heldCount} held now.</strong>}
      </p>

      {rows.length === 0 ? (
        <p className="border rounded-xl p-6 text-gray-600">Nothing to check. All clear!</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="border rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/listing/${r.id}`} className="font-semibold text-[#7A1E2B] hover:underline break-words">{r.title}</Link>
                  <p className="text-sm text-gray-600">
                    <Link href={`/admin/members/${r.seller_id}`} className="underline">@{r.seller?.username ?? "unknown"}</Link>
                    {price(r) && <> · {price(r)}</>} · listed <LocalTime iso={r.created_at} locale={locale} />
                    {r.authenticity_confirmed && <> · seller confirmed authentic</>}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {r.status === "suspended" && (
                    <span className="text-xs bg-amber-100 text-amber-900 border border-amber-300 rounded-full px-3 py-1">Held</span>
                  )}
                  {r.brand_flags.map((b) => (
                    <span key={b} className="text-xs bg-gray-100 border rounded-full px-3 py-1">{b}</span>
                  ))}
                </div>
              </div>
              {r.description && <p className="text-sm text-gray-700 line-clamp-3 whitespace-pre-wrap">{r.description}</p>}
              <form action={reviewBrand} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={r.id} />
                <button type="submit" name="decision" value="approve" className={btn}>
                  {r.status === "suspended" ? "Looks genuine: make it live" : "Looks genuine"}
                </button>
                {r.status !== "suspended" && (
                  <button type="submit" name="decision" value="hold" className={btn}>Hold (ask for proof)</button>
                )}
                <ConfirmButton
                  name="decision"
                  value="remove"
                  message="Remove this listing as counterfeit and give the seller a strike?"
                  className="border border-red-300 text-red-700 rounded-lg px-3 py-1.5 text-sm bg-white"
                >
                  Counterfeit: remove + strike
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
