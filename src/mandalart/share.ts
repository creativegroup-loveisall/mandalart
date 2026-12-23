import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { normalize, type Mandalart } from './model'

const HASH_KEY = 'm='

/** Encode a mandalart into a URL-safe string for share links. */
export function encode(m: Mandalart): string {
  return compressToEncodedURIComponent(JSON.stringify(m))
}

export function decode(s: string): Mandalart | null {
  try {
    const json = decompressFromEncodedURIComponent(s)
    if (!json) return null
    return normalize(JSON.parse(json))
  } catch {
    return null
  }
}

export function shareUrl(m: Mandalart, base = window.location.href): string {
  const url = new URL(base)
  url.hash = HASH_KEY + encode(m)
  return url.toString()
}

export function readFromHash(hash = window.location.hash): Mandalart | null {
  const h = hash.replace(/^#/, '')
  if (!h.startsWith(HASH_KEY)) return null
  return decode(h.slice(HASH_KEY.length))
}
