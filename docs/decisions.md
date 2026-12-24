# Implementation decisions

Where the code refines or deliberately departs from the letter of the specification
(Starlight Jewellery "Website implementation" v2.0, 15 September 2026), and why. Everything
else follows the spec as written.

## Versions pinned

Payload 3.93.0, Next.js 16.4.6 (Payload's peer range), React 19.3.1, Node 22 LTS or newer
(the owner's Mac runs Node 26), pnpm 10, Tailwind CSS 4.3, PostgreSQL 17 (embedded locally;
Supabase runs 17). Exact versions are in `package.json` and `pnpm-lock.yaml`.

- **Security upgrade (2026-11-19).** Upgraded from Payload 3.89.0 / Next 16.3.5 because of
  published critical advisories (see `docs/improvements.md` P0-1).
  - **Why 3.93 and not 3.94:** Payload 3.94 requires Node `^22.23.5 || ^24.22.3 ||
    > =26.13.1`, and the maintainer's Mac runs Node 26.3. Move to 3.94 or later after
updating Node (`brew upgrade node`).
  - **Transitive packages:** three vulnerable packages that other packages depend on are
    forced to patched versions through `pnpm.overrides` (dompurify, fast-uri,
    source-map-js). Remove the overrides once the parent packages ship fixed versions.
  - **Remaining advisory:** one moderate advisory remains, in an old esbuild (≤0.24) inside
    drizzle-kit. It only affects the migration tool on the developer's machine, never
    the deployed site.
  - **Storage folder field:** the new `media._objectKey` column is only filled for
    browser-to-bucket ("client") uploads, which this project doesn't use, so server
    uploads keep the `products/<filename>` key that `generateFileURL` and
    `src/hooks/mediaCache.ts` assume. If client uploads are ever enabled, both must
    include `_objectKey` in the path.

## Converted from the Dler Camera build

The Starlight site reuses the infrastructure of the earlier Dler Camera implementation
(Payload/Next setup, security hooks, media pipeline, search normalization, translation
helpers, tests, deployment layout) and replaces the shop model. Because nothing was deployed,
the old migration was discarded and a single fresh migration creates the `starlight`
schema; the old `dler` schema, if present in a local database, is simply left untouched.

## Prices and delivery fees

- **Whole dinars stored as integers**: `priceIqd` and `feeIqd` are stored exactly as entered
  (25000), validated as safe integers in 0/1…999,999,999 on the server (also for draft
  saves, which Payload would otherwise skip) and in the admin field. Fractions, negatives,
  non-finite values and overflow are rejected before storage.
- **Display digits** (agreed with the owner): the amount is always ASCII digits with comma
  grouping and zero fraction digits, wrapped in a translated label — `IQD 25,000`,
  `25,000 دینار`, `25,000 د.ع` — inside a left-to-right isolate. Interface counts still use
  locale digits through `Intl`. Locale-aware grouping with Arabic-Indic digits was offered
  and declined so amounts read identically when switching language.
- **Zero fee** must be confirmed with a checkbox before a city can be activated; the site
  then shows "Free delivery" (never a blank or a missing amount).

### Sale prices (25 December 2026)

- `products.oldPriceIqd` (optional) is the price before the sale. `priceIqd` stays what the
  customer pays, so sorting, price filters, the Instagram text and Google's price need no
  special case.
- A piece is on sale when the old price is above the price (`isSalePrice`). The save hook
  refuses anything else, drafts included, so the `sale=1` filter only has to look for an
  old price.
- The catalogue offers "On sale" (pill, form checkbox, removable chip) only while a published
  piece is on sale. "Make a similar piece" starts at the full price.
- Sales have no dates: the owner starts and ends them by hand.

### Sections (25 December 2026)

- Collection `sections`: a name the owner chooses ("Valentine", "Gifts") and pieces put in and
  taken out by hand, in the owner's order. The owner asked for this instead of fixed occasion
  pages, so nothing about occasions is in the code. A piece keeps its one category and may be
  in any number of sections.
- Each shown section is a row on the home page, between Categories and Featured pieces (its
  first 4 pieces and "See all"), and a page of its own to share. With no published piece the row
  is left out and the page says there is nothing right now. "Change order" arranges the rows.
- The address is the English name and the section's number (`/ckb/collections/valentine-3`) and
  only the number is looked up. Categories freeze their address instead, but a section is
  meant to be renamed and reused, and an address stuck on an old occasion would be wrong. An
  old address redirects (temporarily, because a name can come back).
- Showing a section needs its name in all three languages, like a category; it can be saved
  hidden without them. Hiding keeps the pieces, for next year.
- The pieces are chosen from pictures of every product, not from Payload's drop-down list.
  Unpublished pieces can be added; visitors see them once they are published.

### Happy customers (25 December 2026)

- Collection `customers`: a photo, a comment or both, plus an optional name and the piece
  they bought. Written by the owner only, from messages the customer agreed to share;
  visitors cannot post anything, so there is nothing to moderate.
- One switch, `showCustomers` in the shop settings, hides or shows the whole section. It
  sits above the Happy customers list, where the owner works on them, and is not repeated
  in the Shop settings form. With no customer to show, nothing is rendered either way.
- A comment needs only one language. Other languages show it as written, marked with its
  own language and direction, because a customer's words are not the shop's text.
- The home page shows the first 9, a product page 3 with that piece's own customers first;
  the order comes from "Change order". An unpublished piece is never named or linked.
- No star ratings and no review data for Google: these are chosen by the shop, and Google
  does not accept a shop's own testimonials as reviews.

## Search

- The product `searchText` holds every translation of the name and description; every
  query token must appear in it. `normalizedName` holds the normalized name per language as
  separate segments so ranking can test exact and prefix matches per language.
- **Relevance ranking is done in memory** over the bounded candidate set: exact name,
  name prefix, other name match, description match; ties newest-first, then id. At the
  spec's scale (about 100 products) this is deterministic and cheap.
- The normalization table (kaf/keheh, yeh variants, alef forms, teh marbuta, heh
  doachashmee, digits, diacritics, tatweel) is unchanged from the previous build and
  documented in `src/lib/catalog/normalize.ts`; distinct Sorani letters are never folded.

## Content model

- **Categories**: activation requires all three names; deactivation is refused while a
  published product uses the category (drafts may keep it but cannot be published until
  they get an active category); deletion is refused while any product, draft included,
  uses it, and the message shows the count. Public navigation and filters list only active
  categories that have at least one published product; a URL naming a missing or inactive
  category is a distinct `CATEGORY_UNAVAILABLE` state with a Clear category action, while
  an active but empty category simply shows zero results.
- **Catalogue filter fields follow the URL** (2026-09-22). The filter form used to keep its
  own state (uncontrolled inputs), so removing a chip, Clear all or the Back button changed
  the results but left the old selection in the form. The fields are now controlled and
  mirror the results' query (`src/components/site/CatalogFilters.tsx`): when new results
  arrive from anywhere other than the form itself, the fields are reset to them; results
  for the form's own navigations never reset it, so a visitor typing faster than the
  results arrive is never interrupted (the form remembers which navigations are its own).
  The relevance sort option now appears as soon as something is typed.
- **Price filters are checked before they are applied** (2026-11-19). Typing a maximum one
  digit at a time passes through values below the minimum; each of those used to navigate,
  show an error and hide the grid. The form now runs the server's rules (`parseIqd`, min ≤
  max) in the browser: while a price is unfinished or the range is reversed, nothing is
  applied, the current results stay, and one polite hint under the price fields says what to
  fix. The server still validates every URL (typed or shared links); its error box in the
  form is no longer a second `role="alert"`.
