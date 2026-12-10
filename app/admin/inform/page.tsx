import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { requireMember } from "@/lib/member";
import { LocalTime } from "../../listing/[id]/listing-actions";
import { setInformVerified } from "../actions";
import AdminNav from "../admin-nav";

// INFORM Consumers Act tracker: sellers close to or over the high-volume
// thresholds in the last 12 months.
export const metadata: Metadata = { title: "High-volume sellers | Anston", robots: { index: false } };

type Row = {
  seller_id: string;
  username: string | null;
  sales: number;
  gross_usd_cents: number;
  payouts_enabled: boolean;
  inform_verified_at: string | null;
  inform_note: string | null;
};

const HIGH_VOLUME_SALES = 200;
const HIGH_VOLUME_CENTS = 5_000_00;
const DISCLOSE_CENTS = 20_000_00;
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export default async function InformPage() {
  const member = await requireMember();
  const { data: me } = await member.supabase.from("profiles").select("is_admin").eq("id", member.user.id).maybeSingle();
  if (!me?.is_admin) notFound();
  const locale = await getLocale();

  // Show sellers from 100 sales so you see who's getting close.
  const { data, error } = await member.supabase.rpc("inform_sellers", { p_min_sales: 100 });
  if (error) console.error("admin inform", error.message);
  const rows = (data ?? []) as Row[];
  // Compared once per page load (a server component renders once per request).
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <main className="flex-1 px-4 sm:px-8 py-10 max-w-5xl mx-auto w-full" dir="ltr">
      <AdminNav current="inform" />
      <h1 className="text-3xl font-bold mb-2">High-volume sellers (INFORM Consumers Act)</h1>
      <div className="text-gray-600 mb-6 space-y-2 text-sm">
        <p>
          US law treats a seller with <strong>200+ sales and $5,000+</strong> in 12 months as &quot;high-volume&quot;. Within 10 days
          you must collect and verify their <strong>bank account, tax ID (SSN/EIN), name, email and phone</strong> (and a business
          ID for businesses), then have them confirm it every year. If they don&apos;t, suspend their selling.
        </p>
        <p>
          Sellers with <strong>$20,000+</strong> must also show buyers their name, physical address and contact info (on the listing or
          order confirmation). Stripe&apos;s payout setup collects and verifies most of this: check their Stripe account, email them
          for anything missing, then mark them verified here.
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="border rounded-xl p-6 text-gray-600">No sellers with 100+ sales in the last 12 months yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border">
            <thead className="bg-gray-50 text-left">
              <tr>
                <th className="p-2">Seller</th>
                <th className="p-2">Sales (12 mo)</th>
                <th className="p-2">Gross (USD)</th>
                <th className="p-2">Status</th>
                <th className="p-2">Verified</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const high = r.sales >= HIGH_VOLUME_SALES && r.gross_usd_cents >= HIGH_VOLUME_CENTS;
                const disclose = high && r.gross_usd_cents >= DISCLOSE_CENTS;
                const stale = r.inform_verified_at && now - new Date(r.inform_verified_at).getTime() > YEAR_MS;
                return (
                  <tr key={r.seller_id} className="border-t align-top">
                    <td className="p-2">
                      <Link href={`/admin/members/${r.seller_id}`} className="text-[#7A1E2B] underline">@{r.username ?? "unknown"}</Link>
                      <p className="text-xs text-gray-500">Payouts {r.payouts_enabled ? "set up" : "not set up"}</p>
                    </td>
                    <td className="p-2">{r.sales}</td>
                    <td className="p-2">${(r.gross_usd_cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                    <td className="p-2">
                      {!high ? (
                        <span className="text-gray-500">Getting close</span>
                      ) : (
                        <span className="text-red-700 font-medium">
                          High-volume{disclose && <span className="block">Show contact info to buyers</span>}
                        </span>
                      )}
                    </td>
                    <td className="p-2 min-w-56">
                      {r.inform_verified_at ? (
                        <p className={stale ? "text-red-700" : "text-green-700"}>
                          {stale ? "Expired: re-verify" : "Verified"} <LocalTime iso={r.inform_verified_at} locale={locale} />
                        </p>
                      ) : (
                        <p className={high ? "text-red-700" : "text-gray-500"}>Not verified</p>
                      )}
                      {r.inform_note && <p className="text-xs text-gray-600">{r.inform_note}</p>}
                      <form action={setInformVerified} className="mt-1 space-y-1">
                        <input type="hidden" name="id" value={r.seller_id} />
                        <input name="note" maxLength={1000} defaultValue={r.inform_note ?? ""} placeholder="Note" className="w-full border rounded px-2 py-1 text-xs" />
                        <div className="flex gap-1">
                          <button type="submit" name="verified" value="true" className="border rounded px-2 py-1 text-xs bg-white">
                            Mark verified
                          </button>
                          {r.inform_verified_at && (
                            <button type="submit" name="verified" value="false" className="border rounded px-2 py-1 text-xs bg-white">
                              Clear
                            </button>
                          )}
                        </div>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
