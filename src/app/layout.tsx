import type { Metadata } from "next";
import { Manrope, Source_Code_Pro } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import type { ReactNode } from "react";
import { routing } from "@/i18n/routing";
import { siteConfig } from "@/lib/site-config";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-source-code-pro",
  display: "swap",
});

const metadataBaseUrl = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || siteConfig.seo.url
).replace(/\/?$/, "/");

export const metadata: Metadata = {
  metadataBase: new URL(metadataBaseUrl),
  title: {
    default: "Viktorija Deksne Portfolio",
    template: "%s | Viktorija Deksne Portfolio",
  },
  description: "Made with ❤️ by Viktorija Deksne.",
  openGraph: {
    type: "website",
    siteName: siteConfig.seo.title,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Viktorija Deksne | Portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.seo.title,
    description: siteConfig.seo.description,
    images: ["/twitter-image"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/site.webmanifest",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  // next-intl's middleware sets this on locale routes; other paths use the default locale.
  const requestLocale = (await headers()).get("X-NEXT-INTL-LOCALE");
  const lang =
    routing.locales.find((locale) => locale === requestLocale) ??
    routing.defaultLocale;
  return (
    <html
      lang={lang}
      className={`${manrope.variable} ${sourceCodePro.variable} dark font-geist text-left text-[var(--font-primary)] transition-colors duration-300 selection:bg-white/60 selection:text-zinc-800`}
      suppressHydrationWarning
    >
      <body className="relative min-h-screen antialiased">{children}</body>
    </html>
  );
}
