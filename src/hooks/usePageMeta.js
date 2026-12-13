import { useEffect } from 'react'

export function usePageMeta(title, description) {
  useEffect(() => {
    document.title = title ? `${title} — AERIS Sky Homes` : 'AERIS Sky Homes — Luxury Architectural Residences'
    let m = document.querySelector('meta[name="description"]')
    if (!m) {
      m = document.createElement('meta')
      m.name = 'description'
      document.head.appendChild(m)
    }
    if (description) m.content = description
    const og = document.querySelector('meta[property="og:title"]')
    if (og) og.content = document.title
  }, [title, description])
}
