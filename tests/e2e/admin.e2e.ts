import { expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'

const OWNER = {
  email: process.env.E2E_OWNER_EMAIL ?? 'dev@example.com',
  password: process.env.E2E_OWNER_PASSWORD ?? 'Dev-password-1',
}
const SAMPLE_SLUG = 'sample-moon-necklace'

async function login(page: Page) {
  await page.goto('/admin/login')
  await page.getByLabel('Email').fill(OWNER.email)
  await page.getByLabel('Password').fill(OWNER.password)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/admin(\/)?$/)
}

/**
 * Clicks a save button and waits for the admin's PATCH request to succeed. Waiting for the
 * toast alone races: an earlier toast can still be on screen (sonner pauses its timer while
 * the admin tab is in the background), so the next public read could run before the save.
 */
async function saveWith(page: Page, button: string, collection: string) {
  const saved = page.waitForResponse(
    (r) => r.request().method() === 'PATCH' && r.url().includes(`/api/${collection}/`),
  )
  await page.getByRole('button', { name: button }).click()
  expect((await saved).ok()).toBe(true)
  await expect(page.getByText(/successfully/i).first()).toBeVisible()
}

test.describe('admin journeys (A02, A05, A15, A21)', () => {
  test('login hides password reset and the price field stores whole dinars', async ({ page }) => {
    await page.goto('/admin/login')
    await expect(page.getByRole('link', { name: /forgot/i })).toBeHidden()
    await login(page)

    // The task-based home replaces Payload's dashboard.
    await expect(page.getByRole('link', { name: /Add a product/ })).toBeVisible()
    await expect(page.locator('.sl-tile--products')).toBeVisible()

    // The admin list shows the bilingual title (English · Kurdish); no locale switcher.
    await page.goto('/admin/collections/products?limit=10')
    await expect(page.getByText('Locale:')).toHaveCount(0)
    await page
      .getByRole('link', { name: /^Sample moon necklace · / })
      .first()
      .click()
    await expect(page).toHaveURL(/\/admin\/collections\/products\/\d+/)
    // No tabs: every section is on the page, and the technical tabs are gone.
    await expect(page.getByRole('link', { name: 'API' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /^Versions/ })).toHaveCount(0)
    const price = page.getByLabel('Price (IQD)')

    // Reset to the sample price so the test is repeatable regardless of earlier runs
    // (the Publish button stays disabled while nothing has changed).
    if ((await price.inputValue()) !== '32000') {
      await price.fill('32000')
      await saveWith(page, 'Publish changes', 'products')
      await page.reload()
    }
    await expect(price).toHaveValue('32000')
    await expect(page.getByText('Published', { exact: true })).toBeVisible()
    await expect(page.getByText('Shown on the website as IQD 32,000')).toBeVisible()

    // Fractions are refused before anything is stored.
    await price.fill('32000.5')
    await expect(page.getByText('Enter whole dinars only, without decimals.')).toBeVisible()

    // Save a draft with a new price: the public page must keep the published price (A05).
    await price.fill('34,000')
    await expect(page.getByText('Shown on the website as IQD 34,000')).toBeVisible()
    await saveWith(page, 'Save Draft', 'products')
    await expect(page.getByText('Changed', { exact: true })).toBeVisible()

    const publicPage = await page.context().newPage()
    await publicPage.goto(`/en/products/${SAMPLE_SLUG}`)
    await expect(publicPage.getByText('IQD 32,000').first()).toBeVisible()
    // The owner's preview shows the draft price, marked as a preview and never indexed.
    await publicPage.goto(`/en/products/${SAMPLE_SLUG}/preview`)
    await expect(publicPage.getByText('IQD 34,000').first()).toBeVisible()
    await expect(publicPage.getByRole('status')).toContainText('Preview')
    await expect(publicPage.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)

    // Publish: a fresh request shows the new price (A15) even though product pages are
    // served from the cache — publishing invalidates them.
    await saveWith(page, 'Publish changes', 'products')
    await expect(page.getByText('Published', { exact: true })).toBeVisible()
    await publicPage.goto(`/en/products/${SAMPLE_SLUG}`)
    await expect(publicPage.getByText('IQD 34,000').first()).toBeVisible()

    // Restore the sample price for repeatable runs.
    await price.fill('32000')
    await saveWith(page, 'Publish changes', 'products')
    await publicPage.reload()
    await expect(publicPage.getByText('IQD 32,000').first()).toBeVisible()
    await publicPage.close()
  })

  test('a delivery fee change appears on a fresh home request (A21)', async ({ page }) => {
    await login(page)
    await page.goto('/admin/collections/cities?limit=10')
    await page
      .getByRole('link', { name: /^Sample city 1 · / })
      .first()
      .click()
    await expect(page).toHaveURL(/\/admin\/collections\/cities\/\d+/)
    const fee = page.getByLabel('Delivery fee (IQD)')
    if ((await fee.inputValue()) === '5500') {
      // Left over from an interrupted run: put the sample fee back first.
      await fee.fill('5000')
      await saveWith(page, 'Save', 'cities')
    }
    await fee.fill('5500')
    await saveWith(page, 'Save', 'cities')

    const publicPage = await page.context().newPage()
    await publicPage.goto('/en')
    await publicPage.getByLabel('Your city').selectOption({ label: 'Sample city 1' })
    await expect(publicPage.getByText('Delivery to Sample city 1: IQD 5,500')).toBeVisible()
    await publicPage.goto(`/en/products/${SAMPLE_SLUG}`)
    await publicPage.getByLabel('Your city').selectOption({ label: 'Sample city 1' })
    await expect(publicPage.getByText('Delivery to Sample city 1: IQD 5,500')).toBeVisible()
    await publicPage.close()

    // Restore the sample fee for repeatable runs.
    await fee.fill('5000')
    await saveWith(page, 'Save', 'cities')
  })

  test('a category is created with all three names on one form', async ({ page }) => {
    await login(page)
    // Repeatable: remove leftovers from interrupted runs (suffixed addresses included).
    await removeCategories(page, 'e2e-brooches')

    await page.goto('/admin/collections/categories/create')
    await expect(page.getByText('Locale:')).toHaveCount(0)
    // The three languages are inputs on the same page, no switching needed.
    await page.locator('#field-name__ckb').fill('بڕۆشی تاقیکردنەوە')
    await page.locator('#field-name__ar').fill('دبابيس تجريبية')
    await page.locator('#field-name__en').fill('E2E brooches')
    await page.getByLabel('Active', { exact: true }).check()
    // No address (slug) field on the form: it is generated from the English name.
    await expect(page.locator('#field-slug')).toBeHidden()
    const created = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().includes('/api/categories'),
    )
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    const response = await created
    expect(response.ok()).toBe(true)
    expect((await response.json()).doc.slug).toBe('e2e-brooches')
    await expect(page.getByText(/successfully/i).first()).toBeVisible()
    // Bilingual title in the list.
    await page.goto('/admin/collections/categories?limit=20')
    await expect(page.getByRole('link', { name: 'E2E brooches · بڕۆشی تاقیکردنەوە' })).toBeVisible()

    await removeCategories(page, 'e2e-brooches')
  })

  test('Suggest writes the name and description from the photos, and can be undone', async ({
    page,
  }) => {
    await login(page)
    // A new product has no photos yet: a hint instead of the button.
    await page.goto('/admin/collections/products/create')
    const suggest = page.getByTestId('suggest')
    await expect(suggest).toContainText('Add a photo')
    await expect(suggest.getByRole('button')).toHaveCount(0)

    await page.goto('/admin/collections/products?limit=1')
    await page.locator('table tbody tr a').first().click()
    await expect(page.locator('#field-name__en')).not.toHaveValue('')
    const name = {
      ckb: await page.locator('#field-name__ckb').inputValue(),
      en: await page.locator('#field-name__en').inputValue(),
    }

    // Two buttons, Gemini and Claude.
    await expect(suggest.getByRole('button', { name: /Suggest new wording/ })).toHaveCount(2)
    // The real endpoint opens the photos, then asks the AI: without a key on this machine
    // it says so; with one, it really writes (both prove the photos were read).
    await suggest
      .getByRole('button', { name: 'Suggest new wording from the photos Gemini' })
      .click()
    await expect(suggest.getByRole('status')).toContainText(
      /not switched on yet|Written by|was used/,
      {
        timeout: 60_000,
      },
    )

    // The AI is stood in for from here: the test checks the form, not Google or Anthropic.
    // Claude is tapped; the stand-in answers as if Claude failed and Gemini wrote it.
    const requests: {
      photos: unknown[]
      written?: string
      category?: unknown
      provider?: string
    }[] = []
    await page.route('**/api/suggest-product', async (route) => {
      requests.push(route.request().postDataJSON())
      await route.fulfill({
        json: {
          suggestion: {
            name: { ckb: 'ناوی نوێ', ar: 'اسم مقترح', en: 'Suggested name' },
            description: { ckb: 'وەسفی نوێ', ar: 'وصف مقترح', en: 'Suggested description.' },
          },
          provider: 'gemini',
          fellBackFrom: 'claude',
        },
      })
    })
    // Only the empty boxes are filled.
    await page.locator('#field-name__ar').fill('')
    await page.locator('#field-description__en').fill('')
    await suggest
      .getByRole('button', { name: 'Suggest name and description from the photos Claude' })
      .click()
    await expect(page.locator('#field-name__ar')).toHaveValue('اسم مقترح')
    await expect(page.locator('#field-description__en')).toHaveValue('Suggested description.')
    await expect(page.locator('#field-name__en')).toHaveValue(name.en)
    await expect(page.locator('#field-name__ckb')).toHaveValue(name.ckb)
    expect(requests[0].photos.length).toBeGreaterThan(0)
    expect(requests[0].category).toBeTruthy()
    expect(requests[0].written).toContain(name.ckb)
    expect(requests[0].provider).toBe('claude')
    await expect(suggest.getByRole('status')).toContainText('Please read and correct it')
    await expect(suggest.getByRole('status')).toContainText(
      'Claude did not answer, so Gemini was used.',
    )

    // Undo puts back what was there.
    await suggest.getByRole('button', { name: 'Undo' }).click()
    await expect(page.locator('#field-name__ar')).toHaveValue('')
    await expect(page.locator('#field-description__en')).toHaveValue('')
  })

  test('Translate fills the other languages from the one written, and can be undone', async ({
    page,
  }) => {
    await login(page)
    // The translation service is stood in for: the test checks the admin, not Gemini.
    const requests: { from: string; to: string[]; text: string; provider: string }[] = []
    await page.route('**/api/translate', async (route) => {
      const body = route.request().postDataJSON() as (typeof requests)[number]
      requests.push(body)
      const translations = Object.fromEntries(body.to.map((l) => [l, `${body.text} (${l})`]))
      await route.fulfill({ json: { translations, provider: body.provider, fellBackFrom: null } })
    })
    await page.goto('/admin/collections/categories/create')
    const translate = page.getByTestId('translate')
    // Nothing written yet: no button.
    await expect(translate.getByRole('button')).toHaveCount(0)

    await page.locator('#field-name__en').fill('Brooches')
    await expect(translate.getByRole('button', { name: /Translate from English/ })).toHaveCount(2)
    await translate.getByRole('button', { name: 'Translate from English Gemini' }).click()
    await expect(page.locator('#field-name__ckb')).toHaveValue('Brooches (ckb)')
    await expect(page.locator('#field-name__ar')).toHaveValue('Brooches (ar)')
    await expect(page.locator('#field-name__en')).toHaveValue('Brooches')
    expect(requests[0]).toEqual({
      from: 'en',
      to: ['ckb', 'ar'],
      text: 'Brooches',
      provider: 'gemini',
    })
    await expect(translate.getByRole('status')).toContainText('Please read it before publishing')
    await expect(translate.getByRole('status')).toContainText('Written by Gemini.')

    // Undo puts back what was there (nothing).
    await translate.getByRole('button', { name: 'Undo' }).click()
    await expect(page.locator('#field-name__ckb')).toHaveValue('')
    await expect(page.locator('#field-name__ar')).toHaveValue('')

    // Only the empty languages are filled: a written Kurdish name is kept.
    await page.locator('#field-name__ckb').fill('بڕۆش')
    await translate.getByRole('button', { name: 'Translate from English Claude' }).click()
    await expect(page.locator('#field-name__ar')).toHaveValue('Brooches (ar)')
    await expect(page.locator('#field-name__ckb')).toHaveValue('بڕۆش')
    expect(requests[1].to).toEqual(['ar'])
    expect(requests[1].provider).toBe('claude')
    await expect(translate.getByRole('status')).toContainText('Written by Claude.')

    // All three written: the language last typed in (two buttons) redoes the others.
    await expect(
      translate.getByRole('button', { name: /Translate from|Redo the others/ }),
    ).toHaveCount(2)
    await expect(
      translate.getByRole('button', { name: 'Redo the others from Kurdish Gemini' }),
    ).toBeVisible()
    await translate.getByRole('button', { name: 'Redo the others from Kurdish Gemini' }).click()
    await expect(page.locator('#field-name__en')).toHaveValue('بڕۆش (en)')
    expect(requests[2]).toEqual({ from: 'ckb', to: ['ar', 'en'], text: 'بڕۆش', provider: 'gemini' })

    // The real endpoint: without a key on this machine the button says so instead of
    // failing silently; with one, it really translates.
    await page.unroute('**/api/translate')
    await translate.getByRole('button', { name: 'Redo the others from Kurdish Claude' }).click()
    await expect(translate.getByRole('status')).toContainText(
      /not switched on yet|Written by|was used/,
      {
        timeout: 60_000,
      },
    )

    // An existing product, just opened, with every language filled shows no buttons.
    await page.goto('/admin/collections/products?limit=1')
    await page.locator('table tbody tr a').first().click()
    await expect(page.locator('#field-name__en')).not.toHaveValue('')
    await expect(page.getByTestId('translate').getByRole('button')).toHaveCount(0)
  })

  test('an oversized photo is reduced in the browser before it is uploaded', async ({ page }) => {
    await login(page)
    await removeMedia(page, 'e2e-oversized')
    await page.goto('/admin/collections/media/create')
    await page.setInputFiles('input[type="file"]', {
      name: 'big.png',
      mimeType: 'image/png',
      buffer: await oversizedPng(),
    })
    await expect(page.locator('input[value="big.png"]')).toBeVisible()
    // 4+ MB of noise cannot stay a PNG under 3 MB, so it is re-encoded (the server's own
    // 3 MB rule is covered by tests/int/publishing.test.ts).
    const panel = page.locator('.sl-photo-prep')
    await expect(panel).toContainText(/Ready to upload — \d+(\.\d)? (KB|MB)/, { timeout: 30_000 })
    await expect(panel).toContainText(/Reduced from 1200 × 1200 \(\d+\.\d MB\)/)
    await page.locator('#field-altText').fill('e2e-oversized')
    const uploaded = page.waitForResponse(
      (r) => r.request().method() === 'POST' && /\/api\/media(\?|$)/.test(r.url()),
    )
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    const response = await uploaded
    expect(response.ok()).toBe(true)
    const doc = (await response.json()).doc
    expect(doc.filesize).toBeLessThan(3 * 1024 * 1024)
    expect(doc.width).toBe(1200)
    await expect(page.getByText(/successfully/i).first()).toBeVisible()
    await removeMedia(page, 'e2e-oversized')
  })

  test('a photo is adjusted in the browser (brighter, square, warmer) before it is uploaded', async ({
    page,
  }) => {
    await login(page)
    await removeMedia(page, 'e2e-adjusted')
    await page.goto('/admin/collections/media/create')
    // A dull grey 600 × 400 photo.
    await page.setInputFiles('input[type="file"]', {
      name: 'dull.jpg',
      mimeType: 'image/jpeg',
      buffer: await sharp({
        create: { width: 600, height: 400, channels: 3, background: '#7a7a7a' },
      })
        .jpeg()
        .toBuffer(),
    })
    const panel = page.locator('.sl-photo-prep')
    await expect(panel).toContainText(/Ready to upload/, { timeout: 30_000 })
    await panel.getByRole('button', { name: 'Adjust photo' }).click()

    const editor = page.getByTestId('photo-adjust')
    const canvas = editor.getByRole('img', { name: 'The photo with your adjustments' })
    await expect(canvas).toBeVisible()
    const centre = () =>
      canvas.evaluate((el) => {
        const c = el as HTMLCanvasElement
        return [...c.getContext('2d')!.getImageData(c.width >> 1, c.height >> 1, 1, 1).data]
      })
    const before = await centre()
    await editor.getByRole('button', { name: 'Brighter' }).click()
    await editor.getByRole('button', { name: 'Warmer (gold)' }).click()
    await editor.getByRole('radio', { name: 'Square' }).click()
    // The preview follows: brighter, warmer (more red than blue), and square.
    await expect.poll(async () => (await centre())[1]).toBeGreaterThan(before[1])
    const after = await centre()
    expect(after[0]).toBeGreaterThan(after[2])
    await expect.poll(() => canvas.evaluate((el) => el.clientWidth - el.clientHeight)).toBe(0)

    await editor.getByRole('button', { name: 'Use this photo' }).click()
    await expect(editor).toBeHidden()
    await expect(panel).toContainText('Adjusted.')
    await expect(panel.getByRole('button', { name: 'Adjust again' })).toBeVisible()

    // Adjusting again starts from the original with the same settings kept.
    await panel.getByRole('button', { name: 'Adjust again' }).click()
    await expect(editor.getByRole('radio', { name: 'Square' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await editor.getByRole('button', { name: 'Cancel' }).click()

    await page.locator('#field-altText').fill('e2e-adjusted')
    const uploaded = page.waitForResponse(
      (r) => r.request().method() === 'POST' && /\/api\/media(\?|$)/.test(r.url()),
    )
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    const response = await uploaded
    expect(response.ok()).toBe(true)
    const doc = (await response.json()).doc
    expect(doc.width).toBe(400)
    expect(doc.height).toBe(400)
    await removeMedia(page, 'e2e-adjusted')
  })

  test('a product is created with a photo uploaded from the form, published, edited and removed', async ({
    page,
  }, testInfo) => {
    // The same journey runs on the desktop, phone and iPad projects: the admin is used on
    // all three (docs/decisions.md "Admin look and feel").
    const suffix = testInfo.project.name
    const englishName = `E2E ${suffix} necklace`
    await login(page)
    await removeProducts(page, `e2e-${suffix}-necklace`)
    await removeMedia(page, `e2e-${suffix}`)

    await page.goto('/admin/collections/products/create')
    // The live checklist starts with everything missing and empties as fields are filled.
    const checklist = page.locator('.sl-checklist')
    await expect(checklist).toContainText('5 things to fill in before publishing')
    await page.locator('#field-name__ckb').fill(`ملوانکەی تاقیکردنەوە ${suffix}`)
    await page.locator('#field-name__ar').fill(`قلادة تجريبية ${suffix}`)
    await page.locator('#field-name__en').fill(englishName)
    await page.locator('#field-description__ckb').fill('وەسفی تاقیکردنەوە.')
    await page.locator('#field-description__ar').fill('وصف تجريبي.')
    await page.locator('#field-description__en').fill('An automated test description.')
    await page.locator('#field-category .rs__control').click()
    await page.getByRole('option', { name: /^Necklaces/ }).click()
    await expect(checklist).toContainText('2 things to fill in before publishing')
    await expect(checklist).toContainText('add at least one photo')

    // Photos: the "Create New" drawer uploads straight from the product form.
    await page.getByRole('button', { name: 'Create New' }).click()
    const drawer = page.locator('dialog.drawer--is-open').last()
    await drawer.locator('input[type="file"]').setInputFiles({
      name: `e2e-${suffix}.png`,
      mimeType: 'image/png',
      buffer: await samplePng(),
    })
    await expect(drawer.locator(`input[value="e2e-${suffix}.png"]`)).toBeVisible()
    // A small photo is sent as it is; the preparation panel still shows the preview.
    await expect(drawer.locator('.sl-photo-prep')).toContainText('Ready to upload')
    // The shared image description doubles as the marker that identifies test photos
    // (uploaded files get random names, see src/collections/Media.ts).
    await drawer.locator('#field-altText').fill(`e2e-${suffix}`)
    const uploaded = page.waitForResponse(
      (r) => r.request().method() === 'POST' && /\/api\/media(\?|$)/.test(r.url()),
    )
    await drawer.getByRole('button', { name: 'Save', exact: true }).first().click()
    const uploadResponse = await uploaded
    expect(uploadResponse.ok()).toBe(true)
    const photo = (await uploadResponse.json()).doc
    await expect(drawer).toBeHidden()
    // The photo appears as a large picture marked as the cover (A6).
    const tile = page.locator(`.sl-photo-tile[data-photo-id="${photo.id}"]`)
    await expect(tile.locator('img')).toBeVisible()
    await expect(tile).toContainText('Cover')

    await page.getByLabel('Price (IQD)').fill('15000')
    await page.locator('#field-isAvailable').check()
    await expect(checklist).toContainText('Ready to publish')

    const created = page.waitForResponse(
      (r) => r.request().method() === 'POST' && /\/api\/products(\?|$)/.test(r.url()),
    )
    await page.getByRole('button', { name: 'Publish changes' }).click()
    const response = await created
    expect(response.ok()).toBe(true)
    const doc = (await response.json()).doc
    expect(doc.slug).toBe(`e2e-${suffix}-necklace`)
    await expect(page).toHaveURL(/\/admin\/collections\/products\/\d+/)
    await expect(page.getByText('Published', { exact: true })).toBeVisible()

    // Live on the website with the uploaded photo as the cover.
    const publicPage = await page.context().newPage()
    await publicPage.goto(`/en/products/${doc.slug}`)
    await expect(publicPage.getByRole('heading', { level: 1 })).toHaveText(englishName)
    await expect(publicPage.getByText('IQD 15,000').first()).toBeVisible()
    const cover = publicPage
      .getByRole('region', { name: 'Product photos' })
      .getByRole('img', { name: `e2e-${suffix}` })
      .first()
    await expect(cover).toHaveAttribute('src', new RegExp(photo.filename.replace(/\.png$/, '')))
    await expect(cover).toHaveJSProperty('complete', true)
    expect(await cover.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

    // Edit the price and publish again: the website shows the new price on a fresh request.
    await page.getByLabel('Price (IQD)').fill('16500')
    await saveWith(page, 'Publish changes', 'products')
    await publicPage.reload()
    await expect(publicPage.getByText('IQD 16,500').first()).toBeVisible()
    await publicPage.close()

    // Remove the test product and its photo (the photo cannot go first: it is in use).
    await removeProducts(page, `e2e-${suffix}-necklace`)
    await removeMedia(page, `e2e-${suffix}`)
    await publicPageGone(page, doc.slug)
  })

  test('the Appearance switch changes the theme and remembers it; a dark device is dark from the start', async ({
    browser,
    baseURL,
  }) => {
    // No choice saved and a dark device: dark before any JavaScript runs (the admin renders
    // in the browser, so this is the blank page a phone shows first), login page included.
    const darkDevice = await browser.newContext({
      baseURL,
      colorScheme: 'dark',
      javaScriptEnabled: false,
    })
    const blank = await darkDevice.newPage()
    await blank.goto('/admin/login')
    await expect(blank.locator('html')).toHaveAttribute('data-theme-auto', '')
    await expect(blank.locator('body')).toHaveCSS('background-color', 'rgb(26, 12, 27)')
    await darkDevice.close()

    const lightDevice = await browser.newContext({ baseURL, colorScheme: 'light' })
    const page = await lightDevice.newPage()
    await login(page)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

    const openMenu = page.getByRole('button', { name: 'Open Menu' }).locator('visible=true')
    const chooseAppearance = async (name: string) => {
      const option = page.getByRole('button', { name, exact: true })
      const navOpen = await page
        .locator('.nav')
        .first()
        .evaluate((nav) => nav.classList.contains('nav--nav-open'))
      if (!navOpen) {
        await openMenu.first().click()
      }
      await option.click()
      await expect(option).toHaveAttribute('aria-pressed', 'true')
    }

    await chooseAppearance('Dark')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('html')).not.toHaveAttribute('data-theme-auto', '')
    expect((await lightDevice.cookies()).find((c) => c.name === 'payload-theme')?.value).toBe(
      'dark',
    )
    // The choice is saved: the server renders the next page dark straight away.
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(26, 12, 27)')

    await chooseAppearance('Auto')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light') // light device
    await expect(page.locator('html')).toHaveAttribute('data-theme-auto', '')
    expect((await lightDevice.cookies()).find((c) => c.name === 'payload-theme')).toBeUndefined()
    await lightDevice.close()
  })

  test('photos are large pictures with cover, move and remove; lists show pictures (A6, A7, A8)', async ({
    page,
  }) => {
    await login(page)
    // A8: products are listed with their cover photo.
    await page.goto('/admin/collections/products?limit=10')
    await expect(page.locator('.sl-thumb-cell--row img').first()).toBeVisible()

    // A7: the photo library is a grid of pictures that open the photo, never wider than the
    // screen.
    await page.goto('/admin/collections/media?limit=10')
    const cards = page.locator('.sl-thumb-cell--card')
    await expect(cards.first().locator('img')).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
    await cards.first().click()
    await expect(page).toHaveURL(/\/admin\/collections\/media\/\d+/)

    // A6 on a new product (nothing is saved): pick two photos from the library's picture
    // grid, then make the second the cover, move it back and remove it.
    await page.goto('/admin/collections/products/create')
    const pick = async (index: number) => {
      await page.getByRole('button', { name: 'Choose from existing' }).click()
      const drawer = page.locator('dialog.drawer--is-open').last()
      await drawer.locator('.sl-thumb-cell--card').nth(index).click()
      await expect(drawer).toBeHidden()
    }
    const tiles = page.locator('.sl-photo-tile')
    const order = () => tiles.evaluateAll((all) => all.map((t) => t.getAttribute('data-photo-id')))
    await pick(0)
    await expect(tiles).toHaveCount(1)
    await pick(1)
    await expect(tiles).toHaveCount(2)
    const [first, second] = await order()
    expect(first).not.toBe(second)
    await expect(tiles.first()).toContainText('Cover')

    await tiles.nth(1).getByRole('button', { name: 'Make cover' }).click()
    await expect.poll(order).toEqual([second, first])
    await expect(tiles.first().locator('.sl-photo-tile__cover')).toBeVisible()
    await page.getByRole('button', { name: 'Move photo 1 later' }).click()
    await expect.poll(order).toEqual([first, second])
    await page.getByRole('button', { name: 'Remove photo 2 from this product' }).click()
    await expect.poll(order).toEqual([first])
    await expect(page.locator('.sl-checklist')).not.toContainText('add at least one photo')
  })

  test('Available and Featured switch with one tap; the home lists what needs attention (A9, A10)', async ({
    page,
  }, testInfo) => {
    await login(page)
    const headers = { Origin: new URL(page.url()).origin }
    const name = `Quick switch ${testInfo.project.name}`
    await removeDocuments(page, 'products', `where[name.en][equals]=${encodeURIComponent(name)}`)
    const first = async (collection: string) =>
      (await (await page.request.get(`/api/${collection}?limit=1&depth=0`, { headers })).json())
        .docs[0].id as number
    const created = await page.request.post('/api/products', {
      headers,
      data: {
        name: { ckb: `${name} ckb`, ar: `${name} ar`, en: name },
        description: { ckb: 'وەسف', ar: 'وصف', en: 'Description' },
        category: await first('categories'),
        photos: [await first('media')],
        priceIqd: 15000,
        isAvailable: true,
        featured: false,
        _status: 'published',
      },
    })
    expect(created.ok()).toBe(true)
    const id = (await created.json()).doc.id as number
    const live = async () =>
      (await (await page.request.get(`/api/products/${id}?depth=0`, { headers })).json()) as {
        isAvailable: boolean
        featured: boolean
      }
    const switched = () =>
      page.waitForResponse(
        (r) =>
          r.request().method() === 'POST' && r.url().includes(`/api/products/${id}/quick-switch`),
      )

    // A9: tap Available in the list; the site changes at once.
    await page.goto(`/admin/collections/products?search=${encodeURIComponent(name)}`)
    const available = page.getByRole('switch', {
      name: new RegExp(`^Available on the site: ${name}`),
    })
    await expect(available).toHaveAttribute('aria-checked', 'true')
    let response = switched()
    await available.click()
    expect((await response).ok()).toBe(true)
    await expect(available).toHaveAttribute('aria-checked', 'false')
    await expect(available).toHaveText('Unavailable')
    expect((await live()).isAvailable).toBe(false)

    const featured = page.getByRole('switch', {
      name: new RegExp(`^Featured on the home page: ${name}`),
    })
    response = switched()
    await featured.click()
    expect((await response).ok()).toBe(true)
    await expect(featured).toHaveAttribute('aria-checked', 'true')
    expect((await live()).featured).toBe(true)

    // A10: the home lists it under "Shown as Unavailable", with the switch beside it.
    await page.goto('/admin')
    const attention = page.locator('.sl-attention')
    await expect(attention.getByRole('heading', { name: 'Needs attention' })).toBeVisible()
    const group = attention.locator('.sl-attention__group', { hasText: 'Shown as Unavailable' })
    await expect(group.getByRole('link', { name: new RegExp(name) })).toBeVisible()
    const again = group.getByRole('switch', { name: new RegExp(`^Available on the site: ${name}`) })
    response = switched()
    await again.click()
    expect((await response).ok()).toBe(true)
    await expect(again).toHaveAttribute('aria-checked', 'true')
    expect((await live()).isAvailable).toBe(true)
    await expect(attention.getByRole('heading', { name: 'Recently edited' })).toBeVisible()

    await removeDocuments(page, 'products', `where[name.en][equals]=${encodeURIComponent(name)}`)
  })

  test('whole-product translation, featured places, Instagram post text, similar piece and the waiting count', async ({
    page,
  }, testInfo) => {
    await login(page)
    const headers = { Origin: new URL(page.url()).origin }
    const name = `Helpers ${testInfo.project.name}`
    const byName = (n: string) => `where[name.en][equals]=${encodeURIComponent(n)}&draft=true`
    await removeDocuments(page, 'products', byName(name))
    const first = async (collection: string) =>
      (await (await page.request.get(`/api/${collection}?limit=1&depth=0`, { headers })).json())
        .docs[0].id as number
    const created = await page.request.post('/api/products', {
      headers,
      data: {
        name: { ckb: `${name} ckb`, ar: `${name} ar`, en: name },
        description: { ckb: 'وەسف', ar: 'وصف', en: 'A pretty piece.' },
        category: await first('categories'),
        photos: [await first('media')],
        priceIqd: 15000,
        isAvailable: true,
        featured: true,
        _status: 'published',
      },
    })
    expect(created.ok()).toBe(true)
    const product = (await created.json()).doc as { id: number; slug: string }

    // The AI services are stood in for: the test checks the admin, not Gemini or Claude.
    const translations: { from: string; to: string[]; text: string }[] = []
    await page.route('**/api/translate', async (route) => {
      const body = route.request().postDataJSON() as (typeof translations)[number]
      translations.push(body)
      await route.fulfill({
        json: {
          translations: Object.fromEntries(body.to.map((l) => [l, `${body.text} (${l})`])),
          provider: 'gemini',
          fellBackFrom: null,
        },
      })
    })
    await page.route('**/api/caption', async (route) => {
      const body = route.request().postDataJSON() as { languages: string[] }
      await route.fulfill({
        json: {
          captions: Object.fromEntries(body.languages.map((l) => [l, `Lively ${l} ✨`])),
          provider: 'claude',
          fellBackFrom: 'gemini',
        },
      })
    })

    await page.goto(`/admin/collections/products/${product.id}`)
    // Featured places: this piece counts as one of the eight.
    await expect(page.getByTestId('featured-places')).toContainText(/of the 8 featured places/)

    // Whole-product translation: empty the Arabic description and the English material.
    await expect(page.getByTestId('translate-all')).toHaveCount(0)
    await page.locator('#field-description__ar').fill('')
    const all = page.getByTestId('translate-all')
    await expect(all).toContainText('description')
    await all.getByRole('button', { name: 'Translate the whole product Gemini' }).click()
    await expect(page.locator('#field-description__ar')).toHaveValue('A pretty piece. (ar)')
    expect(translations).toEqual([
      { from: 'en', to: ['ar'], text: 'A pretty piece.', provider: 'gemini' },
    ])
    await expect(all.getByRole('status')).toContainText('Written by Gemini.')
    await all.getByRole('button', { name: 'Undo' }).click()
    await expect(page.locator('#field-description__ar')).toHaveValue('')
    await page.locator('#field-description__ar').fill('وصف')

    // Instagram post text: every language with its own price, then the link.
    const caption = page.getByTestId('caption')
    const text = caption.getByRole('textbox', { name: 'Post text for Instagram' })
    await expect(text).toHaveValue(new RegExp(`^${name} ckb\\nوەسف\\n15,000 دینار\\n\\n`))
    await expect(text).toHaveValue(/IQD 15,000/)
    await expect(text).toHaveValue(new RegExp(`/ckb/products/${product.slug}$`))
    await caption.getByRole('checkbox', { name: 'Arabic' }).click()
    await expect(text).not.toHaveValue(/د\.ع/)
    await caption.getByRole('button', { name: 'Write a livelier version Claude' }).click()
    await expect(text).toHaveValue(
      /^Lively ckb ✨\n15,000 دینار\n\nLively en ✨\nIQD 15,000\n\nhttp/,
    )
    await expect(caption.getByRole('status')).toContainText(
      'Gemini did not answer, so Claude was used.',
    )
    await caption.getByRole('button', { name: 'Back to the plain text' }).click()
    await expect(text).toHaveValue(new RegExp(`^${name} ckb`))
    await caption.getByRole('button', { name: 'Copy the post text' }).click()
    await expect(caption.getByRole('status')).toContainText(/Copied|could not be copied/)

    // Similar piece: only from the saved piece; opens a private draft without photos.
    const similar = page.getByTestId('similar')
    await expect(similar).toContainText('Save your changes first')
    await expect(similar.getByRole('button', { name: 'Make a similar piece' })).toBeDisabled()
    await page.reload()
    await similar.getByRole('button', { name: 'Make a similar piece' }).click()
    await expect(page).not.toHaveURL(new RegExp(`/products/${product.id}$`))
    await expect(page).toHaveURL(/\/admin\/collections\/products\/\d+$/)
    const copyId = Number(page.url().split('/').pop())
    expect(copyId).not.toBe(product.id)
    await expect(page.locator('#field-name__en')).toHaveValue(name)
    const copy = await (
      await page.request.get(`/api/products/${copyId}?depth=0&draft=true`, { headers })
    ).json()
    expect(copy).toMatchObject({
      _status: 'draft',
      isAvailable: false,
      featured: false,
      priceIqd: 15000,
    })
    expect(copy.photos ?? []).toEqual([])

    // The home counts unpublished changes to a live piece as waiting to be published.
    const draftChange = await page.request.patch(`/api/products/${product.id}?draft=true`, {
      headers,
      data: { priceIqd: 16000, _status: 'draft' },
    })
    expect(draftChange.ok()).toBe(true)
    const versions = await (
      await page.request.get(
        '/api/products/versions?where[latest][equals]=true&where[version._status][equals]=draft&limit=0&depth=0',
        { headers },
      )
    ).json()
    await page.goto('/admin')
    await expect(page.locator('.sl-home__lead')).toContainText(
      `${versions.totalDocs} waiting to be published`,
    )

    await removeDocuments(page, 'products', byName(name))
  })

  test('a photo removed from a piece can be deleted; enquiries show as Most asked about; reset stays off without email', async ({
    page,
  }, testInfo) => {
    await login(page)
    const headers = { Origin: new URL(page.url()).origin }
    const name = `Asked ${testInfo.project.name}`
    const alt = `e2e-removed-${testInfo.project.name}`
    await removeDocuments(
      page,
      'products',
      `where[name.en][equals]=${encodeURIComponent(name)}&draft=true`,
    )
    await removeMedia(page, alt)
    const upload = await page.request.post('/api/media', {
      headers,
      multipart: {
        file: { name: 'piece.png', mimeType: 'image/png', buffer: await samplePng() },
        _payload: JSON.stringify({ altText: alt }),
      },
    })
    expect(upload.ok()).toBe(true)
    const photo = (await upload.json()).doc.id as number
    const keep = (
      await (await page.request.get('/api/media?limit=1&depth=0&sort=id', { headers })).json()
    ).docs[0].id as number
    const category = (
      await (await page.request.get('/api/categories?limit=1&depth=0', { headers })).json()
    ).docs[0].id as number
    const created = await page.request.post('/api/products', {
      headers,
      data: {
        name: { ckb: `${name} ckb`, ar: `${name} ar`, en: name },
        description: { ckb: 'وەسف', ar: 'وصف', en: 'Description' },
        category,
        photos: [photo, keep],
        priceIqd: 20000,
        isAvailable: true,
        _status: 'published',
      },
    })
    expect(created.ok()).toBe(true)
    const product = (await created.json()).doc as { id: number; slug: string }

    // In use on the site: deleting is refused and names the piece.
    let deleted = await page.request.delete(`/api/media/${photo}`, { headers })
    expect(deleted.ok()).toBe(false)
    expect(JSON.stringify(await deleted.json())).toContain(name)

    // Removed from the piece (an older saved copy still has it): deleting now works.
    const updated = await page.request.patch(`/api/products/${product.id}`, {
      headers,
      data: { photos: [keep], _status: 'published' },
    })
    expect(updated.ok()).toBe(true)
    deleted = await page.request.delete(`/api/media/${photo}`, { headers })
    expect(deleted.ok()).toBe(true)
    expect((await page.request.get(`/en/products/${product.slug}`)).status()).toBe(200)

    // A visitor taps "Enquire on Instagram": counted once a day per browser.
    const visitor = await page.context().browser()!.newContext()
    const shop = await visitor.newPage()
    await shop.goto(`/en/products/${product.slug}`)
    await shop
      .context()
      .route(/^https:\/\/(www\.instagram\.com|ig\.me)\//, (route) => route.abort())
    const counted = shop.waitForResponse((r) => r.url().endsWith('/api/enquiry'))
    const enquire = shop.locator('#product-actions').getByTestId('enquire-link')
    await enquire.click()
    expect((await counted).status()).toBe(204)
    let again = false
    shop.on('request', (r) => {
      if (r.url().endsWith('/api/enquiry')) again = true
    })
    await enquire.click()
    await shop.waitForTimeout(500)
    expect(again).toBe(false)
    await visitor.close()
    // Requests from elsewhere are ignored; nobody can read the counts.
    expect(
      (
        await page.request.post('/api/enquiry', {
          headers: { Origin: 'https://evil.example' },
          data: { slugs: [product.slug] },
        })
      ).status(),
    ).toBe(204)
    expect((await page.request.get('/api/enquiry-taps', { headers })).status()).toBe(403)

    await page.goto('/admin')
    const asked = page.locator('.sl-most-asked')
    await expect(asked.getByRole('heading', { name: 'Most asked about' })).toBeVisible()
    await expect(
      asked.getByRole('link', { name: new RegExp(`${name}[\\s\\S]*1 enquiry$`) }),
    ).toBeVisible()

    // Without email set up, "Forgot password?" stays off.
    const forgot = await page.request.post('/api/users/forgot-password', {
      headers,
      data: { email: 'dev@example.com' },
    })
    expect(forgot.status()).toBe(403)

    await removeDocuments(
      page,
      'products',
      `where[name.en][equals]=${encodeURIComponent(name)}&draft=true`,
    )
  })

  test('categories are arranged with Change order instead of numbers (A11)', async ({
    page,
  }, testInfo) => {
    // One project only: the order is shared by every test running at the same time.
    test.skip(testInfo.project.name !== 'ipad', 'runs once, on the iPad')
    await login(page)
    const headers = { Origin: new URL(page.url()).origin }
    const order = async () =>
      (
        (await (
          await page.request.get(
            '/api/categories?limit=0&pagination=false&depth=0&sort=sortOrder,id',
            {
              headers,
            },
          )
        ).json()) as { docs: { id: number }[] }
      ).docs.map((d) => d.id)
    const before = await order()
    expect(before.length).toBeGreaterThan(1)

    try {
      await page.goto('/admin/collections/categories')
      // The number is no longer on the form or in the list.
      await expect(page.locator('#heading-sortOrder')).toHaveCount(0)
      await page.getByRole('button', { name: 'Change order' }).click()
      const rows = page.locator('.sl-reorder__row')
      await expect(rows).toHaveCount(before.length)
      const firstName = (await rows.first().locator('.sl-reorder__name').innerText()).trim()
      await page.getByRole('button', { name: `Move ${firstName} down` }).click()
      await expect(rows.nth(1)).toContainText(firstName)

      const saved = page.waitForResponse(
        (r) => r.request().method() === 'POST' && r.url().includes('/api/categories/reorder'),
      )
      await page.getByRole('button', { name: 'Save order' }).click()
      expect((await saved).ok()).toBe(true)
      await expect(page.locator('.sl-reorder__row')).toHaveCount(0)
      const expected = [before[1], before[0], ...before.slice(2)]
      expect(await order()).toEqual(expected)
      // The list below follows the new order.
      await expect(page.locator('tbody tr').nth(1)).toContainText(firstName)
    } finally {
      const restored = await page.request.post('/api/categories/reorder', {
        headers,
        data: { ids: before },
      })
      expect(restored.ok()).toBe(true)
    }
  })

  test('the product form uses two columns on an iPad in landscape, one in portrait (A12)', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'ipad', 'iPad layout')
    await login(page)
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!

    await page.setViewportSize({ width: 1180, height: 820 })
    await page.goto('/admin/collections/products?limit=1')
    await page.locator('.sl-thumb-cell--row').first().click()
    await expect(page.locator('.sl-form-basic')).toBeVisible()
    const basic = await box('.sl-form-basic')
    const price = await box('.sl-form-price')
    const photos = await box('.sl-form-photos')
    // Details on the left; price and then photos on the right, starting at the same height.
    expect(price.x).toBeGreaterThan(basic.x + basic.width - 1)
    expect(Math.abs(price.y - basic.y)).toBeLessThan(2)
    expect(photos.x).toBeCloseTo(price.x, 0)
    expect(photos.y).toBeGreaterThan(price.y + price.height - 1)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)

    await page.setViewportSize({ width: 820, height: 1180 })
    await expect
      .poll(async () => (await box('.sl-form-price')).y)
      .toBeGreaterThan((await box('.sl-form-basic')).y + (await box('.sl-form-basic')).height - 1)
  })

  test('the admin switches to Kurdish and Arabic, right to left, and lists show readable badges (A1, A14)', async ({
    page,
  }) => {
    await login(page)
    await page.goto('/admin/collections/products?limit=10')
    // Yes/no columns read as words, never true / false.
    await expect(page.locator('.sl-badge', { hasText: /^Unavailable$/ }).first()).toBeVisible()
    await expect(page.locator('.cell-isAvailable').getByText(/^(true|false)$/)).toHaveCount(0)

    const chooseLanguage = async (name: string) => {
      const option = page.getByRole('button', { name, exact: true })
      // The menu is a drawer on phones and iPad portrait: open it first (its ☰ button is
      // named in the current admin language, so find it by class).
      const navOpen = await page
        .locator('.nav')
        .first()
        .evaluate((nav) => nav.classList.contains('nav--nav-open'))
      if (!navOpen) {
        await page.locator('button.nav-toggler').locator('visible=true').first().click()
      }
      await option.click()
      await expect(option).toHaveAttribute('aria-pressed', 'true')
    }

    await chooseLanguage('کوردی')
    await expect(page.locator('html')).toHaveAttribute('dir', /rtl/i)
    await expect(page.locator('html')).toHaveAttribute('lang', 'ckb')
    await expect(page.getByRole('heading', { name: 'بەرهەمەکان' })).toBeVisible()
    // The page never becomes wider than the screen (an iPad would zoom the admin out).
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
    // The choice is kept: the server renders the next page in Kurdish, right to left.
    await page.goto('/admin')
    await expect(page.locator('html')).toHaveAttribute('dir', /rtl/i)
    await expect(page.locator('.sl-home__cta')).toContainText('زیادکردنی بەرهەم')

    await chooseLanguage('العربية')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', /rtl/i)

    await chooseLanguage('English')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveAttribute('dir', /ltr/i)
    await expect(page.getByRole('link', { name: /Add a product/ })).toBeVisible()
  })
})

