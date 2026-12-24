# Improvement backlog

Code review of 18 November 2026 (commit `5848174`). Every item was found by reading the code
and cites `path:line` as of that commit (line numbers drift as the code changes). Items are
ordered by priority; effort is **S** (under an hour), **M** (a few hours) or **L** (a day or more).

**How to use this file:** when an item is done, tick it, add the date and commit, and note
anything that changed from the plan. If an item is rejected, mark it `Won't do` with the
reason, so the question isn't reopened later. Decisions that change behaviour also go in
[decisions.md](decisions.md).

Status legend: `[ ]` open · `[x]` done · `[-]` won't do

---

## P0 — Critical (fix before anything else)

- [x] **P0-1 Upgrade Next.js and Payload: published security flaws.** _Done 2026-11-19:_
      upgraded to `next 16.4.6`, `payload`/`@payloadcms/* 3.93.0`, `sharp 0.35.5`,
      `react 19.3.1`. `pnpm.overrides` added for `dompurify`, `fast-uri` and `source-map-js`.
      `pnpm audit --prod` went from 7 critical / 24 high to 0 / 0 (one moderate, dev-only
      esbuild in drizzle-kit). Added migration `20261119_053647_payload_3_93`, which **must be
      run on production before deploying** (docs/deployment.md §5). Stayed on 3.93 because
      3.94 needs Node ≥26.13.1 (docs/decisions.md). Follow-up: update Node, then move to the
      latest Payload.
      Original finding: `pnpm audit --prod`
      reports 7 critical and 24 high advisories, mainly in `next@16.3.5` (unauthenticated remote code
      execution in image optimisation and `use cache`, RCE in `next/og`, SSRF) and
      `payload@3.89.0` (unauthorised document updates, field-access bypass on auth
      collections, first-register RCE, SVG/XML upload script execution), plus
      `@payloadcms/storage-s3` (uploads overwriting objects) and `sharp <0.35.5`. Upgrade to
      `next ≥16.4.1`, `payload`/`@payloadcms/* ≥3.90.0`, `sharp ≥0.35.5`, then run the full check
      suite and the e2e journeys. Check Payload's supported Next range first. **Effort: M**

## P1 — High (real users are affected now)

- [x] **P1-1 Anyone can lock the owner out of the admin.** _Done 2026-11-19:_ sign-in attempts
      are now limited per network (hashed IP, 10 per 15 min, shared across server instances in
      the new `login-throttle` table; `src/lib/login-throttle.ts`); a successful sign-in clears
      its network's count. Payload's per-account lockout raised from 5 to 100 attempts as a
      backstop (it cannot be switched off without dropping columns the deployed code reads).
      Needs migration `20261119_063610_login_throttle` (run `pnpm migrate:live` before pushing).
      Residual risk: a guessing attack from 10+ networks can still trip the 100-attempt
      backstop for 15 minutes; the second owner account covers that.
      Original finding: `src/collections/Users.ts:19-20` locks
      the account after 5 failures for 15 minutes, and `/api/users/login` has no per-IP limit
      (`src/endpoints/throttle.ts` only covers the catalogue endpoints). Someone who knows the
      email can keep the only account locked indefinitely. Add a per-IP login throttle (a
      `beforeOperation` check for `login`, reusing `throttled()`) and consider a second owner
      account. **Effort: S**
- [-] **P1-2 Edits can stay invisible for up to 24 h.** _Won't do — not a bug (verified
  2026-11-19):_ `revalidatePath` in a Next.js 16.4 route handler only queues the
  invalidation; it is applied after the handler returns
  (`resolvePendingRevalidations` in `next/dist/server/route-modules/app-route/module.js`),
  i.e. after Payload has committed the save. The window described below cannot occur for
  admin saves. A comment in `src/hooks/revalidate.ts` records this. Scripts that change
  content outside Next.js (e.g. `media:previews:live`) do not refresh cached pages; the
  next admin save, a deploy or the day-long revalidate does.
  Original finding: `src/hooks/revalidate.ts:39-44`
  revalidates in `afterChange`, which runs _before_ the transaction commits. A visitor
  arriving in that window re-caches the old page (`revalidate = 86400`). Revalidate after
  commit (`after()` from `next/server`) and lower the fallback revalidate time. **Effort: S**
- [x] **P1-3 No automatic backups.** _Closed 2026-12-02 by owner decision: no automatic
      backups._ A nightly encrypted GitHub job was built and tested (6484616) and then
      removed at the owner's request. Backups stay manual: `pnpm backup:live`, and
      `pnpm migrate:live` backs up before every migration (docs/operations.md "Backups").
      Original finding: `docs/operations.md:116`; `scripts/backup.sh` is manual only. Add a
      scheduled GitHub Action (`pg_dump` + `backup:storage`, encrypted, stored off-site) and
      test a restore.
- [x] **P1-4 Mobile enquiry bar doesn't send the product.** _Done 2026-11-19:_ both "Enquire on
      Instagram" buttons (page and sticky bar) now copy the product's canonical link in the
      same tap (`src/components/site/EnquireLink.tsx`, synchronous copy so it works before the
      Instagram app takes over) and show "Product link copied. Paste it into your Instagram
      message." in all three languages. Still a plain link to the profile: no prefilling.
      Covered by a browser test on desktop, phone and iPad.
      Original finding: `src/components/site/ProductView.tsx:137-150`:
      the sticky bar only opens the Instagram profile, though the page asks visitors to
      "send us this product link". Copy the canonical link (with a "Link copied" toast) before
      opening Instagram, or add a share/copy button to the bar. This is the main conversion
      path on phones. **Effort: S–M**
- [x] **P1-5 Search Enter can open the wrong product.** _Done 2026-11-19:_ typing clears the
      highlighted suggestion, and Enter only opens a highlighted piece when the suggestions
      belong to the current text; otherwise it runs the search. Browser test added.
      Original finding: `src/components/site/SiteSearch.tsx:253-256`
      keeps the highlighted suggestion while the visitor keeps typing; `:162` then opens it.
      Reset `active` to -1 on change, or ignore it while loading. **Effort: S**
