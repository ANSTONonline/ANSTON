import "server-only";

// Sales tax at checkout (Stripe Tax). Anston is a "marketplace provider", so
// in Texas (and other states once sales there pass their limits) it must
// collect sales tax on its sellers' sales and pay it to the state.
//
// To switch it on:
//   1. Get a Texas Sales and Use Tax Permit (free) from the Comptroller.
//   2. In Stripe → Settings → Tax: set Anston's address, turn on Stripe Tax,
//      and add a registration for Texas with your permit number.
//   3. In Vercel, add the environment variable STRIPE_TAX=on and redeploy.
// Stripe only charges tax where you've added a registration.
export function taxEnabled() {
  return process.env.STRIPE_TAX === "on";
}

// Stripe product tax codes (exact ids from Stripe's list:
// https://docs.stripe.com/tax/tax-codes). Stripe applies each state's rules,
// e.g. food that's tax-free in Texas.
export const TAX_CODES = {
  goods: "txcd_99999999", // General - Tangible Goods
  services: "txcd_20030000", // General - Services
  food: "txcd_40040000", // Food
  shipping: "txcd_92010001", // Shipping
} as const;

export function taxCodeFor(categorySlug: string | null, parentSlug: string | null) {
  if (categorySlug === "food" || parentSlug === "food") return TAX_CODES.food;
  if (categorySlug === "services" || parentSlug === "services") return TAX_CODES.services;
  return TAX_CODES.goods;
}

// Stripe amounts back to Anston's cents (the reverse of toStripeAmount).
const ZERO_DECIMAL = new Set(["JPY", "KRW", "VND", "CLP", "PYG", "UGX", "XAF", "XOF"]);
const THREE_DECIMAL = new Set(["KWD", "BHD", "JOD", "OMR", "TND"]);
export function fromStripeAmount(amount: number, currency: string) {
  const c = currency.toUpperCase();
  if (ZERO_DECIMAL.has(c)) return amount * 100;
  if (THREE_DECIMAL.has(c)) return Math.round(amount / 10);
  return amount;
}