- **Phone filter screen** (2026-11-19). It ends in a sticky "Show N products" button (the
  count of the results currently behind it, "Updating…" while new ones load) next to Clear
  filters. A change still waiting for the 300 ms debounce is applied when the screen is
  closed (✕, Escape or the button), never dropped. While any full-screen dialog is open, the
  page behind does not scroll (`html:has(dialog[open])`).
- **Category landing pages** (2026-11-19). `/<locale>/products?category=<slug>`, with no
  other parameter, is indexable when the category is listed (active, with published
  products). It has the category name as `<title>` and `<h1>`, the translated
  `meta.categoryDescription`, its own canonical URL and hreflang alternates. It is listed in
  the sitemap, and robots.txt allows it with `Allow: /*/products?category=`, which as the
  longer rule wins over `Disallow: /*/products?*`. Searches, other filters and page 2+ stay
  `noindex, follow`. The query-string address was kept instead of a new
  `/products/category/<slug>` route, so breadcrumbs, filter chips and links already shared
  stay canonical.
- **Search Enter** (2026-11-19). Typing clears the highlighted suggestion; Enter opens a
  highlighted piece only when the suggestions belong to the text in the box, otherwise it
  searches for what was typed.
- **Photos that fail to load show a Starlight placeholder with "Try again"** (2026-09-22).
  `src/components/site/ResponsiveImage.tsx` is a client component: on error (and for images
  the browser already gave up on before hydration) the same frame shows the sparkle mark,
  a translated message and a retry button that reloads the image with a `retry=N` marker so
  the failed response is not reused; thumbnails show the mark only. In product cards the
  link is an overlay over the frame rather than a wrapper, so the button is never nested
  inside a link.
- **Browser journeys run in CI on three devices** (2026-09-22). Playwright has desktop,
  phone (Pixel 7) and iPad projects — Chromium plays the iPad so one browser install covers
  local runs and CI — and the admin journeys no longer skip small screens; a journey uploads
  a photo from the product form, publishes, edits and removes the product on each device.
  The `browser` job in `.github/workflows/ci.yml` starts the embedded database, migrates,
  seeds, builds, serves the production build and runs every journey, keeping traces of
  failures as an artifact. Layout branches in the tests key off the viewport width (the
  iPad has the desktop filters but the collapsed header menu).
- **Photos are reduced in the browser before they are uploaded** (2026-09-22). A phone
  photo is 4000+ px and 5–8 MB, over the 3 MB limit, so the owner had to export a smaller
  copy by hand first. The Media form now starts with a UI field
  (`src/components/admin/PhotoPrep.tsx`; being a field of the collection it also appears in
  the upload drawer opened from the product form) that watches the chosen file in the form
  state, decodes it with `createImageBitmap(…, { imageOrientation: 'from-image' })` so a
  phone photo comes out the right way up (`<img>` fallback for older browsers), scales it
  to at most 2000 px on the long side and 20 MP, and re-encodes it until it is under 3 MB
  (`src/lib/photo-prep.ts`: JPEG at quality 0.86 → 0.80 → 0.72, then 20 % smaller, up to
  four passes; a PNG stays PNG so a transparent logo survives, then WebP, then JPEG), then
  replaces the file in the form. Photos already within the limits are sent untouched — no
  second lossy encode. The panel shows a preview, "Preparing…", what was reduced from what,
  and an upload progress bar: `fetch` cannot report upload progress, so
  `src/lib/upload-progress.ts` installs a shim that sends multipart bodies containing a
  file through an `XMLHttpRequest` (credentials and headers copied) and hands the result
  back as a `Response`; every other request keeps the browser's `fetch`. The server rules
  in `src/collections/Media.ts` are unchanged — a browser without canvas, or a file the
  browser cannot decode, still gets the same refusal — and the limits live in
  `src/lib/upload-limits.ts` so both sides read one number. Two React details cost time:
  the upload drawer hands out a new `setValue` on every render, and React StrictMode runs
  effects twice in development, so the effect keys off the file alone (the setter goes
  through `useEffectEvent`), remembers in a ref which file it is working on or produced,
  and keeps the preview object URL in a ref that is revoked only when the next file
  arrives or the panel unmounts; without this the panel sat on "Preparing" for ever
  inside the drawer.
- **The product form shows a live "ready to publish" checklist** (2026-09-22). Pressing
  Publish used to be the first moment the owner learned what was missing. The rules moved
  to `src/lib/catalog/publication.ts` (name and description in all three languages within
  their limits, a category, 1–8 photos, a whole-dinar price, availability decided) and are
  applied on both sides: the server hook in `src/hooks/products.ts` still refuses an
  incomplete publication and also checks what only the database knows (the category is
  active, every photo still exists), while the UI field at the top of the product form
  (`src/components/admin/PublishChecklist.tsx`) reads the form state with `useFormFields`
  and lists every item with what is missing in the owner's words ("missing in Kurdish,
  Arabic"), updating as they type; complete forms read "Ready to publish" or, for a
  published product, "Complete — publishing will update the website". Save Draft is never
  blocked.
- **The product gallery swipes and zooms on touch screens** (2026-09-22).
  `src/components/site/ProductGallery.tsx` had buttons and thumbnails only. The main photo
  now swipes between photos (pointer events, 40 px threshold, mirrored in RTL) and carries a
  "Photo 2 of 5" chip; the enlarged view pinches to zoom (two pointers tracked by id, up to
  4×, zooming at the point between the fingers), drags to pan while zoomed, swipes to the
  next photo when not zoomed, double-taps to 2.5× and back, and has −/+/Reset and
  phone-sized previous/next buttons; the keyboard keeps the arrows plus `+`, `-` and `0`.
  It is all pointer events on a `touch-none` stage (the main frame keeps `touch-pan-y` so
  the page still scrolls past it), so a mouse, a trackpad (the wheel zooms) and fingers
  behave alike. Playwright has no pinch API, so the phone test drives it through Chrome's
  `Input.dispatchTouchEvent`.
