# Product Owner Roadmap — Starlight Jewellery

**Author:** Product Owner review  
**Date:** 16 December 2026  
**Baseline:** `main` at `c7be25b` (all P0, P1, UI U1–U15, and Admin A1–A14 items complete)

This document captures the next set of product, UX, and reliability improvements from two
perspectives: **shoppers browsing on phones from Instagram** and **the shop owner running
the store from an iPhone/iPad on free-tier hosting**. Existing backlog IDs from
[improvements.md](improvements.md) are cross-referenced where applicable.

---

## Wave 1 — Highest Impact (Recommended Next)

### 1. Native-feeling Jewellery Gallery & Home Slideshow (`P2-8`, `P2-7`)
- **Perspective:** Customer UX (Mobile & RTL)
- **Why it matters:** Jewellery is a visual, detail-driven purchase. Right now the product
  gallery stays static while a finger drags (no live swipe follow), RTL keyboard arrows
  move opposite to visual direction, and trackpad pinch zooms the whole browser page. On
  the home page, slideshow dots are small tap targets (< 24 px), slides fade through blank
  instead of cross-fading, and auto-rotation keeps running off-screen.
- **What changes:**
  - **ProductGallery (`src/components/site/ProductGallery.tsx`):**
    - Live finger-follow transform while swiping horizontally on the main frame and
      unzoomed enlarged view, snapping smoothly on release.
    - Mirror `ArrowLeft` / `ArrowRight` keyboard navigation in RTL (`ckb`, `ar`).
    - Prevent browser page zoom on trackpad pinch (`wheel` with `ctrlKey`) inside the
      enlarged dialog and tune wheel zoom sensitivity so inspecting details feels smooth.
  - **HeroSlideshow (`src/components/site/HeroSlideshow.tsx`, `globals.css`):**
    - Pause auto-rotation when the slideshow scrolls off-screen (`IntersectionObserver`)
      or when the tab is hidden (`visibilitychange`).
    - Increase dot tap targets to at least `24 × 24 px` (visually subtle, easy to tap).
    - Smooth cross-fade between pieces instead of fading from blank.
- **Migration needed:** No.

### 2. Backend Reliability & Faster Admin Saves (`P2-11`, `P3-6`, `P3-7`, `P3-8`)
- **Perspective:** Owner / Admin & Free-Tier Reliability
- **Why it matters:** Production runs on Supabase's free tier with a 3-connection pool.
  Several hook queries run outside the active transaction without passing `req`, slug
  generation can run up to 98 sequential queries on draft saves, every draft save or
  standalone photo upload purges the entire Netlify CDN cache unnecessarily, and replaced
  photo files miss the 1-year browser cache header.
- **What changes:**
  - Pass `req` into hook queries across `hooks/slugs.ts`, `hooks/products.ts`,
    `hooks/references.ts`, `DeliveryCities.ts`, `Users.ts`, and `Media.ts`, and map
    PostgreSQL unique-violation errors (`23505`) to friendly admin messages (`P2-11`).
  - Replace the sequential slug-collision loop with a single prefix query (`P3-6`).
  - Skip full-site `revalidatePublicPages()` on draft saves of never-published products
    and on standalone photo uploads not yet attached to a published product (`P3-7`).
  - Apply the 1-year `Cache-Control` header when a photo file is replaced (`P3-8`).
- **Migration needed:** No.

### 3. Quick Price Chips & Zero-Results Recovery on the Catalogue
- **Perspective:** Customer Discovery & Conversion (Mobile)
- **Why it matters:** Shoppers browsing on phones rarely want to type 5-digit Iraqi dinar
  amounts (`25000`, `50000`) into two text boxes. And when a search returns 0 matches,
  showing a dead-end empty screen causes shoppers to bounce back to Instagram.
- **What changes:**
  - Add one-tap **price range preset chips** (e.g., *Under 25,000*, *25,000–50,000*,
    *50,000+*) above the Min/Max inputs in `CatalogFilters.tsx` (trilingual, works with
    existing URL params `min`/`max`, no schema change).
  - When a catalogue search/filter returns 0 products, show a **"Featured pieces"**
    recovery grid below the "Clear filters" action so the shopper always sees jewellery.
- **Migration needed:** No.

---

## Wave 2 — Shopping Convenience & Owner Time-Savers

### 4. Saved Pieces ("Favourites") & Mobile Sticky Bar Polish
- **Perspective:** Customer UX
- **Why it matters:** After messaging the shop about their saved shortlist, shoppers have
  no one-tap way to clear their list. And while scrolling down a product page on a phone,
  there is no way to heart/save the piece from the sticky bottom bar.
