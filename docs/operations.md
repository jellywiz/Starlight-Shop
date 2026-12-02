# Operations and owner guide

## Daily owner guide (admin at `/admin`)

The admin works on a phone, an iPad and a computer. After logging in, the home screen
shows **Add a product**, the counts of products, photos, categories and delivery cities,
and a link to the public website; the menu (☰) lists the same sections. On an iPad turned
sideways the menu stays open beside the page.

**Admin language.** In the menu, under **Admin language**, choose English, العربية or کوردی;
the whole admin (buttons, labels, help texts and error messages) switches and is laid out
right to left for Arabic and Kurdish. The choice is remembered on that device (it is also on
the account page, under Language). Product content is unaffected: every product still has
its Kurdish, Arabic and English name on the same form.

**Staying signed in.** After signing in, the admin stays signed in for 30 days on that
device. Use the sign-out button at the bottom of the menu on a shared or borrowed device.

**Admin as an app on the iPad.** Open `/admin` in Safari → Share → **Add to Home Screen**.
The Starlight icon then opens the admin full screen, without Safari's address bar.

**Add a product.** Products → Create new (or Add a product on the home screen). Choose the category (create and activate it first
under Categories if missing), then enter the name and description: each has three inputs on
the same page — Sorani (کوردی), Arabic (العربية) and English — so everything is written on one
form and saved once. Further down, enter the price in whole Iraqi dinars (e.g. `25000`,
no decimals), tick **Available** if the piece can be ordered, and under Photos add the
pictures (JPEG/PNG/WebP; the first photo is the cover). The photos show as large pictures: **Make cover** moves one to the front, the arrows under each picture move it earlier or later, the pencil edits its description and × removes it from the product (the photo stays in Photos); on an iPad you can also hold a picture and drag it. **Choose from existing** shows the photo library as pictures: tap one to add it, or tick several and add them together. Photos straight from a phone camera
are fine: a large photo is reduced automatically in the browser before it is uploaded — the
panel above the file shows a preview, "Preparing…", what it was reduced to, and a progress
bar while it uploads. Photos that are already small (up to 3 MB and 20 megapixels) are sent
exactly as they are. Each picture is uploaded once and shared by all three languages; the
optional "Image description" under Media is a single text for all languages, and when it is
empty the site uses the product name in the page's language. The checklist at the top of
the form shows what Publish still needs — the languages of the name and description, a
category, photos, the price, Available ticked or unticked — and updates as you type.
**Save Draft** at any time; drafts are private. **Publish** makes the product public once
the checklist reads "Ready to publish" — if anything is still missing, the error lists
exactly which fields and languages. Use the preview button (arrow icon next to Save Draft)
to see the latest draft on the site as an administrator, then check the public page and the
Instagram action.

**Photos on the website.** Visitors swipe between a product's photos on a phone (or use the
arrows and thumbnails), and tapping a photo opens it large: pinch or double-tap to zoom,
drag to move around, swipe for the next photo; on a computer the mouse wheel zooms and the
arrow keys, `+`, `-` and `0` do the same. While a photo is still downloading its frame shows
a soft blurred version of it, made automatically when the photo was uploaded; nothing to do.

**Finding a piece.** The magnifier in the header opens a search field on phones (on a
computer the field is always there); from the second letter, matching pieces appear
underneath with their photo and price and open with a tap. On a phone the price and the
Instagram button also follow the visitor in a bar at the bottom of a product page.

**The home page's featured pieces.** Tick **Featured** on a product (under Price and
availability) and Publish: the piece joins the tile at the top of the home page, which
shows the featured pieces one after another (newest first, up to eight, changing every few
seconds; visitors can also flick through them or pause), and the Featured pieces row below
it. Untick Featured and Publish to take it out again. A featured product without a photo is
skipped by the tile.

**Change a price or availability.** Open the product, change the value, then Publish. Save
Draft alone does not change the public page. A fresh page load shows the new value.
Availability and Featured are quicker from the Products list: tap the **Available /
Unavailable** or **Featured / Not featured** switch on the product's row and it changes on
the site at once, no Publish needed (for a product that is not published yet it is saved
in its draft). Edits saved as a draft but not yet published stay private.

**Needs attention.** The admin home lists what is waiting: products not published yet
(with what each still needs), published products with unpublished changes, pieces shown as
Unavailable (with an Available switch beside each) and the latest edits.

**Hide a product.** Use the ⋮ menu → Unpublish. Unavailable products stay visible with an
"Unavailable" label; only Unpublish removes a product from the site. Deleting is possible
but keeps the images; prefer Unpublish.

