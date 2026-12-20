import { expect, test } from '@playwright/test'

import { getDictionary } from '../../src/i18n/dictionary'

const slug = 'sample-star-necklace'

for (const locale of ['en', 'ar', 'ckb'] as const) {
  const dict = getDictionary(locale)

  test(`${locale}: key details precede enquiry and full description remains reachable`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/products/${slug}`)
    const details = page.getByTestId('product-details')
    await expect(details).toContainText(dict.product.detailMaterial)
    expect(
      await details.evaluate((node) =>
        Boolean(
          node.compareDocumentPosition(document.getElementById('product-actions')!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ),
    ).toBe(true)
    const actions = page.locator('#product-actions')
    await expect(actions).toContainText(dict.product.enquiryHint)
    await page.getByRole('link', { name: dict.product.readDescription }).click()
    await expect(page).toHaveURL(/#product-description$/)
    await expect(
      page.getByRole('heading', { name: dict.product.description, exact: true }),
    ).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })

  test(`${locale}: failed enquiry copy keeps the link available before opening Instagram`, async ({
    page,
    context,
  }) => {
    await page.addInitScript(() => {
      document.execCommand = () => false
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    })
    await context.route('https://ig.me/**', (route) => route.fulfill({ body: 'Instagram stub' }))
    await page.goto(`/${locale}/products/${slug}`)
    await page.locator('#product-actions').getByTestId('enquire-link').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText(dict.product.copyFailed)
    expect(context.pages()).toHaveLength(1)
    const field = dialog.getByRole('textbox')
    await expect(field).toHaveValue(`http://localhost:3000/${locale}/products/${slug}`)
    await expect(field).toBeFocused()
    const popupPromise = page.waitForEvent('popup')
    await dialog.getByRole('link').click()
    const popup = await popupPromise
    await expect(popup).toHaveURL('https://ig.me/m/sl_.jewellery')
    await popup.close()
    await expect(dialog).not.toBeVisible()
  })

  test(`${locale}: mobile filters keep drafts local and reject an invalid range`, async ({
    page,
  }) => {
    test.skip((page.viewportSize()?.width ?? 1280) >= 768, 'Phone filter dialog only')
    await page.goto(`/${locale}/products`)
    await page.getByRole('button', { name: dict.catalog.openFilters, exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel(dict.catalog.categoryLabel, { exact: true }).selectOption('rings')
    await dialog.getByLabel(dict.catalog.minPrice, { exact: true }).fill('20000')
    await dialog.getByLabel(dict.catalog.maxPrice, { exact: true }).fill('10000')
    await dialog.getByTestId('show-results').click()
    await expect(dialog).toBeVisible()
    await expect(dialog.getByTestId('price-hint')).toHaveText(dict.errors.INVALID_PRICE_RANGE)
    await expect(page).toHaveURL(new RegExp(`/${locale}/products$`))
    await dialog.getByRole('button', { name: dict.catalog.clearFilters, exact: true }).click()
    await dialog.getByLabel(dict.catalog.categoryLabel, { exact: true }).selectOption('rings')
    await dialog.getByTestId('show-results').click()
    await expect(dialog).not.toBeVisible()
    await expect(page).toHaveURL(/category=rings/)
  })
}

test('an asynchronous clipboard retry succeeds before the visitor continues to Instagram', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    document.execCommand = () => false
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => undefined },
    })
  })
  await context.route('https://ig.me/**', (route) => route.fulfill({ body: 'Instagram stub' }))
  await page.goto(`/en/products/${slug}`)
  await page.locator('#product-actions').getByTestId('enquire-link').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Product link copied. Paste it into your Instagram message.')
  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(dialog).not.toBeVisible()
  await expect(page.locator('#product-actions').getByTestId('enquire-link')).toBeFocused()
})

for (const locale of ['en', 'ar', 'ckb'] as const) {
  test(`${locale}: narrow phone enquiry bar keeps its price and actions inside the screen`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 })
    await page.goto(`/${locale}/products/${slug}`)
    await page.getByRole('heading', { level: 1 }).scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollTo(0, 0))
    const bar = page.getByTestId('sticky-enquire')
    await expect(bar).toHaveAttribute('data-shown', 'true')
    for (const element of await bar
      .locator('bdi:visible, a[data-testid="enquire-link"]:visible, button:visible')
      .all()) {
      const box = await element.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(320)
    }
    await expect(bar.getByTestId('enquire-link')).toContainText(
      getDictionary(locale).product.enquireShort,
    )
  })
}
