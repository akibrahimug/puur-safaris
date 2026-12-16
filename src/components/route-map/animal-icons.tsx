import type { ReactNode } from 'react'
import type { AnimalKey, BigAnimalKey } from '@/lib/route-map/animals'

// Simple 32×32 silhouettes for the filterable animals, drawn in currentColor.
// Ported 1:1 from the route-map design; minor species have no icon.

const HL = { fill: '#fff', fillOpacity: 0.6 } as const

function Line({ d, w = 2 }: { d: string; w?: number }) {
  return <path d={d} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" />
}

const ICONS: Record<BigAnimalKey, ReactNode> = {
  elephant: (
    <>
      <ellipse cx="13" cy="17" rx="9" ry="6" />
      <rect x="6" y="20" width="3" height="7" rx="1" />
      <rect x="10.5" y="20" width="3" height="7" rx="1" />
      <rect x="15.5" y="20" width="3" height="7" rx="1" />
      <circle cx="22.5" cy="13.5" r="5" />
      <Line d="M26 15c2.2 2 2.2 7 1 10" w={2.6} />
      <ellipse cx="20.5" cy="14" rx="2.6" ry="3.8" {...HL} />
    </>
  ),
  giraffe: (
    <>
      <ellipse cx="11" cy="19" rx="7" ry="4" />
      <rect x="5.5" y="20" width="2" height="9" rx="1" />
      <rect x="8.5" y="20" width="2" height="9" rx="1" />
      <rect x="13" y="20" width="2" height="9" rx="1" />
      <rect x="15.5" y="20" width="2" height="9" rx="1" />
      <path d="M14.5 17L21.5 5l3 1.5-6.5 12.5z" />
      <ellipse cx="24.5" cy="6" rx="4" ry="2.2" transform="rotate(20 24.5 6)" />
      <Line d="M22.5 4V1.5M24.5 4.5V2" w={1.4} />
      <circle cx="10" cy="18" r="1.2" {...HL} />
      <circle cx="13.5" cy="19.5" r="1.1" {...HL} />
      <circle cx="18.6" cy="12" r="1" {...HL} />
    </>
  ),
  rhino: (
    <>
      <ellipse cx="13" cy="18" rx="10" ry="6.5" />
      <path d="M20 13q6.5-.5 9.5 6.5l-2 1.5-8-1z" />
      <path d="M26 16.5l1.5-6 1.5 6.5z" />
      <path d="M21 12.5l1-3.5 1.5 3.5z" />
      <rect x="5.5" y="21" width="3.2" height="6" rx="1" />
      <rect x="10" y="21" width="3.2" height="6" rx="1" />
      <rect x="15" y="21" width="3.2" height="6" rx="1" />
      <rect x="19" y="20" width="3.2" height="7" rx="1" />
    </>
  ),
  hippo: (
    <>
      <ellipse cx="13" cy="18" rx="11" ry="7" />
      <rect x="19" y="12" width="11.5" height="9" rx="4.5" />
      <circle cx="21.5" cy="11.5" r="1.8" />
      <circle cx="26.5" cy="15" r="1" {...HL} />
      <rect x="5" y="22" width="3.5" height="5" rx="1" />
      <rect x="10" y="22" width="3.5" height="5" rx="1" />
      <rect x="16" y="22" width="3.5" height="5" rx="1" />
    </>
  ),
  lion: (
    <>
      <ellipse cx="12" cy="19" rx="9" ry="5" />
      <rect x="5" y="21" width="2.5" height="7" rx="1" />
      <rect x="9" y="21" width="2.5" height="7" rx="1" />
      <rect x="14" y="21" width="2.5" height="7" rx="1" />
      <rect x="17.5" y="21" width="2.5" height="7" rx="1" />
      <Line d="M3.5 17q-2 5 0 8" />
      <circle cx="2.8" cy="25.5" r="1.4" />
      <circle cx="22" cy="13" r="7.5" fillOpacity={0.55} />
      <circle cx="23.5" cy="13.5" r="4.3" />
    </>
  ),
  treelion: (
    <>
      <rect x="3" y="8" width="3.2" height="22" rx="1" />
      <Line d="M4.5 18L30 12.5" w={2.6} />
      <ellipse cx="16" cy="12.6" rx="7.5" ry="3" />
      <circle cx="24" cy="9.5" r="4.3" fillOpacity={0.55} />
      <circle cx="24.6" cy="9.8" r="2.8" />
      <Line d="M9 13.5q-1.5 5 .5 8.5" w={1.6} />
    </>
  ),
  leopard: (
    <>
      <ellipse cx="13" cy="18" rx="9" ry="4.2" />
      <rect x="6" y="20" width="2" height="8" rx="1" />
      <rect x="9.5" y="20" width="2" height="8" rx="1" />
      <rect x="15" y="20" width="2" height="8" rx="1" />
      <rect x="18.5" y="20" width="2" height="8" rx="1" />
      <circle cx="24" cy="14" r="3.8" />
      <path d="M21.5 11l.5-2.5 2 2zM25 10.4l1.5-2 .8 2.6z" />
      <Line d="M4.5 16.5Q1 20 3 27" w={1.8} />
      <circle cx="10" cy="17" r="1.1" {...HL} />
      <circle cx="14" cy="18.5" r="1.1" {...HL} />
      <circle cx="17.5" cy="16.8" r="1.1" {...HL} />
    </>
  ),
  cheetah: (
    <>
      <ellipse cx="13" cy="16.5" rx="9" ry="3.6" />
      <rect x="5.5" y="18" width="1.8" height="10.5" rx=".9" />
      <rect x="9" y="18" width="1.8" height="10.5" rx=".9" />
      <rect x="15.5" y="18" width="1.8" height="10.5" rx=".9" />
      <rect x="19" y="18" width="1.8" height="10.5" rx=".9" />
      <circle cx="24" cy="12.5" r="3.2" />
      <Line d="M4.5 15Q0 18 2.5 25" w={1.6} />
      <circle cx="10" cy="16" r=".8" {...HL} />
      <circle cx="13" cy="17" r=".8" {...HL} />
      <circle cx="16.5" cy="15.8" r=".8" {...HL} />
    </>
  ),
  zebra: (
    <>
      <ellipse cx="12" cy="17" rx="8.5" ry="5" />
      <path d="M17 15l4.5-9 4 2-4.5 9z" />
      <path d="M21 6.5q4-1.5 8 2.5l-2 2.5-6-2z" />
      <rect x="5" y="19" width="2.4" height="9" rx="1" />
      <rect x="8.5" y="19" width="2.4" height="9" rx="1" />
      <rect x="14" y="19" width="2.4" height="9" rx="1" />
      <rect x="17" y="19" width="2.4" height="9" rx="1" />
      <path
        d="M8 13v8M11 12v10M14 12v9M20 9.5l3 1.5M19 12l3 1.5"
        fill="none"
        stroke="#fff"
        strokeOpacity={0.7}
        strokeWidth={1.2}
      />
    </>
  ),
  gorilla: (
    <>
      <path d="M5 28l1.5-10Q9 9 17 9.5q7 .5 9 5l2.5 13.5h-4l-1.5-7-2.5 7h-4v-5h-5l-1.5 5z" />
      <circle cx="23.5" cy="10" r="4.6" />
      <ellipse cx="25" cy="11.5" rx="2.4" ry="2" {...HL} />
    </>
  ),
  chimp: (
    <>
      <ellipse cx="16" cy="21.5" rx="7.5" ry="7" />
      <circle cx="16" cy="9.5" r="5.5" />
      <circle cx="10" cy="9.5" r="2.2" />
      <circle cx="22" cy="9.5" r="2.2" />
      <ellipse cx="16" cy="11" rx="3.4" ry="3" {...HL} />
      <Line d="M9.5 18q-3 5 0 9M22.5 18q3 5 0 9" w={2.6} />
    </>
  ),
  golden: (
    <>
      <ellipse cx="13" cy="20" rx="6.5" ry="7" />
      <circle cx="13" cy="9" r="5" />
      <ellipse cx="13" cy="10.5" rx="3" ry="2.6" {...HL} />
      <Line d="M19 25q8 1 8-6t-5-5" w={2.2} />
      <circle cx="8" cy="8" r="1.8" />
      <circle cx="18" cy="8" r="1.8" />
    </>
  ),
  shoebill: (
    <>
      <ellipse cx="13" cy="15" rx="6.5" ry="7.5" transform="rotate(-15 13 15)" />
      <circle cx="19" cy="7.5" r="4" />
      <path d="M21.5 5.5L31 9.5l-1 1.5-8.5 0z" />
      <Line d="M12 22v8M15 22v8" w={1.6} />
    </>
  ),
}

/** The animal's silhouette, or nothing for species without an icon. */
export function AnimalIcon({ animal }: { animal: AnimalKey }) {
  const body = (ICONS as Partial<Record<AnimalKey, ReactNode>>)[animal]
  if (!body) return null
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
      {body}
    </svg>
  )
}