**Web addresses** are automatic. A product's address (`/en/products/pink-heart-necklace`)
comes from its English name while it is a draft and is fixed from the first publication
on, so links already shared keep working even if the product is renamed. The same applies
to category addresses from the first activation. Use the preview button or the public
page's "Copy product link" to get the address.

**Categories.** Categories → Create new: enter the three names (one form) and tick
Active; a new category goes to the end of the list. To change the order, tap **Change
order** above the Categories list, hold a row and drag it (or use the arrows), then **Save
order**; the site follows at once. Only active categories with at least one published
product appear in the website's navigation and filters; empty categories can be kept for
later. Renaming updates the public label on the next request. A category used by published
products cannot be deactivated, and one used by any product (including drafts) cannot be
deleted — the error shows the product count; reassign those products first.

**Delivery fees.** Delivery cities → Create new: enter the city name in Sorani, Arabic and
English, the delivery fee in whole dinars (e.g. `5000`), then tick Active and Save. A new city
goes to the end of the list; **Change order** above the list arranges them, as for
categories. The city appears in the home page selector on the next request — no
redeployment. To change a fee, edit the city and Save. To stop showing a city, untick
Active (or delete it after confirming). A fee of `0` must be confirmed with the "free
delivery" checkbox before the city can be activated; the site then shows "Free delivery".
Fees are information only: they are never added to product prices and no total is shown.

**Shop settings.** Administration → Shop settings: public name, optional logo replacement,
the Instagram profile URL (must be an HTTPS `instagram.com` address; the handle shown on the
site is taken from it), the introduction text in all three languages and the default
language. Test the public Instagram link on a phone and on a desktop after saving.

**Difference between products and everything else.** Products have drafts: nothing changes
publicly until Publish. Categories, delivery cities and shop settings have no drafts: Save
is live on the next page request.

**Light and dark mode.** The admin follows the phone's or computer's setting until you
choose otherwise: open the menu (☰) and under **Appearance** pick Light, Dark or Auto
(Auto = follow the device again). The choice is remembered in that browser. Visitors of
the website have the same thing: the moon/sun button in the header switches the site
between light and dark and remembers the choice in their browser; until they touch it the
site follows their device. Neither choice is stored on the server, so it never needs
resetting for anyone.

**Speed.** Product pages, About and Contact are served from Netlify's cache and refreshed
automatically when you publish or change something, so they open quickly even when the
site has been idle. Every tap answers immediately — a placeholder for the home page, a
busy mark on the tapped link or photo and a thin bar at the top while a page is on its
way — and pages cross-fade into each other, the tapped photo gliding into its page. The home page and the catalogue with filters are built on every visit
and depend on the database; after a quiet spell the first visit may take a couple of
seconds while the hosting starts the site (a free uptime ping keeps it awake, see
docs/deployment.md). If everything feels slow again, check the two regions (functions and
database) described there first.

## Weekly checks (owner or maintainer)

- Netlify → Usage: stay below 70 % of the monthly credits (300 on Free). Production
  deploys cost 15 credits each.
- Supabase → Project home: database size, storage size, egress. Watch for the
  "project paused" notice: free projects pause after a week of low activity. Resume from
  the dashboard, then check the public site, the delivery selector and an admin save.
- Glance at GitHub → Actions → Daily backup: the last runs should be green (the job also
  e-mails on failure).

If Netlify credits run out the site pauses until the monthly reset or an upgrade. If
Supabase pauses, the site shows the "catalogue temporarily unavailable" message with the
Instagram fallback, and the contact page keeps working with the built-in Instagram
destination.

## Backups

**Automatic, every night.** The GitHub job "Daily backup" (`.github/workflows/backup.yml`)
runs at 05:30 Iraq time. It copies the database (products, photo records, categories,
delivery cities, settings, accounts) and every product image, checks the copy is complete,
encrypts it and keeps it on GitHub: 35 days, or 90 days for the copy taken on the 1st of
the month. To see them: GitHub → the repository → Actions → Daily backup → a run →
Artifacts. "Run workflow" on that page makes one on demand (do it before risky changes).
If a night fails GitHub e-mails the maintainer; check the run's log.