- [x] **P1-6 Price-range typing wipes the results.** _Done 2026-11-19:_ the price fields are
      checked in the browser with the server's rules (`parseIqd`) before anything is applied.
      An unfinished or reversed range keeps the current results and shows one polite hint
      under the price fields; the form's error box is no longer a second `role="alert"`.
      Browser test added.
      Original finding: `src/components/site/CatalogFilters.tsx:156`
      navigates 300 ms after each keystroke; a temporary min > max shows an error and hides
      the grid (`products/page.tsx:127-141`), and the alert appears twice. Validate in the form,
      keep the last good results, and announce the error once. **Effort: M**
- [x] **P1-7 Phone filter dialog.** _Done 2026-11-19:_ a sticky "Show N products" button
      (translated plural, "Updating…" while results load) replaces Apply on the phone screen;
      a change still waiting for the debounce is applied when the screen closes; the page
      behind no longer scrolls (`html:has(dialog[open])`, `overscroll-contain`). Browser test
      added.
      Original finding: `CatalogFilters.tsx:382-433`: closing within 300 ms drops the
      last change; there's no "Show N results" button; the page behind can scroll on iOS.
      Flush the pending change on close, add a results-count button, and lock scrolling
      (`html:has(dialog[open]){overflow:hidden}`). **Effort: M**
- [x] **P1-8 Home page title repeats the brand.** _Done 2026-11-19:_ the home page uses an
      absolute title ("Starlight Jewellery — Handmade jewellery and accessories"); checked by a
      browser test on the rendered `<title>`.
      Original finding: `(home)/page.tsx:48` plus the layout template
      `layout.tsx:33` → "Starlight Jewellery — … · Starlight Jewellery". Use
      `title: { absolute: … }`. Verify the rendered `<title>`. **Effort: S**
- [x] **P1-9 Category pages can't rank in Google.** _Done 2026-11-19:_ `?category=<slug>` on
      its own is now an indexable landing page: the category name as `<title>` and `<h1>`, a
      translated description, a canonical URL and hreflang alternates, listed in the sitemap
      and allowed in robots.txt. Any other filter or a second page stays `noindex`. Kept the
      query-string URL instead of a new `/products/category/<slug>` route so existing links
      (breadcrumbs, chips, shared URLs) stay canonical. Browser test added.
      Original finding: `src/app/robots.ts:13` disallows
      `/*/products?*`, and every filtered URL is `noindex` with a generic "Products" title. Make
      single-category pages indexable with their own title/h1/canonical (ideally
      `/products/category/<slug>`) and add them to the sitemap. **Effort: M**

## P2 — Medium (noticeable quality and reliability improvements)

### Visitors

- [x] **P2-1 Language switcher hidden on phones/iPad.** _Done 2026-11-19 as U10._ `SiteHeader.tsx:86-103`: Arabic and English
      visitors land on Kurdish with no visible switch. Show a compact language button in the
      mobile header. **Effort: S**
- [x] **P2-2 Bare paths 404.** `src/proxy.ts:15-18`: `/about`, `/products/x` without a locale show 404. Redirect known routes to `/{default}/…` with a 308. **Effort: S**
      _Done 2026-12-09:_ `/about`, `/contact`, `/favourites`, `/products` and `/products/…` get a 308 to `/ckb/…` with the query kept (`src/proxy.ts`). It uses the built-in default (`ckb`), not the admin's Default language setting, because the proxy has no database; `/` still follows the setting.
- [x] **P2-3 `/` waits on the database just to redirect.** `src/app/(root)/page.tsx:5-10`
      (`force-dynamic`). This is the Instagram-bio entry URL. Redirect in the proxy or cache
      the default locale. **Effort: S–M**
      _Done 2026-12-02 (F1):_ "/" is a cached redirect (`/start/home` via `src/proxy.ts`), refreshed on any admin save; it took 3.7 s on the live site.
- [x] **P2-4 Delivery fee check leaves the product page.** `ProductView.tsx:128-132`. Show the
      city fee selector (or a disclosure) on the product page. **Effort: M** — _Done 2026-11-18:
      `ProductView` embeds `DeliveryFees` (`syncUrl={false}`, `compact`) in a separate card
      beneath `#product-actions`; cities load in `Promise.all` on the product page and preview
      route, and `DeliveryCities` runs `revalidateAfterChange`/`revalidateAfterDelete`._
- [x] **P2-5 Product JSON-LD has no `offers`/breadcrumb.** `ProductView.tsx:19-30`. Add price,
      `IQD`, availability and a `BreadcrumbList` so Google shows the price (needs owner
      sign-off; the spec said no offers). **Effort: S**
      _Done 2026-12-09 (owner asked for it):_ `src/lib/site/structured-data.ts`. The offer has
      the price in IQD, `InStock` / `OutOfStock` / `BackOrder` (made to order; Google rejects `MadeToOrder`) and `NewCondition`; no offer when
      the price is 0. A `BreadcrumbList` matches the visible breadcrumb plus the product.
- [x] **P2-6 Wrong images are loaded first.** - Home grid gives 2 below-the-fold cards `fetchpriority=high` (`(home)/page.tsx:195`). - The hidden zoom-dialog photo loads eagerly at high priority on every product page
      (`ProductGallery.tsx:434-439`).
      _Done 2026-12-02 (F4):_ no eager card on the home page; the closed dialog's photo loads when opened.

      Drop both so the hero and main photo load first. **Effort: S**

- [x] **P2-7 Slideshow.** _Done 2026-12-16:_ pauses when off-screen (`IntersectionObserver`) or
      when the tab is hidden (`visibilitychange`); dot buttons are 24×24 px tap targets with a
      10 px inner dot (`globals.css`); keeps the outgoing slide mounted so pieces cross-fade
      instead of fading from blank. **Effort: S**