- **Light and dark themes on both sides, chosen by the user** (owner decision,
  2026-09-16). Every colour on the public site is a semantic Tailwind token
  (`page`, `surface`, `line`, `ink`, `heading`, `accent`, `primary`…, `src/app/(site)/globals.css`)
  with a second value under `html[data-theme='dark']`; the plum brand scale, the hero and
  the footer are the same in both, and product photos keep their white frame. The header
  moon/sun button (`src/components/site/ThemeToggle.tsx`) saves the visitor's choice in
  this browser (`localStorage` key `sl-theme`); until they choose, the site follows the
  device setting, live. An inline script in `<head>` applies the theme before the first
  paint, so there is no flash. Without JavaScript the site is light. The admin uses
  Payload's own theme support (`admin.theme: 'all'`): the Light / Dark / Auto switch in
  the menu (`src/components/admin/AppearanceSwitch.tsx`) stores the choice in Payload's
  `payload-theme` cookie, so the server renders the right theme on the next request, and
  `custom.scss` gives every semantic token a dark value. Two Payload quirks are worked
  around in `src/app/(payload)/layout.tsx` + `src/lib/admin-theme.ts`: the admin renders
  entirely in the browser (the served page is blank until its JavaScript runs), and on
  unauthenticated pages (login) Payload never applies the device setting because the
  unauthenticated client config carries no theme. So while no choice is saved the layout
  marks `<html>` with `data-theme-auto`, and a `prefers-color-scheme: dark` rule replays
  the dark variables for that case — a dark phone is dark from the first byte, login page
  included. (A `providers` component that injects a script cannot do this: scripts inside
  React components never run when rendered in the browser.)
- **Admin look and feel** (owner decision, 2026-09-16): the admin is used on a phone and an
  iPad, so it is restyled and simplified rather than left as Payload's default. The
  Starlight theme is applied through Payload's CSS variables in
  `src/app/(payload)/custom.scss` (light and dark, see the theme decision above), with
  16px inputs (no iOS zoom), 44px touch targets and one column below 768px. The dashboard is replaced
  by a task-based home (`src/components/admin/Home.tsx`: Add a product, tiles with live
  counts, View the website). Every collection and global uses `SIMPLE_DOCUMENT_VIEW`
  (`src/lib/admin.ts`): no API or Versions tabs (version history still exists for drafts
  and stays reachable through the REST API), hidden `publishedAt`/`updatedBy`, and the
  Last Modified/Created line hidden by CSS while the Draft/Published status stays. The
  product form is three stacked sections instead of tabs so nothing is hidden on a
  phone. Class names are Payload 3.89's; re-check the stylesheet after a Payload upgrade.
- **Web addresses (slugs) are generated and hidden from the admin** (owner decision,
  2026-09-16; the spec let the owner enter or change the slug by hand, with a redirect on
  change). A product's slug follows its English name while the product has never been
  published — a typo fixed while drafting fixes the address — and is frozen at the first
  publication; a category's slug is frozen at its first activation (`activatedAt`).
  Duplicates get a numeric suffix; an English name with no Latin letters gets a readable
  fallback (`item-a1b2c3`, `category-…`). Because addresses no longer change, nothing
  creates redirects any more; the Redirects collection stays for legacy rows, hidden from
  the admin menu (`src/hooks/slugs.ts`).
- **Translations are edited on one form, not through Payload locales** (owner decision,
  2026-09-16). Payload's localization made the owner switch the locale selector and save
  once per language; the spec's "complete in all three languages" rule stays, but every
  translated field (product name and description, category name, city name, About text)
  is now a group with `ckb`, `ar` and `en` inputs on the same page, saved together
  (`src/fields/translated.ts`). The public site picks the page language from the group
  (`pickTranslation`), the search fields are built from all three as before, and a
  computed `adminTitle` ("English · Kurdish") is the list and picker title. Duplicate city
  names are still refused per language, now by three unique indexes. The migration copies
  the old locale rows (including product version history) and deliberately keeps the old
  `*_locales` tables and the `_products_v.snapshot`/`published_locale` columns so the
  previously deployed build keeps working until the new one is live; drop them in the next
  schema migration (see the note in `20260916_113912_translations_on_one_form.ts`).
- **Image descriptions are one optional text per image, shared by all languages** (owner
  decision, 2026-09-16; the spec asked for alt text in all three languages). The public
  site uses the product name in the page's language when the description is empty, and
  the shop name for the logo, so every image still has language-correct alt text.
  Publishing no longer checks descriptions. (`media_locales` was kept by that migration
  for the then-live build and dropped by the next one.)
- **Delivery cities** are the Payload collection `cities` (labelled "Delivery cities") so
  that the public fixed-projection endpoint can live at `GET /api/delivery-cities` without
  colliding with Payload's generated `/api/<collection>` routes (owner only since P2-12).
  Public reads are active-only. Duplicate normalized names are rejected per language by a hook
  and by a database unique index on the localized table.
- **Slugs** are derived once from the English name (numeric suffix on collision, since
  names need not be unique) and never change automatically; a first save in Sorani or
  Arabic waits for the English name.
- **Publication completeness** and **draft-over-published** behaviour are unchanged from
  the previous build (collection hooks reading every locale; Payload versions); since
  2026-09-22 the same rules also drive the live checklist in the product form (above).
- **Shop settings** hold only name, logo, Instagram URL (validated as HTTPS `instagram.com`
  with a username path), introduction text and default locale; the handle shown on the site
  is derived from the URL. `updatedBy` is stamped on settings, categories and cities.

## Instagram and delivery UI

- **Enquire opens the chat** (2026-12-09). "Enquire on Instagram", "Send my list" and
  "Message us on Instagram" link to `https://ig.me/m/<handle>`, Instagram's own link that
  opens the conversation with the account (in the app, or on instagram.com), derived from the
  confirmed profile URL; links about the account itself (footer handle, "Open our Instagram
  profile") still go to the profile. Still no prefilling, API or tracking (spec section 8).
- **"Before you message us" text lives in a file, not the admin** (2026-12-09). The four
  questions and answers are in `src/content/before-you-message.ts` (no migration needed).
  Unconfirmed answers are marked `draft: true` and are left out of Netlify production builds,
  so placeholder text never reaches customers. Moving them into Shop settings later is
  possible if the owner wants to edit them from the phone.
- The Instagram action is a plain HTTPS link to the confirmed profile with
  `rel="noopener noreferrer external"`, `target="_blank"` and an "opens Instagram" hint. No
  prefilling, API or tracking. "Copy product link" copies the canonical URL built from
  `SITE_URL`; when the clipboard is unavailable a selectable read-only field appears.
- The home delivery selector keeps the chosen city in `?city=<id>` through
  `history.replaceState`, so the language switcher (which copies the query string)
  preserves the selection by internal id. Only an id of a currently active city is
  accepted; anything else clears the selection with the "no longer listed" message.
  Without JavaScript the same form submits as a GET to `/<locale>#delivery`.
- **Inline delivery fee lookup on product pages** (2026-11-18). The product page used to
  link "Delivery fees" to `/<locale>#delivery`, bouncing the visitor away from the piece
  they were considering. `ProductView` now embeds `DeliveryFees` (`syncUrl={false}`,
  `compact`) in a separate card beneath `#product-actions` (never inside the product
  pricing block, and never computing a total). Active cities are loaded in `Promise.all`
  alongside the product and settings, keeping the page statically cacheable; `DeliveryCities`
  runs `revalidateAfterChange`/`revalidateAfterDelete` so city or fee edits in the admin
  immediately invalidate cached product pages, and a city-query outage triggers
  `dropFromCacheAfterResponse` so a failed city lookup is never cached.
- **Prices in search results** (2026-12-09). The owner asked for Google to show prices, so
  the product page's structured data now includes an `Offer` (price in IQD, availability,
  new condition) and a `BreadcrumbList`, replacing spec section 15's "no offers". Still no
  brand, SKU, ratings, shipping or return details: only what the page shows.
