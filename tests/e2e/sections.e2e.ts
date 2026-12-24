import { expect, test, type Page } from '@playwright/test'

const OWNER = {
  email: process.env.E2E_OWNER_EMAIL ?? 'dev@example.com',
  password: process.env.E2E_OWNER_PASSWORD ?? 'Dev-password-1',
}

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

const row = (page: Page, heading: string) =>
  page.getByTestId('home-section').filter({ has: page.getByRole('heading', { name: heading }) })

/** Saves the form and returns the stored section. */
async function save(page: Page) {
  const saved = page.waitForResponse(
    (r) => ['POST', 'PATCH'].includes(r.request().method()) && /\/api\/sections[/?]/.test(r.url()),
  )
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  const answer = await saved
  return { ok: answer.ok(), body: (await answer.json()) as { doc: { id: number } } }
}

/** A page that was loading during a save is refreshed a few seconds after it. */
const eventually = (check: () => Promise<void>) => expect(check).toPass({ timeout: 20_000 })

test('the owner makes a section, fills it, shares it, changes it and hides it', async ({
  page,
}, info) => {
  const name = `Valentine ${info.project.name}`
  await page.goto('/admin/login')
  await page.getByLabel('Email').fill(OWNER.email)
  await page.getByLabel('Password').fill(OWNER.password)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/admin(\/)?$/)
  await page.locator('.sl-tile', { hasText: 'Sections' }).click()
  await expect(page).toHaveURL(/\/admin\/collections\/sections/)

  await page.goto('/admin/collections/sections/create')
  await page.locator('#field-name__en').fill(name)
  // One language is not enough to show it; the reason names the others.
  expect((await save(page)).ok).toBe(false)
  await expect(
    page.getByText(/The section name is missing in Sorani Kurdish/).first(),
  ).toBeVisible()
  await page.locator('#field-name__ckb').fill(`ڤالەنتاین ${info.project.name}`)
  await page.locator('#field-name__ar').fill(`عيد الحب ${info.project.name}`)

  await page.getByRole('button', { name: 'Add or remove pieces' }).click()
  const picker = page.getByTestId('piece-picker')
  const search = picker.getByRole('searchbox')
  await search.fill('star neck')
  const necklace = picker.getByRole('button', { name: /Sample star necklace/ })
  await expect(picker.getByRole('button')).toHaveCount(1)
  await necklace.click()
  await expect(necklace).toHaveAttribute('aria-pressed', 'true')
  await search.fill('beaded')
  await picker.getByRole('button', { name: /Sample beaded bracelet/ }).click()
  await page.getByRole('button', { name: 'Done choosing' }).click()
  const rows = page.locator('#field-pieces [data-piece-id]')
  await expect(rows).toHaveCount(2)
  expect(await sideways(page)).toBeLessThanOrEqual(0)

  const { ok, body } = await save(page)
  expect(ok).toBe(true)
  const { id } = body.doc
  const address = `valentine-${info.project.name}-${id}`
  const shop = await page.context().newPage()
  try {
    await expect(page).toHaveURL(new RegExp(`/sections/${id}`))
    await expect(page.getByText('Copy customer link')).toBeVisible()

    // On the home page, and behind "See all" on its own page.
    await eventually(async () => {
      await shop.goto('/en')
      await expect(row(shop, name).getByRole('listitem')).toHaveCount(2, { timeout: 500 })
    })
    await row(shop, name)
      .getByRole('link', { name: `See all: ${name}` })
      .click()
    await expect(shop).toHaveURL(new RegExp(`/en/collections/${address}$`))
    await expect(shop.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(
      shop.getByRole('heading', { level: 2, name: 'Sample star necklace' }),
    ).toBeVisible()
    for (const [locale, heading] of [
      ['ckb', 'ڤالەنتاین'],
      ['ar', 'عيد الحب'],
    ]) {
      await shop.goto(`/${locale}/collections/${address}`)
      await expect(shop.getByRole('heading', { level: 1 })).toContainText(heading)
      expect(await sideways(shop)).toBeLessThanOrEqual(0)
    }

    // Take one out and rename it: the page follows, and the shared link still works.
    await page
      .getByRole('button', { name: /^Take Sample star necklace.* out of the section$/ })
      .click()
    await expect(rows).toHaveCount(1)
    await page.locator('#field-name__en').fill(`Gifts ${info.project.name}`)
    expect((await save(page)).ok).toBe(true)
    await eventually(async () => {
      await shop.goto(`/en/collections/${address}`)
      await expect(shop).toHaveURL(new RegExp(`/collections/gifts-${info.project.name}-${id}$`), {
        timeout: 500,
      })
      await expect(shop.getByRole('heading', { level: 2 })).toHaveCount(1, { timeout: 500 })
    })

    // Hidden: gone from the home page, and its page is not found.
    await page.getByRole('checkbox', { name: 'Show on the website' }).uncheck()
    expect((await save(page)).ok).toBe(true)
    await eventually(async () => {
      await shop.goto('/en')
      await expect(shop.getByTestId('home-section')).toHaveCount(0, { timeout: 500 })
      const response = await shop.goto(`/en/collections/${address}`)
      expect(response?.status()).toBe(404)
    })
  } finally {
    const deleted = await page.request.delete(`/api/sections/${id}`, {
      // The admin only accepts changes sent from its own address.
      headers: { Origin: new URL(page.url()).origin },
    })
    expect(deleted.ok()).toBe(true)
  }
})
