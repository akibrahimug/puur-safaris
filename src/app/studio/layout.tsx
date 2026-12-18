// The Studio's own root layout. The site's root layouts live under
// src/app/[lang]/, so /studio gets a bare document: Sanity Studio brings its
// own styles and fonts.
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  )
}
