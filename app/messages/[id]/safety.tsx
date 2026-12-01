"use client";

import { useActionState } from "react";
import { reportUser, setBlocked, type ReportState } from "../actions";
import type { Dictionary } from "@/i18n/server";

// "Safety" menu in a conversation: report the other person, or block them.
export default function SafetyMenu({
  conversationId,
  otherId,
  username,
  iBlocked,
  text,
  reasons,
  detailsLabel,
}: {
  conversationId: string;
  otherId: string;
  username: string;
  iBlocked: boolean;
  text: Dictionary["messages"];
  reasons: Record<string, string>;
  detailsLabel: string;
}) {
  const [state, action, pending] = useActionState<ReportState, FormData>(reportUser.bind(null, otherId), {});
  const name = (s: string) => s.replace("{username}", username);
  const input = "w-full border rounded-lg px-3 py-2 text-sm bg-white";

  return (
    <details className="mb-6 border rounded-xl bg-gray-50 text-sm">
      <summary className="cursor-pointer px-4 py-2 font-medium text-gray-700">🛡️ {text.safety}</summary>
      <div className="px-4 pb-4 space-y-4">
        <form
          action={setBlocked}
          onSubmit={(e) => {
            if (!iBlocked && !window.confirm(name(text.blockConfirm))) e.preventDefault();
          }}
        >
          <input type="hidden" name="user" value={otherId} />
          <input type="hidden" name="conversation" value={conversationId} />
          <input type="hidden" name="block" value={iBlocked ? "0" : "1"} />
          <button type="submit" className="border rounded-lg px-3 py-2 bg-white hover:bg-gray-100">
            🚫 {name(iBlocked ? text.unblock : text.block)}
          </button>
        </form>

        {state.ok ? (
          <p role="status" className="text-green-700">{text.reportSent}</p>
        ) : (
          <form action={action} className="space-y-2">
            <p className="font-medium">🚩 {name(text.reportUser)}</p>
            <label className="block" htmlFor="user-report-reason">{text.reportUserTitle}</label>
            <select id="user-report-reason" name="reason" required className={input}>
              {(["scam_or_fraud", "offensive", "unsafe", "other"] as const).map((r) => (
                <option key={r} value={r}>{reasons[r]}</option>
              ))}
            </select>
            <textarea name="details" rows={2} maxLength={2000} className={input} placeholder={detailsLabel} aria-label={detailsLabel} />
            <button type="submit" disabled={pending} className="border rounded-lg px-3 py-2 bg-white hover:bg-gray-100">
              {name(text.reportUser)}
            </button>
          </form>
        )}
      </div>
    </details>
  );
}
