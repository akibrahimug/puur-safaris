import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { draftMode } from 'next/headers'
import { Suspense } from 'react'
import Script from 'next/script'
import { Analytics } from '@vercel/analytics/next'
import { VisualEditing } from 'next-sanity/visual-editing'
import { SanityLive } from '@/sanity/live'
import { ThemeProvider } from '@/providers/theme-provider'
import { SuppressHydrationWarnings } from '@/components/shared/suppress-hydration-warnings'
import { RouteTracker } from '@/components/shared/route-tracker'
import { GTM_ID, gtmBootstrapScript } from '@/lib/analytics/gtm'
import { GA_CONSENT_COOKIE } from '@/lib/analytics/consent'
import { stegaClean } from '@sanity/client/stega'
import { locales, hasLocale, type Locale } from '@/i18n/config'
import { getSiteSettings } from '@/lib/data'
import { buildMetadata, organizationJsonLd, websiteJsonLd, getBaseUrl } from '@/lib/seo'
import { sora, barriecito } from '../fonts'
import '../globals.css'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>
}): Promise<Metadata> {
  const { lang } = await params
  if (!hasLocale(lang)) return {}

  const settings = await getSiteSettings(lang as Locale)
  const baseUrl = getBaseUrl()

  return {
    ...buildMetadata(
      {
        title: settings.defaultSeoTitle ?? settings.siteName,
        description: settings.defaultSeoDescription,
      },
      settings,
    ),
    metadataBase: new URL(baseUrl),
    applicationName: stegaClean(settings.siteName),
    // NOTE: do NOT set `icons` from the Sanity logo's raw asset URL. The logo
    // is a large, non-square JPG (the original upload) — using it as a favicon
    // shadows the proper `src/app/favicon.ico` and renders blurry in the tab.
    // Next.js serves the static multi-size favicon.ico automatically. If a
    // CMS-driven favicon is ever wanted, generate a square optimised icon with
    // `sanityImageUrl(settings.logo, 256)`, not `settings.logo.asset.url`.
    keywords: ['safari', 'Uganda safaris', 'gorilla trekking', 'wildlife safari', 'Africa travel', 'safari tours'],
    authors: [{ name: stegaClean(settings.siteName) }],
    creator: stegaClean(settings.siteName),
    publisher: stegaClean(settings.siteName),
    formatDetection: { email: false, telephone: false },
  }
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()

  const locale = lang as Locale
  const settings = await getSiteSettings(locale)
  const orgSchema = organizationJsonLd(settings)
  const webSchema = websiteJsonLd(settings, locale)

  // This is the site's root layout (the Studio has its own, and unmatched URLs
  // use global-not-found.tsx). It must not read headers() or cookies(): that
  // would render every page per request instead of serving it from the CDN
  // cache. <html lang> comes from the URL, GTM checks the consent cookie in the
  // browser (gtmBootstrapScript), and the banners are decided by <SiteBanners>.
  return (
    // `lang` declares the page's authored source language. `translate="no"`
    // (+ the notranslate meta) tells browsers NOT to offer "Translate this
    // page?" — /nl always shows authored Dutch and /en authored English, never a
    // machine translation layered on top. Cross-locale switching is offered by
    // <CountryBanner> instead. `suppressHydrationWarning` stays because Sanity
    // stega-encoded content and visual-editing live updates can perturb the DOM
    // during hydration.
    <html lang={locale} translate="no" className={`${sora.variable} ${barriecito.variable} h-full antialiased`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <meta name="google" content="notranslate" />
        <meta httpEquiv="content-language" content={locale} />
        {GTM_ID && (
          // `beforeInteractive` is always hoisted into <head>: the officially
          // supported way to place GTM "as high as possible in <head>".
          <Script id="gtm-head" strategy="beforeInteractive">
            {gtmBootstrapScript(GTM_ID, GA_CONSENT_COOKIE)}
          </Script>
        )}
      </head>
      <body className="min-h-full flex flex-col font-sans" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSchema) }}
        />
        {GTM_ID && (
          // For visitors without JavaScript. It can't read the consent cookie,
          // so it follows the default (tracking on).
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        )}
        <ThemeProvider>
          {children}
        </ThemeProvider>
        {GTM_ID && (
          <Suspense fallback={null}>
            <RouteTracker />
          </Suspense>
        )}
        <SuppressHydrationWarnings />
        <SanityLive />
        {(await draftMode()).isEnabled && <VisualEditing />}
        <Analytics />
      </body>
    </html>
  )
}
