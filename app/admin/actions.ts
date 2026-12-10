"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/member";

const isId = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

// Every admin action starts here. The database checks admin rights too, so
// this is a friendly first gate, not the only one.
async function requireAdmin() {
  const member = await requireMember();
  const { data } = await member.supabase.from("profiles").select("is_admin").eq("id", member.user.id).maybeSingle();
  if (!data?.is_admin) notFound();
  return member;
}

function refresh(listingId?: string | null) {
  revalidatePath("/admin");
  revalidatePath("/browse");
  revalidatePath("/");
  if (listingId) revalidatePath(`/listing/${listingId}`);
}

// Close a report: dismiss it, remove the listing, or remove the listing and
// suspend the seller. Removing closes every open report on that listing.
export async function resolveReport(fd: FormData) {
  const admin = await requireAdmin();
  const supabase = admin.supabase;
  const id = text(fd, "id");
  const outcome = text(fd, "outcome");
  if (!isId(id) || !["dismiss", "hold", "remove", "strike", "suspend"].includes(outcome)) return;

  const { data: report } = await supabase
    .from("reports")
    .select("id, listing_id, reason, listing:listings ( seller_id )")
    .eq("id", id)
    .maybeSingle();
  if (!report) return;
  const done = { resolved_by: admin.user.id, resolved_at: new Date().toISOString() };

  if (outcome === "dismiss") {
    await supabase.from("reports").update({ status: "dismissed", ...done }).eq("id", id);
    refresh(report.listing_id);
    return;
  }

  const listing = report.listing as unknown as { seller_id: string } | null;
  if (report.listing_id) {
    // "hold" suspends the listing while you look into it; the others remove it.
    const status = outcome === "hold" ? "suspended" : "removed";
    const { error } = await supabase.from("listings").update({ status }).eq("id", report.listing_id);
    if (error) console.error("resolveReport remove", error.message);
    await supabase
      .from("reports")
      .update({ status: "actioned", ...done })
      .eq("listing_id", report.listing_id)
      .in("status", ["open", "reviewing"]);
  } else {
    await supabase.from("reports").update({ status: "actioned", ...done }).eq("id", id);
  }

  // Counterfeit or IP: removing the listing also gives the seller a strike.
  if (outcome === "strike" && listing?.seller_id && report.listing_id) {
    const { error } = await supabase.rpc("add_ip_strike", {
      p_seller: listing.seller_id,
      p_listing: report.listing_id,
      p_source: "report",
      p_reason: report.reason === "counterfeit" ? "counterfeit item" : "uses someone else's copyright or trademark",
    });
    if (error) console.error("resolveReport strike", error.message);
  }

  if (outcome === "suspend" && listing?.seller_id) {
    const { error } = await supabase.from("profiles").update({ is_suspended: true }).eq("id", listing.seller_id);
    if (error) console.error("resolveReport suspend", error.message);
    await supabase
      .from("listings")
      .update({ status: "removed" })
      .eq("seller_id", listing.seller_id)
      .in("status", ["active", "paused", "draft"]);
  }
  refresh(report.listing_id);
}

// Suspend a listing (hidden while you review it) or bring it back.
export async function setListingSuspended(fd: FormData) {
  const admin = await requireAdmin();
  const id = text(fd, "id");
  const suspended = text(fd, "suspended") === "true";
  if (!isId(id)) return;
  const { error } = await admin.supabase
    .from("listings")
    .update({ status: suspended ? "suspended" : "active" })
    .eq("id", id);
  if (error) console.error("setListingSuspended", error.message);
  refresh(id);
  const back = text(fd, "back");
  if (back.startsWith("/admin/members/")) revalidatePath(back);
}

// Undo tools, for mistakes.
export async function restoreListing(fd: FormData) {
  const admin = await requireAdmin();
  const id = text(fd, "id");
  if (!isId(id)) return;
  const { error } = await admin.supabase.from("listings").update({ status: "active" }).eq("id", id);
  if (error) console.error("restoreListing", error.message);
  refresh(id);
}

export async function setSuspended(fd: FormData) {
  const admin = await requireAdmin();
  const id = text(fd, "id");
  const suspended = text(fd, "suspended") === "true";
  if (!isId(id) || id === admin.user.id) return;
  const { error } = await admin.supabase.from("profiles").update({ is_suspended: suspended }).eq("id", id);
  if (error) console.error("setSuspended", error.message);
  refresh();
  revalidatePath(`/admin/members/${id}`);
}

// Approve, reject or suspend a business page (with a note for the owner).
export async function reviewBusiness(fd: FormData) {
  const member = await requireAdmin();
  const id = text(fd, "id");
  const decision = text(fd, "decision");
  if (!isId(id) || !["verified", "rejected", "suspended"].includes(decision)) return;
  const { error } = await member.supabase.rpc("review_business", { p_business: id, p_decision: decision, p_note: text(fd, "note").slice(0, 1000) });
  if (error) console.error("review business", error.message);
  revalidatePath("/admin/businesses");
  revalidatePath("/businesses");
}

