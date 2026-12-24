import { expect, test, type Page } from '@playwright/test'

const OWNER = {
  email: process.env.E2E_OWNER_EMAIL ?? 'dev@example.com',
  password: process.env.E2E_OWNER_PASSWORD ?? 'Dev-password-1',
}

/** The seed puts the twist ring on sale: 12,000, was 16,000. */
const RING = 'sample-twist-ring'

const card = (page: Page, slug: string) =>
  page.locator('article.product-card', { has: page.locator(`a[href$="/${slug}"]`) }).first()

/** Payload answers the save with a PATCH; wait for it rather than for a toast. */
async function publish(page: Page) {
  const saved = page.waitForResponse(
    (r) => r.request().method() === 'PATCH' && r.url().includes('/api/products/'),
  )
  await page.getByRole('button', { name: 'Publish changes' }).click()
  expect((await saved).ok()).toBe(true)
}

test.describe('sale prices', () => {
  test('visitors see the old price crossed out and can list only pieces on sale', async ({
    page,
  }) => {
    for (const [locale, price, old, label] of [
      ['en', 'IQD 12,000', 'IQD 16,000', 'On sale'],
      ['ckb', '12,000 دینار', '16,000 دینار', 'داشکاندن'],
      ['ar', '12,000 د.ع', '16,000 د.ع', 'تخفيضات'],
    ]) {
      await page.goto(`/${locale}/products`)
      const pill = page.getByTestId('sale-pill')
      await expect(pill).toHaveText(label)
      await pill.click()
      await expect(page).toHaveURL(/\/products\?sale=1$/)
      const ring = card(page, RING)
      await expect(ring).toContainText(price)
      await expect(ring.locator('s')).toHaveText(old)
      await expect(ring.locator('s bdi')).toHaveCSS('text-decoration-line', 'line-through')
      await expect(ring.locator('.badge-sale')).toHaveText(label)
      await expect(card(page, 'sample-star-necklace')).toHaveCount(0)
      // Nothing may stick out sideways on a narrow phone.
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(0)

      await page.goto(`/${locale}/products/${RING}`)
      const pricing = page.getByTestId('product-pricing')
      await expect(pricing).toContainText(price)
      await expect(pricing.locator('s')).toHaveText(old)
    }
  })

  test('the filter form offers On sale, and its chip removes it', async ({ page }) => {
    await page.goto('/en/products')
    if ((page.viewportSize()?.width ?? 1280) < 768) {
      await page.getByRole('button', { name: 'Filters' }).click()
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('checkbox', { name: 'On sale' }).check()
      await dialog.getByTestId('show-results').click()
    } else {
      await page.locator('aside form').getByRole('checkbox', { name: 'On sale' }).check()
    }
    await expect(page).toHaveURL(/sale=1/)
    await expect(card(page, RING)).toBeVisible()
    await page.getByRole('link', { name: 'Remove filter: On sale' }).click()
    await expect(page).toHaveURL(/\/en\/products$/)
    await expect(card(page, 'sample-star-necklace')).toBeVisible()
  })

  test('the owner starts and ends a sale from the product form', async ({ page }) => {
    await page.goto('/admin/login')
    await page.getByLabel('Email').fill(OWNER.email)
    await page.getByLabel('Password').fill(OWNER.password)
    await page.getByRole('button', { name: 'Login' }).click()
    await expect(page).toHaveURL(/\/admin(\/)?$/)

    // The On sale tab lists the ring that is already on sale, not the bracelet.
    await page.goto('/admin/collections/products')
    await page.getByTestId('product-filter-tabs').getByRole('link', { name: 'On sale' }).click()
    await expect(page.getByRole('link', { name: /^Sample twist ring/ }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /^Sample drop earrings/ })).toHaveCount(0)

    await page.goto('/admin/collections/products?limit=50')
    await page
      .getByRole('link', { name: /^Sample drop earrings/ })
      .first()
      .click()
    // The list has its own "Price (IQD)" sort buttons, so wait for the form.
    await expect(page).toHaveURL(/\/admin\/collections\/products\/\d+/)
    const price = page.getByLabel('Price (IQD)')
    const old = page.getByLabel('Price before the sale (IQD)')
    await expect(price).toHaveValue('18500')

    // An old price that is not higher is explained before saving.
    await old.fill('18500')
    await expect(
      page.getByText('The old price must be higher than the current price.'),
    ).toBeVisible()

    await old.fill('18,500')
    await price.fill('15000')
    await expect(
      page.getByText('On sale: IQD 18,500 crossed out, customers pay IQD 15,000'),
    ).toBeVisible()
    await publish(page)

    const shop = await page.context().newPage()
    await shop.goto('/en/products/sample-drop-earrings')
    await expect(shop.getByTestId('product-pricing')).toContainText('IQD 15,000')
    await expect(shop.getByTestId('product-pricing').locator('s')).toHaveText('IQD 18,500')

    // One tap puts the full price back.
    await page.reload()
    await page.getByRole('button', { name: /^End the sale/ }).click()
    await expect(price).toHaveValue('18500')
    await expect(old).toHaveValue('')
    await publish(page)
    await shop.reload()
    await expect(shop.getByTestId('product-pricing')).toContainText('IQD 18,500')
    await expect(shop.getByTestId('product-pricing').locator('s')).toHaveCount(0)
  })
})
