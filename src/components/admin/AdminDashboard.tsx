"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, BriefcaseBusiness, FileText, FolderOpen, GraduationCap, Layers, Medal, MessageCircle } from "lucide-react";
import Link from "next/link";
import {
  ArticlesPanel,
  CertificationsPanel,
  EducationPanel,
  ExperiencesPanel,
  FaqPanel,
  PAGE_OPTIONS,
  PagesPanel,
  ProjectsPanel,
  StackPanel,
} from "@/components/admin/AdminPanels";
import type { PageEditorSlug } from "@/components/admin/pageEditorConfig";
import { AdminContentLocaleProvider, useAdminContentLocale } from "@/components/admin/AdminContentLocale";
import { AdminLogo } from "@/components/admin/AdminLogo";
import { selectCls } from "@/components/admin/adminFetch";
import { panelCard, sectionTitle } from "@/components/admin/adminUi";

const SECTIONS = [
  { id: "pages", label: "Pages", icon: FileText, group: "Site content" },
  { id: "projects", label: "Projects", icon: FolderOpen, group: "Site content" },
  { id: "articles", label: "Articles", icon: BookOpen, group: "Site content" },
  { id: "faq", label: "FAQ", icon: MessageCircle, group: "Site content" },
  { id: "experiences", label: "Experiences", icon: BriefcaseBusiness, group: "About profile" },
  { id: "education", label: "Education", icon: GraduationCap, group: "About profile" },
  { id: "stack", label: "Stack", icon: Layers, group: "About profile" },
  { id: "certifications", label: "Certifications", icon: Medal, group: "About profile" },
] as const;
const GROUPS = ["Site content", "About profile"] as const;
type Tab = (typeof SECTIONS)[number]["id"];

function AdminDashboardInner() {
  const { locale, setLocale } = useAdminContentLocale();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("pages");
  const [pageSlug, setPageSlug] = useState<PageEditorSlug>("home");
  const [status, setStatus] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const flash = useCallback((ok: string) => {
    setStatus(ok);
    setErr(null);
    window.setTimeout(() => setStatus(null), 4200);
  }, []);

  function selectTab(id: Tab) {
    setErr(null);
    setStatus(null);
    setTab(id);
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
    router.replace("/admin/login");
    router.refresh();
  }

  const active = SECTIONS.find((s) => s.id === tab)!;

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 sm:px-8">
      <header className="flex flex-wrap items-center gap-x-4 border-b border-white/10 py-3">
        <AdminLogo size={8} />
        <span className="mr-auto font-semibold tracking-tight">Portfolio studio</span>
        <Link href={`/${locale}`} className="py-3 text-sm text-white/75 hover:text-white">View site</Link>
        <button type="button" onClick={() => void logout()} className="py-3 text-sm text-white/60 hover:text-white">
          Log out
        </button>
      </header>
      <div className="grid items-start gap-5 py-5 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8 md:py-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Workspace sections" className="md:sticky md:top-5">
          <label className="grid gap-1.5 md:hidden">
            <span className={sectionTitle}>Workspace section</span>
            <select className={selectCls} value={tab} onChange={(e) => {
              const next = SECTIONS.find((s) => s.id === e.target.value);
              if (next) selectTab(next.id);
            }}>
              {GROUPS.map(group => <optgroup key={group} label={group}>
                {SECTIONS.filter(s => s.group === group).map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </optgroup>)}
            </select>
          </label>
          <div className="hidden space-y-7 md:block">
            {GROUPS.map(group => (
              <div key={group}>
                <p className={`${sectionTitle} mb-2 px-3`}>{group}</p>
                {SECTIONS.filter(s => s.group === group).map(({ id, label, icon: Icon }) => (
                  <button key={id} type="button" aria-current={tab === id ? "true" : undefined}
                    onClick={() => selectTab(id)}
                    className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-zinc-400 hover:bg-white/5 hover:text-white aria-[current=true]:bg-teal-300/10 aria-[current=true]:text-teal-200">
                    <Icon aria-hidden size={16} />{label}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </nav>
        <main className="min-w-0 space-y-5">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={sectionTitle}>{active.group}</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">{active.label}</h1>
              <p className="mt-2 text-sm text-zinc-400">Save your changes before switching editors.</p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              {tab === "pages" && <label className="grid gap-1.5">
                <span className={sectionTitle}>Site page</span>
                <select value={pageSlug} className={selectCls} onChange={(e) => {
                  const page = PAGE_OPTIONS.find(p => p.slug === e.target.value);
                  if (page) { setErr(null); setStatus(null); setPageSlug(page.slug); }
                }}>
                  {PAGE_OPTIONS.map(p => <option key={p.slug} value={p.slug}>{p.label}</option>)}
                </select>
              </label>}
              {active.group === "Site content" ? <label className="grid gap-1.5">
                <span className={sectionTitle}>Language</span>
                <select value={locale} className={selectCls} onChange={(e) => {
                  const value = e.target.value;
                  if (value === "en" || value === "lv") { setErr(null); setStatus(null); setLocale(value); }
                }}>
                  <option value="en">English</option>
                  <option value="lv">Latviešu</option>
                </select>
              </label> : <span className="rounded-full bg-white/5 px-3 py-1.5 text-xs text-zinc-300">Shared across languages</span>}
            </div>
          </header>
          {status && !err ? (
            <div className="pointer-events-none fixed right-4 bottom-4 z-50 rounded-xl border border-teal-300/30 bg-zinc-900 px-4 py-3 text-sm text-teal-100 shadow-xl" role="status">
              {status}
            </div>
          ) : null}
          <div className={panelCard}>
            {err ? (
              <div className="mb-6 rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100" role="alert">
                <p className="font-medium">Something went wrong</p>
                <p className="mt-1 whitespace-pre-wrap">{err}</p>
              </div>
            ) : null}
            {tab === "pages" ? <PagesPanel pageSlug={pageSlug} flash={flash} setErr={setErr} /> : null}
            {tab === "projects" ? <ProjectsPanel flash={flash} setErr={setErr} /> : null}
            {tab === "faq" ? <FaqPanel flash={flash} setErr={setErr} /> : null}
            {tab === "stack" ? <StackPanel flash={flash} setErr={setErr} /> : null}
            {tab === "experiences" ? <ExperiencesPanel flash={flash} setErr={setErr} /> : null}
            {tab === "education" ? <EducationPanel flash={flash} setErr={setErr} /> : null}
            {tab === "certifications" ? <CertificationsPanel flash={flash} setErr={setErr} /> : null}
            {tab === "articles" ? <ArticlesPanel flash={flash} setErr={setErr} /> : null}
          </div>
        </main>
      </div>
    </div>
  );
}

export function AdminDashboard() {
  return (
    <AdminContentLocaleProvider>
      <AdminDashboardInner />
    </AdminContentLocaleProvider>
  );
}
