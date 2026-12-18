import type { Metadata } from 'next'
import { NotFoundContent } from '@/components/shared/not-found-content'
import { sora, barriecito } from './fonts'
import './globals.css'

// URLs that match no route at all. The site has no single root layout (each
// locale's root is src/app/[lang]/layout.tsx), so this page brings its own
// <html>, styles and fonts. Enabled by experimental.globalNotFound.
export const metadata: Metadata = {
  title: '404 - Pagina niet gevonden',
}

export default function GlobalNotFound() {
  return (
    <html lang="nl" className={`${sora.variable} ${barriecito.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <NotFoundContent />
      </body>
    </html>
  )
}
