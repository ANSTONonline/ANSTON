// Counterfeit checks for new and edited listings.
//
// 1. Words that openly describe a fake ("replica", "1:1", "AAA quality"...)
//    block the listing.
// 2. Names of brands that are often faked flag the listing for review, and the
//    seller must confirm it's authentic.
// 3. A luxury brand at a price far below what the real thing costs is held
//    (suspended) until an admin checks it.
//
// These lists are a starting point: add brands or words as you see new fakes.

// Words that say "this is a fake". Matched as whole words, case-insensitive.
const FAKE_TERMS = [
  "replica",
  "replicas",
  "knockoff",
  "knock-off",
  "knock off",
  "counterfeit",
  "bootleg",
  "1:1",
  "1 to 1 copy",
  "aaa quality",
  "aaa+",
  "aaa grade",
  "mirror quality",
  "mirror copy",
  "master copy",
  "first copy",
  "1st copy",
  "super copy",
  "high copy",
  "unauthorized copy",
  "not authentic",
  "not genuine",
  "unbranded version of",
];

// Words that are fine on their own ("fake fur", "inspired by the 70s") but
// mean a copy when the listing also names a brand ("Gucci inspired", "LV dupe").
const SOFT_TERMS = ["fake", "dupe", "dupes", "inspired", "inspired by", "style", "look-alike", "lookalike", "imitation", "similar to"];

// Brands that are often counterfeited. `luxury` brands also get the low-price
// check: almost nothing real from them sells for less than LUXURY_MIN_USD.
type Brand = { name: string; patterns: string[]; luxury?: boolean };

const BRANDS: Brand[] = [
  { name: "Louis Vuitton", patterns: ["louis vuitton", "louisvuitton", "lv bag", "lv purse", "lv wallet", "lv belt", "lv monogram"], luxury: true },
  { name: "Gucci", patterns: ["gucci"], luxury: true },
  { name: "Chanel", patterns: ["chanel"], luxury: true },
  { name: "Hermès", patterns: ["hermes", "hermès", "birkin"], luxury: true },
  { name: "Prada", patterns: ["prada"], luxury: true },
  { name: "Dior", patterns: ["dior"], luxury: true },
  { name: "Fendi", patterns: ["fendi"], luxury: true },
  { name: "Balenciaga", patterns: ["balenciaga"], luxury: true },
  { name: "Saint Laurent", patterns: ["saint laurent", "ysl"], luxury: true },
  { name: "Goyard", patterns: ["goyard"], luxury: true },
  { name: "Bottega Veneta", patterns: ["bottega veneta"], luxury: true },
  { name: "Burberry", patterns: ["burberry"], luxury: true },
  { name: "Versace", patterns: ["versace"], luxury: true },
  { name: "Givenchy", patterns: ["givenchy"], luxury: true },
  { name: "Valentino", patterns: ["valentino"], luxury: true },
  { name: "Moncler", patterns: ["moncler"], luxury: true },
  { name: "Canada Goose", patterns: ["canada goose"], luxury: true },
  { name: "Rolex", patterns: ["rolex"], luxury: true },
  { name: "Omega", patterns: ["omega seamaster", "omega speedmaster", "omega watch"], luxury: true },
  { name: "Cartier", patterns: ["cartier"], luxury: true },
  { name: "Patek Philippe", patterns: ["patek philippe", "patek"], luxury: true },
  { name: "Audemars Piguet", patterns: ["audemars piguet", "audemars"], luxury: true },
  { name: "Richard Mille", patterns: ["richard mille"], luxury: true },
  { name: "Tag Heuer", patterns: ["tag heuer"], luxury: true },
  { name: "Breitling", patterns: ["breitling"], luxury: true },
  { name: "Bvlgari", patterns: ["bvlgari", "bulgari"], luxury: true },
  { name: "Van Cleef & Arpels", patterns: ["van cleef"], luxury: true },
  { name: "Tiffany & Co.", patterns: ["tiffany & co", "tiffany and co", "tiffany co"] },
  { name: "Pandora", patterns: ["pandora charm", "pandora bracelet", "pandora ring", "pandora necklace"] },
  { name: "Michael Kors", patterns: ["michael kors"] },
  { name: "Coach", patterns: ["coach bag", "coach purse", "coach wallet", "coach handbag"] },
  { name: "Kate Spade", patterns: ["kate spade"] },
  { name: "Ray-Ban", patterns: ["ray-ban", "rayban", "ray ban"] },
  { name: "Oakley", patterns: ["oakley"] },
  { name: "Nike", patterns: ["nike", "air jordan", "jordan 1", "jordan 4", "jordan 11", "air force 1", "dunk low", "dunk high"] },
  { name: "Adidas Yeezy", patterns: ["yeezy"] },
  { name: "Supreme", patterns: ["supreme box logo", "supreme hoodie", "supreme shirt", "supreme tee"] },
  { name: "Off-White", patterns: ["off-white", "off white c/o"] },
  { name: "UGG", patterns: ["ugg boots", "ugg slippers", "uggs"] },
  { name: "Lululemon", patterns: ["lululemon"] },
  { name: "Stanley", patterns: ["stanley cup", "stanley quencher", "stanley tumbler"] },
  { name: "Apple", patterns: ["airpods", "apple watch", "iphone", "ipad", "macbook"] },
  { name: "Beats", patterns: ["beats by dre", "beats headphones", "beats studio", "beats solo"] },
  { name: "Samsung Galaxy", patterns: ["galaxy buds"] },
  { name: "Dyson", patterns: ["dyson airwrap", "dyson supersonic"] },
  { name: "Pokémon cards", patterns: ["pokemon card", "pokémon card", "charizard"] },
];

