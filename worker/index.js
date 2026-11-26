const CANONICAL_URL = 'https://acheter-ou-louer.morelpouliquen.com'
const ALIAS = 'louer-ou-acheter.morelpouliquen.com'
const ROUTES = new Map([
  ['/', {}],
  ['/form', { title: 'Questionnaire guidé · Louer ou acheter', description: 'Préparez en trois étapes votre comparaison entre achat et location.' }],
  ['/methodologie', { title: 'Méthode de calcul · Louer ou acheter', description: 'Découvrez comment sont calculés le budget logement et le patrimoine net, à capital et budget mensuels égaux.' }],
  ['/scenarios', { title: 'Mes simulations · Louer ou acheter', description: 'Retrouvez vos simulations immobilières enregistrées dans votre navigateur.', private: true }],
])

const commonHeaders = {
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
}

function plain(text, status, headers = {}) {
  return new Response(text, { status, headers: { ...commonHeaders, ...headers } })
}

function redirect(location, status) {
  return plain(null, status, { Location: location.toString(), 'Cache-Control': status === 302 ? 'no-store' : 'public, max-age=3600' })
}

function rewriteMetadata(response, route, path) {
  const canonical = CANONICAL_URL + path
  return new HTMLRewriter()
    .on('link[rel="canonical"]', { element(element) { element.setAttribute('href', canonical) } })
    .on('title', { element(element) { if (route.title) element.setInnerContent(route.title) } })
    .on('meta[name="description"], meta[property="og:description"]', {
      element(element) { if (route.description) element.setAttribute('content', route.description) },
    })
    .on('meta[property="og:title"]', { element(element) { if (route.title) element.setAttribute('content', route.title) } })
    .on('meta[property="og:url"]', { element(element) { element.setAttribute('content', canonical) } })
    .transform(response)
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/api/simulations/log') {
      return plain(null, 410, { 'Cache-Control': 'no-store' })
    }
    if (url.pathname.startsWith('/api/')) {
      return plain(null, 404, { 'Cache-Control': 'no-store' })
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return plain(null, 405, { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' })
    }
    const path = url.pathname.replace(/\/+$/, '') || '/'
    const route = ROUTES.get(path)
    if (!route) return env.ASSETS.fetch(request)
    if (url.searchParams.has('simulation')) {
      const target = new URL('/', url)
      const token = url.searchParams.get('simulation')
      if (token.length <= 12000) target.hash = new URLSearchParams({ simulation: token })
      else target.hash = 'simulation='
      return redirect(target, 302)
    }
    if (url.pathname !== path) {
      url.pathname = path
      return redirect(url, 308)
    }

    const response = await env.ASSETS.fetch(new Request(new URL('/', url), request))
    const headers = new Headers(response.headers)
    headers.set('X-Simulation-Version', '2.0.0')
    if (route.private || (url.origin !== CANONICAL_URL && url.hostname !== ALIAS)) {
      headers.set('X-Robots-Tag', 'noindex')
    }
    const document = new Response(response.body, { status: response.status, headers })
    return request.method === 'HEAD' ? document : rewriteMetadata(document, route, path)
  },
}
