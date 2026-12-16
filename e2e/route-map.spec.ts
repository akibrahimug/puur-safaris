import { test, expect, type Page } from '@playwright/test'

// Development route for now: noindex, and in the header nav only through the
// temporary DEV-ROUTE link. Runs against the CMS content seeded by
// scripts/seed-route-map.ts: trips whose itinerary days link to map places.
const URL = '/en/route-map'

const main = (page: Page) => page.getByRole('main')
const picker = (page: Page) => main(page).getByRole('navigation', { name: 'Trips' })
const dayRows = (page: Page) => main(page).getByRole('list').getByRole('button')

test.describe('Route map', () => {
  test('renders the trip picker, map and day list', async ({ page }) => {
    await page.goto(URL)

    await expect(picker(page).getByRole('button').first()).toBeVisible()
    await expect(picker(page).locator('button[aria-pressed="true"]')).toHaveCount(1)
    await expect(main(page).getByRole('img', { name: /map of uganda/i })).toBeVisible()
    await expect(main(page).getByRole('heading', { level: 2 })).toBeVisible()
    await expect(dayRows(page).first()).toBeVisible()
  })

  test('selecting a trip updates the heading and the URL hash, which survives a reload', async ({ page }) => {
    await page.goto(URL)

    // Pin the target by position: a locator on aria-pressed="false" would move
    // to another trip as soon as this one is selected.
    const buttons = picker(page).getByRole('button')
    const pressed = await buttons.evaluateAll((els) => els.map((el) => el.getAttribute('aria-pressed')))
    expect(pressed).toContain('false')
    const target = buttons.nth(pressed.indexOf('false'))
    const title = ((await target.locator('b').textContent()) ?? '').trim()
    expect(title).not.toBe('')
    await target.click()

    await expect(target).toHaveAttribute('aria-pressed', 'true')
    await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(title)
    await expect(page).toHaveURL(/#[^#]+$/)

    await page.reload()
    await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(title)
  })

  test('focusing a day shows that place in the map tooltip', async ({ page }) => {
    await page.goto(URL)
    const tooltip = page.getByTestId('route-map-tooltip')
    await expect(tooltip).toBeHidden()

    const row = dayRows(page).first()
    const placeName = ((await row.locator('b').textContent()) ?? '').replace(/^\d+/, '').trim()
    await row.focus()

    await expect(tooltip).toBeVisible()
    await expect(tooltip.getByRole('heading', { level: 3 })).toHaveText(placeName)
  })

  test('on a phone the tooltip is a card under the map, not over it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${URL}#22-dagen-diep-in-oeganda`)

    // Murchison has the tallest tooltip: taller than a phone-sized map.
    await dayRows(page).filter({ hasText: 'Murchison' }).focus()
    const tooltip = page.getByTestId('route-map-tooltip')
    await expect(tooltip).toBeVisible()

    // Measure both boxes in one go: the page may still be scrolling, so two
    // separate boundingBox() calls can see different scroll positions.
    const cardTopMinusMapBottom = await tooltip.evaluate((card) => {
      const map = card.parentElement?.querySelector('svg[role="img"]')
      if (!map) throw new Error('map not found next to the tooltip')
      return card.getBoundingClientRect().top - map.getBoundingClientRect().bottom
    })
    expect(cardTopMinusMapBottom).toBeGreaterThanOrEqual(0)
  })

  test('the animal filter dims the days where that animal is not found', async ({ page }) => {
    await page.goto(`${URL}#22-dagen-diep-in-oeganda`)

    const gorillas = main(page).getByRole('button', { name: 'Mountain gorillas' })
    await gorillas.click()
    await expect(gorillas).toHaveAttribute('aria-pressed', 'true')

    // Gorillas live in Bwindi only: its day stays lit, the first day dims.
    await expect(dayRows(page).filter({ hasText: 'Bwindi' })).not.toHaveClass(/dim/)
    await expect(dayRows(page).first()).toHaveClass(/dim/)

    await gorillas.click()
    await expect(dayRows(page).first()).not.toHaveClass(/dim/)
  })

  test('the Dutch URL resolves to the same page', async ({ page }) => {
    const response = await page.goto('/nl/routekaart')
    expect(response?.status()).toBe(200)
    await expect(main(page).getByRole('navigation', { name: 'Reizen' })).toBeVisible()
  })

  // DEV-ROUTE(route-map): remove with the temporary nav link.
  test('the header nav links here, tagged dev', async ({ page }) => {
    await page.goto('/en')
    const link = page.getByRole('banner').getByRole('link', { name: 'Route map dev' })
    await expect(link).toBeVisible()
    await link.click()

    await expect(page).toHaveURL(/\/en\/route-map(#.*)?$/)
    await expect(picker(page).getByRole('button').first()).toBeVisible()
  })
})
