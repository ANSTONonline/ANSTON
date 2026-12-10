"use server";

import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export type IpClaimState = { ok?: boolean; error?: string; values?: Record<string, string> };

const text = (fd: FormData, key: string, max: number) => String(fd.get(key) ?? "").trim().slice(0, max);

// A copyright or trademark owner's takedown notice. No account needed: the
// database function checks the required statements, limits how many claims
// one email can send, and emails the admins.
export async function submitIpClaim(_prev: IpClaimState, fd: FormData): Promise<IpClaimState> {
  const values: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string") values[k] = v;

  const claimType = text(fd, "claim_type", 20);
  const ownerName = text(fd, "owner_name", 200);
  const email = text(fd, "email", 320);
  const address = text(fd, "address", 500);
  const rights = text(fd, "rights", 4000);
  const urls = text(fd, "listing_urls", 4000);
  const signature = text(fd, "signature", 200);
  const goodFaith = fd.get("good_faith") === "on";
  const accurate = fd.get("accurate") === "on";

  if (!["copyright", "trademark", "counterfeit"].includes(claimType)) return { error: "Choose what kind of problem this is.", values };
  if (ownerName.length < 2 || address.length < 5 || rights.length < 5 || signature.length < 2)
    return { error: "Please fill in every required field.", values };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Please enter a valid email address.", values };
  if (!/\/listing\/[0-9a-f-]{36}/i.test(urls))
    return { error: "Add at least one Anston listing link (it looks like myanston.com/listing/…).", values };
  if (!goodFaith || !accurate) return { error: "Please check both statements at the bottom.", values };
  if (!supabaseConfigured) return { error: "Something went wrong. Please email support@myanston.com.", values };

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_ip_claim", {
    p_claim_type: claimType,
    p_owner_name: ownerName,
    p_company: text(fd, "company", 200),
    p_email: email,
    p_phone: text(fd, "phone", 50),
    p_address: address,
    p_rights: rights,
    p_listing_urls: urls,
    p_details: text(fd, "details", 4000),
    p_signature: signature,
    p_good_faith: goodFaith,
    p_accurate: accurate,
  });
  if (error) {
    console.error("submitIpClaim", error.message);
    const msg = error.message.includes("too_many_claims")
      ? "You've sent a lot of claims today. Please email support@myanston.com with the rest."
      : "Something went wrong. Please try again or email support@myanston.com.";
    return { error: msg, values };
  }
  return { ok: true };
}
