"use server";

import { redirect } from "next/navigation";
import { getDictionary, getLocale } from "@/i18n/server";
import { getCategories } from "@/lib/catalog";
import { toStripeAmount } from "@/lib/fees";
import { TAX_CODES, taxCodeFor, taxEnabled } from "@/lib/tax";
import { requireMember } from "@/lib/member";
import { paymentsConfigured, serverSecret, siteUrl, stripe } from "@/lib/stripe";

const isId = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

// Stripe Checkout supports these page languages; others fall back to automatic.
const STRIPE_LOCALES = new Set(["ar", "bg", "cs", "da", "de", "el", "en", "es", "et", "fi", "fil", "fr", "he", "hr", "hu", "id", "it", "ja", "ko", "lt", "lv", "ms", "mt", "nb", "nl", "pl", "pt", "ro", "ru", "sk", "sl", "sv", "th", "tr", "vi", "zh"]);

const ERRORS: Record<string, string> = {
  seller_not_ready: "seller",
  sold_out: "soldout",
  listing_unavailable: "unavailable",
  own_listing: "own",
  offer_not_accepted: "offer",
  not_for_sale: "unavailable",
  account_suspended: "suspended",
  sanctioned_country: "unavailable",
};

// "Buy now" (or "Pay now" for an accepted offer): create the order in the
// database, then send the buyer to Stripe Checkout. Payments go to Anston's
// Stripe account; the seller's share is held and sent to them once they've
// set up Get paid.
export async function startCheckout(fd: FormData) {
  const member = await requireMember();
  const listingId = String(fd.get("listing") ?? "");
  const offerId = String(fd.get("offer") ?? "");
  if (!isId(listingId) || (offerId && !isId(offerId))) return;
  const back = `/listing/${listingId}`;
  if (!paymentsConfigured()) redirect(`${back}?pay=setup`);

  // The listing's category (for the sales tax code) and whether it's homemade
  // food, which is local only: the buyer confirms on the listing page that
  // they'll pick it up or get it delivered in person.
  const locale = await getLocale();
  const { data: listingInfo } = await member.supabase
    .from("listings")
    .select("category_id, attributes")
    .eq("id", listingId)
    .maybeSingle();
  const homemade = (listingInfo?.attributes as Record<string, unknown> | null)?.homemade === true;
  if (homemade && fd.get("local_confirm") !== "on") redirect(`${back}?pay=local`);
  const categories = await getCategories(locale);
  const tc = (await getDictionary(locale)).checkout;
  const agreeText = tc.agreePay
    .replace("{terms}", `[${tc.agreeTerms}](${siteUrl()}/terms)`)
    .replace("{refunds}", `[${tc.agreeRefunds}](${siteUrl()}/refunds)`)
    .slice(0, 1200);
  const category = categories.find((c) => c.id === listingInfo?.category_id);
  const parentSlug = categories.find((c) => c.id === category?.parentId)?.slug ?? null;
  const tax = taxEnabled();
  const taxCode = taxCodeFor(category?.slug ?? null, parentSlug);

  const { data, error } = await member.supabase.rpc("start_order", {
    p_listing: listingId,
    p_offer: offerId || null,
  });
  if (error) {
    const code = Object.keys(ERRORS).find((k) => error.message.includes(k));
    if (!code) console.error("start_order", error.message);
    redirect(`${back}?pay=${code ? ERRORS[code] : "error"}`);
  }
  const order = (data as {
    order_id: string; title: string; currency: string; ship_country: string;
    subtotal_cents: number; shipping_cents: number; service_fee_cents: number; platform_fee_cents: number; ships: boolean;
  }[])[0];

  let url = "";
  try {
    const currency = order.currency.toLowerCase();
    const session = await stripe().checkout.sessions.create(
      {
        mode: "payment",
        client_reference_id: order.order_id,
        customer_email: member.user.email ?? undefined,
        locale: (STRIPE_LOCALES.has(locale) ? locale : "auto") as "auto",
        // Shown above the Pay button: paying means agreeing to the Terms and
        // Refund Policy (Stripe turns the Markdown links into links).
        custom_text: { submit: { message: agreeText } },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency,
              // All-in price: the seller's price with Anston's service fee included.
              unit_amount: toStripeAmount(order.subtotal_cents + order.service_fee_cents, currency),
              product_data: { name: order.title.slice(0, 250), ...(tax ? { tax_code: taxCode } : {}) },
              ...(tax ? { tax_behavior: "exclusive" as const } : {}),
            },
          },
        ],
        // Sales tax (Anston collects it as the marketplace and pays it to the
        // state). Stripe works it out from the buyer's address.
        ...(tax ? { automatic_tax: { enabled: true }, billing_address_collection: "required" as const } : {}),
        ...(order.ships
          ? {
              shipping_address_collection: { allowed_countries: [order.ship_country?.toUpperCase() as "US"].filter(Boolean) },
              shipping_options: [
                {
                  shipping_rate_data: {
                    type: "fixed_amount",
                    display_name: order.shipping_cents > 0 ? "Shipping" : "Free shipping",
                    fixed_amount: { amount: toStripeAmount(order.shipping_cents, currency), currency },
                    ...(tax ? { tax_behavior: "exclusive" as const, tax_code: TAX_CODES.shipping } : {}),
                  },
                },
              ],
            }
          : {}),
        payment_intent_data: {
          transfer_group: order.order_id,
          metadata: { anston_order_id: order.order_id },
        },
        metadata: { anston_order_id: order.order_id },
        expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        success_url: `${siteUrl()}/account/orders/${order.order_id}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteUrl()}${back}?pay=cancelled`,
      },
    );
    const { error: attachError } = await member.supabase.rpc("attach_checkout_session", {
      p_order: order.order_id,
      p_session: session.id,
      p_secret: serverSecret(),
    });
    if (attachError) throw new Error(attachError.message);
    url = session.url ?? "";
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e; // a redirect above
    console.error("startCheckout", e instanceof Error ? e.message : e);
  }
  redirect(url || `${back}?pay=error`);
}