- **Addresses without a language** (2026-12-09). `/about`, `/contact`, `/favourites`,
  `/products` and `/products/<slug>` redirect (308, query kept) to the `ckb` version
  instead of showing 404. Any other first segment still gets the translated 404.

## Visual design (agreed with the owner)

- White/off-white pages, the logo's dark plum (#482044) for buttons, links and accents,
  lilac panels, a plum gradient hero and a deep-plum footer, and decorative four-point
  "sparkle" stars that twinkle gently. Sparkles are `aria-hidden`, positioned with logical
  insets (so they mirror in RTL), kept away from headings and buttons, and completely
  still under `prefers-reduced-motion`. Product photos are always shown whole (contain
  sizing, never cropped). Since 2026-11-19 the space around a photo is filled with a soft
  blurred copy of the photo instead of plain white (`ResponsiveImage` `backdrop`, a CSS
  background made from the upload-time preview), and cards and the product gallery use
  upright 4:5 frames to match phone photos. Only the 64 px gallery thumbnails crop.
- **Phone home screen** (2026-11-19). Below 768 px the hero shows the slideshow first, then the
  title and one full-width "Browse products" button. The tagline, lead paragraph and second
  Instagram button appear from 640 px up; on phones Instagram is reached from the product
  pages and the contact block. Categories are one sideways-swiping row on phones.
- **Language on phones and tablets** (2026-11-19). A globe button in the header (below
  1024 px) opens the three languages, so visitors who land on the Kurdish default can switch
  in one tap. The languages are no longer inside the hamburger menu. The button's name is
  "Language: <current>" in the page's language.
- **Remembered delivery city** (2026-11-19). The last city a visitor picks is stored in their
  browser only (`localStorage` `sl-city`, the city id; no cookie, nothing sent to the server)
  and preselected in every delivery selector. A city in the URL (`?city=`) wins, an id that
  is no longer listed is ignored, and choosing the empty option forgets it.
