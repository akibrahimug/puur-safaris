import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SiteBanners } from './site-banners'
import { readCookie } from '@/lib/locale-hint'

function clearCookies() {
  for (const c of document.cookie.split(';')) {
    const name = c.split('=')[0].trim()
    if (name) document.cookie = `${name}=; path=/; max-age=0`
  }
}

const COUNTRY_EN = { name: 'View in English' }
const COUNTRY_NL = { name: 'Bekijk in het Nederlands' }
const CONSENT_NL = { name: 'Accepteren' }

describe('SiteBanners', () => {
  beforeEach(clearCookies)

  it('shows the consent notice when no choice is saved', async () => {
    render(<SiteBanners locale="nl" />)
    expect(await screen.findByRole('region', CONSENT_NL)).toBeInTheDocument()
    expect(screen.queryByRole('region', COUNTRY_EN)).not.toBeInTheDocument()
  })

  it('shows nothing when consent is saved and there is no hint', () => {
    document.cookie = 'ga_consent=granted; path=/'
    render(<SiteBanners locale="nl" />)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })

  it('shows the country banner for the hinted locale, pushed below the consent notice', async () => {
    document.cookie = 'puur_locale_hint=en; path=/'
    render(<SiteBanners locale="nl" />)
    const banner = await screen.findByRole('region', COUNTRY_EN)
    expect(banner.className).toContain('top-36')
    expect(screen.getByRole('region', CONSENT_NL)).toBeInTheDocument()
  })

  it('keeps the country banner at the top when consent is already saved', async () => {
    document.cookie = 'ga_consent=denied; path=/'
    document.cookie = 'puur_locale_hint=nl; path=/'
    render(<SiteBanners locale="en" />)
    const banner = await screen.findByRole('region', COUNTRY_NL)
    expect(banner.className).toContain('top-20')
  })

  it('ignores a hint for the locale already shown, or an unknown one', () => {
    document.cookie = 'ga_consent=granted; path=/'
    document.cookie = 'puur_locale_hint=nl; path=/'
    const { unmount } = render(<SiteBanners locale="nl" />)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    unmount()
    document.cookie = 'puur_locale_hint=fr; path=/'
    render(<SiteBanners locale="nl" />)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })
})

describe('readCookie', () => {
  beforeEach(clearCookies)

  it('reads a value and returns undefined when missing', () => {
    document.cookie = 'puur_locale_hint=en; path=/'
    document.cookie = 'other=x%20y; path=/'
    expect(readCookie('puur_locale_hint')).toBe('en')
    expect(readCookie('other')).toBe('x y')
    expect(readCookie('missing')).toBeUndefined()
  })
})