- [x] **P2-8 Gallery zoom.** _Done 2026-12-16:_ RTL arrow keys mirror visual direction;
      non-passive `wheel` listener stops trackpad pinch from zooming the page and scales
      smoothly with delta; horizontal swipes follow the finger live on both the main photo and
      unzoomed enlarged view. **Effort: S–M**

- [x] **P2-9 Search suggestions accessibility.** `SiteSearch.tsx`: - Options are tab stops (`:285-326`). - The list doesn't close on blur (`:134-147`). - The live region is inside the hidden list (`:347`). - Failed loads show nothing (`:120-123`). - Stale suggestions flash (`:97-99`).

      **Effort: M**
              _Done 2026-12-09:_ options are `tabindex="-1"` (focus stays in the field, Tab leaves);
              the list closes when focus leaves the field, and a mouse or finger choice no longer
              blurs it first; a polite status outside the list says "searching", how many
              suggestions there are, "no matches" or that loading failed, and a failure is also shown
              in the list ("Search for …" still works); going under two letters forgets the last
              answer, so a new search never flashes old pieces.

- [x] **P2-10 Removing the search chip resets the chosen sort.** `FilterChips.tsx:31`. Reset only
      `relevance`. Also drop `sort=relevance` from URLs without a query
      (`CatalogFilters.tsx:80-85`). **Effort: S**
      _Done 2026-12-09:_ `withoutSearch` (`lib/catalog/params.ts`) keeps price and newest
      sorts; the form's URL builder moved to `lib/catalog/form-url.ts` and never writes
      `sort=relevance` without a search (the sort box shows "newest" then).