- **What changes:**
  - Add a **"Clear list"** button (with inline confirmation) and a secondary **Copy list**
    icon button on `/favourites` (`FavouritesList.tsx`).
  - Add a compact heart (`FavouriteButton`) next to "Enquire on Instagram" in the mobile
    `StickyEnquire` bar on product pages.
- **Migration needed:** No.

### 5. "Recently Viewed" Strip on Product Pages
- **Perspective:** Customer UX (Comparison Shopping)
- **Why it matters:** Handmade jewellery shoppers compare 3–4 pieces before deciding which
  one to ask about, often without explicitly tapping the heart button.
- **What changes:**
  - Track the last 4 viewed product slugs in `sessionStorage` (zero cookies, zero server
    tracking, reusing `/api/favourites` projection).
  - Render a compact **"Recently viewed"** row beneath "More from this category" on
    product pages when the visitor has viewed other pieces in the session.
- **Migration needed:** No.

### 6. One-Tap "Copy Customer Link" in Admin Product Form
- **Perspective:** Owner / Admin Efficiency
- **Why it matters:** When replying to Instagram DMs (*"Send me the link to the silver moon
  ring in Arabic"*), the owner currently has to open the public site and switch languages
  to copy a link.
- **What changes:**
  - Add a compact **Copy customer link** bar (`کوردی` / `العربية` / `English`) on
    published products in the admin form that copies the canonical `SITE_URL` link in one
    tap.
- **Migration needed:** No.

---

## Wave 3 — Polish, Accessibility & Long-Term Hardening

### 7. Frontend Accessibility, Mobile Menu & Theme Toggle (`P3-1`, `P3-3`, `P3-4`, `P3-5`)
- Darken `--color-ink-muted` on lilac panels to pass WCAG AA ≥ 4.5:1 (`P3-1`).
- Fix `h1` → `h3` heading jump in product cards, distinct footer `<nav>` label,
  `aria-current` on desktop nav, non-redundant card image alt text, and `FilterChips`
  focus/aria polish (`P3-1`).
- Close mobile menu on outside tap or browser Back/Forward (`P3-3`).
- Fix dark-mode icon flash and add "Auto / follow system" option to `ThemeToggle` (`P3-4`).
- Fix `$&` replacement bug in `SiteSearch` (`P3-5`).

### 8. SEO Metadata & Security Hardening (`P3-2`, `P3-10`, `P2-14`)
- Preserve `og:locale` on product OpenGraph, word-boundary meta description trimming,
  dedicated About meta description, dynamic `x-default`, and crawler-visible language
  links (`P3-2`).
- Add timestamp expiration and a derived HMAC key to the outage cache-drop signature
  (`P3-10`).
- Add `pnpm audit`, Dependabot, and migration drift verification in CI (`P2-14`).
- Clean up stale "Open: PR #5" line in [CONTEXT.md](CONTEXT.md).

### 9. Owner & Maintenance Follow-ups (Separate Schedule)
- **A15:** Owner's 10-minute real-iPad walkthrough ([ipad-check.md](ipad-check.md)).
- **Admin CSP:** Promote `/admin` from `Content-Security-Policy-Report-Only` to enforced
  once console logs are verified clean.
- **Payload 3.94+:** Upgrade after updating Node to ≥ 26.13.1.

---

## Wave 4 — Storefront & Admin Power-User Polish

### 10. Admin One-Tap Filter Tabs & Quick-Copy Link in Products List
- **Perspective:** Owner / Admin Efficiency (iPad)
- **What changes:**
  - Add one-tap filter pills above the Products list (*All* · *Drafts* · *Unavailable* · *Featured*) in `ProductFilterTabs.tsx` so the owner can filter without building Payload `where` rules.
  - Add a compact one-tap **Copy customer link** icon button beside published products in `ProductTitleCell.tsx` (`QuickCopyLink.tsx`) so links can be copied directly from the list.
- **Migration needed:** No.

### 11. "New Arrivals" Quick Tile & Saved List Message Preview
- **Perspective:** Customer UX
- **What changes:**
  - Add a **New arrivals** quick tile at the start of the home page's category strip linking to `/<locale>/products?sort=newest` (zero extra vertical height on phones).
  - Add a collapsible **Preview message** disclosure on `/favourites` (`FavouritesList.tsx`) so shoppers can inspect the exact Instagram message before sending or copying.
- **Migration needed:** No.

---

## Wave 5 — Modern Amethyst & Starlight UI Refresh

### 12. Visual Polish, Purple Atmosphere & Boutique Animations
- **Perspective:** Brand & Customer UX (Light, Dark & RTL)
- **What changes:**
  - Ambient amethyst-lilac & champagne-gold radial glow on the page canvas and a frosted-glass sticky header.
  - Luminous multi-layered amethyst hero backdrop (velvet midnight-plum nebula in dark mode), slowly drifting aura orbs, frosted eyebrow pill, and gentle floating animation on the showcase jewellery card.
  - Royal plum-to-amethyst gradient primary/Instagram buttons with a diagonal starlight sheen sweep on hover and tactile press feedback.
  - Product cards gain smooth hover elevation (`-4px` lift), purple-tinted rim glow, staggered entrance animation, springy heartbeat pop when saved, and upgraded amethyst-gold **"New"** badge.
  - Upgraded **How ordering works** stepped cards with plum-gradient badges and progressive-enhancement scroll-in `<Reveal>` (`src/components/site/Reveal.tsx`) for below-the-fold home sections (disabled under `prefers-reduced-motion`).
- **Migration needed:** No.

---

## Wave 6 — Mobile Shopping Flow & Conversion UX

### 13. Saved Shortlist Visibility, Category Pills, Gallery Arrows & Back-to-Top
- **Perspective:** Customer UX (Mobile & Desktop)
- **What changes:**
  - Live saved-count heart shortcut in the header on phones/tablets (`HeaderFavouritesLink.tsx`) and live plum count pill next to `Saved` in `DesktopNav.tsx`.
  - Subtle frosted floating toast (`SavedToast.tsx`) when a shopper saves a piece, linking straight to `/favourites` to send their shortlist on Instagram.
  - One-tap horizontal swipeable category pill bar under the heading on `/products`.
  - Frosted counter pill + crisp prev/next arrow buttons on multi-photo main product gallery frames (`ProductGallery.tsx`).
  - Frosted plum **Back to top** button (`BackToTop.tsx`) on the Home and Catalogue pages after scrolling down 560 px.
- **Migration needed:** No.

---

## Wave 7 — Boutique Luxury Interior Pages, Sticky Filters & Velvet Polish

### 14. Interior Page Banners, Product Detail Tiles, Sticky Filters & Velvet Footer
- **Perspective:** Brand & Customer UX (Light, Dark & RTL)
- **What changes:**
  - Luminous amethyst-lilac `.page-banner` header cards with subtle corner sparkles on About, Contact, and Saved pages, plus a refined plum heart emblem empty state on `/favourites`.
  - Numbered plum 3-step timeline for *How to enquire* and frosted handle pill on Contact; aligned About's *Message us on Instagram* button to open `instagramChatUrl`.
  - RTL-aware chevron breadcrumbs, 2-column `.detail-pill` specification cards on Product pages, and hover-highlighted FAQ rows in `BeforeYouMessage.tsx`.
  - Sticky frosted Filters sidebar on desktop `/products` (`CatalogFilters.tsx`).
  - Velvet midnight-plum gradient footer (`.footer-velvet`) with a subtle champagne-gold top hairline and luminous logo ring (`SiteFooter.tsx`).
  - Lilac diagonal shimmer loading skeletons (`.skeleton-shimmer`) and opacity-only `<Reveal>` transitions (eliminating hover drift during scroll reveals).
- **Migration needed:** No.

---

## Execution Log

| Wave | Scope                                             | Status   | Commit |
| ---- | ------------------------------------------------- | -------- | ------ |
| 1    | Gallery/Slideshow UX (`P2-7`, `P2-8`), Reliability (`P2-11`, `P3-6`–`P3-8`), Price chips & Zero-results recovery | Done (2026-12-16) | `05c40b3` |
| 2    | Favourites & Sticky Bar polish, Recently Viewed, Admin Copy Customer Link | Done (2026-12-16) | `189c598` |
| 3    | Accessibility/Menu/Theme polish (`P3-1`, `P3-3`–`P3-5`), Metadata/CI/Security (`P3-2`, `P3-10`, `P2-14`) | Done (2026-12-16) | `2592eb4` |
| 4    | Admin product filter tabs & list quick-copy link, New arrivals quick tile, Saved list message preview | Done (2026-12-16) | `f210d5a` |
| 5    | Modern Amethyst & Starlight UI refresh: luminous purple hero/canvas, frosted header, shimmer CTAs, card lift/stagger, heart pop, scroll reveals | Done (2026-12-16) | `360352a` |
| 6    | Mobile shopping flow: live header Saved badge, Saved toast shortcut, one-tap catalogue category pills, main gallery arrows, frosted Back-to-Top | Done (2026-12-16) | `e7f3a0c` |
| 7    | Boutique interior banners (About/Contact/Saved), chevron breadcrumbs, product detail tiles, sticky desktop filters, velvet footer, shimmer skeletons & hover-stable reveals | Done (2026-12-16) | (this commit) |