- **Quieter buy area** (2026-11-19). Next to the price there is one main action (Enquire, which
  copies the product link), a small copy-link icon button (accessible name and tooltip "Copy
  product link") and one short hint. The note "prices are in dinars, delivery not included"
  sits at the bottom of the delivery card on product pages.
- **Logo**: the supplied raster (light, non-transparent background) is used as-is on light
  surfaces; on purple it sits in a white rounded tile. `scripts/brand-assets.ts` produces
  the website derivatives — crops and downscales only, never upscaled or recoloured. The
  favicon and header mark are a crop of the SL monogram with its stars. The copy shipped in
  this build was extracted from the specification PDF (794×845 JPEG) and should be
  replaced by the original 992×1056 file by re-running `pnpm brand:assets`.
- Fonts stay Noto Sans / Noto Sans Arabic (verified Sorani coverage); no serif display
  font was added because it would need a matching Arabic-script face.
- **Softer, more playful home page** (owner decision, 2026-09-22). The plum gradient hero
  became a pastel one — lilac to rose with a warm peach glow — that shows real pieces
  instead of the logo: every featured product with a photo (newest first, at most eight),
  one at a time on a slightly tilted white tile (mirrored in RTL) that links to the piece
  shown, so the first screen is shoppable. The tile (`src/components/site/HeroSlideshow.tsx`)
  moves on by itself every six seconds and by hand — arrows, dots, a swipe on a phone —
  and plays by the accessibility rules for auto-rotating content: it pauses while hovered
  or focused, has a pause/resume button, never rotates for visitors who prefer reduced
  motion, and announces changes only when it is not rotating. The first piece is in the
  server-rendered HTML (and is the page's priority image); only the current and the next
  photo are in the page at any time, so eight featured pieces are not eight downloads up
  front. A swipe that ends on the photo does not open the piece it landed on. Category
  chips became pastel tiles that cycle lilac / peach / mint / rose; product cards carry a
  faint surface gradient and tighter padding on phones; card corners are rounder
  (`--radius-card` 1.5rem) and there are fewer sparkles. The four pastels have muted dark
  values so dark mode keeps the same structure, and the logo stays in the header and the
  footer. Sparkles no longer declare `will-change` (dozens of compositor layers for a
  gentle twinkle cost more than they saved).
- **Product images ask for their real size** (2026-09-22). `ProductGrid` passes each card a
  `sizes` attribute that mirrors the grid's actual column formula (the catalogue grid is
  three columns beside the filters, the home grid four), so phones stop downloading the
  desktop variant; `ResponsiveImage` is keyed by its source so a swapped photo (the hero
  tile, the gallery) resets its retry state.
- **Catalogue chores** (2026-09-22): the category filter list runs one `DISTINCT` query
  (`findDistinct`) instead of reading every published product's category; Clear all is a
  client-side navigation that empties the fields at once and cancels a pending debounce,
  while staying a plain link for visitors without JavaScript; the phone menu closes when a
  link in it is tapped.

## Performance

Measured from the owner's location on 22 September 2026: a warm request for the home
page took about 1.4 s before the first byte and a cold one 2 s (plus 3 s to open the TLS
connection, which is the network, not the site); a trivial API call took 1 s; every
static file took about 0.4 s. Causes, and what was done about each:

- **The functions and the database were on different continents.** Netlify runs
  functions in Ohio by default; Supabase is in Frankfurt; a page ran 9–15 statements in
  a row, each paying the crossing. Region selection needs Netlify's Pro plan, so the
  choice (pay, or move the Supabase project to Ohio for free) is the owner's; both are
  described in docs/deployment.md with the migration steps. The code now needs far fewer
  round trips anyway: the readers in `src/lib/catalog/queries.ts` are wrapped in React's
  `cache` (a layout, its page and the page's metadata share one result instead of loading
  settings and products twice), never request totals they do not use (`pagination:
false` skips Payload's count query), and the pages load their independent parts with
  `Promise.all`. Home went from 9 statements to 7, a product page from 15 to 8, and the
  remaining ones overlap. Database connections are kept alive between invocations
  (`idleTimeoutMillis` 4 minutes in production, below the host's 350 s NAT limit) so a
  container serving several visitors does not renegotiate TLS to the pooler each time.
- **Nothing was cached** (`force-dynamic` everywhere). Product pages, About and Contact
  are now cached: rendered on first visit, stored by the CDN (`revalidate` is a day-long
  safety net; an empty `generateStaticParams` keeps the build away from the database while
  still allowing on-demand caching), and invalidated by `src/hooks/revalidate.ts` on any
  product, category, photo or settings change — one `revalidatePath` on the site layout,
  coarse on purpose. It runs again five seconds later (2026-12-25): a page already being
  rendered during a save was stored afterwards with the old content and stayed. A database failure is never frozen into
  the cache either, see "Outages on the serverless host" below. Since 2026-12-02 the home
  page and the "/" redirect are cached too (below); the catalogue listing (filters) stays
  per-request. The owner's preview
  moved to its own always-fresh route (`/products/<slug>/preview`) so the public page no
  longer reads request headers.
- **The home page and "/" from the cache** (2026-12-02). Measured on the live site: "/"
  took 3.7 s to answer (a database read just to redirect to the default language, from
  Ohio to Frankfurt) and the home page about 1 s on every visit, while cached product
  pages took 0.5 s. Both are now cached like the product pages and refreshed by the same
  hook. The home page only read the URL for `?city=` (the delivery form without
  JavaScript, a shared link); `src/proxy.ts` now sends `/<locale>?city=<id>` to a cached
  per-city copy (`/<locale>/city/<id>`, not indexed), so the plain home page reads no
  URL parameters. "/" goes to a parameter route (`/start/home`) for the same reason
  product pages have an empty `generateStaticParams`: a plain "/" page would be rendered
  at build time, when there is no database. Outage renders are dropped from the cache as
  for the other pages. With JavaScript the city remembered in the browser is shown as
  before. Locally both answer in about 2 ms from the cache.
- **Images in the order they are seen** (2026-12-02). The featured cards on the home page
  sit below the slideshow, so none is loaded eagerly any more; the enlarged-view photo in
  the product page's closed dialog loads when the dialog opens (usually from the browser
  cache, being the same file as the main photo) instead of competing with the main photo.
- **Every first visit was made twice.** `withPayload` sends `Critical-CH` on every route,
  and Chrome then restarts the navigation with the colour-scheme hint attached. The public
  site never uses the hint (its theme is set in the page), so `next.config.ts` cancels the
  header outside `/admin` and `/api`; the admin keeps Payload's behaviour.
- **Bytes.** The Arabic font shipped 770 unused presentation-form glyphs (166 KB → 77 KB,
  pixel-identical text, see src/fonts/README.md); the home page tile and the header mark
  are WebP files at the size they are displayed (130 KB + 27 KB → 12 KB + 2 KB), and the
  tile is lazy so phones, which hide it, never download it. Uploaded photos are told to
  stay in the browser for a year (`src/hooks/mediaCache.ts` rewrites each new object's
  cache metadata; names are unique and never rewritten), so returning visitors do not
  re-request them.
- **Cold starts** remain a property of the free plan; a free uptime ping every 5 minutes
  keeps the function warm (docs/deployment.md).

### Every tap answers at once (2026-09-29)

Between a tap and the next page there used to be nothing — on the free plan that can be
one or two seconds after a quiet spell — so taps felt ignored. Now:

- **Placeholders.** The home page has a `loading.tsx` (`src/app/(site)/[locale]/(home)/`)
  whose skeleton mirrors the real layout, so it appears the instant a visitor heads there
  and the content settles into place. The catalogue deliberately has none: Next shows a
  route's loading placeholder for every navigation into it, including a search-parameter
  change, which would blank the results on every keystroke in the filters; its results
  keep updating in place with "Updating results…" as before. The route group exists only
  so the placeholder applies to the home page and not to every page under `[locale]`.
- **Busy links.** `src/components/site/LinkPending.tsx` reads Next's `useLinkStatus`: a
  spinner over the tapped product photo, a dot after a tapped header, menu, pagination or
  hero link, and a thin bar along the top of the page while any of them is pending. All
  appear only after 150 ms, so an instant (prefetched) navigation never flashes; a
  navigation that lands on a placeholder ends the pending state at once, so the skeleton
  is the feedback there.
- **Route changes cross-fade and the tapped photo glides into its gallery** through
  React's `ViewTransition` (stable in React 19.3, no Next flag needed).
  `src/components/site/PageTransition.tsx` keys a boundary by the pathname — a new route
  mounts a new boundary (old page fades out, new one fades in) while a search-parameter
  change updates the same boundary with `update="none"`, because a view transition freezes
  the page for its duration and swallowed keystrokes while the results followed the
  filters (found by the typing-race test). A product's card frame and its gallery frame
  share the name `product-photo-<slug>` (`src/lib/site/transitions.ts`) with `share` only
  — `enter`, `exit` and `update` are `none`, so results changing or a photo swap in the
  gallery never start a transition. Verified: zero transitions while typing, filtering,
  hydrating or while the hero slideshow advances; exactly one per route change. Reduced
  motion disables every transition animation in CSS; browsers without the API just
  switch. The home slideshow tile is deliberately unnamed (its piece may also be in the
  Featured pieces grid, and names must be unique per page).
- **Unknown languages get a real 404 again** (`src/proxy.ts`). With a placeholder in the
  route, the shell is streamed before the page can say "not found", so `/fr`,
  `/fr/products` or `/wp-admin` would answer 200 with only a `noindex` tag — a soft 404 for
  every scanner and crawler. The proxy sends any path whose first segment is not a
  language to the default language's catch-all page, which renders the translated 404
  with the right status; the admin, the API, Next's assets, the cache-drop route and files
  are never touched. It runs as an edge function on Netlify (well within the free plan's
  allowance).

### Search, enquiry and photos on a phone (2026-10-04)

- **The header search works on phones and suggests pieces.** The magnifier used to be a
  link to the catalogue, where the visitor then had to open Filters to type. It now opens
  the search field across the header, focused (`src/components/site/SiteSearch.tsx`), and
  from the second character matching pieces appear underneath — the public catalogue API
  (`/api/catalog`, relevance order, six at most) called 200 ms after the last keystroke
  with stale answers dropped — each a row with photo, name, category and price that opens
  the piece with a tap, an arrow key or Enter; the last row runs the full catalogue
  search, which Enter does too when nothing is chosen. The same component is the inline
  field on wider screens. It is a WAI-ARIA combobox (listbox, `aria-activedescendant`),
  closes on Escape or a tap elsewhere, is a plain GET form without JavaScript, and takes
  only the strings it needs rather than the whole dictionary.
- **The enquiry stays within reach on product pages.** Below the `lg` breakpoint the price
  and "Enquire on Instagram" sit in a bar fixed to the bottom of the screen
  (`src/components/site/StickyEnquire.tsx`), with the safe-area inset respected. An
  IntersectionObserver hides it while the page's own action block is on screen, so the
  button never appears twice, and it is `inert` while hidden. The server renders it hidden
  and the page keeps bottom padding for it.
- **Photos no longer pop in from white.** Every upload now gets a blurred stand-in: a 24 px
  WebP made by sharp from the sanitized file (`src/lib/media-preview.ts`, about 300 bytes)
  stored in `media.blurDataUrl` (migration `20261004_130717_blur_previews`, a nullable
  column — the previous build ignores it) and inlined into the page through the public
  projection. `ResponsiveImage` paints it blurred behind the photo and fades it out once
  the photo has pixels (also for photos the browser finished before React attached its
  handlers). `pnpm media:previews` adds it to photos uploaded earlier, reading the 320 px
  variant from the public bucket address (`MEDIA_PUBLIC_BASE_URL`, no storage keys needed —
  the owner cannot read secret values back out of Netlify) or the local media folder; it
  skips photos that already have one. Pages cached before that run show the previews after the next publish or
  within the day-long revalidation. The field is hidden in the admin.

### Outages on the serverless host (2026-09-22)

Two things went wrong the first time the site ran against a wrong database password on
Netlify, and both are now handled:

- **The function crashed instead of showing the outage state.** Payload's Postgres adapter
  creates an `initializing` promise that it rejects — with no reason — when the first
  connection fails, and only ever awaits it when a transaction starts. When no transaction
  follows, that rejection is unhandled; `next start` merely logs it, but the serverless
  runtime treats an unhandled rejection as a crash and every request answered "This
  function has crashed". `withHandledConnectionFailure` (`src/lib/db.ts`) attaches a
  handler to that promise; every caller still receives the connection error as before.
- **Cached pages could not opt out of the cache.** The product, About and Contact pages
  used `connection()` to make an outage render per-request, but a cached (ISR) route
  rejects every such API at request time — `connection()`, `revalidatePath()` and a
  `no-store` fetch, even from `after()` — with "Dynamic server usage", which ends in a bare
  "Internal Server Error"; and a thrown error ends the same way because the error
  boundary is not used for cached renders. Now an outage render is sent normally (About
  and Contact from their built-in values, a product page as the "unavailable" state) and,
  once the response is out, `after()` asks the site's own `/site-cache/drop` route
  (`src/lib/site/outage.ts`) to invalidate that path — a route handler may call
  `revalidatePath`. The request is signed with the application secret and sent with
  Node's HTTP client (Next's `fetch` is tracked too), and only the cached public routes
  can be dropped. Verified with a wrong password under `pnpm start`: every outage render
  is a cache MISS, the first visit after the password is fixed serves the real page, and
  no unhandled rejection is logged. Pages that were already cached before an outage keep
  being served from the cache throughout it. `CatalogUnavailableError` carries a
  `digest` so the client error boundary can show the outage wording should such an error
  ever reach it from a per-request page.

## Security and operations

- First-user registration is blocked by a hook; only `pnpm owner:create` can create the
  first owner. Password reset stays disabled until an email provider exists.
- The application's tables live in the `starlight` schema created by the first migration
  (Payload marks `schemaName` as experimental; a fresh Supabase project satisfies it).
- A local `pnpm build`/`pnpm start` without S3 variables falls back to disk storage with a
  warning; on Netlify (`REQUIRE_S3_STORAGE=true`) the build fails instead.
- `/api/catalog` and `/api/delivery-cities` share a best-effort in-memory throttle; the
  free hosting plan has no platform rate limiting.
- **Public data API** (2026-12-09, P2-12). Payload's generated REST API (`/api/<collection>`,
  `/api/globals/<slug>`) is for the owner's admin only: any other HTTP read gets 403.
  Visitors' data comes from the pages and the three bounded endpoints (`/api/catalog`,
  `/api/favourites`, `/api/delivery-cities`). The rule tells requests apart by Payload's
  `req.payloadAPI` (`'REST'` over HTTP, `'local'` for the site's server-side reads), so the
  site's published/active rules are untouched. Photo files through Payload's own file
  route are served only for published products and the logo (production serves photos
  from the bucket). `maxDepth` is 2. Everything else under `/api` that isn't the owner is
  limited to 60 requests a minute per network, in memory per server instance like the
  catalogue's 120.
- **Security review fixes** (2026-12-09, owner decision after a read-only test of the live
  site; no serious issue found). Reset emails: at most 3 an hour per address from any
  network (the docs had claimed a per-address limit that did not exist), on top of the 10
  per 15 minutes per network. "Most asked about" counting: a network adds at most one count
  per piece per day and 30 a day in all, so a script faking the Origin header cannot
  inflate it or make the database do much. Both reuse the sign-in throttle table with
  scoped, hashed keys (no migration). Sign-in lasts **7 days** instead of 30, so a lost
  device stays signed in a week at most (supersedes the 30-day entry below). Production
  refuses the public example `PAYLOAD_SECRET` from `.env.example`.
- **The owner stays signed in for 30 days** (2026-11-19, owner decision; **now 7 days**, see
  "Security review fixes" above). The admin session
  was 8 hours, so on her iPad she signed in almost every day. With sign-in attempts limited
  per network, 30 days on her own device is the better balance. Signing out ends it at once.
- **The admin speaks English, Arabic and Sorani Kurdish** (2026-11-19, owner decision). The
  owner picks the language in the menu (English / العربية / کوردی) or on her account page;
  Payload keeps it in the `payload-lng` cookie, and a browser set to Arabic starts in Arabic.
  Every word the owner reads is translated: Payload's own interface (Arabic ships with
  Payload; Kurdish is ours, `src/i18n/admin/payload-ckb.ts`), every label and help text,
  the home screen, the publishing checklist, the photo upload panel and every error the
  server returns. Arabic and Kurdish are laid out right to left; English text inside them
  (English names, e-mail, the Instagram address) stays left to right. Content languages are
  unchanged: every product still has its three names on one form. When Payload is upgraded,
  new built-in words show in English until added to `payload-ckb.ts` (`pnpm typecheck` lists
  them).
