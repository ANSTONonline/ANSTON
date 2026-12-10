// Items Anston doesn't allow (Terms section 4) that are easy to spot by name.
// A listing that names one of these can't be posted. Only clear, specific
// words are here, so ordinary listings aren't blocked by mistake (for
// example "water pistol" or "wine glass" are fine).
const PROHIBITED: { item: string; words: string[] }[] = [
  {
    item: "fireworks",
    words: ["firework", "fireworks", "firecracker", "firecrackers", "bottle rocket", "bottle rockets", "roman candle", "roman candles", "black cat fireworks", "m80", "m-80", "cherry bomb", "cherry bombs", "mortar shells"],
  },
  {
    item: "vaping and e-cigarettes",
    words: ["vape", "vapes", "vape pen", "vape juice", "e-cigarette", "e-cigarettes", "e-cig", "e-cigs", "e-liquid", "juul", "disposable vape", "thc cart", "thc carts"],
  },
  { item: "tobacco", words: ["cigarettes", "cigarette carton", "chewing tobacco", "nicotine pouches", "zyn"] },
  {
    item: "firearms and ammunition",
    words: ["ammunition", "live rounds", "handgun", "handguns", "shotgun", "shotguns", "ar-15", "ar15", "glock", "gun barrel", "suppressor", "silencer", "ghost gun", "bump stock"],
  },
  { item: "explosives", words: ["explosive", "explosives", "dynamite", "tannerite", "detonator"] },
  { item: "prescription medicines", words: ["prescription pills", "adderall", "xanax", "oxycodone", "percocet", "vicodin", "ozempic"] },
];

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const matchers = PROHIBITED.map((p) => ({
  item: p.item,
  res: p.words.map((w) => new RegExp(`(^|[^\\p{L}\\p{N}])${escape(w)}(?=$|[^\\p{L}\\p{N}])`, "iu")),
}));

// Returns what's not allowed (e.g. "fireworks"), or null if the listing is fine.
export function findProhibited(title: string, description: string): string | null {
  const text = `${title}\n${description}`;
  return matchers.find((m) => m.res.some((re) => re.test(text)))?.item ?? null;
}
