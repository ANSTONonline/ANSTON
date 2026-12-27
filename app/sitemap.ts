import type { MetadataRoute } from "next";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "@/lib/supabase/server";
import { categorySlugs } from "@/lib/listings";
import { uiCategory } from "@/lib/catalog";

// The list of public pages Google should know about, served at /sitemap.xml.
// Rebuilt at most once an hour so new listings show up without a redeploy.
export const revalidate = 3600;

const SITE = "https://www.myanston.com";

// Pages anyone can open without signing in.
const PAGES: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/browse", priority: 0.9, changeFrequency: "daily" },
  { path: "/browse?mode=buy", priority: 0.8, changeFrequency: "daily" },
  { path: "/browse?mode=bid", priority: 0.8, changeFrequency: "daily" },
  { path: "/browse?mode=rent", priority: 0.8, changeFrequency: "daily" },
  { path: "/browse?mode=services", priority: 0.8, changeFrequency: "daily" },
  { path: "/businesses", priority: 0.8, changeFrequency: "daily" },
  { path: "/how-it-works", priority: 0.6, changeFrequency: "monthly" },
  { path: "/pricing", priority: 0.6, changeFrequency: "monthly" },
  { path: "/about", priority: 0.5, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/copyright", priority: 0.3, changeFrequency: "yearly" },
  { path: "/report-ip", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/cookies", priority: 0.3, changeFrequency: "yearly" },
  { path: "/refunds", priority: 0.3, changeFrequency: "yearly" },
];

// Active listings, newest first. Google allows 50,000 links per sitemap.
async function activeListings(): Promise<MetadataRoute.Sitemap> {
  if (!supabaseConfigured()) return [];
  // No cookies here: the sitemap only shows what a signed-out visitor can see.
  const supabase = createPlainClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase
    .from("listings")
    .select("id, updated_at")
    .eq("status", "active")
    .order("updated_at", { ascending: false })
    .limit(45000);
  if (error) {
    console.error("sitemap listings", error.message);
    return [];
  }
  return (data ?? []).map((row) => ({
    url: `${SITE}/listing/${row.id}`,
    lastModified: row.updated_at ? new Date(row.updated_at) : undefined,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
}

// Top-level category slugs that have at least one active listing (a listing
// in "Tutoring" counts for "Services").
async function categoriesWithListings(): Promise<Set<string>> {
  if (!supabaseConfigured()) return new Set();
  const supabase = createPlainClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const [{ data: cats, error: catError }, { data: rows, error: listError }] = await Promise.all([
    supabase.from("categories").select("id, slug, parent_id"),
    supabase.from("listings").select("category_id").eq("status", "active").limit(45000),
  ]);
  if (catError || listError) {
    console.error("sitemap categories", catError?.message ?? listError?.message);
    return new Set(categorySlugs);
  }
  const byId = new Map((cats ?? []).map((c) => [c.id as string, c as { id: string; slug: string; parent_id: string | null }]));
  const filled = new Set<string>();
  for (const row of rows ?? []) {
    const cat = byId.get(row.category_id as string);
    if (!cat) continue;
    const parent = cat.parent_id ? byId.get(cat.parent_id) : undefined;
    filled.add(uiCategory(cat.slug, parent?.slug ?? null));
  }
  return filled;
}

// Verified business pages.
async function verifiedBusinesses(): Promise<MetadataRoute.Sitemap> {
  if (!supabaseConfigured()) return [];
  const supabase = createPlainClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.from("businesses").select("slug, updated_at").eq("status", "verified").limit(4000);
  if (error) {
    console.error("sitemap businesses", error.message);
    return [];
  }
  return (data ?? []).map((row) => ({
    url: `${SITE}/business/${row.slug}`,
    lastModified: row.updated_at ? new Date(row.updated_at) : undefined,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = PAGES.map((p) => ({
    url: `${SITE}${p.path === "/" ? "" : p.path}`,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
  const [listings, businesses, filled] = await Promise.all([activeListings(), verifiedBusinesses(), categoriesWithListings()]);
  // Only categories that have listings: an empty category page looks like a
  // missing page to Google ("soft 404").
  const categories = categorySlugs
    .filter((slug) => filled.has(slug))
    .map((slug) => ({
      url: `${SITE}/browse?category=${slug}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    }));
  return [...pages, ...categories, ...businesses, ...listings];
}