// ---------------------------------------------------------------------------
// Copyright and trademark claims (/admin/ip)
// ---------------------------------------------------------------------------

// remove: take down every listing in the claim and give each seller a strike.
// dismiss: not valid (not their brand, not a real copy, missing info).
// restore: the seller sent a valid counter-notice (or proof it's genuine):
//   bring the listings back and take the strikes away.
export async function resolveIpClaim(fd: FormData) {
  const admin = await requireAdmin();
  const supabase = admin.supabase;
  const id = text(fd, "id");
  const outcome = text(fd, "outcome");
  if (!isId(id) || !["remove", "dismiss", "restore"].includes(outcome)) return;

  const { data: claim } = await supabase.from("ip_claims").select("id, claim_type, listing_ids").eq("id", id).maybeSingle();
  if (!claim) return;
  const listingIds = (claim.listing_ids ?? []) as string[];
  const done = { resolved_by: admin.user.id, resolved_at: new Date().toISOString(), admin_note: text(fd, "note").slice(0, 2000) || null };

  if (outcome === "remove" && listingIds.length > 0) {
    const { data: listings } = await supabase.from("listings").select("id, seller_id").in("id", listingIds);
    await supabase.from("listings").update({ status: "removed" }).in("id", listingIds);
    const reason =
      claim.claim_type === "counterfeit"
        ? "a brand owner reported it as counterfeit"
        : claim.claim_type === "trademark"
          ? "a trademark owner reported it"
          : "a copyright owner reported it";
    for (const l of listings ?? []) {
      const { error } = await supabase.rpc("add_ip_strike", { p_seller: l.seller_id, p_listing: l.id, p_source: "ip_claim", p_reason: reason });
      if (error) console.error("resolveIpClaim strike", error.message);
    }
  }

  if (outcome === "restore" && listingIds.length > 0) {
    await supabase.from("listings").update({ status: "active" }).in("id", listingIds).eq("status", "removed");
    await supabase.from("ip_strikes").delete().in("listing_id", listingIds).eq("source", "ip_claim");
  }

  const status = outcome === "remove" ? "actioned" : outcome === "restore" ? "restored" : "dismissed";
  const { error } = await supabase.from("ip_claims").update({ status, ...done }).eq("id", id);
  if (error) console.error("resolveIpClaim", error.message);
  revalidatePath("/admin/ip");
  for (const l of listingIds) revalidatePath(`/listing/${l}`);
  refresh();
}

// ---------------------------------------------------------------------------
// Brand checks (/admin/brands)
// ---------------------------------------------------------------------------

// approve: looks genuine (makes a held listing live).
// hold: hide it and ask the seller for proof (email them).
// remove: counterfeit: remove it and give the seller a strike.
export async function reviewBrand(fd: FormData) {
  const admin = await requireAdmin();
  const supabase = admin.supabase;
  const id = text(fd, "id");
  const decision = text(fd, "decision");
  if (!isId(id) || !["approve", "hold", "remove"].includes(decision)) return;

  const { data: listing } = await supabase.from("listings").select("id, seller_id, status").eq("id", id).maybeSingle();
  if (!listing) return;
  const reviewed = new Date().toISOString();

  if (decision === "approve") {
    const update: Record<string, unknown> = { brand_reviewed_at: reviewed };
    if (listing.status === "suspended") update.status = "active";
    await supabase.from("listings").update(update).eq("id", id);
  } else if (decision === "hold") {
    await supabase.from("listings").update({ status: "suspended" }).eq("id", id);
  } else {
    await supabase.from("listings").update({ status: "removed", brand_reviewed_at: reviewed }).eq("id", id);
    const { error } = await supabase.rpc("add_ip_strike", {
      p_seller: listing.seller_id,
      p_listing: id,
      p_source: "brand_check",
      p_reason: "counterfeit item",
    });
    if (error) console.error("reviewBrand strike", error.message);
  }
  revalidatePath("/admin/brands");
  refresh(id);
}

// Take back a strike given by mistake.
export async function removeStrike(fd: FormData) {
  const admin = await requireAdmin();
  const id = text(fd, "id");
  const back = text(fd, "back");
  if (!isId(id)) return;
  const { error } = await admin.supabase.from("ip_strikes").delete().eq("id", id);
  if (error) console.error("removeStrike", error.message);
  if (back.startsWith("/admin/members/")) revalidatePath(back);
}

// ---------------------------------------------------------------------------
// INFORM Consumers Act (/admin/inform)
// ---------------------------------------------------------------------------
export async function setInformVerified(fd: FormData) {
  const admin = await requireAdmin();
  const id = text(fd, "id");
  if (!isId(id)) return;
  const verified = text(fd, "verified") === "true";
  const { error } = await admin.supabase
    .from("profiles")
    .update({ inform_verified_at: verified ? new Date().toISOString() : null, inform_note: text(fd, "note").slice(0, 1000) || null })
    .eq("id", id);
  if (error) console.error("setInformVerified", error.message);
  revalidatePath("/admin/inform");
}
