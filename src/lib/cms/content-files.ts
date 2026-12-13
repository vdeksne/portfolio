/** Writes and deletes content (disk and DB overlay). Reads live in lib/content.ts. */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { serializeMdcBlock } from "@/lib/mdc";
import {
  fetchCmsPageOverlay,
  mergeCmsOverlay,
  routeKeyToDbPageKey,
  upsertCmsPageRow,
} from "@/lib/cms-pages-db";
import { getDb } from "@/lib/db";
import {
  CONTENT_DIR,
  PAGE_FILES,
  getPageForAdmin,
  loadPageFromDisk,
} from "@/lib/content";
import type {
  ArticleMeta,
  Certification,
  Education,
  Experience,
  FaqData,
  Locale,
  PageMeta,
  Project,
} from "@/lib/types";

const ALL_LOCALES: Locale[] = ["en", "lv"];

/**
 * After saving About in one locale, copy `profile_image` into the other locale’s file
 * (local) or DB row (Vercel).
 */
export async function syncAboutProfileImageToOtherLocales(
  savedLocale: Locale,
  profileImage: string,
) {
  if (process.env.VERCEL === "1") {
    const db = getDb();
    if (!db) return;
    const pageKey = routeKeyToDbPageKey("about");
    for (const loc of ALL_LOCALES) {
      if (loc === savedLocale) continue;
      const disk = loadPageFromDisk(loc, "about");
      if (!disk) continue;
      const overlay = await fetchCmsPageOverlay(pageKey, loc);
      const merged = mergeCmsOverlay(disk, overlay);
      const slots = { ...merged.slots, profile_image: profileImage };
      await upsertCmsPageRow(pageKey, loc, { ...merged, slots });
    }
    return;
  }
  for (const loc of ALL_LOCALES) {
    if (loc === savedLocale) continue;
    const page = await getPageForAdmin(loc, "about");
    if (!page) continue;
    const slots = { ...page.slots, profile_image: profileImage };
    writePageMarkdown(loc, "about", page.meta, page.block, slots);
  }
}

export function writePageMarkdown(
  locale: Locale,
  routeKey: string,
  meta: PageMeta,
  block: string,
  slots: Record<string, string>,
) {
  const base = PAGE_FILES[routeKey];
  if (!base) throw new Error("Invalid route key");
  const body = serializeMdcBlock(block, slots);
  const raw = matter.stringify(body.trimEnd(), meta);
  const filePath = path.join(CONTENT_DIR, locale, `${base}.md`);
  fs.writeFileSync(filePath, raw, "utf8");
}

export function writeFaqFile(locale: Locale, data: FaqData) {
  const filePath = path.join(CONTENT_DIR, locale, "faq.json");
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function writeStackFile(data: { items: { name: string; link: string; icon: string }[] }) {
  const filePath = path.join(CONTENT_DIR, "stack.json");
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function writeExperiencesFile(data: { items: Experience[] }) {
  const filePath = path.join(CONTENT_DIR, "experiences.json");
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function writeCertificationsFile(data: { items: Certification[] }) {
  const filePath = path.join(CONTENT_DIR, "certifications.json");
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function writeEducationFile(data: { items: Education[] }) {
  const filePath = path.join(CONTENT_DIR, "education.json");
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function writeProjectFile(locale: Locale, id: string, project: Project) {
  if (!/^[a-z0-9][a-z0-9-]{0,120}$/i.test(id)) throw new Error("Invalid project id");
  const dir = path.join(CONTENT_DIR, locale, "projects");
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, `${id}.json`);
  fs.writeFileSync(filePath, `${JSON.stringify(project, null, 2)}\n`, "utf8");
}

export function deleteProjectFile(locale: Locale, id: string) {
  if (!/^[a-z0-9][a-z0-9-]{0,120}$/i.test(id)) throw new Error("Invalid project id");
  const filePath = path.join(CONTENT_DIR, locale, "projects", `${id}.json`);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}

export function writeArticleFile(
  locale: Locale,
  slug: string,
  meta: ArticleMeta,
  body: string,
) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Invalid slug");
  const dir = path.join(CONTENT_DIR, locale, "articles");
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, `${slug}.md`);
  const raw = matter.stringify(body.trimEnd() ? `${body.trimEnd()}\n` : "", meta);
  fs.writeFileSync(filePath, raw, "utf8");
}

export function deleteArticleFile(locale: Locale, slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Invalid slug");
  const filePath = path.join(CONTENT_DIR, locale, "articles", `${slug}.md`);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}
