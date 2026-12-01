import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SiteHeader from "./components/site-header";
import { getPlaceFilter, placeLabel } from "@/lib/location-filter";
import { allCountryCodes } from "@/lib/places";
import SiteFooter from "./components/site-footer";
import ServiceWorker from "./components/service-worker";
import PushSetup from "./components/push-setup";
import { localeDir } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await getLocale());
  return {
    metadataBase: new URL("https://www.myanston.com"),
    title: dict.meta.title,
    description: dict.meta.description,
    applicationName: "Anston",
    // Link previews on Facebook, Instagram, iMessage, WhatsApp, X... The default
    // picture is app/opengraph-image.png; listing pages use their own photo.
    openGraph: { siteName: "Anston", type: "website", title: dict.meta.title, description: dict.meta.description },
    twitter: { card: "summary_large_image" },
    appleWebApp: {
      capable: true,
      title: "Anston",
      statusBarStyle: "default",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#7A1E2B",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const place = await getPlaceFilter();
  const t = await getDictionary(locale);

  return (
    <html
      lang={locale}
      dir={localeDir(locale)}
      style={{ colorScheme: "light" }}
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-white">
        <SiteHeader
          t={t}
          locale={locale}
          place={{
            current: place ? { country: place.country, region: place.regionCode ?? "", city: place.city ?? "" } : null,
            label: place ? placeLabel(place, locale) : null,
            countryCodes: allCountryCodes(),
          }}
        />
        {children}
        <SiteFooter t={t} />
        <ServiceWorker />
        <PushSetup text={t.push} />
      </body>
    </html>
  );
}
