import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { requireMember } from "@/lib/member";
import { ConfirmButton, LocalTime } from "../../listing/[id]/listing-actions";
import { resolveIpClaim } from "../actions";
import AdminNav from "../admin-nav";

// Copyright and trademark takedown notices from /report-ip. Admin-only, in English.
export const metadata: Metadata = { title: "IP claims | Anston", robots: { index: false } };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

type Claim = {
  id: string;
  claim_type: "copyright" | "trademark" | "counterfeit";
  status: "open" | "actioned" | "dismissed" | "restored";
  owner_name: string;
  company: string | null;
  email: string;
  phone: string | null;
  address: string;
  rights: string;
  listing_urls: string;
  listing_ids: string[];
  details: string | null;
  signature: string;
  admin_note: string | null;
  created_at: string;
  resolved_at: string | null;
};

type ListingRow = { id: string; title: string; status: string; seller: { username: string | null } | null };

const btn = "border rounded-lg px-3 py-1.5 text-sm bg-white";
const box = "text-sm bg-gray-50 border rounded-lg p-3 whitespace-pre-wrap break-words";

export default async function IpClaimsPage({ searchParams }: { searchParams: SearchParams }) {
  const member = await requireMember();
  const { data: me } = await member.supabase.from("profiles").select("is_admin").eq("id", member.user.id).maybeSingle();
  if (!me?.is_admin) notFound();
  const locale = await getLocale();
  const view = (await searchParams).view === "closed" ? "closed" : "open";

  const { data, error } = await member.supabase
    .from("ip_claims")
    .select("*")
    .in("status", view === "open" ? ["open"] : ["actioned", "dismissed", "restored"])
    .order("created_at", { ascending: view === "open" })
    .limit(200);
  if (error) console.error("admin ip claims", error.message);
  const claims = (data ?? []) as Claim[];

  const ids = [...new Set(claims.flatMap((c) => c.listing_ids ?? []))];
  const { data: listingData } = ids.length
    ? await member.supabase
        .from("listings")
        .select("id, title, status, seller:profiles!listings_seller_id_fkey ( username )")
        .in("id", ids)
    : { data: [] };
  const listings = new Map(((listingData ?? []) as unknown as ListingRow[]).map((l) => [l.id, l]));

  const tab = (active: boolean) => `px-4 py-2 rounded-lg text-sm ${active ? "bg-[#7A1E2B] text-white" : "border"}`;

  return (
    <main className="flex-1 px-4 sm:px-8 py-10 max-w-4xl mx-auto w-full" dir="ltr">
      <AdminNav current="ip" />
      <h1 className="text-3xl font-bold mb-2">Copyright &amp; trademark claims</h1>
      <p className="text-gray-600 mb-6">
        Takedown notices from rights owners. Act quickly (within a day or two): removing infringing listings promptly is what keeps
        Anston protected. Check that the claim is complete and makes sense, then remove the listings (each seller gets a strike)
        or dismiss it. If a seller sends a valid counter-notice, forward it to the claimant, wait 10 business days, and if
        they haven&apos;t sued, restore it from the Closed tab.
      </p>
      <div className="flex gap-2 mb-6">
        <Link href="/admin/ip" className={tab(view === "open")}>Open</Link>
        <Link href="/admin/ip?view=closed" className={tab(view === "closed")}>Closed</Link>
      </div>

      {claims.length === 0 ? (
        <p className="border rounded-xl p-6 text-gray-600">{view === "open" ? "No open claims." : "No closed claims yet."}</p>
      ) : (
        <ul className="space-y-4">
          {claims.map((c) => (
            <li key={c.id} className="border rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {c.owner_name}
                    {c.company && <span className="text-gray-600 font-normal"> for {c.company}</span>}
                  </p>
                  <p className="text-sm text-gray-600">
                    <a href={`mailto:${c.email}`} className="underline">{c.email}</a>
                    {c.phone && <> · {c.phone}</>}
                  </p>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">{c.address}</p>
                </div>
                <span className="text-xs bg-red-50 text-red-800 border border-red-200 rounded-full px-3 py-1 capitalize">
                  {c.claim_type}
                </span>
              </div>

              <div>
                <p className="text-xs font-medium text-gray-500 mb-1">Their copyright or trademark</p>
                <p className={box}>{c.rights}</p>
              </div>

              <div>
                <p className="text-xs font-medium text-gray-500 mb-1">Listings ({c.listing_ids.length} found on Anston)</p>
                {c.listing_ids.length === 0 ? (
                  <p className="text-sm text-amber-800">No Anston listings found in their links. Check them below or dismiss.</p>
                ) : (
                  <ul className="text-sm space-y-1">
                    {c.listing_ids.map((id) => {
                      const l = listings.get(id);
                      return (
                        <li key={id}>
                          <Link href={`/listing/${id}`} className="text-[#7A1E2B] hover:underline">{l?.title ?? id}</Link>
                          {l && <span className="text-gray-500"> · @{l.seller?.username ?? "unknown"} · {l.status}</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <details className="mt-1 text-xs text-gray-500">
                  <summary className="cursor-pointer">Links as they sent them</summary>
                  <p className={box}>{c.listing_urls}</p>
                </details>
              </div>

              {c.details && <p className={box}>{c.details}</p>}
              <p className="text-xs text-gray-500">
                Signed &quot;{c.signature}&quot; on <LocalTime iso={c.created_at} locale={locale} /> (good-faith and accuracy statements checked)
                {c.resolved_at && (
                  <> · {c.status} on <LocalTime iso={c.resolved_at} locale={locale} /></>
                )}
              </p>
              {c.admin_note && <p className="text-sm text-gray-700">Note: {c.admin_note}</p>}

              {view === "open" ? (
                <form action={resolveIpClaim} className="space-y-2">
                  <input type="hidden" name="id" value={c.id} />
                  <input name="note" maxLength={2000} placeholder="Note for your records (optional)" className="w-full border rounded-lg px-3 py-1.5 text-sm" />
                  <div className="flex flex-wrap gap-2">
                    {c.listing_ids.length > 0 && (
                      <ConfirmButton
                        name="outcome"
                        value="remove"
                        message="Remove these listings and give each seller a strike?"
                        className="bg-red-700 text-white rounded-lg px-3 py-1.5 text-sm"
                      >
                        Remove listings + strike
                      </ConfirmButton>
                    )}
                    <button type="submit" name="outcome" value="dismiss" className={btn}>Dismiss</button>
                  </div>
                </form>
              ) : (
                c.status === "actioned" && c.listing_ids.length > 0 && (
                  <form action={resolveIpClaim}>
                    <input type="hidden" name="id" value={c.id} />
                    <ConfirmButton
                      name="outcome"
                      value="restore"
                      message="Restore these listings and remove the strikes? Only do this after a valid counter-notice and 10 business days with no lawsuit."
                      className={btn}
                    >
                      Restore (counter-notice)
                    </ConfirmButton>
                  </form>
                )
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
