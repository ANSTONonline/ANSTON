import Link from "next/link";
import LegalPage from "../components/legal-page";
import { pageTitle } from "../components/info-page";
import { ipPolicy } from "@/lib/legal";
import { getDictionary, getLocale } from "@/i18n/server";

export const generateMetadata = () => pageTitle("ip");

export default async function Page() {
  const t = await getDictionary(await getLocale());
  return (
    <>
      <LegalPage doc={ipPolicy} page="ip" />
      <div className="px-4 sm:px-8 pb-12 max-w-3xl mx-auto w-full">
        <Link href="/report-ip" className="inline-block bg-[#7A1E2B] text-white px-5 py-3 rounded-lg font-medium">
          {t.pages.reportIp.title}
        </Link>
      </div>
    </>
  );
}