- **One-tap Available and Featured keep unpublished edits private** (2026-11-29). The
  switches in the products list and on the admin home (`POST /api/products/:id/quick-switch`,
  owner only, `src/lib/quick-switch.ts`) change a published product on the site at once, and
  an unpublished one in its draft only. When a published product also has a saved,
  unpublished draft, Payload would publish that draft together with the switch; instead the
  live version is saved again with only the switch changed, then the draft is saved on top
  with the switch too, in one transaction, so pending edits stay private and are not lost.
- **No automatic backups** (2026-12-02, owner decision). A nightly encrypted backup on
  GitHub was built and tested, then removed: the owner does not want it. Backups are taken
  by hand with `pnpm backup:live`, and `pnpm migrate:live` always takes one first. The free
  Supabase plan keeps no backups of its own, so data deleted by mistake can only be
  recovered from the last manual backup.
- **Cards: "New", and unavailable pieces last and faded** (2026-12-02). A piece is "New"
  for 21 days after its first publication (`NEW_FOR_DAYS`); the label sits on the photo
  and is never shown on an unavailable piece. Available is the normal case, so cards no
  longer label it; an unavailable piece is labelled, its photo faded, and every list
  (catalogue in any sort, featured, "more from this category") shows it after the
  available ones. Search results keep pure relevance: someone typing a piece's exact name
  wants that piece. The product page still states availability either way.
