// Places Stripe (and US sanctions) don't allow payments with, so Anston isn't
// offered there: Cuba, Iran, North Korea, Syria, Russia and Belarus, plus the
// Crimea (and Sevastopol), Donetsk and Luhansk regions of Ukraine.
// Kept in its own small file so the proxy can use it without loading the
// country/city data. Stripe's current list:
// https://stripe.com/legal/restricted-businesses

export const BLOCKED_COUNTRIES: readonly string[] = ["CU", "IR", "KP", "SY", "RU", "BY"];

// ISO 3166-2 region codes (without the country prefix).
export const BLOCKED_REGIONS: Readonly<Record<string, readonly string[]>> = { UA: ["43", "40", "14", "09"] };

export function isBlockedPlace(country: string | null | undefined, region?: string | null): boolean {
  const c = (country ?? "").toUpperCase();
  if (BLOCKED_COUNTRIES.includes(c)) return true;
  const r = (region ?? "").toUpperCase().replace(`${c}-`, "");
  return Boolean(r && BLOCKED_REGIONS[c]?.includes(r));
}
