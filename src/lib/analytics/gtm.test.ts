import { afterEach, describe, expect, it } from 'vitest'
import { gtmBootstrapScript, trackEvent } from './gtm'

afterEach(() => {
  // @ts-expect-error — test cleanup of a global we don't otherwise touch
  delete window.dataLayer
})

describe('trackEvent', () => {
  it('creates window.dataLayer on first call', () => {
    expect(window.dataLayer).toBeUndefined()
    trackEvent('contact_form_submit')
    expect(Array.isArray(window.dataLayer)).toBe(true)
  })

  it('pushes an object with the event name and given params', () => {
    trackEvent('booking_form_submit', { trip_slug: 'gorilla-trek', booking_number: 'PUR-1' })
    expect(window.dataLayer).toContainEqual({
      event: 'booking_form_submit',
      trip_slug: 'gorilla-trek',
      booking_number: 'PUR-1',
    })
  })

  it('appends to an existing dataLayer instead of replacing it', () => {
    trackEvent('pageview', { page_path: '/nl' })
    trackEvent('pageview', { page_path: '/nl/contact' })
    expect(window.dataLayer).toHaveLength(2)
  })

  it('defaults params to an empty object when omitted', () => {
    trackEvent('blog_submission')
    expect(window.dataLayer).toContainEqual({ event: 'blog_submission' })
  })
})

describe('gtmBootstrapScript', () => {
  function clearCookies() {
    for (const c of document.cookie.split(';')) {
      const name = c.split('=')[0].trim()
      if (name) document.cookie = `${name}=; path=/; max-age=0`
    }
  }

  /** Runs the loader against jsdom and reports whether it queued GTM. */
  function runLoader(): boolean {
    document.head.innerHTML = '<script></script>'
    new Function(gtmBootstrapScript('GTM-TEST', 'ga_consent'))()
    const loaded = Array.from(document.scripts).some((s) => s.src.includes('gtm.js?id=GTM-TEST'))
    document.head.innerHTML = ''
    return loaded
  }

  afterEach(clearCookies)

  it('loads GTM by default and when consent is granted', () => {
    expect(runLoader()).toBe(true)
    document.cookie = 'ga_consent=granted; path=/'
    expect(runLoader()).toBe(true)
  })

  it('skips GTM when consent is denied, wherever the cookie sits', () => {
    document.cookie = 'a=1; path=/'
    document.cookie = 'ga_consent=denied; path=/'
    document.cookie = 'b=2; path=/'
    expect(runLoader()).toBe(false)
  })

  it('does not mistake a similarly named cookie for a denial', () => {
    document.cookie = 'x_ga_consent=denied; path=/'
    expect(runLoader()).toBe(true)
  })
})