export const LUXURY_MIN_USD = 100;

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Whole-word match that also works for terms with symbols like "1:1" or "aaa+".
function makeMatcher(term: string) {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escape(term)}(?=$|[^\\p{L}\\p{N}])`, "iu");
}

const fakeMatchers = FAKE_TERMS.map((t) => ({ term: t, re: makeMatcher(t) }));
const softMatchers = SOFT_TERMS.map((t) => ({ term: t, re: makeMatcher(t) }));
const brandMatchers = BRANDS.map((b) => ({ ...b, res: b.patterns.map(makeMatcher) }));

export type BrandCheck = {
  fakeTerm: string | null; // a word that says it's fake: block the listing
  brands: string[]; // brands named: seller must confirm it's authentic
  luxury: boolean; // at least one luxury brand
};

export function checkBrands(title: string, description: string): BrandCheck {
  const textToCheck = `${title}\n${description}`;
  // "Authentic, not a replica" is fine to write: skip fake words right after
  // "not", "no" or "never".
  const said = ({ re }: { re: RegExp }) => {
    const m = re.exec(textToCheck);
    if (!m) return false;
    const before = textToCheck.slice(Math.max(0, m.index - 12), m.index + m[1].length).toLowerCase();
    return !/\b(not|no|never|zero|isn't)\s*(a\s+|an\s+)?$/.test(before);
  };
  const found = brandMatchers.filter((b) => b.res.some((re) => re.test(textToCheck)));
  const fake = fakeMatchers.find(said) ?? (found.length > 0 ? softMatchers.find(said) : undefined);
  return {
    fakeTerm: fake?.term ?? null,
    brands: found.map((b) => b.name),
    luxury: found.some((b) => b.luxury),
  };
}

// Is this price suspiciously low for a luxury brand? Prices are in cents.
// Only checked for USD for now.
export function luxuryPriceTooLow(check: BrandCheck, currency: string, lowestPriceCents: number | null) {
  return check.luxury && currency === "USD" && lowestPriceCents !== null && lowestPriceCents < LUXURY_MIN_USD * 100;
}
