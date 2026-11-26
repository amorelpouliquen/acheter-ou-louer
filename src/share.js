import { normalizeStoredInputs } from './inputs.js'

const SHARE_KEY = 'simulation'
const MAX_PAYLOAD_LENGTH = 12000

function encode(value) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function decode(value) {
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/')
  return JSON.parse(new TextDecoder('utf-8', { fatal: true })
    .decode(Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))))
}

export function readLocation(location) {
  const url = new URL(location.href)
  const fragment = new URLSearchParams(url.hash.slice(1))
  const legacyLink = url.searchParams.get(SHARE_KEY)
  const token = fragment.get(SHARE_KEY) ?? legacyLink
  const path = token !== null ? '/' : url.hash === '#/form' || /^\/form\/?$/.test(url.pathname)
    ? '/form' : /^\/methodologie\/?$/.test(url.pathname) ? '/methodologie' : /^\/scenarios\/?$/.test(url.pathname) ? '/scenarios' : '/'
  let shared = null
  let invalid = false
  if (token !== null) {
    try {
      if (!token || token.length > MAX_PAYLOAD_LENGTH) throw new Error('Longueur invalide')
      const payload = decode(token)
      if (![1, 2].includes(payload?.v) || !payload.inputs || typeof payload.inputs !== 'object' || Array.isArray(payload.inputs)) {
        throw new Error('Format inconnu')
      }
      shared = { inputs: normalizeStoredInputs(payload.inputs, payload.v === 1), legacy: payload.v === 1 }
    } catch {
      invalid = true
    }
  }
  return { path, shared, invalid, legacyLink }
}

export function migrateLocation(url, session) {
  if (session.legacyLink !== null) {
    return session.invalid ? '/' : '/#simulation=' + encode({ v: 2, inputs: session.shared.inputs })
  }
  if (!url.hash.startsWith('#simulation=') && (url.pathname !== session.path || url.hash === '#/form' || url.hash === '#/')) {
    return session.path + url.search
  }
  return null
}

export function makeShareUrl(location, draft) {
  const url = new URL('/', location.origin)
  url.hash = new URLSearchParams({ [SHARE_KEY]: encode({ v: 2, inputs: normalizeStoredInputs(draft) }) }).toString()
  return url.toString()
}
