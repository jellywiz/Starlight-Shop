# Project context (handoff)

A short briefing for a developer or AI assistant picking up this repository. It says what
the project is, where things live and what is in progress. Details live in the docs linked
below. **Last updated: 9 December 2026** (main at `101bd80`).

> **Keep this file current.** When a change lands that a newcomer would need to know about
> (new stack piece, new env variable, a migration, an owner decision, a backlog item done
> or added), update the relevant section here in the same commit.

## What it is

Starlight Jewellery is a small handmade jewellery shop in Iraq. This repo is its catalogue
website plus a private admin panel.

- **Trilingual:** Sorani Kurdish (`ckb`, default, RTL), Arabic (`ar`, RTL), English (`en`).
  Every public URL starts with the locale: `/ckb/products/<slug>`.
- **No cart or checkout.** Visitors browse, see prices in Iraqi dinars (IQD, whole
  numbers) and delivery fees per city, then message the shop on Instagram ("Enquire" opens
  the chat directly through an `ig.me` link). "Saved pieces" (favourites) can be sent as a
  list on Instagram.
- **One owner** runs everything from the admin at `/admin`, mostly on an iPhone or iPad.
  The admin itself is available in English, Arabic and Kurdish.
- Scale is small: about 100 products. Everything runs on free plans.

## Stack

| Piece       | What                                                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| App         | Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS 4                                                                                                |
| CMS / admin | Payload CMS 3.93 at `/admin` (pinned; see decisions.md for why)                                                                                              |
| Database    | PostgreSQL 17, schema `starlight`. Embedded locally, Supabase in prod                                                                                        |
| Photos      | Supabase Storage via Payload's S3 adapter (local disk in development)                                                                                        |
| Hosting     | Netlify (serverless functions), code on GitHub                                                                                                               |
| Tooling     | Node 22+, pnpm 10, Vitest (unit + integration), Playwright (e2e), CI on GitHub Actions                                                                       |
| Admin AI    | Translate (per field or whole product), "Suggest from photos" and Instagram post text: Gemini free tier first, Claude as fallback. Never saves automatically |
| Email       | Optional "Forgot password?" emails to any admin via Gmail app password (`SMTP_USER`/`SMTP_PASS`) or Resend (`RESEND_API_KEY`)                                |

## Where things are

```
src/app/(site)/[locale]/   public pages: home, products, product, about, contact, favourites, city
src/app/(payload)/         Payload admin + REST routes (wrapped with /api rate limit), admin theme
src/app/(root)/            "/" cached redirect to the default language, cache-drop route
src/proxy.ts               request routing: "/" rewrite, ?city= rewrite, bare sections -> 308, unknown -> 404
src/collections/           Products, Categories, DeliveryCities ("cities"), Media, Users, LoginThrottle, EnquiryTaps
src/globals/ShopSettings.ts shop name, logo, Instagram URL, intro text, default language
src/endpoints/             custom API: /api/catalog, /api/delivery-cities, /api/favourites, /api/enquiry, AI helpers
src/hooks/                 publication rules, slugs, cache revalidation
src/lib/catalog/           search normalisation, IQD handling, queries, ranking, publish checklist
src/lib/ai/                Gemini and Claude clients for the admin AI buttons
src/lib/security-headers.ts HSTS and Content Security Policy (enforced on site, report-only on /admin)
src/lib/public-api.ts      owner-only lock on generated REST routes, page-size cap, published photo file check
src/content/               site text kept in code: "Before you message us" Q&A (draft answers hidden live)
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
  docs/deployment.md ("Environment contract"). `MEDIA_PUBLIC_BASE_URL` must be set at
  **build** time (enforced in `next.config.ts`) so the Content Security Policy allows
  product photos. AI buttons need `GEMINI_API_KEY` and optionally `ANTHROPIC_API_KEY`;
  "Forgot password?" needs `SMTP_USER`/`SMTP_PASS` (or `RESEND_API_KEY`).
- Rollback: republish an earlier deploy in Netlify. A rollback does not undo a migration,
  so migrations must stay backward compatible.

## How the owner works

- Commits straight to `main`, no PRs as a habit (the first PR was opened on 9 Dec 2026).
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
- The admin is restyled for phone and iPad (task-based home with "Needs attention" and
  anonymous "Most asked about" enquiry counts, simplified forms, whole-product translation,
  Instagram caption helper, "Make a similar piece").
- Login is throttled per network; sessions last 7 days. Reset emails: 3 an hour per
  address; enquiry counts: once per piece per network per day, 30 a day.
- Generated Payload REST routes (`/api/<collection>`, `/api/globals/*`) are owner-only
  (403 for visitors); visitors use the pages and `/api/catalog`, `/api/favourites`,
  `/api/delivery-cities` and `POST /api/enquiry`. Non-owner `/api` requests are capped at
  60/min per network, 50 rows and `maxDepth: 2`.
- Security headers: HSTS (only when deployed) and an enforced CSP on the public site;
  baseline CSP enforced plus full CSP in report-only mode on `/admin`.
- Product pages emit JSON-LD `Product` with an IQD `Offer` (made to order is `BackOrder`,
  as Google rejects `MadeToOrder`) and `BreadcrumbList`; bare paths (`/about`,
  `/products/...`) 308-redirect to `/ckb/...`.

## Work in flight (as of 9 December 2026)

None — PRs #1 (`P2-12`), #2 (`CONTEXT.md`), #3 (`P2-2`, `P2-5`) and #4 (`P2-13`), along
with the admin time-savers, password reset and enquiry-count commits, are all merged on
`main`.

Open: the shop-experience PR (P2-9, P2-10, P2-16, P2-17, P2-18) from
`claude/project-thread-23pztn`.

## Open backlog (docs/improvements.md)

Done: P0, all of P1, P2-1 through P2-6, P2-9, P2-10, P2-12, P2-13, P2-15, P2-16, P2-17, P2-18, P3-9, P3-11, P3-12, all UI
(U1-U15) and admin items A1-A14. Still open:

- **P2 visitors:** P2-7 slideshow (pause off-screen, bigger dots, cross-fade), P2-8 gallery
  zoom fixes (RTL arrow keys, trackpad pinch, swipe follow).
- **P2 admin and reliability:** P2-11 hook queries should pass `req` (transactions, pool
  of 3), P2-14 CI gaps (migration drift check, `pnpm audit`, Dependabot).
- **P3 polish:** accessibility and metadata polish, phone menu closing, theme toggle icon,
  `$&` in search text, slug query count, over-eager cache purges, cache header on
  replaced photos, cache-drop signature.
- **A15:** the owner's real-iPad check (`docs/ipad-check.md`).
- **Follow-up:** enforce the full CSP on `/admin` once report-only runs clean; move to
  Payload 3.94+ after updating Node to 26.13.1 or newer.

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
