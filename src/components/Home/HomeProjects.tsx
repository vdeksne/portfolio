"use client";

import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import type { Project } from "@/lib/content";

export function HomeProjects({ projects }: { projects: Project[] }) {
  const t = useTranslations();
  const featured = projects.filter((p) => p.featured).slice(0, 10);
  return (
    <div className="flex min-w-0 w-full flex-col gap-5 sm:gap-6">
      <h3 className="font-newsreader text-xl text-white-shadow sm:text-2xl">
        {t("navigation.works")}
      </h3>
      <ul className="grid w-full max-w-xl gap-y-1 lg:max-w-none lg:grid-cols-2 lg:gap-x-10">
        {featured.map((project, index) => {
          const releaseLabel =
            project.release === "soon"
              ? `${t("global.soon")}...`
              : project.release;
          const href =
            project.id && project.release !== "soon"
              ? (`/works?project=${encodeURIComponent(project.id)}` as const)
              : ("/works" as const);
          return (
            <li key={project.id ?? project.name}>
              <Link
                href={href}
                className="group grid min-h-12 touch-manipulation grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-xl px-3 py-2 hover:bg-current/5 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-current/10 sm:gap-4"
              >
                <span aria-hidden className="font-mono text-xs text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="wrap-anywhere font-medium">{project.name}</span>
                <span className="font-mono text-xs text-muted">{releaseLabel}</span>
                <span aria-hidden className="grid size-7 place-items-center rounded-full bg-current/5 group-active:bg-current/10">
                  <ArrowUpRight className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-px motion-safe:group-hover:-translate-y-px" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        href="/works"
        className="inline-flex min-h-11 max-w-max items-center touch-manipulation sm:min-h-0"
      >
        <span className="font-newsreader text-white-shadow cursor-pointer text-base sm:text-lg">
          {t("global.see_more")}
        </span>
      </Link>
    </div>
  );
}
