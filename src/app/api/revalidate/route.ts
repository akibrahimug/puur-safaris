import { revalidatePath } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-revalidate-secret')

  if (secret !== process.env.SANITY_REVALIDATE_SECRET) {
    return NextResponse.json({ error: 'Onbevoegde toegang' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { _type } = body as { _type?: string }

    if (_type === 'trip') {
      revalidatePath('/safaris', 'page')
      revalidatePath('/safaris/[slug]', 'page')
      revalidatePath('/route-map', 'page')
      revalidatePath('/', 'page')
    } else if (_type === 'mapPlace' || _type === 'routeMapPage') {
      revalidatePath('/route-map', 'page')
    } else if (_type === 'destination') {
      revalidatePath('/destinations', 'page')
      revalidatePath('/destinations/[slug]', 'page')
      revalidatePath('/', 'page')
    } else if (_type === 'blogPost') {
      revalidatePath('/blog', 'page')
      revalidatePath('/blog/[slug]', 'page')
    } else if (_type === 'testimonial') {
      revalidatePath('/', 'page')
    } else if (_type === 'googleReview') {
      revalidatePath('/', 'page')
    } else if (_type === 'faqItem') {
      revalidatePath('/faq', 'page')
    } else if (_type === 'siteSettings') {
      revalidatePath('/', 'layout')
    } else if (_type === 'homePage') {
      revalidatePath('/', 'page')
    } else if (_type === 'aboutPage') {
      revalidatePath('/about', 'page')
    }

    return NextResponse.json({ revalidated: true, type: _type })
  } catch {
    return NextResponse.json({ error: 'Ongeldige aanvraag' }, { status: 400 })
  }
}
