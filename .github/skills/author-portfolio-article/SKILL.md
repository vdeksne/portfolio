---
name: author-portfolio-article
description: Create, update, or translate a Markdown article for the portfolio Writing section. Use for article drafts, English or Latvian frontmatter, and previews of localized article routes.
---

# Author a portfolio article

1. **Choose the slug and locale.** Look in both `content/en/articles/` and `content/lv/articles/` first. Preserve an existing slug on edits or translations so links keep working. For a new slug, use lowercase letters or digits separated by single hyphens. Only `.md` files are listed; `.md.example` files are not published.
2. **Choose which files to write.** For an English article, use `content/en/articles/<slug>.md`. It also appears in Latvian without a duplicate file. For a Latvian translation, use the same filename under `content/lv/articles/`. Its frontmatter overrides matching English fields; omit unchanged fields rather than blanking them. A nonempty Latvian body replaces the whole English body. A Latvian-only article needs full frontmatter and a body of its own; it does not appear on the English site.
3. **Write the article.** Use the supplied draft and facts. For a standalone article, follow this frontmatter shape from `ArticleMeta` in `src/lib/types.ts`:

   ```markdown
   ---
   title: "How the Writing page finds an article"
   description: "How a Markdown filename becomes a link on the portfolio."
   date: "14/03/2026"
   image: "/og.png"
   readingTime: "3"
   tags: ["Next.js", "Markdown"]
   ---
   ```

   Use the actual publication date, cover, and reading time. For a local cover, reference the path under `public/` without `/public`; for a remote cover, check `images.remotePatterns` in `next.config.ts`. Keep the minutes as a quoted number because the page adds the unit. Put Markdown prose below the closing delimiter; the page already renders the title as its H1. Avoid em dashes in portfolio copy.
4. **Preview the result.** With `pnpm dev` running, open `/<locale>/writing`, find the card by its title, and follow it to `/<locale>/articles/<slug>`. Check the cover on the card and the title, reading time, and body on the detail page. Repeat for the other locale, checking the expected translation, English fallback, or absence for a Latvian-only article. Report which URLs you checked and any preview you could not run.
