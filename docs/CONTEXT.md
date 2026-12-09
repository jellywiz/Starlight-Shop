# Project context (handoff)

A short briefing for a developer or AI assistant picking up this repository. It says what
the project is, where things live and what is in progress. Details live in the docs linked
below. **Last updated: 9 December 2026** (main at `ab2b3e6`).

> **Keep this file current.** When a change lands that a newcomer would need to know about
> (new stack piece, new env variable, a migration, an owner decision, a backlog item done
> or added), update the relevant section here in the same commit.

## What it is

Starlight Jewellery is a small handmade jewellery shop in Iraq. This repo is its catalogue
website plus a private admin panel.

- **Trilingual:** Sorani Kurdish (`ckb`, default, RTL), Arabic (`ar`, RTL), English (`en`).
  Every public URL starts with the locale: `/ckb/products/<slug>`.
- **No cart or checkout.** Visitors browse, see prices in Iraqi dinars (IQD, whole
  numbers) and delivery fees per city, then message the shop on Instagram. "Saved pieces"
  (favourites) can be sent as a list on Instagram.
- **One owner** runs everything from the admin at `/admin`, mostly on an iPhone or iPad.
  The admin itself is available in English, Arabic and Kurdish.
- Scale is small: about 100 products. Everything runs on free plans.

## Stack

| Piece       | What                                                                                                                                                        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App         | Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS 4                                                                                               |
| CMS / admin | Payload CMS 3.93 at `/admin` (pinned; see decisions.md for why)                                                                                             |
| Database    | PostgreSQL 17, schema `starlight`. Embedded locally, Supabase in prod                                                                                       |
| Photos      | Supabase Storage via Payload's S3 adapter (local disk in development)                                                                                       |
| Hosting     | Netlify (serverless functions), code on GitHub                                                                                                              |
| Tooling     | Node 22+, pnpm 10, Vitest (unit + integration), Playwright (e2e), CI on GitHub Actions                                                                      |
| Admin AI    | Translate (one field or the whole product), Suggest from photos, Instagram post text: Gemini free tier first, Claude as fallback. Never saves automatically |
| Email       | "Forgot password?" emails via a Gmail app password (SMTP) or Resend; hidden when neither is set                                                             |

## Where things are

```
src/app/(site)/[locale]/   public pages: home, products, product, about, contact, favourites, city
src/app/(payload)/         Payload admin + REST routes, admin theme (custom.scss)
src/app/(root)/            "/" cached redirect to the default language, cache-drop route
src/proxy.ts               request routing: "/" rewrite, ?city= rewrite, unknown paths -> 404
src/collections/           Products, Categories, DeliveryCities (slug "cities"), Media, Users, EnquiryTaps, ...
src/globals/ShopSettings.ts shop name, logo, Instagram URL, intro text, default language
src/endpoints/             custom API: /api/catalog, /api/delivery-cities, /api/favourites, enquiry counter, AI helpers
src/hooks/                 publication rules, slugs, cache revalidation
src/lib/catalog/           search normalisation, IQD handling, queries, ranking, publish checklist
src/lib/ai/                Gemini and Claude clients for the admin AI buttons
src/i18n/                  locale config, site dictionaries, admin dictionaries
src/components/site|admin  public UI and admin customisations
src/migrations/            committed migrations; never edit one that has been applied
tests/unit|int|e2e         Vitest and Playwright (desktop, Pixel 7, iPad projects)
docs/                      see "Docs map" below
```

## Run and test

```bash
pnpm install
cp .env.example .env      # set PAYLOAD_SECRET
pnpm dev                  # embedded Postgres + migrations + next dev on :3000
pnpm seed:dev --owner     # sample data, owner dev@example.com / Dev-password-1
pnpm check                # typecheck + lint + unit + integration tests
pnpm test:e2e             # Playwright, needs a running site (see CI for the recipe)
```

CI (`.github/workflows/ci.yml`) runs typecheck, lint, unit, integration and build, plus a
browser job that seeds a database, builds, serves and runs every Playwright journey.

## Deploy

- Netlify builds from `main` (`netlify.toml`). The build never touches the database.
- **Migrations are run by hand before pushing**: `pnpm migrate:status:live`, then
  `pnpm migrate:live` (backs up first, asks for "yes"). Uses the git-ignored `.env.live`.
- Production env variables live only in Netlify. The full list is in
  docs/deployment.md ("Environment contract"). AI buttons need `GEMINI_API_KEY` and
  optionally `ANTHROPIC_API_KEY`; "Forgot password?" needs `SMTP_USER`/`SMTP_PASS` (Gmail
  app password) or `RESEND_API_KEY`.
- Rollback: republish an earlier deploy in Netlify. A rollback does not undo a migration,
  so migrations must stay backward compatible.

## How the owner works