The backups are encrypted with [age](https://age-encryption.org) for the public key in
`scripts/backup-recipients.txt`. Only the matching **private key** opens them; it is on the
maintainer's Mac at `~/.config/starlight/backup-key.txt` and nowhere else. **Keep a second
copy of that file in a password manager**: without it every backup is unreadable. Never
commit it, e-mail it or paste it into chat. (The repository is public, so anyone could
download the encrypted files; they are useless without the key.)

GitHub pauses scheduled jobs in a public repository after 60 days without commits and
e-mails a warning first; re-enable it on the Actions page ("Enable workflow").

One-time setup of the job: docs/deployment.md, "Automatic backups".

**On demand from the Mac.** Requirements: `brew install libpq age` (add
`/opt/homebrew/opt/libpq/bin` to `PATH`) and a filled-in `.env.live` (docs/deployment.md,
"Maintainer commands against the live site").

```bash
pnpm backup:archive:live     # encrypted, like the nightly one: backups/starlight-backup-….tar.gz.age
pnpm backup:live             # unencrypted folder backups/<timestamp>/ (db.dump + storage/)
```

`pnpm migrate:live` takes an unencrypted backup by itself first. Plain `./scripts/backup.sh`
backs up the local development database and `media/` folder instead. Unencrypted folders
contain administrator password hashes: keep them out of the repository and delete them when
no longer needed.

**Test a backup (restore drill, once a month and after any change to the backup set-up).**
Download an artifact (it arrives as a .zip holding the `.age` file), then:

```bash
pnpm backup:verify ~/Downloads/starlight-backup-<timestamp>.tar.gz.age
```

It opens the file with the private key, restores the database into a throwaway local
database, prints the counts (products, photos, categories, cities, accounts) and checks
that every image the database refers to is in the backup, complete. Nothing live is
touched. "Restore check passed" means the backup can rebuild the shop.

To get at the files themselves (for a real restore):

```bash
age -d -i ~/.config/starlight/backup-key.txt starlight-backup-<timestamp>.tar.gz.age | tar -xz
# → <timestamp>/db.dump and <timestamp>/storage/
```

### Restore (always into an isolated project first)

1. Create a scratch Supabase project (or a local database) and an empty bucket.
2. Database:

   ```bash
   pg_restore --no-owner --no-privileges --dbname "$SCRATCH_SESSION_POOLER_URI" <timestamp>/db.dump
   ```

3. Images: with the scratch bucket's `S3_*` values in `.env`, run
   `pnpm restore:storage <timestamp>/storage`; it uploads every object under its
   original key (the `products/` prefix is part of the key).
4. Point a preview deploy at the scratch project, sign in, verify product, category and
   city counts, fees, image samples and a search. Only then switch production configuration.

Object identifiers are preserved, so restored records reconnect to their files.

## Password recovery

Email delivery is not configured, so "Forgot password" is hidden and disabled. The
maintainer resets a password with database access:

```bash
OWNER_EMAIL=owner@example.com pnpm owner:reset-password:live
```

Never edit password hashes by hand. Before changing the administrator email or rotating
credentials, make sure this recovery path (a maintainer with a working `.env.live`) still
works.

## Incident notes

- **Catalogue unavailable page**: database or storage unreachable. Check Supabase status
  and whether the project is paused; the Instagram fallback and static logo keep working.
  Product pages opened during the outage show the same state and recover by themselves on
  the next visit once the database is back; pages that were already cached keep working
  throughout.
- **"This function has crashed" on every page**: the site could not start at all. Open the
  Netlify function log (Logs → Functions → `___netlify-server-handler`). A line saying
  "cannot connect to Postgres: password authentication failed" means `DATABASE_URI`
  carries the wrong password (see docs/deployment.md "If the Netlify site is lost"); a
  line saying "Missing required environment variable" names a variable that is not set
  for the Functions scope.
- **Delivery fees show "could not load"**: same cause; the section offers Try again and
  Instagram and never shows a zero fee by mistake.
- **Uploads fail with "larger than 3 MB" / "more than 20 megapixels"**: the browser
  normally reduces a large photo before uploading, so this means the photo could not be
  read by the browser (a very old browser, or a file that is not really a JPEG/PNG/WebP).
  Export a smaller copy from the phone's gallery app and try again.
- **The photo panel stays on "Preparing…"**: the browser is still decoding a very large
  photo; on an old phone this can take several seconds. If it never finishes, reload the
  page and choose the photo again.
- **Publish refuses with missing languages**: the checklist at the top of the product form
  names them; fill the listed language inputs (name and description are the only
  per-language product fields).
- **City cannot be activated**: fill all three names and a valid whole-dinar fee; a zero
  fee needs the free-delivery confirmation.
- **Locked document**: another session is editing the same record; Payload warns about
  conflicting edits. Wait or take over the lock deliberately.
- **"Too many sign-in attempts from this network"**: 10 sign-in attempts in 15 minutes
  from the same Wi-Fi or mobile network. Wait the minutes shown, or sign in from another
  network (switch the phone from Wi-Fi to mobile data). Other networks are not affected,
  and a successful sign-in clears the count.
