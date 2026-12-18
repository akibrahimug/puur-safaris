import { test, expect } from '@playwright/test'

// Pages are static, so the banners are decided in the browser from cookies
// (see src/components/shared/site-banners.tsx and src/lib/locale-hint.ts).
test.describe('top-of-page banners', () => {
  test('a non-Dutch visitor on /nl gets the country banner and the consent notice', async ({ page }) => {
    await page.setExtraHTTPHeaders({ 'x-vercel-ip-country': 'US' })
    await page.goto('/nl/contact')
    await expect(page.getByRole('region', { name: 'View in English' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Accepteren' })).toBeVisible()
  })

  test('a Dutch visitor on /nl with consent saved sees no banner', async ({ page, context }) => {
    await context.addCookies([{ name: 'ga_consent', value: 'granted', url: test.info().project.use.baseURL ?? 'http://localhost:3000' }])
    await page.setExtraHTTPHeaders({ 'x-vercel-ip-country': 'NL' })
    await page.goto('/nl/contact')
    await expect(page.getByRole('heading').first()).toBeVisible()
    await expect(page.getByRole('region', { name: 'View in English' })).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Accepteren' })).toHaveCount(0)
  })

  test('<html lang> follows the URL', async ({ page }) => {
    await page.goto('/en')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await page.goto('/nl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
  })
})