- Mostly commits straight to `main`; changes made by AI sessions come as PRs (since 9 Dec 2026).
- Each change is followed by a separate commit `Change log: <item> commit hash` that fills
  the commit hash into the change log table in docs/improvements.md.
- Owner decisions that change behaviour are written down in docs/decisions.md.
- Backups are manual only (`pnpm backup:live`); the nightly backup job was removed on
  purpose.

## Key decisions (short version; full text in docs/decisions.md)

- Prices and fees are whole dinars stored as integers, always shown with ASCII digits
  and comma grouping (`IQD 25,000`) in every language.
- Translations are edited on one form (a `ckb`/`ar`/`en` group per field), not through
  Payload locales. Publishing needs all three languages.
- Slugs are generated from the English name, hidden from the admin, and frozen once the
  product is first published. Redirects collection is legacy only.
- Search is token based over all languages with Arabic/Kurdish letter normalisation;
  ranking happens in memory.
- Light and dark themes on site and admin; photos always shown whole (never cropped) in
  4:5 frames over a blurred copy.
- Photos are resized and can be adjusted in the browser before upload (3 MB limit).
- The admin is restyled for phone and iPad (task-based home, simplified forms).
- Sign-in and password-reset requests are throttled per network; sessions last 30 days.
- Admin time-savers on the product form: translate the whole product, Instagram post text
  (the AI writes only the words; price and link are added exactly), "Make a similar
  piece" (private draft, no photos), and a featured-places counter (only 8 show on home).
- "Most asked about" on the admin home: an anonymous count of "Enquire on Instagram" taps
  per piece per day (no cookies or IP addresses; table `enquiry_taps`). An owner-approved
  exception to the spec's "no tracking".
- Photos can be deleted unless a product's published content, its latest draft or the
  logo uses them.

## Work in flight (as of 9 December 2026)

These are open PRs, not on `main` yet:

1. **Public API lockdown (P2-12)**, [PR 1](https://github.com/jellywiz/Starlight-Shop/pull/1).
   Anonymous visitors get 403 on generated
   `/api/<collection>` and `/api/globals/*` routes; the site's own `/api/catalog`,
   `/api/favourites` and `/api/delivery-cities` keep working. Non-owners get at most 50
   rows, `maxDepth` 2, and 60 `/api` requests a minute per network. Photos of unpublished
   products can't be listed or downloaded. No migration.
2. **Security headers (P2-13)**, [PR 4](https://github.com/jellywiz/Starlight-Shop/pull/4). HSTS and an enforced CSP on the
   site, the same CSP in report-only mode on `/admin`, plus COOP and a stricter
   Permissions-Policy. Needs `MEDIA_PUBLIC_BASE_URL` set at build time or product photos
   are blocked.
3. **Product price structured data and bare-path redirects (P2-5, P2-2)**,
   [PR 3](https://github.com/jellywiz/Starlight-Shop/pull/3). Product JSON-LD gets an IQD `offers` block (availability, made to order)
   and a breadcrumb; price 0 gets no offer. `/about`, `/products/...` and similar paths
   without a locale redirect to `/ckb/...` (always Kurdish, not the admin's default
   language setting).

When any of these merges, move it out of this section and tick it in improvements.md.

## Open backlog (docs/improvements.md)

Done: P0, all of P1, all UI (U1-U15), admin items A1-A14, P2-15, P3-9 and P3-11. Still
open, besides the three in flight above:

- **P2 visitors:** P2-7 slideshow (pause off-screen, bigger dots, cross-fade), P2-8 gallery
  zoom fixes (RTL arrow keys, trackpad pinch, swipe follow), P2-9 search suggestion
  accessibility, P2-10 removing the search chip resets the sort.
- **P2 admin and reliability:** P2-11 hook queries should pass `req` (transactions, pool
  of 3), P2-14 CI gaps (migration drift check, `pnpm audit`, Dependabot).
- **P3 polish:** accessibility and metadata polish, phone menu closing, theme toggle icon,
  `$&` in search text, slug query count, over-eager cache purges, cache header on
  replaced photos, cache-drop signature.
- **A15:** the owner's real-iPad check (`docs/ipad-check.md`).
- **Follow-up:** move to Payload 3.94+ after updating Node to 26.13.1 or newer.

## Docs map

- [README.md](../README.md): overview, commands, layout
- [setup-mac.md](setup-mac.md): developer setup from a clean Mac
- [deployment.md](deployment.md): env variables, Supabase, Netlify, release procedure
- [operations.md](operations.md): owner's daily guide, backups, restore, password recovery
- [decisions.md](decisions.md): every design decision and why
- [improvements.md](improvements.md): prioritised backlog with status and change log
- [acceptance.md](acceptance.md): acceptance test matrix
- [translations-review.md](translations-review.md): every interface string for review
- [ipad-check.md](ipad-check.md): owner's iPad checklist
