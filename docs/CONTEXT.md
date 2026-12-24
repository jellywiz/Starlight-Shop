# Project context (handoff)

A short briefing for a developer or AI assistant picking up this repository. It says what
the project is, where things live and what is in progress. Details live in the docs linked
below. **Last updated: 25 December 2026**.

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
src/app/(site)/[locale]/   public pages: home, products, product, collections (sections), about, contact, favourites, city
src/app/(payload)/         Payload admin + REST routes (wrapped with /api rate limit), admin theme
src/app/(root)/            "/" cached redirect to the default language, cache-drop route
src/proxy.ts               request routing: "/" rewrite, ?city= rewrite, bare sections -> 308, unknown -> 404
src/collections/           Products, Categories, DeliveryCities ("cities"), Customers, Sections, Media, Users, LoginThrottle, EnquiryTaps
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
- Sale prices: the optional `oldPriceIqd` is shown crossed out beside `priceIqd` (what the
  customer pays); it must be higher. `?sale=1` filters the catalogue.
- Happy customers: `customers` holds a photo and/or a comment with an optional name and
  piece. The section on the home and product pages is hidden when there are none, or when
  `showCustomers` (shop settings; the switch is above the admin list) is off.
- Sections: `sections` holds an owner-chosen name and hand-picked pieces ("Valentine"). Each
  shown one is a home page row (first 4 pieces) and a page at
  `/<locale>/collections/<name>-<id>`; only the id finds it, so renaming keeps old links.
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
  address; enquiry counts: once per piece per network per day, 30 a day. These shared
  limits count atomically in PostgreSQL through `takeUses` in `src/lib/login-throttle.ts`,
  including window resets and expired-row cleanup. No migration is needed.
- Generated Payload REST routes (`/api/<collection>`, `/api/globals/*`) are owner-only
  (403 for visitors); visitors use the pages and `/api/catalog`, `/api/favourites`,
  `/api/delivery-cities` and `POST /api/enquiry`. Non-owner `/api` requests are capped at
  60/min per network, 50 rows and `maxDepth: 2`.
- Security headers: HSTS (only when deployed) and an enforced CSP on the public site;
  baseline CSP enforced plus full CSP in report-only mode on `/admin`.
- Product pages emit JSON-LD `Product` with an IQD `Offer` (made to order is `BackOrder`,
  as Google rejects `MadeToOrder`) and `BreadcrumbList`; bare paths (`/about`,
  `/products/...`) 308-redirect to `/ckb/...`.

## Recent changes (20 December 2026)

PRs #1–#15, the security review fixes and Product Owner Roadmap Waves 1–7 are on `main`.
PR #16 makes sign-in and usage limits atomic without a migration. Sale prices (25 December)
use migration `20261224_215625_sale_prices`, applied to the live database the same day.
Happy customers (25 December) use migration `20261224_221808_happy_customers`, applied to the
live database the same day. Sections (25 December) need migration `20261224_224646_sections` on
the live database BEFORE the next deploy. Merging does not prove a production deploy was
published; check Netlify before calling a change live.

## Open backlog (docs/improvements.md & docs/roadmap.md)

Done: All P0, P1, P2, P3, UI (U1–U15), admin items A1–A14, and Roadmap Waves 1–7. Still open
(separate owner / maintenance schedule):

- **A15:** the owner's real-iPad check (`docs/ipad-check.md`).
- **Follow-up:** enforce the full CSP on `/admin` once report-only runs clean; move to
  Payload 3.94+ after updating Node to 26.13.1 or newer.

## Docs map

- [README.md](../README.md): overview, commands, layout
- [roadmap.md](roadmap.md): Product Owner roadmap (Waves 1–3)
- [setup-mac.md](setup-mac.md): developer setup from a clean Mac
- [deployment.md](deployment.md): env variables, Supabase, Netlify, release procedure
- [operations.md](operations.md): owner's daily guide, backups, restore, password recovery
- [decisions.md](decisions.md): every design decision and why
- [improvements.md](improvements.md): prioritised backlog with status and change log
- [acceptance.md](acceptance.md): acceptance test matrix
- [translations-review.md](translations-review.md): every interface string for review
- [ipad-check.md](ipad-check.md): owner's iPad checklist
