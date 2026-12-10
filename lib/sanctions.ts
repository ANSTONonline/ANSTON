// Places under comprehensive U.S. sanctions (OFAC), where almost any business,
// including letting people there buy or sell, is against U.S. law. Anston
// blocks them completely: the website (by IP address), listings and profiles.
// Keep this in step with public.is_sanctioned_country() in the database.
// Check https://ofac.treasury.gov/sanctions-programs-and-country-information
// once in a while: the list changes rarely, but it does change.
export const SANCTIONED_COUNTRIES = ["CU", "IR", "KP", "SY"] as const;

// Regions of Ukraine under comprehensive sanctions (ISO 3166-2 codes, as
// Vercel sends them in x-vercel-ip-country-region): Crimea, Sevastopol,
// Donetsk and Luhansk.
export const SANCTIONED_UA_REGIONS = ["43", "40", "14", "09"] as const;

export function isSanctionedCountry(code: string | null | undefined) {
  return Boolean(code) && (SANCTIONED_COUNTRIES as readonly string[]).includes(String(code).toUpperCase());
}

export function isSanctionedPlace(country: string | null | undefined, region: string | null | undefined) {
  if (isSanctionedCountry(country)) return true;
  if (String(country ?? "").toUpperCase() !== "UA" || !region) return false;
  const code = String(region).toUpperCase().replace(/^UA-/, "");
  return (SANCTIONED_UA_REGIONS as readonly string[]).includes(code);
}