- [x] **P2-16 Enquire opens the Instagram chat, not the profile.** _Done 2026-12-09:_ every
      "Enquire on Instagram", "Send my list" and "Message us on Instagram" button links to
      `https://ig.me/m/<handle>` (Instagram's documented chat link), derived from the
      confirmed profile URL in Shop settings (`instagramChatUrl` in `lib/shop.ts`). The footer
      handle and "Open our Instagram profile" on Contact still go to the profile. No
      prefilling, no API.
- [x] **P2-17 "Before you message us" answers.** _Done 2026-12-09:_ four questions (how to
      pay, delivery time, returns, care) on every product page and on Contact
      (`components/site/BeforeYouMessage.tsx`), each opening on its own (`<details>`, works
      without JavaScript), with the owner's answers: cash on delivery, 2–3 days, no returns,
      keep away from water and perfume and store dry. The text is in
      `src/content/before-you-message.ts`; an entry marked `draft: true` is shown with a
      "Placeholder" tag locally and on previews and left out of the live site
      (`STARLIGHT_SHOW_DRAFT_ANSWERS`, set from Netlify's `CONTEXT` in `next.config.ts`).
- [x] **P2-18 Back to the catalogue keeps filters and place.** _Done 2026-12-09:_ the catalogue
      remembers the page being looked at (filters, sort, page) and the scroll position in
      sessionStorage (`lib/site/catalogue-return.ts`, `CatalogueMemory`); the "Products" link
      in a piece's breadcrumb (`BackToCatalogue`) returns there, and the browser's Back button
      scrolls back too. Without a catalogue seen in the tab it is the full list.

### Owner / admin / reliability

- [x] **P2-11 Hook queries don't pass `req`.** _Done 2026-12-16:_ forwarded `req` in hook queries
      across `hooks/slugs.ts`, `hooks/products.ts`, `hooks/references.ts`, `DeliveryCities.ts`,
      `Users.ts` and `Media.ts` so saves and deletion checks share the current transaction and
      the 3-connection pool. **Effort: S**
- [x] **P2-12 The generated REST API is wide open.** _Done 2026-12-09:_ every
      `/api/<collection>` and `/api/globals/<slug>` read now refuses anyone but the owner
      (403); the site's own server-side reads and `/api/catalog`, `/api/favourites` and
      `/api/delivery-cities` are unchanged (`src/lib/public-api.ts`, applied to every
      collection in `payload.config.ts`, so new collections are covered too). Photo files
      at `/api/media/file/…` (disk storage only) are served only for published products and
      the logo. `maxDepth: 2`; non-owner REST reads are capped at 50 rows with no `limit=0`.
      Everything under `/api` that isn't the owner or a catalogue endpoint is limited to 60
      requests a minute per network (`src/lib/rest-throttle.ts`, 429). No migration.
      Original finding: There's no `maxDepth`, `?limit=0` returns
      everything, and there's no throttle on `/api/<collection>`; `/api/media` lists photos of
      unpublished products (`Media.ts:179`). Set `maxDepth: 2` and a default limit, and deny
      anonymous REST reads except the two public endpoints. **Effort: S**
- [x] **P2-13 Security headers.** _Done 2026-12-09:_ HSTS (one year, this host only) and a
      Content Security Policy from `src/lib/security-headers.ts`: enforced on the site,
      report-only on `/admin` (only `frame-ancestors`, `object-src` and `base-uri` are
      enforced there). The storage origin from `MEDIA_PUBLIC_BASE_URL` goes in `img-src`, so
      it must be set at build time (it already is on Netlify). Next step: enforce the full
      policy on `/admin` once the browser console shows no `[Report Only]` warnings.
      **Effort: M**
- [x] **P2-14 CI / release gaps.** _Done 2026-12-16:_ added `pnpm audit --prod --audit-level=high`
      to CI, `pnpm migrate:status` verification after `pnpm migrate` in the browser job, and
      weekly grouped `.github/dependabot.yml` for npm and GitHub Actions. **Effort: M**
- [x] **P2-15 Photos can't be deleted after appearing in old versions.** `Media.ts:144-153`
      plus 10 kept versions (`Products.ts:55`). Block deletion only for current
      drafts/published/logo, or name the product in the message. **Effort: S** — _Done 2026-12-07: blocked only by a product's
      published content, its latest draft or the logo._

## P3 — Low (polish)

- [x] **P3-1 Accessibility polish.** _Done 2026-12-16:_ darkened `--color-ink-muted` to `#675668`
      (≥ 5.4:1 on lilac panels); product cards use `h2` on catalogue/favourites pages under `h1`
      and avoid repeating the product name as image alt text; footer nav uses `footerNavigation`;
      desktop nav (`DesktopNav.tsx`) sets `aria-current="page"`; `FilterChips` uses `<section>`
      and `scroll={false}` on chip removal.
- [x] **P3-2 Metadata polish.** _Done 2026-12-16:_ `productMetadata` preserves `og:locale` and
      uses word-boundary `trimMetaDescription`; About page has a dedicated `aboutDescription`;
      `x-default` uses `defaultLocale` dynamically in `localizedAlternates` and `sitemap.ts`;
      `SiteHeader` renders crawler-visible language `<Link>`s in the Suspense fallback.
- [x] **P3-3 Phone menu** _Done 2026-12-16:_ `MobileMenu` closes on outside tap (`pointerdown`)
      and browser Back/Forward (`popstate`).
- [x] **P3-4 Theme toggle** _Done 2026-12-16:_ CSS-driven icons via `data-theme-next` set before
      paint eliminate the dark-mode icon flash, and the toggle cycles through Light, Dark, and
      Auto (follow system).
- [x] **P3-5 `searchFor.replace('{query}', …)`** _Done 2026-12-16:_ replacer callback prevents
      `$&` garbling in `SiteSearch.tsx`.
- [x] **P3-6 Slug generation** can run up to 98 sequential queries on every draft save
      (`hooks/slugs.ts:60-79`). — _Done 2026-12-16: replaced with a single prefix query and in-memory suffix selection._
- [x] **P3-7 Over-eager cache purges** on draft saves of never-published products and on every
      photo upload (`Products.ts:61`, `Media.ts:218`). — _Done 2026-12-16: `revalidateProductAfterChange`/`Delete` and `revalidateMediaAfterChange` skip purges for never-published drafts and newly uploaded unattached photos._
- [x] **P3-8 Replaced photo files** miss the one-year cache header (`hooks/mediaCache.ts:54`). — _Done 2026-12-16: `shouldApplyCacheHeaders` applies `IMMUTABLE_CACHE` on both new uploads and replaced files._
- [x] **P3-9 Admin home "drafts" count** ignores unpublished edits to published products
      (`components/admin/Home.tsx:36`). — _Done 2026-12-07: counts every product whose latest save is a draft._
- [x] **P3-10 Cache-drop signature** _Done 2026-12-16:_ `lib/site/outage.ts` derives a dedicated
      HMAC key (`starlight-outage-drop-v1`) and signs `${timestamp}.${path}` with a 5-minute TTL.
- [x] **P3-11 "Featured" has no limit.** Only 8 show on the home page, and extras are silently
      ignored (`Products.ts:162-168`). Warn the owner. — _Done 2026-12-07: "4 of the 8 featured places" under Featured, and a
      warning on the form and the admin home when more than eight are featured._
- [x] **P3-12 Stale `.next/dev/types`** makes `pnpm typecheck` fail locally after the `(home)` route
      group move. Delete `.next` (not a code bug). — _Done 2026-11-18: cleaned stale `.next` route
      types and regenerated with `next typegen`._

---

## UI — visual and buying experience (review of 19 November 2026, live site)

- [x] **U1 Photos fill their frames.** _Done 2026-11-19:_ cards, the product gallery and the
      home slideshow show the photo whole (`object-contain`, no padding) over a soft blurred
      copy of itself (`ResponsiveImage` `backdrop`, a CSS background from the upload-time
      preview), so tall phone photos no longer sit between white bars. Cards and the gallery
      are upright 4:5 frames; gallery thumbnails crop to fill. Photos are never cropped.
- [x] **U2 Bigger product photo on desktop.** _Done 2026-11-19:_ the gallery takes the larger
      column (1.3 : 1), is 4:5 up to the viewport height, and stays in view (sticky) while
      the details scroll.
- [x] **U3 Shorter phone home screen.** _Done 2026-11-19:_ on phones (< 768 px) the slideshow
      comes first, then the title and one full-width "Browse products" button (tagline,
      lead paragraph and the second Instagram button show from 640 px up); categories are one
      swipeable row; tighter page and section spacing. The first product card now starts at
      the bottom of the first screen on a 390 × 844 phone (it was about two screens down).
- [x] **U4 "Powered by Netlify" badge.** _Done 2026-11-19 by the owner:_ turned off in Netlify →
      Project configuration → General → Powered by Netlify badge (not in the code).
- [x] **U5 Less text around the buy button.** _Done 2026-11-19:_ the currency note moved into
      the delivery card (where it belongs); "Copy product link" became an icon button next to
      Enquire (same accessible name); the enquiry hint is one short line that says Enquire
      copies the link.
- [x] **U6 Share button on phones** (native share sheet). **Effort: S**
      _Done 2026-12-02:_ the icon beside Enquire opens the share sheet on phones and iPads; computers still copy.
- [x] **U7 "How ordering works" strip** (pick → message → delivery). **Effort: S**
      _Done 2026-12-02:_ three steps on the home page (`HowToOrder.tsx`), in all three languages.
- [x] **U8 Product details fields** (material, length, colour, made to order). Needs a
      migration. **Effort: M**
      _Done 2026-12-02:_ "More details (optional)" in the product form; listed on the product page when filled. Migration `20261202_113532_product_details`.
- [x] **U9 Remember the chosen delivery city.** _Done 2026-11-19:_ the last city picked (home
      or any product page) is kept in this browser (`localStorage` key `sl-city`, id only,
      `src/lib/site/city-preference.ts`) and preselected on every page in every language,
      unless the URL names a city; choosing "Select your city" forgets it.
- [x] **U10 Language button in the phone header.** _Done 2026-11-19:_ a globe button in the
      header below 1024 px (`src/components/site/LanguageMenu.tsx`) opens the three
      languages (current one ticked; Escape / outside tap closes); the languages left the
      hamburger menu. Header icon buttons are 36 px on phones so everything fits at 390 px.
      Also closes P2-1.
- [x] **U11 Category tiles with a photo; plural category names** (names are owner content).
      **Effort: S**
      _Done 2026-12-02:_ tiles show the newest available piece's cover; plural names are for the owner to edit in Categories.
- [x] **U12 "New" badge, sold-out last and faded, stock badge only when unavailable.**
      **Effort: S**
      _Done 2026-12-02:_ "New" for 21 days, unavailable faded and last in every list except search results (decisions.md).
- [x] **U13 Second photo on hover** for desktop cards. **Effort: S**
      _Done 2026-12-02:_ mouse only; never loaded on touch screens.
- [x] **U14 Favourites list** with "send my list on Instagram". **Effort: M**
      _Done 2026-12-02:_ hearts on cards and product pages, Saved page, "Send my list on Instagram" (decisions.md).
- [x] **U15 Polish:** one closing block instead of About + Enquire + footer repeats on the home
      page; shorter desktop search placeholder; bigger cards when there are few products.
      **Effort: S**
      _Done 2026-12-02:_ one closing block, "Search pieces", bigger cards when there are few.

## Admin on iPad (review of 19 November 2026)

The owner works mostly on an iPad (portrait 820 × 1180 and landscape 1180 × 820 checked).
The admin already works there; these make it feel built for a finger and for her language.

- [x] **A1 Readable yes/no in lists.** _Done 2026-11-19:_ badges "Available / Unavailable",
      "Active / Hidden" and "Featured" instead of `true` / `false`
      (`src/components/admin/BadgeCells.tsx`).
- [x] **A2 Lists fit the screen in portrait.** _Done 2026-11-19:_ below 1024 px the columns
      share the width and wrap (Payload gave each a fixed 150 px, pushing the last column off
      the edge), the bulk-selection checkboxes are hidden, Photos drops "Updated at", and the
      page can never be wider than the screen (an iPad would zoom the admin out).
- [x] **A3 Menu open in landscape.** _Done 2026-11-19:_ between 1025 and 1440 px the menu opens
      beside the page on load and when the iPad turns to landscape
      (`src/components/admin/NavOpener.tsx`); the arrow still closes it.
- [x] **A4 Header and button polish.** _Done 2026-11-19:_ the menu button no longer covers the
      breadcrumb logo; "Create New" has its label centred.
- [x] **A5 Add to Home Screen.** _Done 2026-11-19:_ `public/admin.webmanifest`, the Apple
      touch icon and `apple-mobile-web-app-*` tags: Safari → Share → Add to Home Screen opens
      the admin full screen with the Starlight icon.
- [x] **A6 Photo grid in the product form.** _Done 2026-11-29:_ the product's photos are
      large 4:5 pictures (`src/components/admin/PhotoGrid.tsx`): the first is marked
      "Cover", the others have **Make cover**, and each has 40 px buttons to move it
      earlier / later (mirrored in Arabic and Kurdish), edit its description and remove it;
      pictures can also be dragged (on an iPad: hold, then drag). Payload's own small list is
      hidden; its Create New / Choose from existing buttons and the drop zone still add photos.
- [x] **A7 Photo library as a picture grid.** _Done 2026-11-29:_ the Photos list and the
      product form's "Choose from existing" drawer show picture cards with the description
      (or "No description") instead of random file names (`MediaCardCell`, a list-only `ui`
      field, so no database change); tick boxes on the cards pick several photos at once in
      the drawer; search covers descriptions and file names.
- [x] **A8 Thumbnail in the product list.** _Done 2026-11-29:_ each product shows its cover
      photo before its title (`ProductTitleCell`).
- [x] **A9 One-tap Available / Featured switches in the product list.** _Done 2026-11-29:_
      the Available and Featured badges are switches (`QuickSwitchCell`); a tap changes a
      published product on the site at once, an unpublished one in its draft (with a note),
      and keeps any unpublished edits private (see decisions.md). Featured is now a list
      column. If the save fails the switch flips back with a message.
- [x] **A10 "Needs attention" on the admin home.** _Done 2026-11-29:_ not published (with what
      each still needs, or "ready to publish"; live pieces with unpublished changes are
      marked), shown as Unavailable (with the Available switch beside each) and recently
      edited, with cover photos and "See all" links (`NeedsAttention.tsx`). When nothing is
      waiting it says so.
- [x] **A11 Drag to reorder categories and cities.** _Done 2026-11-29:_ **Change order** above
      the Categories and Delivery cities lists opens the whole list as large rows to drag
      (hold, then drag on an iPad) or move with arrows, saved in one go
      (`ReorderList.tsx`, `POST /api/<categories|cities>/reorder`, one transaction, refuses a
      list that changed meanwhile). The sort-order number left the form and the list; new
      entries go last. Same `sortOrder` column, so no migration.
- [x] **A12 Two-column product form in landscape.** _Done 2026-11-29:_ when the form is at
      least 760 px wide (iPad in landscape with the menu open, computers) the checklist
      spans the top, the details (names one per line, category, descriptions) fill the
      left column and price and availability, then the photos (two per row, buttons two by
      two), the right one. Phones and iPads in portrait keep one column. CSS only
      (container query in custom.scss, `sl-form-*` classes on the three sections).
- [x] **A13 Stay signed in for 30 days.** _Done 2026-11-19 (owner decision):_ was 8 hours.
- [x] **A14 Admin in Arabic and Kurdish.** _Done 2026-11-19 (owner: "add Arabic and Kurdish as
      well"):_ the whole admin (Payload's own words, every label and help text, the home
      screen, checklist, photo upload and every server message) in English, العربية and
      کوردی, right to left for both, switched in the menu or on the account page. Texts in
      `src/i18n/admin/` (`en.ts`, `ar.ts`, `ckb.ts`; Payload's built-in Kurdish in
      `payload-ckb.ts`).
- [ ] **A15 Real-iPad check** of photo picking (HEIC from the Photos app, camera), dragging
      photos with a finger and the keyboard covering the Save bar. Owner, about 10 minutes;
      step-by-step list: `docs/ipad-check.md`.

## Security review (9 December 2026, live site, read-only)

No serious issue found. Fixed:

- [x] **S1 Reset emails limited per address** (3 an hour, any network). The docs claimed a
      per-address limit that was missing. _Done 2026-12-09._
- [x] **S2 "Most asked about" counts limited per network** (once per piece a day, 30 a day),
      so faked enquiries cannot inflate it or load the database. _Done 2026-12-09._
- [x] **S3 Sign-in lasts 7 days** instead of 30 (a lost device). _Done 2026-12-09._
- [x] **S4 Production refuses the example `PAYLOAD_SECRET`** (the repository is public).
      _Done 2026-12-09._

Left as they are: anyone can lock an account for 15 minutes with 100 wrong passwords from
many networks; the site's script policy allows inline scripts (Next.js); an unused
`/api/users/verify/…` answers 500 instead of 404; package advisories only in dev or
Windows tools.

## Already done well (keep it this way)

- RTL handled carefully (logical insets, mirrored swipes, LTR-isolated prices), and reduced
  motion respected everywhere.
- Thorough empty, error and outage states, with an Instagram fallback; outage renders are
  dropped from the cache.
- Uploads validated by content, with metadata stripped, random names and phone-side resizing.
- Publishing rules enforced on the server and matching the live checklist; tight access
  control (no first-register, GraphQL off, CSRF/CORS pinned).
- Filters follow the URL without overwriting the visitor's typing; everything works without
  JavaScript.

## Change log

| Date       | Item                                     | Commit        | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------- | ---------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-11-18 | P2-4, P3-12                              | 2a3b739       | Inline `DeliveryFees` on product pages with city revalidation hooks; regenerated types                                                                                                                                                                                                                                                                                                                                                                 |
| 2026-11-19 | P0-1                                     | dc0447d       | Payload 3.93 / Next 16.4.6 security upgrade, overrides, migration `payload_3_93`; typecheck, lint, 50 unit + 29 integration tests and build pass                                                                                                                                                                                                                                                                                                       |
| 2026-11-19 | P1-3 (part)                              | 668c7ce       | `.env.live` + `pnpm *:live` commands (`scripts/live.sh`): live migrate/backup/owner commands without typing connection strings; `migrate:live` backs up first. Scheduled backups still open                                                                                                                                                                                                                                                            |
| 2026-11-19 | P1-1, P1-2, P1-4                         | 4b9853d       | Per-network sign-in throttle + migration `login_throttle`; P1-2 verified not a bug (documented); Enquire buttons copy the product link with a translated confirmation. Also fixed the browser suite (failing in CI since 5848174): the pricing-block check now targets the pricing block only, not the inline delivery section. All 78 browser journeys pass locally on desktop, phone and iPad                                                        |
| 2026-11-19 | P1-5 – P1-9                              | 023de34       | Search Enter fix; price-range check in the browser; phone filter screen with "Show N products", flush on close, scroll lock; absolute home title; indexable category landing pages (title, h1, description, canonical, sitemap, robots); steadier home-slideshow browser test. 88 browser journeys pass on desktop, phone and iPad                                                                                                                     |
| 2026-11-19 | U1, U2, U5                               | 2b946ee       | Photos whole over a blurred copy of themselves in 4:5 frames (cards, gallery, slideshow); larger sticky desktop gallery; quieter buy area (icon copy button, one-line hint, currency note in the delivery card). U4 is a Netlify setting (owner action)                                                                                                                                                                                                |
| 2026-11-19 | U3, U10 (P2-1), U9                       | 872c040       | Phone home: slideshow first, one button, swipeable categories; header globe language menu; delivery city remembered per browser and shown on every product page                                                                                                                                                                                                                                                                                        |
| 2026-11-19 | A1–A5, A13, A14                          | (this commit) | Admin on iPad: list badges, lists fit portrait, menu open in landscape, header fixes, Add to Home Screen; 30-day sign-in; the admin in English, Arabic and Sorani Kurdish (right to left), switched in the menu                                                                                                                                                                                                                                        |
| 2026-11-29 | A6, A7, A8                               | 1c86275       | Product photos as large pictures with Cover / Make cover / move / edit / remove and drag; photo library and Choose-from-existing as picture cards; cover thumbnail in the product list. No migration                                                                                                                                                                                                                                                   |
| 2026-11-29 | A9, A10                                  | 6dccf64       | One-tap Available / Featured switches in the products list and on the home (pending drafts stay private); "Needs attention" on the admin home. No migration                                                                                                                                                                                                                                                                                            |
| 2026-11-29 | A11                                      | 13bf821       | Change order for categories and delivery cities: drag or arrows, saved in one go; the sort-order number left the form; new entries go last. No migration                                                                                                                                                                                                                                                                                               |
| 2026-11-29 | A12                                      | 596bc9e       | Product form in two columns when wide enough (iPad landscape, computers): details left, price and photos right. Also: no more server error on a photo's edit page (Payload rendered the photo-library card there without a photo). No migration                                                                                                                                                                                                        |
| 2026-12-02 | A8, A10 fix                              | a24e142       | Thumbnails in the product list and Needs attention were broken on the live site (a narrowed photo read lost the storage folder); they now read the whole photo record. No migration                                                                                                                                                                                                                                                                    |
| 2026-12-02 | P1-3                                     | b5dbfcc       | Nightly backup job removed (owner decision: not needed); manual `pnpm backup:live` unchanged. iPad check list `docs/ipad-check.md` kept                                                                                                                                                                                                                                                                                                                |
| 2026-12-02 | F1, F2, F4, U7, U12                      | `5985700`     | "/" and the home page served from the cache (3.7 s and ~1 s on the live site before); images in the order they are seen; "How ordering works"; "New" badge, unavailable pieces faded and last. No migration                                                                                                                                                                                                                                            |
| 2026-12-02 | U6, U11, U13, U14, U15                   | `7d85d99`     | Share sheet on phones; category tiles with a photo; second photo on hover; Saved pieces with "Send my list on Instagram"; one closing block, shorter search placeholder, bigger cards when few. No migration                                                                                                                                                                                                                                           |
| 2026-12-02 | U8                                       | `d43a3ce`     | Optional material, colour, length or size and "made to order" on products; listed on the product page and searchable. **Migration** `20261202_113532_product_details` (adds empty columns only)                                                                                                                                                                                                                                                        |
| 2026-12-02 | Translate button                         | `706fc5d`     | Admin: fill the other languages from the one written (Microsoft Translator free tier, owner only, Undo, never saved automatically). Needs `TRANSLATOR_KEY`/`TRANSLATOR_REGION` on Netlify. No migration                                                                                                                                                                                                                                                |
| 2026-12-07 | Translate button                         | `5302c18`     | Switched from Microsoft Translator to Google Gemini (free tier, no card): jewellery-aware prompt, all missing languages in one request, falls back to a second model when the daily allowance is used up. Needs `GEMINI_API_KEY` on Netlify                                                                                                                                                                                                            |
| 2026-12-07 | Suggest from photos                      | `49dd3c0`     | Product form: Gemini drafts the name and description in all three languages from the first two photos (fills empty boxes, Undo, never saved automatically, no claims about metal, stones or weight). Uses the same `GEMINI_API_KEY`. No migration                                                                                                                                                                                                      |
| 2026-12-07 | Suggest from photos                      | `df83666`     | Fix attempt after a live failure: up to 40 s per Gemini model (all models within 52 s, under the host's 60 s), and the error now shows what Gemini answered (also logged) instead of only "did not work"                                                                                                                                                                                                                                               |
| 2026-12-07 | Gemini and Claude buttons                | `b5e3e71`     | Every Translate and Suggest button comes as Gemini and Claude; the tapped one is tried first and the other answers when it fails; the message names who wrote it. Gemini Flash-Lite first (Flash did not answer within 60 s on the free tier; Suggest 42 s → 5 s, Translate 26 s → 1 s), one retry when busy, and a Sorani word and spelling guide (necklace was ملکەچ, ring أنگوستیلە). Needs `ANTHROPIC_API_KEY` on Netlify for Claude. No migration |
| 2026-12-07 | Adjust photo                             | `fbfdc5a`     | Free in-browser photo editor before upload: Auto-improve, brighter/darker, warmer (gold)/cooler (silver), more colour, turn, square/4:5, straighten, hold to compare. AI editing not used (Claude cannot edit images; Gemini image models are paid only). No migration                                                                                                                                                                                 |
| 2026-12-07 | Admin time-savers, P3-9, P3-11           | `4881f08`     | Translate the whole product (Gemini/Claude), Instagram post text with exact price and link (+ livelier AI wording), Make a similar piece (private draft, no photos), featured places counter and warning, home "waiting to be published" counts unpublished changes too. No migration                                                                                                                                                                  |
| 2026-12-07 | P2-15, forgot password, most asked about | `a91f28d`     | Old photos deletable unless in current use; "Forgot password?" emails any admin via a Gmail app password (`SMTP_USER`/`SMTP_PASS`) or Resend; anonymous "Enquire on Instagram" counts per piece per day shown as Most asked about on the admin home. **Migration** `20261207_115900_enquiry_taps` (new table only)                                                                                                                                     |
| 2026-12-07 | Forgot password for every admin          | `bace5a0`     | Gmail app password (SMTP) as the free sender that reaches every admin; Resend kept as the alternative. No migration                                                                                                                                                                                                                                                                                                                                    |
| 2026-12-09 | P2-12                                    | `8e068aa`     | Generated REST API owner-only (403 for anyone else; site reads and the three catalogue endpoints unchanged); photo files via `/api/media/file` only for published products and the logo; `maxDepth: 2`; non-owner REST reads capped at 50 rows; `/api` limited to 60 requests a minute per network for non-owners. Unit, integration (incl. real REST handler) and all 123 browser journeys pass. No migration                                         |
| 2026-12-09 | Security headers (P2-13)                 | `515a2cd`     | HSTS, Content Security Policy (enforced on the site, report-only on the admin), Cross-Origin-Opener-Policy and a tighter Permissions-Policy. Product photos, the AI buttons and Adjust photo checked with no policy warnings. No migration                                                                                                                                                                                                             |
| 2026-12-09 | P2-2, P2-5                               | `0a6f0e9`     | Product structured data gets an Offer (IQD price, availability incl. made to order) and a BreadcrumbList so Google can show prices; `/about`, `/contact`, `/favourites`, `/products…` without a language redirect (308, query kept) to `/ckb/…`. No migration                                                                                                                                                                                          |
| 2026-12-09 | P2-13 follow-up                          | `57f9c89`     | HSTS only sent when deployed (Netlify), like `upgrade-insecure-requests`, so a local run behind a self-signed HTTPS proxy never pins it. No migration                                                                                                                                                                                                                                                                                                  |
| 2026-12-09 | P2-16, P2-17, P2-18, P2-9, P2-10         | `fdf4dff`     | Enquire and Message us open the Instagram chat (ig.me) instead of the profile; "Before you message us" questions on product pages and Contact with the owner's answers (cash, 2–3 days, no returns, care); the Products link and Back return to the same filtered results and scroll position; search suggestions accessible by keyboard and screen reader, close on blur, show failures; removing the search keeps the chosen sort. No migration      |
| 2026-12-09 | S1–S4 security review                    | `1dae4d0`     | Reset emails 3/hour per address; enquiry counts once per piece per network per day and 30/day; 7-day sign-in; example secret refused in production. No migration                                                                                                                                                                                                                                                                                       |
| 2026-12-16 | Wave 1: P2-7, P2-8, P2-11, P3-6–P3-8 + UX | `05c40b3`     | Gallery live swipe follow, RTL arrow keys, non-passive pinch/wheel zoom; slideshow off-screen/tab pause, 24 px dots, cross-fade; quick price preset chips and zero-results featured recovery grid; hook queries pass `req`, single-query slug check, targeted cache revalidation, and 1-year cache headers on replaced photos. No migration                                                                                                                   |
| 2026-12-16 | Wave 2: Favourites, Recently Viewed, Admin Links | `189c598`     | Saved pieces page gains "Clear list" (with inline confirmation) and a secondary Copy list button; mobile sticky bar gains a compact Save/Heart toggle; product pages show a session-only "Recently viewed" strip (reusing `/api/favourites`, zero cookies); admin product Share section gains a one-tap "Copy customer link" bar (`کوردی` / `العربية` / `English`). No migration |
| 2026-12-16 | Wave 3: P2-14, P3-1–P3-5, P3-10           | `2592eb4`     | Accessibility polish (WCAG AA muted ink, `h2` card headings under `h1`, non-redundant card alt, footer nav label, `DesktopNav` `aria-current`, `FilterChips` `<section>` + `scroll={false}`); `MobileMenu` outside-tap & `popstate` close; `ThemeToggle` zero-flash CSS icons + Auto/system mode; `SiteSearch` `$&` fix; metadata polish (`og:locale`, word-boundary trim, `aboutDescription`, dynamic `x-default`, crawler-visible language links); timestamped derived-key outage drop token; CI `pnpm audit` + `migrate:status` + Dependabot. No migration |
| 2026-12-16 | Wave 4: Admin filters/copy, New arrivals, Saved preview | `f210d5a`     | One-tap filter tabs (*All* · *Drafts* · *Unavailable* · *Featured*) above the admin Products list (`ProductFilterTabs`); one-tap customer link copy icon beside published products in the admin list (`QuickCopyLink`); **New arrivals** quick tile on the home page category strip; collapsible **Preview message** disclosure on `/favourites`. No migration |
| 2026-12-16 | Wave 5: Modern Amethyst & Starlight UI refresh          | `360352a`     | Luminous amethyst/lilac hero & ambient page wash (midnight-plum nebula in dark mode), frosted header, drifting aura orbs, floating hero showcase card, plum-gradient CTA buttons with starlight hover sheen, product card hover lift & staggered entrance, springy heart-pop animation, upgraded "New" badge & How-to-order step cards, and progressive scroll-in `<Reveal>` for below-the-fold home sections (reduced-motion safe). No migration |
| 2026-12-16 | Wave 6: Mobile shopping flow & conversion UX            | `e7f3a0c`     | Live Saved count heart icon in mobile header (`HeaderFavouritesLink`) & inline badge in `DesktopNav`; brief frosted `SavedToast` linking straight to `/favourites`; one-tap swipeable category pills on `/products`; frosted counter pill & prev/next arrows on multi-photo main gallery frames; frosted `BackToTop` button on Home and Catalogue. No migration |
| 2026-12-16 | Wave 7: Boutique interior pages, sticky filters, velvet footer | (this commit) | Luminous `.page-banner` headers on About, Contact, and Saved; plum heart empty state on Saved; numbered Contact enquiry timeline & frosted handle chip; RTL-aware chevron breadcrumbs & 2-column `.detail-pill` spec tiles on product pages; hover-polished `BeforeYouMessage` rows; sticky desktop Filters sidebar; `.footer-velvet` midnight-plum gradient footer with gold hairline; lilac shimmer loading skeletons and opacity-only `<Reveal>` transitions (fixing hover stability). No migration |
| 2026-12-20 | Atomic sign-in and usage limits | `fff01d9` | Sign-in, reset-email and enquiry limits count in one SQL statement, so simultaneous requests cannot pass them; integration tests send them at the same moment. No migration |
| 2026-12-20 | PR 16 review documentation | `c6b0387` | Refresh the project handoff with atomic shared limits, migration compatibility and deployment verification |
| 2026-12-25 | Sale prices | `da3bafd` | Optional "Price before the sale" in the admin with a one-tap "End the sale" and an On sale tab; crossed-out old price and On sale label on cards, product pages and the home slideshow; On sale filter in the catalogue in three languages. **Migration `20261224_215625_sale_prices`** (one empty column on products and its versions), to run before deploying |
| 2026-12-25 | Draft details stay private | `0c43e7c` | Switching Available or Featured from the products list no longer publishes unpublished changes to material, colour, size or made to order. No migration |
| 2026-12-25 | Happy customers | `484cb1e` | Customer photos and short comments on the home and product pages, written by the owner in the admin; one switch above the list shows or hides the section, and it is absent when there is nothing to show. Needs migration `20261224_221808_happy_customers` on the live database before the next deploy |
| 2026-12-25 | Pages refreshed again after a save | `c1a5c09` | A public page that was being rendered while the owner saved was cached with the old content (10 of 12 checks wrong before, 0 of 12 after); the cache is now cleared a second time five seconds later |
| 2026-12-25 | Sections | `830d8a7` | The owner makes sections in the admin ("Valentine"), names them and puts pieces in or takes them out by tapping pictures. Each is a row on the home page and has its own page and link to share. Needs migration `20261224_224646_sections` on the live database before the next deploy |
