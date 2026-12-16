// DEV-ROUTE(route-map): delete together with dev-nav-link.tsx.
import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Header } from './header'
import type { SiteSettings } from '@/lib/types'

const settings = {
  siteName: 'Puur Uganda Reizen',
  mainNavigation: [
    { label: 'Safari Trips', href: '/safari-reizen' },
    { label: 'Contact', href: '/contact' },
  ],
} as SiteSettings

describe('route-map dev link in the header', () => {
  it('comes after the CMS links and is the only link with the dev tag', () => {
    render(<Header settings={settings} locale="en" />)
    const links = within(screen.getByRole('navigation')).getAllByRole('link')

    expect(links).toHaveLength(3)
    expect(links[2]).toHaveAttribute('href', '/en/route-map')
    expect(links[2]).toHaveAccessibleName('Route map dev')
    expect(links[0]).toHaveAccessibleName('Safari Trips')
    expect(links[1]).toHaveAccessibleName('Contact')
  })

  it('uses the Dutch label and route on /nl', () => {
    render(<Header settings={settings} locale="nl" />)
    const link = within(screen.getByRole('navigation')).getByRole('link', { name: 'Routekaart dev' })
    expect(link).toHaveAttribute('href', '/nl/routekaart')
  })

  it('is in the mobile menu too, tagged', async () => {
    const user = userEvent.setup()
    render(<Header settings={settings} locale="en" labels={{ menuLabel: 'Open menu' }} />)
    await user.click(screen.getByRole('button', { name: 'Open menu' }))

    const menu = document.getElementById('mobile-nav')
    if (!menu) throw new Error('mobile menu did not open')
    const link = within(menu).getByRole('link', { name: 'Route map dev' })
    expect(link).toHaveAttribute('href', '/en/route-map')
  })
})
