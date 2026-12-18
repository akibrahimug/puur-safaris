import { Sora, Barriecito } from 'next/font/google'

// Shared by the root layouts (src/app/[lang]/layout.tsx) and
// src/app/global-not-found.tsx, which renders without any layout.
export const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
})

export const barriecito = Barriecito({
  subsets: ['latin'],
  variable: '--font-barriecito',
  weight: '400',
  display: 'swap',
})
