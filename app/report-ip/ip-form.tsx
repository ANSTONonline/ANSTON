"use client";

import { useActionState } from "react";
import { submitIpClaim, type IpClaimState } from "./actions";

const input = "w-full border rounded-lg px-3 py-2";
const label = "block text-sm font-medium mb-1";

// Takedown notice form for copyright and trademark owners. In English: it's a
// legal statement, and the policy it follows is in English.
export default function IpForm() {
  const [state, action, pending] = useActionState<IpClaimState, FormData>(submitIpClaim, {});
  const v = state.values ?? {};

  if (state.ok) {
    return (
      <p role="status" className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-4">
        Thank you. We received your notice and will review it promptly. We&apos;ll email you if we need anything else.
      </p>
    );
  }

  return (
    <form action={action} className="space-y-5">
      <fieldset>
        <legend className={label}>What kind of problem is it? *</legend>
        <div className="space-y-2 text-sm">
          {[
            ["counterfeit", "Counterfeit: a fake item using my brand"],
            ["trademark", "Trademark: my brand name or logo is being misused"],
            ["copyright", "Copyright: my photos, text, designs or other work were copied"],
          ].map(([value, text]) => (
            <label key={value} className="flex items-center gap-2">
              <input type="radio" name="claim_type" value={value} required defaultChecked={v.claim_type === value} className="accent-[#7A1E2B]" />
              {text}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="owner_name" className={label}>Your full name *</label>
          <input id="owner_name" name="owner_name" required maxLength={200} defaultValue={v.owner_name} className={input} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="company" className={label}>Company or brand you represent</label>
          <input id="company" name="company" maxLength={200} defaultValue={v.company} className={input} autoComplete="organization" />
        </div>
        <div>
          <label htmlFor="email" className={label}>Email *</label>
          <input id="email" name="email" type="email" required maxLength={320} defaultValue={v.email} className={input} autoComplete="email" />
        </div>
        <div>
          <label htmlFor="phone" className={label}>Phone</label>
          <input id="phone" name="phone" type="tel" maxLength={50} defaultValue={v.phone} className={input} autoComplete="tel" />
        </div>
      </div>

      <div>
        <label htmlFor="address" className={label}>Mailing address *</label>
        <textarea id="address" name="address" required rows={2} maxLength={500} defaultValue={v.address} className={input} autoComplete="street-address" />
      </div>

      <div>
        <label htmlFor="rights" className={label}>Your copyright or trademark *</label>
        <textarea
          id="rights"
          name="rights"
          required
          rows={3}
          maxLength={4000}
          defaultValue={v.rights}
          placeholder="For example: the trademark GUCCI, U.S. registration no. 1234567, or a link to the original photos."
          className={input}
        />
      </div>

      <div>
        <label htmlFor="listing_urls" className={label}>Links to the Anston listings *</label>
        <textarea
          id="listing_urls"
          name="listing_urls"
          required
          rows={3}
          maxLength={4000}
          defaultValue={v.listing_urls}
          placeholder="https://myanston.com/listing/… (one per line)"
          className={input}
        />
      </div>

      <div>
        <label htmlFor="details" className={label}>Anything else we should know</label>
        <textarea id="details" name="details" rows={3} maxLength={4000} defaultValue={v.details} className={input} />
      </div>

      <div className="space-y-3 text-sm bg-gray-50 border rounded-lg p-4">
        <label className="flex items-start gap-2">
          <input type="checkbox" name="good_faith" required defaultChecked={v.good_faith === "on"} className="w-4 h-4 mt-0.5 accent-[#7A1E2B]" />
          I have a good faith belief that the use of the material described above is not authorized by the copyright or trademark owner, its agent, or the law.
        </label>
        <label className="flex items-start gap-2">
          <input type="checkbox" name="accurate" required defaultChecked={v.accurate === "on"} className="w-4 h-4 mt-0.5 accent-[#7A1E2B]" />
          The information in this notice is accurate, and under penalty of perjury, I am the owner, or authorized to act on behalf of the owner, of the rights that are allegedly infringed.
        </label>
      </div>

      <div>
        <label htmlFor="signature" className={label}>Signature: type your full name *</label>
        <input id="signature" name="signature" required maxLength={200} defaultValue={v.signature} className={input} />
      </div>

      <p className="text-sm text-gray-600">
        By sending this notice, you understand that we may send a copy of it, including your name and contact details, to the
        seller whose listing you report, and to Lumen or similar services that publish takedown notices, as our{" "}
        <a href="/privacy" className="underline text-[#7A1E2B]">Privacy Policy</a> explains.
      </p>

      {state.error && (
        <p role="alert" className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-sm">{state.error}</p>
      )}

      <button type="submit" disabled={pending} className="w-full bg-[#7A1E2B] text-white py-3 rounded-lg font-medium disabled:opacity-60">
        {pending ? "Sending…" : "Send notice"}
      </button>
    </form>
  );
}