- **Old photos can be deleted; forgot-password email; most asked about** (2026-12-07,
  owner decision). A photo can now be deleted unless a product's published content or
  latest saved draft, or the shop logo, uses it (the message names which); older saved
  copies no longer block it (P2-15), and the database drops their link on its own.
  **Forgot password?** emails any admin through a Gmail account's app password
  (`SMTP_USER`, `SMTP_PASS`; free, about 500 a day, no domain), chosen over Resend because
  Resend's free test sender only reaches the address its account was made with, and
  there are several admins (Resend still works with `RESEND_API_KEY` and a verified
  domain; Gmail wins when both are set). Hidden and refused with neither, as before; reset requests share the sign-in
  throttle, the link works for one hour, and the email is in all three languages.
  **Most asked about** on the admin home lists the pieces whose "Enquire on Instagram"
  was tapped most in the last 30 days: an anonymous count per piece per day (no cookies,
  no IP address, nothing about the visitor), each browser counting a piece at most once
  a day, only from the site's own pages. This relaxes spec section 8's "no tracking" for
  that one aggregate count, by the owner's choice; the Instagram link itself is
  unchanged. New table `enquiry_taps` (migration `20261207_115900_enquiry_taps`); the
  site keeps working if the count fails.
- **Admin time-savers** (2026-12-07, owner decision). On the product form:
  **Translate the whole product** (Gemini or Claude) fills every empty language of the
  name, description and details in one tap, each field from the language she wrote most
  in (English when equal: machines translate it best); one request per field, one after
  another, because the free allowance counts requests per minute. **Post text for
  Instagram** builds the name, description and price per chosen language plus the
  product's link (once published) from the form, ready to copy and editable; "Write a
  livelier version" lets the AI write only the words, never the price or link (added
  exactly by `src/lib/caption.ts`), and it may not invent metal, gems, size or offers.
  **Make a similar piece** creates a private draft from the saved piece with the same
  category, price, wording and details, but no photos, address, Featured or Available
  (a new piece starts unavailable), and opens it; it waits for unsaved changes to be
  saved so the copy never silently drops them. Under **Featured**, "4 of the 8 featured
  places are used" and a warning when more than eight are featured (only the eight
  newest show; P3-11; the admin home warns too). The home's "waiting" count now counts
  every product whose latest save is a draft, unpublished changes to live pieces
  included (P3-9), like Needs attention already did.
- **Adjust photo, in the browser, free** (2026-12-07, owner decision). After choosing a
  photo, **Adjust photo** opens a simple editor before it is uploaded: quick buttons
  (Auto-improve, Brighter, Darker, Warmer for gold, Cooler for silver, More colour, Turn),
  shape (whole photo, square, 4:5 portrait for Instagram), sliders (brightness, contrast,
  colour, warmth, straighten up to 10°, cut so no empty corners show) and hold-to-compare.
  It all runs on her device (canvas), so it is free, private and works offline; "Use this
  photo" puts the adjusted copy in the form, and adjusting again starts from the photo as
  chosen with the same settings. AI editing was considered and rejected for now: Claude
  cannot edit images, and Gemini's image models are not on the free tier (tested: every
  one refused the free key; about 3–7 US cents an edit with billing), and an AI edit can
  quietly change the piece itself, which a jewellery shop must not show. Auto-improve moves
  lightness only, the same on red, green and blue, and stretches at most about 2×: a
  per-channel stretch turned a dull gold ring red in testing (`src/lib/photo-adjust.ts`).
