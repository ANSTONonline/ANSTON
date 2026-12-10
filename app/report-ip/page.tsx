import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/server";
import { DMCA_AGENT } from "@/lib/legal";
import { pageTitle } from "../components/info-page";
import IpForm from "./ip-form";

export const generateMetadata = () => pageTitle("reportIp");

// Where copyright and trademark owners report listings. No account needed.
export default async function Page() {
  const locale = await getLocale();
  const t = await getDictionary(locale);
  return (
    <main className="flex-1 px-4 sm:px-8 py-12 max-w-2xl mx-auto w-full">
      <h1 className="text-3xl font-bold mb-4">{t.pages.reportIp.title}</h1>
      {locale !== "en" && (
        <p className="bg-gray-50 border rounded-lg p-3 text-sm text-gray-700 mb-6">{t.pages.englishNote}</p>
      )}
      <div lang="en" dir="ltr" className="text-start">
        <p className="text-gray-700 mb-2">
          If you own a copyright or trademark, or are authorized to act for the owner, use this form to ask us to remove Anston
          listings that infringe it. You don&apos;t need an Anston account. See our{" "}
          <Link href="/copyright" className="text-[#7A1E2B] underline">Copyright &amp; IP Policy</Link> for how it works.
        </p>
        <p className="text-sm text-gray-500 mb-8">
          Prefer email or mail? Send a notice to our designated agent: {DMCA_AGENT.name}, {DMCA_AGENT.organization},{" "}
          {DMCA_AGENT.address.join(", ")} · {DMCA_AGENT.phone} ·{" "}
          <a href={`mailto:${DMCA_AGENT.email}?subject=Copyright%20notice`} className="underline">{DMCA_AGENT.email}</a>
        </p>
        <IpForm />
      </div>
    </main>
  );
}