/** Deletes every document of `collection` matching the query (test fixtures only). */
async function removeDocuments(page: Page, collection: string, where: string) {
  // Cookie authentication needs the Origin header (CSRF check), which page.request omits.
  const headers = { Origin: new URL(page.url()).origin }
  const found = await page.request.get(`/api/${collection}?${where}&limit=50&depth=0`, {
    headers,
  })
  for (const doc of (await found.json()).docs ?? []) {
    const deleted = await page.request.delete(`/api/${collection}/${doc.id}`, { headers })
    expect(deleted.ok()).toBe(true)
  }
}

/** Deletes every category whose address starts with `slugPrefix`. */
const removeCategories = (page: Page, slugPrefix: string) =>
  removeDocuments(page, 'categories', `where[slug][like]=${encodeURIComponent(slugPrefix)}`)

/** Deletes every product (drafts included) whose address starts with `slugPrefix`. */
const removeProducts = (page: Page, slugPrefix: string) =>
  removeDocuments(
    page,
    'products',
    `where[slug][like]=${encodeURIComponent(slugPrefix)}&draft=true`,
  )

/** Deletes every photo whose image description starts with `descriptionPrefix`. */
const removeMedia = (page: Page, descriptionPrefix: string) =>
  removeDocuments(page, 'media', `where[altText][like]=${encodeURIComponent(descriptionPrefix)}`)

async function publicPageGone(page: Page, slug: string) {
  const response = await page.request.get(`/en/products/${slug}`)
  expect(response.status()).toBe(404)
}

/** A small valid photo (a star-coloured square) for upload journeys. */
async function samplePng(): Promise<Buffer> {
  return sharp({ create: { width: 480, height: 480, channels: 3, background: '#f6e3b4' } })
    .png()
    .toBuffer()
}

/** Incompressible pseudo-random pixels, so the PNG is well above the 3 MB upload limit. */
async function oversizedPng(): Promise<Buffer> {
  const side = 1200
  const noise = Buffer.alloc(side * side * 3)
  let state = 0x9e3779b9
  for (let i = 0; i < noise.length; i += 1) {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    noise[i] = state & 0xff
  }
  return sharp(noise, { raw: { width: side, height: side, channels: 3 } })
    .png({ compressionLevel: 1 })
    .toBuffer()
}