- **Gemini and Claude buttons** (2026-12-07, owner's request). Every AI button (Translate,
  Suggest from the photos) comes in two: one tagged Gemini, one tagged Claude. The tapped
  one is tried first; if it fails (no key, wrong key, daily allowance or credit used up,
  slow, unusable answer) the other one answers automatically, and the message says who
  wrote it ("Gemini did not answer, so Claude was used."). Gemini stays free; Claude is
  the owner's paid key (Haiku 5.5 first, Sonnet 5.5 if Haiku fails; `ANTHROPIC_MODEL`
  overrides), so a monthly spend limit belongs in the Anthropic console. Within the
  host's 60-second request limit the tapped provider gets up to 32 s when the other is
  waiting behind it. Code: `src/lib/ai` (one adapter per provider, one call that falls
  back).
  Measured with the real free key (2026-12-07): `gemini-flash-latest` gave no answer
  within 60 s (twice), `gemini-flash-lite-latest` answered in about 1 s, so Flash-Lite is
  tried first and a model that is briefly busy (HTTP 5xx) is asked once more. Without
  help, Gemini wrote "necklace" as ملکەچ ("obedient") and Kurdish words with Arabic
  letters (أڵقە); a short Sorani guide in the instructions (Kurdish alphabet only, a
  vowel starts with ئ, and the shop's words: ملوانکە, ئەنگوستیلە, بازن, گوارە…) fixed both
  (`SORANI_GUIDE` in `src/lib/translate.ts`; add words there when one comes out wrong).
- **Suggest the name and description from the photos** (2026-12-07). Under a product's
  photos: Gemini (same free key as Translate) looks at the cover and the next photo, plus
  the category and anything she already wrote, and drafts a short name and a 2–3 sentence
  description in Kurdish, Arabic and English in one request. It fills only empty boxes;
  with every box filled the button offers new wording for all, and Undo puts back what
  was there. Nothing is saved, and the checklist still needs all languages before
  publishing, so a human always reads it. The instructions forbid claiming the metal or
  its purity, real gemstones, weight, size or price ("gold-tone", "stones" instead)
  unless her own notes say so: a wrong claim on a jewellery listing is worse than a
  missing one. The server fetches the 640 px copies (small and fast) by media id; the
  browser never sends image data or URLs. Only two photos: more adds time, not accuracy.
  Shared Gemini code: `src/lib/gemini.ts`.
- **Translate button in the admin** (2026-12-02). Under every Kurdish / Arabic / English
  field: write in any one language, tap "Translate from …", and the empty languages are
  filled. When all three are filled the button only appears for the language just typed
  in, and then redoes the other two ("Redo the others from …"). Undo puts back what was
  there; nothing is saved until Save, so she reads the result first (machine Kurdish
  especially). Google Gemini on the Gemini API free tier was chosen (changed from
  Microsoft Translator, whose Azure sign-up failed for the owner): no card or billing
  account, available in Iraq, and as a language model it can be told this is a jewellery
  shop, so "ring" stays a ring and wording reads like a shop rather than a dictionary.
  One request returns every missing language. The free allowance is per day and per
  model, so the button falls back from `gemini-flash-latest` to
  `gemini-flash-lite-latest`; "latest" aliases avoid breaking when Google retires a
  model. Rejected: Google Cloud Translation (card plus a billing account that can charge),
  the unofficial free Google address (against its terms, often blocked from servers),
  DeepL (no Kurdish). The key stays on the server (`POST /api/translate`, owner only);
  no database change. Free-tier text may be used by Google to improve its products;
  acceptable for public product names and descriptions.
- **Optional product details** (2026-12-02, U8). Material, colour and length or size are
  free text per language (like the name), not fixed lists: the shop's pieces vary too
  much for a list chosen now, and free text never forces a wrong choice. One language
  is enough; the site shows it in the others until they are filled. "Made to order" is
  a tick box with a fixed sentence in each language. Only filled details are listed on
  the product page; material and colour are searchable. Closed by default in the form
  ("More details (optional)"), so adding a piece is no slower. Migration
  `20261202_113532_product_details` only adds empty columns (safe before and after it
  runs).
- **Saved pieces (favourites)** (2026-12-02, U14). A heart on every card and product
  page saves the piece in this browser only (localStorage `sl-favourites`, up to 50
  slugs, newest first): no account, no cookie, nothing about the visitor on the server.
  The Saved page (`/<locale>/favourites`, not indexed) asks `GET /api/favourites` for the
  pieces' current details, so prices and availability are always today's and unpublished
  pieces drop out. "Send my list on Instagram" copies a short message (names and links)
  and opens the profile, the same way "Enquire on Instagram" works for one piece. Listed
  in the menu and footer as "Saved"; still no cart, checkout or account.
- **Share on phones** (2026-12-02, U6). The small icon next to "Enquire on Instagram"
  opens the device's share sheet on touch screens that have one (phones, iPads), and
  copies the link on computers, as before (a computer's share menu is less useful than a
  copied link).
- **Category tiles with a photo** (2026-12-02, U11). Categories have no photo field; a
  tile shows the cover of the newest available piece in that category instead, so it
  stays current with no extra work and no migration. Plural category names are owner
  content (Categories in the admin).
- **Second photo on hover** (2026-12-02, U13). With a mouse only: touch screens neither
  display nor download it (`display: none` keeps lazy images from loading).
- **Home page ending and smaller polish** (2026-12-02, U15). About and "Message us on
  Instagram" are one closing block (the footer already repeats the note and links); the
  header search says "Search pieces" (the long wording was cut off); with three or fewer
  pieces, home/related grids use bigger cards instead of a row with empty columns.
- **"How ordering works" on the home page** (2026-12-02). Three steps (choose a piece,
  message us on Instagram, we deliver), written to match the real buttons, so a first
  visit knows the order happens in an Instagram message and that the link is copied for
  them. No payment terms are promised.
- **Admin thumbnails read the whole photo record** (2026-12-02). With Supabase storage the
  photo addresses are built when the record is read, from its file name and folder; a read
  narrowed to `url` and `sizes` returned the small copies without their `products/` folder
  (Supabase answers 400), so the product list and "Needs attention" showed broken pictures
  on the live site while local runs (files on disk, addresses stored whole) looked fine.
  Never narrow (`select`) a media read whose addresses are used.
- **Two-column product form when there is room** (2026-11-29). Decided by the form's own
  width (a CSS container query, 760 px), not the screen's: on an iPad in landscape the
  menu stays open and takes a third of the screen, so a screen-width rule would misjudge
  it. Price and availability come first on the right because they are short and changed
  most often; the photos follow. Names are one per line there, since a third of a half
  column is too narrow for a Kurdish name.
- **Categories and cities are arranged, not numbered** (2026-11-29). The owner orders them
  with **Change order** above each list instead of typing sort-order numbers. The order is
  still stored in the existing `sortOrder` column (10, 20, 30…, so no migration and the
  public queries are unchanged); Payload's own `orderable` option was not used because it
  adds a new column and needs a migration. Saving names every entry once; if the list
  changed meanwhile (another tab added one) the save is refused and the list reloads. New
  entries go to the end.
- **"Needs attention" on the admin home** (2026-11-29). Lists the products whose latest save
  is not published (new pieces with what they still need, and live pieces with unpublished
  changes), the pieces shown as Unavailable (each with the Available switch) and the latest
  edits, five per group with "See all". Products missing photos are covered by the first
  group: a product cannot be published without one.
- **Sign-in is throttled per network, not per account** (2026-11-19). Payload's lockout
  counted failures per account, so anyone who knew the owner's email could keep her locked
  out. Now every sign-in attempt is counted per network: a keyed hash of the client IP
  (`x-nf-client-connection-ip` on Netlify), never the raw address, in the hidden
  `login-throttle` table so every serverless instance sees the same count. After 10
  attempts in 15 minutes that network gets "Too many sign-in attempts from this network.
  Please wait N minutes" (HTTP 429). A successful sign-in clears its network's count.
  Payload's account lockout stays as a backstop at 100 attempts / 15 minutes. It cannot be
  set to 0: Payload would then drop the `login_attempts`/`lock_until` columns, and the
  deployed code reads them until the new version is live. The counter is written outside
  the sign-in transaction, so a failed attempt still counts.
- **The shared limits count in one database statement** (2026-12-20). Sign-in attempts,
  reset emails and enquiry counts used to read the count and then save it, so requests sent
  at the same moment could pass the limit together. `takeUses` in `src/lib/login-throttle.ts`
  now does both in a single `INSERT … ON CONFLICT … DO UPDATE` (raw SQL, because Payload's
  API has no conditional update). The limits themselves are unchanged and no migration is
  needed: the key was already unique. The in-memory `/api` throttles stay per instance.
- **Enquire copies the product link** (2026-11-19). "Enquire on Instagram" on the product
  page and in the phone bar copies the canonical product URL in the same tap, then opens the
  profile as before. The copy is synchronous (`execCommand('copy')`), because the
  asynchronous Clipboard API is often refused once the Instagram app or tab takes focus. A
  short translated confirmation follows. There is still no message prefilling and no
  Instagram API (spec section 8).
- The embedded development database is created with the user, password and database name
  found in `.env`'s `DATABASE_URI`, so a developer's existing `.env` keeps working.

## Free-tier operating notes

- Netlify free plan: 300 credits/month, 15 credits per production deploy; previews are
  unlimited. Deploy to production only at milestones.
- Supabase free plan pauses inactive projects after about a week; the spec forbids
  artificial keep-alive traffic, so a quiet week takes the catalogue offline until the
  owner resumes it. The contact page and the Instagram action keep working from built-in
  values.
