import type { CSSProperties } from "react";
import { Divider } from "@/components/primitives/Divider";
import { HomeFaq } from "@/components/Home/HomeFaq";
import { HomeGlobeDynamic } from "@/components/Home/HomeGlobeDynamic";
import { HomeProjects } from "@/components/Home/HomeProjects";
import { HomeStarCursor } from "@/components/Home/HomeStarCursor";
import type { FaqData } from "@/lib/content";
import type { Project } from "@/lib/content";

type HomeSectionProps = {
  heroTitle: string;
  heroSubtitle: string;
  projects: Project[];
  faq: FaqData;
};

export function HomeSection({
  heroTitle,
  heroSubtitle,
  projects,
  faq,
}: HomeSectionProps) {
  const titleParts = heroTitle.match(/^([\s\S]*?[.!?…])(\s+)(\S[\s\S]*)$/u);

  return (
    <section className="relative min-w-0 overflow-x-hidden">
      <HomeStarCursor />
      <div className="pointer-events-none absolute inset-0 z-0 select-none">
        <div
          className="absolute left-1/2 top-[44%] h-[min(92vw,30rem)] w-[min(92vw,30rem)] max-w-[min(100vw,52rem)] -translate-x-1/2 -translate-y-1/2 opacity-[0.7] sm:top-[42%] sm:h-[min(88vw,34rem)] sm:w-[min(88vw,34rem)] md:top-[38%] md:h-[min(80vh,46rem)] md:w-[min(80vh,46rem)] lg:h-[min(84vh,50rem)] lg:w-[min(84vh,50rem)] xl:h-[min(86vh,52rem)] xl:w-[min(86vh,52rem)]"
          aria-hidden
        >
          <HomeGlobeDynamic />
        </div>
        <div
          className="home-globe-dim pointer-events-none absolute inset-0 z-[1]"
          aria-hidden
        />
        <div
          className="home-globe-vignette pointer-events-none absolute inset-0 z-[1]"
          aria-hidden
        />
        <div
          className="home-globe-bottom-fade pointer-events-none absolute inset-x-0 bottom-0 z-[1]"
          aria-hidden
        />
      </div>
      <div className="relative z-10 mx-auto flex min-w-0 w-full max-w-7xl flex-col justify-center gap-6 sm:gap-8 py-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-8 sm:py-14 md:px-12 lg:px-16 lg:py-20 xl:px-20 xl:py-24 2xl:max-w-[90rem]">
        <div className="relative z-10 flex min-w-0 w-full flex-col items-stretch sm:items-center">
          <div
            className="home-hero-copy relative z-20 font-geist w-full min-w-0 max-w-5xl xl:max-w-6xl [text-shadow:0_2px_32px_var(--ui-bg),0_1px_12px_rgba(7,7,7,0.9)]"
            style={{ "--stagger": 1, "--delay": "10ms" } as CSSProperties}
            data-animate
          >
            <h1 className="text-balance wrap-anywhere text-left text-[clamp(2rem,7vw,2.75rem)] font-light leading-[1.13] tracking-[-0.045em] text-[var(--font-primary)] sm:text-[clamp(2.5rem,4.5vw,4rem)] sm:leading-[1.1]">
              {titleParts ? (
                <>
                  {titleParts[1]}{titleParts[2]}
                  <span className="mt-2 block font-serif font-normal italic tracking-[-0.035em] text-[color-mix(in_oklab,var(--font-primary)_80%,transparent)] sm:mt-3">
                    {titleParts[3]}
                  </span>
                </>
              ) : heroTitle}
            </h1>
            <h2 className="mt-6 max-w-xl border-l border-[color-mix(in_oklab,var(--font-primary)_30%,transparent)] pl-4 text-left text-base font-normal leading-relaxed text-[color-mix(in_oklab,var(--font-primary)_78%,transparent)] antialiased sm:mt-8 sm:max-w-2xl sm:pl-5 sm:text-lg">
              {heroSubtitle}
            </h2>
          </div>
          <div
            style={{ "--stagger": 2 } as CSSProperties}
            data-animate
            className="mt-10 flex min-w-0 w-full max-w-5xl flex-col gap-4 sm:mt-14 lg:mt-16 xl:max-w-6xl"
          >
            <HomeProjects projects={projects} />
          </div>
          <Divider className="my-10 sm:my-12 lg:my-14" />
          <div
            className="min-w-0 w-full pb-[max(2rem,env(safe-area-inset-bottom))] sm:pb-10 lg:pb-12"
            style={{ "--stagger": 3 } as CSSProperties}
            data-animate
          >
            <HomeFaq faq={faq} />
          </div>
        </div>
      </div>
    </section>
  );
}
