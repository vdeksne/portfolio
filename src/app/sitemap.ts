import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { listArticles } from "@/lib/content";
import { siteConfig } from "@/lib/site-config";

const STATIC_ROUTES = ["", "/works", "/writing", "/about", "/contact"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || siteConfig.seo.url
  ).replace(/\/$/, "");

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of routing.locales) {
    for (const route of STATIC_ROUTES) {
      entries.push({
        url: `${baseUrl}/${locale}${route}`,
        changeFrequency: route === "" ? "weekly" : "monthly",
        priority: route === "" ? 1 : 0.8,
      });
    }

    for (const { slug, meta } of listArticles(locale)) {
      const parsedDate = meta.date ? new Date(meta.date) : null;
      const lastModified =
        parsedDate && !Number.isNaN(parsedDate.getTime())
          ? parsedDate
          : undefined;

      entries.push({
        url: `${baseUrl}/${locale}/articles/${slug}`,
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
