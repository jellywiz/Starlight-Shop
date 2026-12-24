import { expect, test, type Page } from '@playwright/test'

const OWNER = {
  email: process.env.E2E_OWNER_EMAIL ?? 'dev@example.com',
  password: process.env.E2E_OWNER_PASSWORD ?? 'Dev-password-1',
}

const section = (page: Page) => page.getByTestId('happy-customers')

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** The switch saves the shop settings; wait for the answer, not for the badge. */
async function flip(page: Page, to: 'true' | 'false') {
  const button = page.getByTestId('customers-section').getByRole('switch')
  const saved = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().includes('/api/globals/shop-settings'),
  )
  await button.click()
  expect((await saved).ok()).toBe(true)
  await expect(button).toHaveAttribute('aria-checked', to)
}

// One worker, in order: the last test hides the section for everyone for a moment.
test.describe.configure({ mode: 'serial' })

test.describe('happy customers', () => {
  test('visitors see them on the home page in every language', async ({ page }) => {
    for (const [locale, heading, comment] of [
      ['en', 'Happy customers', 'SAMPLE comment: beautiful, and it arrived quickly.'],
      ['ar', 'زبائننا السعداء', 'تعليق تجريبي: جميل جدًا ووصل بسرعة.'],
      ['ckb', 'کڕیارە دڵخۆشەکانمان', 'لێدوانی نموونە: زۆر جوانە و زوو گەیشت.'],
    ]) {
      await page.goto(`/${locale}`)
      await expect(section(page).getByRole('heading', { name: heading })).toBeVisible()
      await expect(section(page).getByRole('listitem')).toHaveCount(3)
      await expect(section(page).getByText(comment)).toBeVisible()
      // Written in Kurdish only: shown as it is, marked as Kurdish.
      await expect(section(page).locator('blockquote[lang="ckb"][dir="rtl"]').last()).toHaveText(
        'لێدوانی نموونە بە کوردی: زۆر سوپاس!',
      )
      expect(await sideways(page)).toBeLessThanOrEqual(0)
    }
  })

  test('a product page puts its own customers first and labels them', async ({ page }) => {
    await page.goto('/en/products/sample-star-necklace')
    const first = section(page).getByRole('listitem').first()
    await expect(first).toContainText('Sample customer 1')
    await expect(first).toContainText('Bought this piece')
    await expect(first.getByRole('link')).toHaveCount(0)

    await page.goto('/en/products/sample-beaded-bracelet')
    await section(page).getByRole('link', { name: 'Sample star necklace' }).click()
    await expect(page).toHaveURL(/\/en\/products\/sample-star-necklace$/)
    expect(await sideways(page)).toBeLessThanOrEqual(0)
  })

  test('the owner adds a customer, then hides and shows the section', async ({ page }) => {
    await page.goto('/admin/login')
    await page.getByLabel('Email').fill(OWNER.email)
    await page.getByLabel('Password').fill(OWNER.password)
    await page.getByRole('button', { name: 'Login' }).click()
    await expect(page).toHaveURL(/\/admin(\/)?$/)
    await page.locator('.sl-tile', { hasText: 'Happy customers' }).click()
    await expect(page).toHaveURL(/\/admin\/collections\/customers/)

    // An empty one is refused with the reason.
    await page.goto('/admin/collections/customers/create')
    await page.getByLabel('Name (optional)').fill('E2E customer')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Add a photo or a comment first.').first()).toBeVisible()
    await page.locator('#field-comment__en').fill('E2E: exactly like the photo.')
    const created = page.waitForResponse(
      (r) => r.request().method() === 'POST' && /\/api\/customers\?/.test(r.url()),
    )
    await page.getByRole('button', { name: 'Save' }).click()
    const answer = await created
    expect(answer.ok()).toBe(true)
    const { doc } = (await answer.json()) as { doc: { id: number } }

    const shop = await page.context().newPage()
    try {
      await shop.goto('/en')
      await expect(section(shop)).toContainText('E2E: exactly like the photo.')

      await page.goto('/admin/collections/customers')
      await expect(page.getByRole('link', { name: 'E2E customer' }).first()).toBeVisible()
      await flip(page, 'false')
      await expect(page.getByText('Visitors do not see this section.')).toBeVisible()
      for (const path of ['/en', '/ckb', '/en/products/sample-star-necklace']) {
        // A page that was loading during the save is refreshed a few seconds after it.
        await expect(async () => {
          await shop.goto(path)
          await expect(shop.getByRole('heading', { level: 1 })).toBeVisible()
          await expect(section(shop)).toHaveCount(0, { timeout: 500 })
        }).toPass({ timeout: 15_000 })
      }
    } finally {
      // Leave the sample shop as it was, whatever happened above.
      await page.goto('/admin/collections/customers')
      const button = page.getByTestId('customers-section').getByRole('switch')
      if ((await button.getAttribute('aria-checked')) === 'false') {
        await flip(page, 'true')
      }
      const deleted = await page.request.delete(`/api/customers/${doc.id}`, {
        // The admin only accepts changes sent from its own address.
        headers: { Origin: new URL(page.url()).origin },
      })
      expect(deleted.ok()).toBe(true)
    }
    await expect(async () => {
      await shop.goto('/en')
      await expect(section(shop)).toBeVisible({ timeout: 500 })
    }).toPass({ timeout: 15_000 })
    await expect(section(shop)).not.toContainText('E2E: exactly like the photo.')
  })
})
