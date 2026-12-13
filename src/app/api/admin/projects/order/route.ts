import {
  isCompleteProjectPayload,
  readProjectFile,
} from "@/lib/content";
import { writeProjectFile } from "@/lib/cms/content-files";
import type { Project } from "@/lib/types";
import { requireCmsAuth } from "@/lib/cms/guard";
import { rejectIfVercelCmsFilesystemWrite } from "@/lib/cms/vercel-readonly-guard";
import { localeFromRequest } from "@/lib/cms/query";
import { getDb } from "@/lib/db";
import { getProjectFromDb, upsertProjectToDb } from "@/lib/projects-db";
import { z } from "zod";

const bodySchema = z.object({
  ids: z.array(z.string().regex(/^[a-z0-9][a-z0-9-]{0,120}$/i)).min(1),
});

export async function PUT(req: Request) {
  const denied = await requireCmsAuth();
  if (denied) return denied;
  const locale = localeFromRequest(req);
  if (!locale) {
    return Response.json({ error: "Missing or invalid ?locale=en|lv" }, { status: 400 });
  }
  const json = await req.json();
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const seen = new Set<string>();
  const ids = parsed.data.ids.map((s) => s.toLowerCase()).filter((id) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  if (process.env.VERCEL === "1") {
    const db = getDb();
    if (!db) {
      return Response.json(
        { error: "Projects ordering needs Postgres (set DATABASE_URL or POSTGRES_URL on Vercel)." },
        { status: 503 },
      );
    }
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i]!;
      const fromDb = await getProjectFromDb(locale, id);
      const fromDisk = readProjectFile(locale, id);
      const existing =
        fromDb && isCompleteProjectPayload(fromDb) ? fromDb : fromDisk;
      if (!existing) continue;
      const next: Project = { ...existing, order: i };
      await upsertProjectToDb(locale, id, next);
    }
  } else {
    const readonlyFs = rejectIfVercelCmsFilesystemWrite();
    if (readonlyFs) return readonlyFs;
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i]!;
      const existing = readProjectFile(locale, id);
      if (!existing) continue;
      const next: Project = { ...existing, order: i };
      writeProjectFile(locale, id, next);
    }
  }

  return Response.json({ ok: true });
}

