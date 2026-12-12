import type { Metadata } from "next";
import { cache, Suspense } from "react";
import { getFaq, getPageByRoute, listProjects } from "@/lib/content";
import type { Locale } from "@/lib/types";
import { siteConfig } from "@/lib/site-config";
import { HomeSection } from "@/components/Home/HomeSection";

export const dynamic = "force-dynamic";

const getHomePage = cache((locale: Locale) => getPageByRoute(locale, ""));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const page = await getHomePage(locale);
  return {
    title: page?.meta.title,
    description: page?.meta.description,
    openGraph: {
      title: page?.meta.title,
      description: page?.meta.description,
      url: siteConfig.seo.url,
      type: "website",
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
      title: page?.meta.title ?? undefined,
      description: page?.meta.description ?? undefined,
      images: ["/twitter-image"],
    },
  };
}

export default function HomePage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-hidden />}>
      <HomePageContent params={params} />
    </Suspense>
  );
}

async function HomePageContent({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  const [page, projects] = await Promise.all([
    getHomePage(locale),
    listProjects(locale),
  ]);
  if (!page) throw new Error("Missing home content");
  const faq = getFaq(locale);
  const { hero_title: heroTitle, hero_subtitle: heroSubtitle } = page.slots;
  if (!heroTitle || !heroSubtitle) throw new Error("Home slots missing");

  return (
    <HomeSection
      heroTitle={heroTitle}
      heroSubtitle={heroSubtitle}
      projects={projects}
      faq={faq}
    />
  );
}
