import { expect, test, type Page } from '@playwright/test'

const SAMPLE_SLUG = 'sample-star-necklace'
const INSTAGRAM = 'https://www.instagram.com/sl_.jewellery/'
/** "Enquire" and "Message us" open the chat with the shop directly (ig.me), not the profile. */
const INSTAGRAM_CHAT = 'https://ig.me/m/sl_.jewellery'
/** Instagram itself is stubbed: no external traffic from the journeys. */
const INSTAGRAM_HOSTS = /^https:\/\/(www\.instagram\.com|ig\.me)\//

const width = (page: Page) => page.viewportSize()?.width ?? 1280
/** Below Tailwind's `md` the catalogue filters live in a dialog behind a Filters button. */
const filtersInDialog = (page: Page) => width(page) < 768
/** Below `lg` the navigation and language links sit behind the Open menu button. */
const menuCollapsed = (page: Page) => width(page) < 1024

test.describe('public catalogue journeys (A01, A07, A10, A11, A22, A24)', () => {
  test('root redirects to the default language and pages carry lang/dir', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/ckb$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'ckb')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await page.goto('/en')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    // Starlight identity, no shopping UI, no phone/WhatsApp/external shop (A01).
    await expect(page.getByRole('link', { name: 'Starlight Jewellery home' })).toBeVisible()
    await expect(page.getByText(/add to cart|buy now|checkout|place order|whatsapp/i)).toHaveCount(
      0,
    )
    await expect(page.locator('a[href^="tel:"], a[href*="wa.me"]')).toHaveCount(0)
  })

  test('search, filter, open a product, copy its link and find the Instagram action (A07, A11)', async ({
    page,
    context,
  }) => {
    await page.goto('/en/products')
    if (filtersInDialog(page)) {
      await page.getByRole('button', { name: 'Filters' }).click()
      const dialog = page.getByRole('dialog')
      await dialog.getByLabel('Search products').fill('star necklace')
      await dialog.getByTestId('show-results').click()
    } else {
      const form = page.locator('aside form')
      await form.getByLabel('Search products').fill('star necklace')
      await form.getByRole('button', { name: 'Search' }).click()
    }
    await expect(page).toHaveURL(/q=star\+necklace|q=star%20necklace/)
    await expect(page.getByText(/1 product for/)).toBeVisible()
    await page.getByRole('link', { name: 'Sample star necklace' }).click()
    await expect(page).toHaveURL(new RegExp(`/en/products/${SAMPLE_SLUG}$`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sample star necklace')
    // (On the page and, on small screens, in the bottom enquiry bar.)
    await expect(page.getByText('IQD 25,000').first()).toBeVisible()
    // No delivery fee or total inside the product pricing block (spec section 2); fees live
    // in their own section further down the page.
    await expect(
      page.getByTestId('product-pricing').getByText(/delivery|IQD .*\+|total/i),
    ).toHaveCount(0)

    // The page's own action and, on small screens, the one in the bottom bar: both open the
    // chat with the confirmed account in a new tab, never an automated message.
    const enquire = page.getByRole('main').getByRole('link', { name: /Enquire on Instagram/ })
    for (const link of await enquire.all()) {
      await expect(link).toHaveAttribute('href', INSTAGRAM_CHAT)
      await expect(link).toHaveAttribute('target', '_blank')
      await expect(link).toHaveAttribute('rel', /noopener/)
    }
    expect(await enquire.count()).toBeGreaterThan(0)

    // Touch screens with a share sheet share the link (U6); computers copy it.
    const shareButton = page.getByRole('button', { name: 'Share this piece' })
    if (await shareButton.count()) {
      await page.evaluate(() => {
        const w = window as unknown as { shared?: ShareData }
        navigator.share = async (data?: ShareData) => {
          w.shared = data
        }
      })
      await shareButton.click()
      const shared = await page.evaluate(() => (window as unknown as { shared?: ShareData }).shared)
      expect(shared?.url).toBe(`http://localhost:3000/en/products/${SAMPLE_SLUG}`)
      expect(shared?.title).toBe('Sample star necklace')
    } else {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await page.getByRole('button', { name: 'Copy product link' }).click()
      await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible()
      const copied = await page.evaluate(() => navigator.clipboard.readText())
      expect(copied).toBe(`http://localhost:3000/en/products/${SAMPLE_SLUG}`)
    }

    // Delivery fees can be checked inline without leaving the product page, and never
    // alter the product price or compute an order total.
    await page.getByLabel('Your city').selectOption({ label: 'Sample city 1' })
    await expect(page.getByText('Delivery to Sample city 1: IQD 5,000')).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/en/products/${SAMPLE_SLUG}$`))
    await expect(page.getByText('IQD 25,000').first()).toBeVisible()
    await expect(page.getByText(/total/i)).toHaveCount(0)
  })

  test('switching language keeps the same product and translates the page (A10)', async ({
    page,
  }) => {
    await page.goto(`/en/products/${SAMPLE_SLUG}`)
    if (menuCollapsed(page)) {
      // Phones and tablets: the globe button in the header, never hidden in the menu.
      await page.getByRole('button', { name: 'Language: English' }).click()
    }
    await page.getByRole('link', { name: 'العربية' }).click()
    await expect(page).toHaveURL(new RegExp(`/ar/products/${SAMPLE_SLUG}$`))
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('قلادة نجمة تجريبية')
    // Same digits, translated dinar label, readable in RTL (A10).
    await expect(page.getByText('25,000 د.ع').first()).toBeVisible()
  })

  test('returning to the catalogue keeps filters in the URL', async ({ page }) => {
    await page.goto('/en/products?category=necklaces&sort=price-asc')
    await page.getByRole('link', { name: 'Sample moon necklace' }).click()
    await expect(page).toHaveURL(/sample-moon-necklace/)
    await page.goBack()
    await expect(page).toHaveURL(/category=necklaces&sort=price-asc/)
  })

  test('filter fields follow the URL when a chip is removed or Back is pressed', async ({
    page,
  }) => {
    await page.goto('/en/products')
    if (filtersInDialog(page)) {
      // Applied drafts follow the URL when the dialog is reopened.
      await page.getByRole('button', { name: 'Filters' }).click()
      const dialog = page.getByRole('dialog')
      await dialog.getByLabel('Category').selectOption('necklaces')
      await dialog.getByTestId('show-results').click()
      await expect(page).toHaveURL(/category=necklaces/)
      await page.getByRole('link', { name: /Remove filter: Category: Necklaces/ }).click()
      await expect(page).toHaveURL(/\/en\/products$/)
      await page.getByRole('button', { name: 'Filters' }).click()
      await expect(page.getByRole('dialog').getByLabel('Category')).toHaveValue('')
      return
    }
    const form = page.locator('aside form')
    const category = form.getByLabel('Category')
    const search = form.getByLabel('Search products')

    await category.selectOption('necklaces')
    await expect(page).toHaveURL(/category=necklaces/)
    await search.fill('moon')
    await expect(page).toHaveURL(/q=moon/)
    await expect(form.getByLabel('Sort by')).toHaveValue('relevance')

    // Removing a chip is a plain link: the form must follow the new results.
    await page.getByRole('link', { name: /Remove filter: Category: Necklaces/ }).click()
    await expect(page).toHaveURL(/^(?!.*category=).*q=moon/)
    await expect(category).toHaveValue('')
    await expect(search).toHaveValue('moon')
    await expect(page.getByText(/products? for .moon./)).toBeVisible()

    // Back returns to the previous results and the fields show them again.
    await page.goBack()
    await expect(page).toHaveURL(/category=necklaces/)
    await expect(category).toHaveValue('necklaces')
    await expect(search).toHaveValue('moon')

    // Clear all: everything resets, including the availability radio.
    await form.getByLabel('Unavailable', { exact: true }).check()
    await expect(page).toHaveURL(/availability=unavailable/)
    await page.getByRole('link', { name: 'Clear all' }).click()
    await expect(page).toHaveURL(/\/en\/products$/)
    await expect(search).toHaveValue('')
    await expect(category).toHaveValue('')
    await expect(form.getByLabel('All', { exact: true })).toBeChecked()
    await expect(form.getByLabel('Sort by')).toHaveValue('newest')

    // Typing slower than the debounce makes results arrive while the visitor is still
    // typing; those results must never overwrite what was typed since.
    await search.pressSequentially('sample moon', { delay: 350 })
    await expect(search).toHaveValue('sample moon')
    await expect(page).toHaveURL(/q=sample\+moon$/)
    await expect(page.getByText(/1 product for .sample moon./)).toBeVisible()
    await expect(search).toHaveValue('sample moon')
  })

  test('a photo that cannot be loaded shows a Starlight placeholder and can be retried', async ({
    page,
  }) => {
    // Storage is down: every photo request fails.
    await page.route('**/api/media/file/**', (route) => route.abort())
    await page.goto('/en/products')
    const cards = page.locator('article')
    const placeholders = page.getByRole('group', { name: 'The photo could not be loaded' })
    await expect(placeholders.first()).toBeVisible()
    expect(await placeholders.count()).toBeGreaterThan(0)
    // (Hover photos, U13, are not counted: touch screens never request them.)
    await expect(page.locator('article img:not(.card-hover-photo *)')).toHaveCount(0)
    // The card is still a working link to the product.
    await expect(
      cards.first().getByRole('link', { name: /necklace|earrings|bracelet/i }),
    ).toBeVisible()

    // Storage is back: "Try again" reloads that photo, and only that one.
    await page.unroute('**/api/media/file/**')
    const first = placeholders.first()
    await first.getByRole('button', { name: 'Try again' }).click()
    const img = cards.first().locator('img:not([data-placeholder]):not(.card-hover-photo *)')
    await expect(img).toHaveCount(1)
    await expect(img).toHaveJSProperty('complete', true)
    expect(await img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await expect(img).toHaveAttribute('src', /retry=1/)
    expect(await placeholders.count()).toBeGreaterThan(0)

    // The product page gallery gets the same treatment, in Arabic.
    await page.route('**/api/media/file/**', (route) => route.abort())
    await page.goto(`/ar/products/${SAMPLE_SLUG}`)
    const gallery = page.getByRole('region', { name: 'صور المنتج' })
    await expect(gallery.getByRole('group', { name: 'تعذّر تحميل الصورة' }).first()).toBeVisible()
    await page.unroute('**/api/media/file/**')
    await gallery.getByRole('button', { name: 'إعادة المحاولة' }).first().click()
    await expect(gallery.locator('img:not([data-placeholder])').first()).toHaveJSProperty(
      'complete',
      true,
    )
  })

  test('invalid filters show translated messages and keep typed values', async ({ page }) => {
    await page.goto('/ckb/products?min=abc&max=5')
    await expect(page.getByRole('alert').first()).toBeVisible()
    await expect(page.locator('input[name="min"]').first()).toHaveValue('abc')
  })

  test('a removed category shows the category-unavailable state with a clear action', async ({
    page,
  }) => {
    await page.goto('/en/products?category=gone&availability=available')
    await expect(page.getByRole('main').getByRole('alert')).toContainText(
      'This category is no longer available.',
    )
    await page.getByRole('link', { name: 'Clear category' }).click()
    await expect(page).toHaveURL(/\/en\/products\?availability=available$/)
    await expect(page.getByText(/^\d+ products$/)).toBeVisible()
  })

  test('product pages come from the cache, the preview route is owner-only', async ({ page }) => {
    // Two requests: the second is served without rendering (next start reports the cache
    // state; the CDN does the same in production).
    const first = await page.request.get(`/en/products/${SAMPLE_SLUG}`)
    expect(first.ok()).toBe(true)
    const second = await page.request.get(`/en/products/${SAMPLE_SLUG}`)
    expect(second.headers()['x-nextjs-cache']).toBe('HIT')
    expect(second.headers()['cache-control']).toMatch(/s-maxage=/)
    // The home page is cached the same way (F2); the catalogue depends on the URL and is
    // never cached.
    await page.request.get('/en')
    const home = await page.request.get('/en')
    expect(home.headers()['x-nextjs-cache']).toBe('HIT')
    expect(home.headers()['cache-control']).toMatch(/s-maxage=/)
    const catalogue = await page.request.get('/en/products')
    expect(catalogue.headers()['cache-control']).toMatch(/no-store/)
    // "/" is a cached redirect to the default language (F1).
    await page.request.get('/', { maxRedirects: 0 })
    const root = await page.request.get('/', { maxRedirects: 0 })
    expect(root.status()).toBe(307)
    expect(root.headers()['location']).toMatch(/\/ckb$/)
    expect(root.headers()['x-nextjs-cache']).toBe('HIT')

    // A visitor who is not the owner is sent to the public page.
    await page.goto(`/en/products/${SAMPLE_SLUG}/preview`)
    await expect(page).toHaveURL(new RegExp(`/en/products/${SAMPLE_SLUG}$`))
    await expect(page.getByRole('status')).toHaveCount(0)
  })

  test('cards mark new pieces, unavailable ones come last and faded; the home explains ordering (U12, U7)', async ({
    page,
  }) => {
    await page.goto('/en/products')
    const cards = page.locator('article.product-card')
    await expect(cards.first()).toBeVisible()
    const states = await cards.evaluateAll((all) =>
      all.map((card) => card.classList.contains('product-card--unavailable')),
    )
    // Every unavailable card comes after every available one.
    expect(states.indexOf(true)).toBeGreaterThan(-1)
    expect(states.slice(states.indexOf(true)).every(Boolean)).toBe(true)
    const unavailable = cards
      .locator('xpath=self::*[contains(@class,"product-card--unavailable")]')
      .first()
    await expect(unavailable.getByText('Unavailable')).toBeVisible()
    expect(
      Number(
        await unavailable
          .locator('img')
          .last()
          .evaluate((img) => getComputedStyle(img).opacity),
      ),
    ).toBeLessThan(1)
    // Available is the normal case: no label. Recently published sample pieces are "New".
    await expect(
      page.locator('article.product-card:not(.product-card--unavailable) .badge-available'),
    ).toHaveCount(0)
    await expect(page.locator('article.product-card .badge-new').first()).toHaveText('New')
    await expect(page.locator('.product-card--unavailable .badge-new')).toHaveCount(0)

    await page.goto('/en')
    const howTo = page.getByRole('region', { name: 'How ordering works' })
    await expect(howTo.getByRole('listitem')).toHaveCount(3)
    await expect(howTo).toContainText('Message us on Instagram')
  })

  test('a heart saves pieces to the Saved page, which sends the list to Instagram (U14)', async ({
    page,
    context,
  }) => {
    await page.goto(`/en/products/${SAMPLE_SLUG}`, { waitUntil: 'networkidle' })
    const name = (await page.getByRole('heading', { level: 1 }).textContent())?.trim() ?? ''
    const heart = page.locator('#product-actions').getByTestId('favourite-button')
    await expect(heart).toHaveAttribute('aria-pressed', 'false')
    await heart.click()
    await expect(heart).toHaveAttribute('aria-pressed', 'true')

    // Save a second piece from a catalogue card.
    await page.goto('/en/products', { waitUntil: 'networkidle' })
    const otherCard = page
      .locator('article.product-card')
      .filter({ hasNot: page.getByRole('link', { name, exact: true }) })
      .first()
    const otherName = (await otherCard.getByRole('heading').textContent())?.trim() ?? ''
    await otherCard.getByTestId('favourite-button').click()
    await expect(otherCard.getByTestId('favourite-button')).toHaveAttribute('aria-pressed', 'true')

    await page.goto('/en/favourites')
    await expect(page.getByRole('heading', { level: 1, name: 'Saved pieces' })).toBeVisible()
    const saved = page.locator('article.product-card')
    await expect(saved).toHaveCount(2)
    // Newest saved first.
    await expect(saved.nth(0)).toContainText(otherName)
    await expect(saved.nth(1)).toContainText(name)

    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await context.route(INSTAGRAM_HOSTS, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<p>Instagram</p>' }),
    )
    const send = page.getByRole('link', { name: /Send my list on Instagram/ })
    await expect(send).toHaveAttribute('href', INSTAGRAM_CHAT)
    const popup = page.waitForEvent('popup')
    await send.click()
    await (await popup).close()
    await expect(page.getByTestId('enquire-copied')).toContainText('Your list is copied')
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    expect(copied).toContain('I am interested in these pieces')
    expect(copied).toContain(`/en/products/${SAMPLE_SLUG}`)
    expect(copied).toContain(otherName)

    // Removing one from the Saved page takes it off the list at once.
    await saved.nth(0).getByTestId('favourite-button').click()
    await expect(saved).toHaveCount(1)
    await page.reload()
    await expect(page.locator('article.product-card')).toHaveCount(1)
    await saved.nth(0).getByTestId('favourite-button').click()
    await expect(page.getByText('Nothing saved yet.')).toBeVisible()
  })

  test('category tiles carry a photo; the home page ends with one closing block (U11, U15)', async ({
    page,
  }) => {
    await page.goto('/en')
    const tiles = page.locator('.category-tile')
    await expect(tiles.first()).toBeVisible()
    await expect(tiles.first().locator('.category-tile__photo img').last()).toHaveJSProperty(
      'complete',
      true,
    )
    // About and the Instagram button share one block; no second "Enquire" card.
    const about = page.getByRole('region', { name: 'About Starlight Jewellery' })
    await expect(about.getByRole('link', { name: /Message us on Instagram/ })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Enquire on Instagram' })).toHaveCount(0)
    // With a mouse, the second photo fades in over a card (U13); touch screens never load it.
    await page.goto('/en/products')
    const withSecond = page
      .locator('article.product-card')
      .filter({ has: page.locator('.card-hover-photo') })
      .first()
    const second = withSecond.locator('.card-hover-photo')
    const hasMouse = await page.evaluate(
      () => matchMedia('(hover: hover) and (pointer: fine)').matches,
    )
    if (hasMouse) {
      await expect(second).toHaveCSS('opacity', '0')
      // The page scrolls smoothly to the card, which can carry it out from under a pointer
      // that does not move; a person's hand would, so point at it again.
      await expect(async () => {
        await withSecond.hover()
        await expect(second).toHaveCSS('opacity', '1', { timeout: 1_000 })
      }).toPass({ timeout: 10_000 })
    } else {
      await expect(second).toHaveCSS('display', 'none')
    }
    // The header search has a short placeholder.
    await expect(page.locator('header input[type="search"]').first()).toHaveAttribute(
      'placeholder',
      'Search pieces',
    )
  })

  test('a product page lists the optional details the owner filled (U8)', async ({ page }) => {
    await page.goto(`/en/products/${SAMPLE_SLUG}`)
    await expect(page.getByTestId('product-pricing')).toContainText('Made to order')
    const details = page.getByTestId('product-details')
    await expect(details.getByRole('heading', { name: 'Details' })).toBeVisible()
    await expect(details).toContainText('Material')
    await expect(details).toContainText('925 silver')
    await expect(details).toContainText('45 cm chain')
    // Nothing filled, nothing listed.
    await expect(details).not.toContainText('Colour')
    await page.goto('/ar/products/sample-moon-necklace')
    await expect(page.getByTestId('product-details')).toHaveCount(0)
    // The details are searchable.
    await page.goto('/en/products?q=silver')
    await expect(page.getByRole('link', { name: 'Sample star necklace' })).toBeVisible()
  })

  test('every tap answers at once: placeholders, a busy dot and bar, a spinner on the card', async ({
    page,
  }) => {
    // Slow every page payload down (prefetches included) so the feedback has to show.
    await page.route(/[?&]_rsc=/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900))
      await route.continue()
    })
    await page.addInitScript(() => {
      const w = window as unknown as { __viewTransitions: number }
      w.__viewTransitions = 0
      const original = document.startViewTransition?.bind(document)
      if (original) {
        document.startViewTransition = ((callback: () => void) => {
          w.__viewTransitions += 1
          return original(callback)
        }) as typeof document.startViewTransition
      }
    })
    const header = page.getByRole('banner')
    const openMenu = async () => {
      if (menuCollapsed(page)) {
        await header.getByRole('button', { name: 'Open menu' }).click()
      }
    }

    // Product → home: the home page is cached, so it is prefetched whole and appears
    // without a placeholder (F2); if it ever is not, the placeholder shows instead.
    // (networkidle: the page must be hydrated, or the link is a plain browser navigation.)
    await page.goto(`/en/products/${SAMPLE_SLUG}`, { waitUntil: 'networkidle' })
    await openMenu()
    await header.getByRole('link', { name: 'Home', exact: true }).click()
    await expect(
      page.getByTestId('hero-slideshow').or(page.getByTestId('home-skeleton')).first(),
    ).toBeVisible()
    await expect(page.getByTestId('hero-slideshow')).toBeVisible({ timeout: 10000 })
    await expect(page.getByTestId('home-skeleton')).toHaveCount(0)

    // Home → catalogue: the header link shows a busy dot and the top bar runs.
    await openMenu()
    const products = header.getByRole('link', { name: 'Products', exact: true })
    await products.click()
    await expect(page.locator('.nav-progress--on')).toHaveCount(1)
    if (!menuCollapsed(page)) {
      // The phone menu closes on tap, so its dot is never on screen; the bar serves there.
      await expect(products.locator('.link-dot--on')).toHaveCount(1)
    }
    await expect(page.locator('article.product-card').first()).toBeVisible({ timeout: 10000 })
    await expect(page.locator('.nav-progress--on')).toHaveCount(0)
    // Let the page cross-fade finish: the page does not take input while it runs.
    await page.waitForTimeout(400)

    // Catalogue → product: a spinner on the tapped card until the gallery shows. The last
    // card sits below the fold, so its page has not been prefetched when it is tapped; if
    // a prefetch does win the race the page is simply there at once, which is also fine.
    const card = page
      .locator('article.product-card')
      .filter({ hasNot: page.locator(`a[href$="/${SAMPLE_SLUG}"]`) })
      .last()
    await card.scrollIntoViewIfNeeded()
    await card.locator('a.absolute').click({ force: true })
    const gallery = page.locator('section[aria-label="Product photos"]')
    await expect(card.locator('.link-spinner').or(gallery).first()).toBeVisible()
    await expect(gallery).toBeVisible({ timeout: 10000 })
    if (await page.evaluate(() => typeof document.startViewTransition === 'function')) {
      // The page cross-fades and the tapped photo glides into the gallery.
      expect(
        await page.evaluate(
          () => (window as unknown as { __viewTransitions: number }).__viewTransitions,
        ),
      ).toBeGreaterThan(0)
    }
  })

  test('the header search suggests pieces as the visitor types and opens them (A07)', async ({
    page,
  }) => {
    await page.goto('/en/about')
    const header = page.getByRole('banner')
    const input = header.getByRole('combobox', { name: 'Search products' })
    if (width(page) < 640) {
      // On a phone the magnifier opens the field across the header, already focused.
      await header.getByRole('link', { name: 'Search products' }).click()
      await expect(input).toBeFocused()
    } else {
      await input.click()
    }
    const list = header.getByRole('listbox', { name: 'Suggestions' })
    await input.pressSequentially('moon', { delay: 30 })
    const piece = list.getByRole('option', { name: /Sample moon necklace/ })
    await expect(piece).toBeVisible()
    await expect(piece).toContainText('IQD 32,000')
    await expect(list.getByRole('option', { name: 'Search for “moon”' })).toBeVisible()

    // Arrow keys move the choice; Enter opens the chosen piece without a page reload.
    await input.press('ArrowDown')
    await expect(input).toHaveAttribute('aria-activedescendant', /option-0$/)
    await input.press('Enter')
    await expect(page).toHaveURL(/\/en\/products\/sample-moon-necklace$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sample moon necklace')

    // Nothing matching says so, and Enter alone runs the full catalogue search.
    if (width(page) < 640) {
      await header.getByRole('link', { name: 'Search products' }).click()
    }
    await input.fill('zzzz')
    await expect(list.getByText('No matches yet')).toBeVisible()
    await input.press('Enter')
    await expect(page).toHaveURL(/\/en\/products\?q=zzzz$/)
    await expect(page.getByText('No products for “zzzz”')).toBeVisible()
  })

  test('Enter searches for the new text even if an older suggestion was highlighted (P1-5)', async ({
    page,
  }) => {
    await page.goto('/en/about')
    const header = page.getByRole('banner')
    const input = header.getByRole('combobox', { name: 'Search products' })
    if (width(page) < 640) {
      await header.getByRole('link', { name: 'Search products' }).click()
    } else {
      await input.click()
    }
    const list = header.getByRole('listbox', { name: 'Suggestions' })
    await input.pressSequentially('moon', { delay: 30 })
    await expect(list.getByRole('option', { name: /Sample moon necklace/ })).toBeVisible()
    await input.press('ArrowDown')
    await expect(input).toHaveAttribute('aria-activedescendant', /option-0$/)
    // Typing more forgets the highlighted piece; Enter right away runs the new search.
    await input.pressSequentially(' ring')
    await expect(input).not.toHaveAttribute('aria-activedescendant', /option-/)
    await input.press('Enter')
    await expect(page).toHaveURL(/\/en\/products\?q=moon(\+|%20)ring$/)
  })

  test('typing a price range never wipes the results; the hint says what to fix (P1-6)', async ({
    page,
  }) => {
    await page.goto('/en/products?min=10000')
    const scope = filtersInDialog(page) ? page.getByRole('dialog') : page.locator('aside form')
    if (filtersInDialog(page)) {
      await page.getByRole('button', { name: 'Filters' }).click()
    }
    const grid = page.getByRole('link', { name: 'Sample star necklace' })
    await expect(grid).toBeAttached()
    // Typing a maximum digit by digit passes through "1", "15", …: below the minimum.
    await scope.getByLabel('Maximum price').pressSequentially('15', { delay: 50 })
    await expect(scope.getByTestId('price-hint')).toHaveText(
      'The minimum price must not be greater than the maximum price.',
    )
    await page.waitForTimeout(600)
    await expect(page).toHaveURL(/\/en\/products\?min=10000$/)
    await expect(grid).toBeAttached()
    // (Next.js's own route announcer is an alert too, so look inside the page content.)
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0)
    // Mobile waits for explicit application; desktop still updates automatically.
    await scope.getByLabel('Maximum price').pressSequentially('000', { delay: 30 })
    await expect(scope.getByTestId('price-hint')).toHaveText('')
    if (filtersInDialog(page)) {
      await scope.getByTestId('show-results').click()
    }
    await expect(page).toHaveURL(/min=10000&max=15000/)
  })

  test('phone filters apply only on submit and discard closed drafts', async ({ page }) => {
    test.skip(!filtersInDialog(page), 'The filter screen is a phone layout')
    await page.goto('/en/products')
    const opener = page.getByRole('button', { name: 'Filters', exact: true })
    await opener.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByTestId('show-results')).toHaveText('Show products')
    await dialog.getByLabel('Category').selectOption('rings')
    await page.waitForTimeout(600)
    await expect(page).toHaveURL(/\/en\/products$/)
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
      'hidden',
    )
    await dialog.getByTestId('show-results').click()
    await expect(dialog).not.toBeVisible()
    await expect(page).toHaveURL(/category=rings/)
    await expect(page.getByRole('link', { name: 'Sample twist ring' })).toBeVisible()
    await opener.click()
    await dialog.getByLabel('Category').selectOption('bracelets')
    await dialog.getByRole('button', { name: 'Close filters' }).click()
    await expect(opener).toBeFocused()
    await expect(page).toHaveURL(/category=rings/)
    await opener.click()
    await expect(dialog.getByLabel('Category')).toHaveValue('rings')
    await dialog.getByRole('button', { name: 'Clear filters', exact: true }).click()
    await expect(dialog.getByLabel('Category')).toHaveValue('')
    await expect(page).toHaveURL(/category=rings/)
    await dialog.getByLabel('Category').selectOption('bracelets')
    await dialog.getByTestId('show-results').click()
    await expect(page).toHaveURL(/category=bracelets/)
    await page.goBack()
    await expect(page).toHaveURL(/category=rings/)
  })

  test('titles and category landing pages are ready for search engines (P1-8, P1-9)', async ({
    page,
    request,
  }) => {
    await page.goto('/en')
    await expect(page).toHaveTitle('Starlight Jewellery — Handmade jewellery and accessories')

    await page.goto('/en/products?category=necklaces')
    await expect(page).toHaveTitle('Necklaces · Starlight Jewellery')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Necklaces')
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'http://localhost:3000/en/products?category=necklaces',
    )
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      /^Necklaces from Starlight Jewellery/,
    )

    // Any other filter keeps the page out of the index.
    await page.goto('/en/products?category=necklaces&sort=price-asc')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)

    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).toContain('Allow: /*/products?category=')
    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).toContain('/en/products?category=necklaces')
  })

  test('phones see jewellery first, switch language from the header, and a chosen city is remembered (U3, U10, U9)', async ({
    page,
  }) => {
    await page.goto('/en')
    const show = page.getByTestId('hero-slideshow')
    const title = page.getByRole('heading', { level: 1 })
    if (width(page) < 768) {
      // The slideshow sits above the title, and the first products are a short scroll away.
      // (Wait for both first: a box measured before the slideshow renders is null.)
      await expect(show).toBeVisible()
      await expect(title).toBeVisible()
      const showBox = (await show.boundingBox())!
      const titleBox = (await title.boundingBox())!
      expect(showBox.y).toBeLessThan(titleBox.y)
      const firstCard = (await page.locator('article.product-card').first().boundingBox())!
      expect(firstCard.y).toBeLessThan((page.viewportSize()?.height ?? 844) * 1.6)
      await expect(page.getByRole('main').getByText(/^Necklaces, bracelets, rings/)).toBeHidden()
    }

    // The language is one tap away in the header on phones and tablets.
    const globe = page.getByRole('button', { name: 'Language: English' })
    if (menuCollapsed(page)) {
      await expect(globe).toBeVisible()
      await globe.click()
      const list = page.getByRole('navigation', { name: 'Language' })
      await expect(list.getByRole('link', { name: 'English' })).toHaveAttribute(
        'aria-current',
        'true',
      )
      // Escape closes it; picking a language goes to the same page in that language.
      await page.keyboard.press('Escape')
      await expect(list).toBeHidden()
      await globe.click()
      await list.getByRole('link', { name: 'العربية' }).click()
      await expect(page).toHaveURL(/\/ar$/)
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
      await expect(page.getByRole('button', { name: 'اللغة: العربية' })).toBeVisible()
    } else {
      await expect(globe).toBeHidden()
    }

    // A city picked once is shown on every product page, in any language.
    await page.goto('/en')
    await page.getByLabel('Your city').selectOption({ label: 'Sample city 1' })
    await page.goto(`/en/products/${SAMPLE_SLUG}`)
    await expect(page.getByText('Delivery to Sample city 1: IQD 5,000').first()).toBeVisible()
    await page.goto(`/ckb/products/${SAMPLE_SLUG}`)
    await expect(page.getByText('گەیاندن بۆ شاری نموونە ١:').first()).toBeVisible()
    // Clearing the choice forgets it.
    await page.goto(`/en/products/${SAMPLE_SLUG}`)
    await page.getByLabel('Your city').selectOption({ value: '' })
    await page.reload()
    await expect(page.getByLabel('Your city')).toHaveValue('')
  })

  test('a product page keeps the price and the Instagram action in reach, and photos never pop in', async ({
    page,
  }) => {
    await page.goto(`/en/products/${SAMPLE_SLUG}`)
    const bar = page.getByTestId('sticky-enquire')
    const actions = page.locator('#product-actions')
    if (width(page) < 1024) {
      // Phone and tablet: the bar shows while the page's own actions are off screen …
      await expect(bar).toHaveAttribute('data-shown', 'true')
      await expect(bar.getByRole('link', { name: /Enquire on Instagram/ })).toBeVisible()
      await expect(bar.getByText('IQD 25,000')).toBeVisible()
      // … and steps aside as soon as they come into view.
      await actions.scrollIntoViewIfNeeded()
      await expect(bar).toHaveAttribute('data-shown', 'false')
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      await expect(bar).toHaveAttribute('data-shown', 'true')
    } else {
      // Beside the gallery on a wide screen; the bar is not needed.
      await expect(bar).toBeHidden()
      await expect(actions.getByRole('link', { name: /Enquire on Instagram/ })).toBeVisible()
    }

    // Tapping "Enquire on Instagram" also copies the product link, so the visitor only has
    // to paste it into the message (Instagram itself is stubbed: no external traffic).
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await page
      .context()
      .route(INSTAGRAM_HOSTS, (route) =>
        route.fulfill({ status: 200, contentType: 'text/html', body: '<p>Instagram</p>' }),
      )
    await page.evaluate(() => navigator.clipboard.writeText(''))
    const enquireHost = width(page) < 1024 ? bar : actions
    const popup = page.waitForEvent('popup')
    await enquireHost.getByRole('link', { name: /Enquire on Instagram/ }).click()
    await (await popup).close()
    await expect(
      enquireHost.getByText('Product link copied. Paste it into your Instagram message.'),
    ).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `http://localhost:3000/en/products/${SAMPLE_SLUG}`,
    )

    // Every photo carries its blurred stand-in, which has faded once the photo arrived.
    // (The enlarged view's photo, in the closed dialog, loads only when it is opened.)
    const placeholders = page.locator('xpath=//img[@data-placeholder][not(ancestor::dialog)]')
    expect(await placeholders.count()).toBeGreaterThan(0)
    await expect(placeholders.first()).toHaveAttribute('data-placeholder', 'done')
    const src = await placeholders.first().getAttribute('src')
    expect(src).toMatch(/^data:image\/webp;base64,/)
    expect((src ?? '').length).toBeLessThan(1000)
  })

  test('the home hero shows the featured pieces one by one, by itself and by hand', async ({
    page,
  }) => {
    await page.goto('/en')
    const show = page.getByTestId('hero-slideshow')
    await expect(show).toHaveAttribute('data-index', '0')
    await expect(show).toHaveAttribute('data-rotating', 'true')
    const dots = show.getByRole('button', { name: /^Show piece \d of \d$/ })
    // The dots are drawn once the slideshow has started; count them after that.
    await expect(dots.first()).toBeVisible()
    const total = await dots.count()
    expect(total).toBeGreaterThan(1)
    const name = show.locator('a.font-semibold')
    const first = await name.innerText()

    // By hand: arrows and dots, with the name and link following the piece shown.
    await show.getByRole('button', { name: 'Next piece' }).click()
    await expect(show).toHaveAttribute('data-index', '1')
    await expect(name).not.toHaveText(first)
    await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
    await expect(name).toHaveAttribute('href', /\/en\/products\//)
    await show.getByRole('button', { name: 'Previous piece' }).click()
    await expect(show).toHaveAttribute('data-index', '0')
    await dots.nth(total - 1).click()
    await expect(show).toHaveAttribute('data-index', String(total - 1))

    // A horizontal drag on the photo is a swipe to the next piece (wrapping round).
    const frame = show.locator('.touch-pan-y')
    const box = (await frame.boundingBox())!
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + box.width * 0.8, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.2, y, { steps: 6 })
    await page.mouse.up()
    await expect(show).toHaveAttribute('data-index', '0')
    await expect(page).toHaveURL(/\/en$/)

    // By itself: with the pointer away from the tile it moves on within a few seconds,
    // and the pause button stops it.
    await page.mouse.move(0, 0)
    await expect(show).toHaveAttribute('data-rotating', 'true')
    await expect(show).toHaveAttribute('data-index', '1', { timeout: 9000 })
    const toggle = show.getByRole('button', { name: 'Pause the slideshow' })
    await toggle.click()
    await page.mouse.move(0, 0)
    await expect(show).toHaveAttribute('data-rotating', 'false')
    await expect(show.getByRole('button', { name: 'Resume the slideshow' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('the gallery swipes between photos and the enlarged view pinches, pans and double-taps', async ({
    page,
    context,
  }) => {
    await page.goto(`/en/products/${SAMPLE_SLUG}`)
    const counter = page.getByText(/^Photo \d of \d$/).first()
    await expect(counter).toHaveText('Photo 1 of 2')

    // A horizontal drag on the main photo is a swipe (pointer events, so mouse or touch).
    const frame = page.locator('section[aria-label="Product photos"] .touch-pan-y')
    const box = (await frame.boundingBox())!
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + box.width * 0.8, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.2, y, { steps: 6 })
    await page.mouse.up()
    await expect(counter).toHaveText('Photo 2 of 2')
    // A mostly vertical drag (scrolling) is not.
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.8, { steps: 6 })
    await page.mouse.up()
    await expect(counter).toHaveText('Photo 2 of 2')

    await page.getByRole('button', { name: 'Enlarge photo' }).click()
    const stage = page.locator('dialog[open] [data-zoom]')
    await expect(stage).toHaveAttribute('data-zoom', '1.00')
    const sb = (await stage.boundingBox())!
    const cx = sb.x + sb.width / 2
    const cy = sb.y + sb.height / 2
    // Two fingers, spreading: a pinch.
    const cdp = await context.newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: [number, number][]) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([x, y]) => ({ x, y })),
      })
    await touch('touchStart', [
      [cx - 30, cy],
      [cx + 30, cy],
    ])
    for (let step = 1; step <= 4; step += 1) {
      await touch('touchMove', [
        [cx - 30 - step * 10, cy],
        [cx + 30 + step * 10, cy],
      ])
    }
    await touch('touchEnd', [])
    const pinched = Number(await stage.getAttribute('data-zoom'))
    expect(pinched).toBeGreaterThan(1.5)
    // One finger while zoomed pans the photo.
    await touch('touchStart', [[cx, cy]])
    await touch('touchMove', [[cx - 60, cy - 30]])
    await touch('touchEnd', [])
    await expect(stage.locator('> div')).toHaveCSS('transform', /matrix\(/)
    await page.getByRole('button', { name: 'Reset zoom' }).click()
    await expect(stage).toHaveAttribute('data-zoom', '1.00')
    // A double tap zooms in on that spot; another brings it back.
    for (const _ of [1, 2]) {
      await touch('touchStart', [[cx + 40, cy]])
      await touch('touchEnd', [])
    }
    await expect(stage).toHaveAttribute('data-zoom', '2.50')
    for (const _ of [1, 2]) {
      await touch('touchStart', [[cx + 40, cy]])
      await touch('touchEnd', [])
    }
    await expect(stage).toHaveAttribute('data-zoom', '1.00')
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog[open]')).toHaveCount(0)
  })

  test('unknown product and unsupported locale return a 404 page with a catalogue link', async ({
    page,
  }) => {
    const response = await page.goto('/en/products/does-not-exist')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('link', { name: 'Go to the products' })).toBeVisible()
    const fr = await page.goto('/fr')
    expect(fr?.status()).toBe(404)
  })

  test('home delivery selector shows one city fee, keeps the city across languages and never a total (A22, A24)', async ({
    page,
  }) => {
    await page.goto('/en')
    const select = page.getByLabel('Your city')
    await expect(page.getByText('Select a city to see the delivery fee.')).toBeVisible()
    await select.selectOption({ label: 'Sample city 1' })
    await expect(page.getByText('Delivery to Sample city 1: IQD 5,000')).toBeVisible()
    await expect(page).toHaveURL(/\?city=\d+#delivery$/)
    // The zero-fee fixture reads as free delivery, never as a missing amount.
    await select.selectOption({ label: 'Sample city 2' })
    await expect(page.getByText('Delivery to Sample city 2: Free delivery')).toBeVisible()
    // Product prices are unchanged by the selection.
    await expect(page.getByText('IQD 25,000').first()).toBeVisible()
    await expect(page.getByText(/total/i)).toHaveCount(0)

    if (menuCollapsed(page)) {
      await page.getByRole('button', { name: 'Language: English' }).click()
    }
    await page.getByRole('link', { name: 'کوردی' }).click()
    await expect(page).toHaveURL(/\/ckb\?city=\d+/)
    await expect(page.getByText('گەیاندن بۆ شاری نموونە ٢: گەیاندنی بەخۆڕایی')).toBeVisible()

    // A city id that is not active is cleared with an explanation.
    await page.goto('/en?city=999999')
    await expect(page.getByText(/no longer listed/)).toBeVisible()
    await expect(page.getByLabel('Your city')).toHaveValue('')
  })

  test('contact page exposes the Instagram chat and profile, the handle and the delivery link (A11)', async ({
    page,
  }) => {
    await page.goto('/en/contact')
    await expect(page.getByText('@sl_.jewellery').first()).toBeVisible()
    await expect(
      page.getByRole('main').getByRole('link', { name: /Message us on Instagram/ }),
    ).toHaveAttribute('href', INSTAGRAM_CHAT)
    await expect(
      page.getByRole('main').getByRole('link', { name: /Open our Instagram profile/ }),
    ).toHaveAttribute('href', INSTAGRAM)
    await expect(
      page.getByRole('main').getByRole('link', { name: 'See delivery fees' }),
    ).toHaveAttribute('href', '/en#delivery')
    await expect(page.locator('iframe')).toHaveCount(0)
    await expect(page.locator('form')).toHaveCount(1) // only the header search form
  })

  test('a piece’s Products link and Back return to the same results and place', async ({
    page,
  }) => {
    await page.goto('/en/products?sort=price-asc&availability=available')
    const last = page.locator('article.product-card').last()
    const name = (await last.getByRole('heading').textContent())?.trim() ?? ''
    const link = last.getByRole('link', { name, exact: true }).first()
    /** Brings the last piece into view, lets the spot be remembered, opens the piece. */
    const openLast = async () => {
      await link.scrollIntoViewIfNeeded()
      // The page scrolls smoothly: wait until it has settled (and the spot was saved).
      let y = -1
      await expect
        .poll(async () => {
          const before = y
          await page.waitForTimeout(150)
          y = await page.evaluate(() => window.scrollY)
          return y === before
        })
        .toBe(true)
      await link.click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
      return y
    }
    const near = (y: number) =>
      expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 30)

    let y = await openLast()
    expect(y).toBeGreaterThan(0)

    // The breadcrumb's Products goes back to the sorted, filtered list, where it was.
    const crumb = page
      .getByRole('navigation', { name: 'Breadcrumb' })
      .getByTestId('back-to-catalogue')
    await expect(crumb).toHaveAttribute(
      'href',
      '/en/products?sort=price-asc&availability=available',
    )
    await crumb.click()
    await expect(page).toHaveURL(/\/en\/products\?sort=price-asc&availability=available$/)
    await near(y)
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(y + 30)

    // The browser's Back button does the same.
    y = await openLast()
    await page.goBack()
    await expect(page).toHaveURL(/sort=price-asc&availability=available$/)
    await near(y)

    // Coming from elsewhere (no catalogue seen in this tab) it is the full catalogue.
    const fresh = await page.context().newPage()
    await fresh.goto(`/en/products/${SAMPLE_SLUG}`)
    await expect(fresh.getByTestId('back-to-catalogue')).toHaveAttribute('href', '/en/products')
    await fresh.close()
  })

  test('removing the search chip keeps the chosen sort (P2-10)', async ({ page }) => {
    await page.goto('/en/products?q=sample&sort=price-desc')
    await page.getByRole('link', { name: 'Remove filter: Search: sample' }).click()
    await expect(page).toHaveURL(/\/en\/products\?sort=price-desc$/)
    // Relevance belongs to the search: without one the list is newest first.
    await page.goto('/en/products?q=sample')
    await page.getByRole('link', { name: /Remove filter: .*sample/ }).click()
    await expect(page).toHaveURL(/\/en\/products$/)
  })

  test('search suggestions: Tab leaves, the list closes, failures say so (P2-9)', async ({
    page,
  }) => {
    test.skip(width(page) < 640, 'The phone overlay has its own open and close journey above')
    await page.goto('/en/about')
    const header = page.getByRole('banner')
    const input = header.getByRole('combobox', { name: 'Search products' })
    const list = header.getByRole('listbox', { name: 'Suggestions' })
    await input.click()
    await input.pressSequentially('moon', { delay: 30 })
    await expect(list.getByRole('option', { name: /Sample moon necklace/ })).toBeVisible()
    // The count is announced from outside the list.
    await expect(header.getByTestId('search-status')).toContainText(/suggestions?\./)
    // Options are not tab stops: Tab leaves the search and closes the list.
    for (const option of await list.getByRole('option').all()) {
      await expect(option).toHaveAttribute('tabindex', '-1')
    }
    await input.press('ArrowDown')
    await page.keyboard.press('Tab')
    await expect(input).not.toBeFocused()
    await expect(list).toBeHidden()
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).not.toHaveAttribute('aria-activedescendant', /option-/)

    // A click on a suggestion still opens it (the field keeps focus until then).
    await input.click()
    await expect(list).toBeVisible()
    await list.getByRole('option', { name: /Sample moon necklace/ }).click()
    await expect(page).toHaveURL(/\/en\/products\/sample-moon-necklace$/)

    // When suggestions cannot be loaded, the list and the status say so; Enter still searches.
    await page.route('**/api/catalog?*', (route) => route.fulfill({ status: 500, body: '' }))
    await input.fill('')
    await input.pressSequentially('star', { delay: 30 })
    await expect(list.getByTestId('search-suggestions-failed')).toBeVisible()
    await expect(header.getByTestId('search-status')).toContainText('could not be loaded')
    await expect(list.getByRole('option', { name: 'Search for “star”' })).toBeVisible()
    await input.press('Enter')
    await expect(page).toHaveURL(/\/en\/products\?q=star$/)
  })

  test('product and contact pages answer what people ask before messaging', async ({ page }) => {
    for (const path of [`/en/products/${SAMPLE_SLUG}`, '/en/contact']) {
      await page.goto(path)
      const section = page.getByTestId('before-you-message')
      await expect(section.getByRole('heading', { name: 'Before you message us' })).toBeVisible()
      const question = section.getByText('How do I pay?')
      await expect(question).toBeVisible()
      await question.click()
      await expect(section.locator('details[open]')).toContainText('In cash')
      await expect(section).not.toContainText('Placeholder')
    }
    await page.goto(`/ckb/products/${SAMPLE_SLUG}`)
    await expect(
      page
        .getByTestId('before-you-message')
        .getByRole('heading', { name: 'پێش ئەوەی نامەمان بۆ بنێریت' }),
    ).toBeVisible()
  })

  test('the header switch toggles dark mode, remembers it, and the site otherwise follows the device', async ({
    browser,
    baseURL,
  }) => {
    // No choice yet: a dark device gets the dark theme (set by the inline script in <head>,
    // before the first paint).
    const darkDevice = await browser.newContext({ baseURL, colorScheme: 'dark' })
    const darkPage = await darkDevice.newPage()
    await darkPage.goto('/en', { waitUntil: 'domcontentloaded' })
    await expect(darkPage.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(darkPage.locator('body')).toHaveCSS('background-color', 'rgb(21, 10, 23)')
    await darkDevice.close()

    const lightDevice = await browser.newContext({ baseURL, colorScheme: 'light' })
    const page = await lightDevice.newPage()
    await page.goto('/ckb')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    const toggle = page.locator('[data-theme-toggle]')
    await expect(toggle).toHaveAttribute('aria-label', 'گۆڕین بۆ دۆخی تاریک')
    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(toggle).toHaveAttribute('aria-label', 'گۆڕین بۆ دۆخی ڕووناک')
    expect(await page.evaluate(() => localStorage.getItem('sl-theme'))).toBe('dark')

    // The choice survives a reload and a language switch (it is per browser, not per page).
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.goto('/en/products')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('[data-theme-toggle]')).toHaveAttribute(
      'aria-label',
      'Switch to light mode',
    )
    await page.locator('[data-theme-toggle]').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    expect(await page.evaluate(() => localStorage.getItem('sl-theme'))).toBe('light')
    await lightDevice.close()
  })
})
