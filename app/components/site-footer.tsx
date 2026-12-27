import Link from "next/link";
import type { Dictionary } from "@/i18n/server";
import SocialIcons from "./social-icons";
import { BUSINESS } from "@/lib/legal";

export default function SiteFooter({ t }: { t: Dictionary }) {
  const link = "hover:underline";
  return (
    <footer className="bg-[#7A1E2B] text-white px-8 py-12 mt-auto">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 max-w-6xl mx-auto">
        <div>
          <Link href="/" className="text-xl font-bold mb-2 block">ANSTON</Link>
          <p className="text-sm opacity-90">{t.footer.about}</p>
        </div>
        <div>
          <h2 className="font-semibold mb-3 text-base">{t.footer.quickLinks}</h2>
          <ul className="text-sm space-y-2 opacity-90">
            <li><Link href="/about" className={link}>{t.footer.aboutUs}</Link></li>
            <li><Link href="/how-it-works" className={link}>{t.footer.howItWorks}</Link></li>
            <li><Link href="/pricing" className={link}>{t.footer.pricing}</Link></li>
            <li><Link href="/faq" className={link}>{t.footer.faq}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-semibold mb-3 text-base">{t.footer.categories}</h2>
          <ul className="text-sm space-y-2 opacity-90">
            <li><Link href="/browse?category=vehicles" className={link}>{t.footer.vehicles}</Link></li>
            <li><Link href="/browse?category=homes" className={link}>{t.footer.realEstate}</Link></li>
            <li><Link href="/browse?category=clothes" className={link}>{t.footer.fashion}</Link></li>
            <li><Link href="/browse?category=equipment" className={link}>{t.footer.electronics}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-semibold mb-3 text-base">{t.footer.contact}</h2>
          <address className="not-italic text-sm opacity-90 space-y-1" dir="ltr">
            <p>{BUSINESS.legalName}</p>
            <p>{BUSINESS.street}</p>
            <p>{BUSINESS.cityStateZip}, {BUSINESS.country}</p>
            <p>
              <a href={`mailto:${BUSINESS.email}`} className={link}>{BUSINESS.email}</a>
            </p>
            <p>
              <a href={`tel:+1${BUSINESS.phone.replace(/\D/g, "")}`} className={link}>{BUSINESS.phone}</a>
            </p>
          </address>
          <h2 className="font-semibold mt-6 text-base">{t.footer.follow}</h2>
          <SocialIcons label={t.footer.follow} />
        </div>
      </div>

      <div className="max-w-6xl mx-auto mt-8 pt-6 border-t border-white/20 text-sm opacity-90 flex justify-between flex-wrap gap-2">
        <p>© 2026 {BUSINESS.legalName}. {t.footer.rights}</p>
        <div className="flex gap-4 flex-wrap">
          <Link href="/privacy" className={link}>{t.footer.privacy}</Link>
          <Link href="/terms" className={link}>{t.footer.terms}</Link>
          <Link href="/refunds" className={link}>{t.footer.refunds}</Link>
          <Link href="/copyright" className={link}>{t.footer.ip}</Link>
          <Link href="/cookies" className={link}>{t.footer.cookies}</Link>
        </div>
      </div>
    </footer>
  );
}
