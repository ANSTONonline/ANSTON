"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/member";

export async function sendReply(fd: FormData) {
  const member = await requireMember();
  const conversationId = String(fd.get("conversation") ?? "");
  const body = String(fd.get("body") ?? "").trim().slice(0, 5000);
  if (!/^[0-9a-f-]{36}$/i.test(conversationId) || !body) return;
  // Row level security only lets the two people in the conversation post.
  const { error } = await member.supabase
    .from("messages")
    .insert({ conversation_id: conversationId, sender_id: member.user.id, body });
  if (error) console.error("sendReply", error.message);
  revalidatePath(`/messages/${conversationId}`);
  revalidatePath("/messages");
}

// Opens the conversation about a listing, starting it if needed, then goes
// to it. Buyers can message the seller any time. Sellers can message a buyer
// (form field "buyer") once that buyer made an offer, bid, asked to rent or
// book, or ordered the listing. The database enforces it.
export async function openConversation(fd: FormData) {
  const member = await requireMember();
  const listingId = String(fd.get("listing") ?? "");
  const buyerField = String(fd.get("buyer") ?? "");
  const isId = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
  if (!isId(listingId)) return;

  const { data: listing } = await member.supabase
    .from("listings")
    .select("id, seller_id")
    .eq("id", listingId)
    .maybeSingle();
  if (!listing) return;

  const iAmSeller = listing.seller_id === member.user.id;
  const buyerId = iAmSeller ? buyerField : member.user.id;
  if (!isId(buyerId) || buyerId === listing.seller_id) return;

  const { data: existing } = await member.supabase
    .from("conversations")
    .select("id")
    .eq("listing_id", listingId)
    .eq("buyer_id", buyerId)
    .maybeSingle();
  let id = existing?.id;
  if (!id) {
    const { data: created, error } = await member.supabase
      .from("conversations")
      .insert({ listing_id: listingId, buyer_id: buyerId, seller_id: listing.seller_id })
      .select("id")
      .single();
    if (error || !created) {
      console.error("openConversation", error?.message);
      return;
    }
    id = created.id;
  }
  redirect(`/messages/${id}`);
}

const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

// Block or unblock the other person in a conversation. While either has
// blocked the other, the database refuses new messages and conversations.
export async function setBlocked(fd: FormData) {
  const member = await requireMember();
  const other = String(fd.get("user") ?? "");
  const conversationId = String(fd.get("conversation") ?? "");
  const block = fd.get("block") === "1";
  if (!isUuid(other) || other === member.user.id) return;
  if (block) {
    const { error } = await member.supabase
      .from("user_blocks")
      .upsert({ blocker_id: member.user.id, blocked_id: other }, { ignoreDuplicates: true });
    if (error) console.error("block", error.message);
  } else {
    const { error } = await member.supabase
      .from("user_blocks")
      .delete()
      .eq("blocker_id", member.user.id)
      .eq("blocked_id", other);
    if (error) console.error("unblock", error.message);
  }
  if (isUuid(conversationId)) revalidatePath(`/messages/${conversationId}`);
  revalidatePath("/messages");
}

const USER_REPORT_REASONS = ["scam_or_fraud", "offensive", "unsafe", "other"];

// Report a person (for example from a conversation). Admins are emailed.
export type ReportState = { ok?: boolean; error?: string };

export async function reportUser(userId: string, _prev: ReportState, fd: FormData): Promise<ReportState> {
  const member = await requireMember();
  const reason = String(fd.get("reason") ?? "");
  if (!isUuid(userId) || userId === member.user.id || !USER_REPORT_REASONS.includes(reason)) return { error: "generic" };
  const { error } = await member.supabase.from("reports").insert({
    reporter_id: member.user.id,
    reported_user_id: userId,
    reason,
    details: String(fd.get("details") ?? "").trim().slice(0, 2000) || null,
  });
  if (error) {
    console.error("reportUser", error.message);
    return { error: "generic" };
  }
  return { ok: true };
}
