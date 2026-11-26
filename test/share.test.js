import assert from 'node:assert/strict'
import test from 'node:test'
import { Buffer } from 'node:buffer'
import { EXAMPLE_INPUTS } from '../src/inputs.js'
import { makeShareUrl, migrateLocation, readLocation } from '../src/share.js'

test('le nouveau lien garde les paramètres dans le fragment et exclut le nom', () => {
  const url = new URL(makeShareUrl(new URL('https://example.com/form'), { ...EXAMPLE_INPUTS, scenarioName: 'Alexandre' }))
  assert.equal(url.pathname, '/')
  assert.equal(url.search, '')
  assert.match(url.hash, /^#simulation=/)
  assert.deepEqual(readLocation(url).shared.inputs, EXAMPLE_INPUTS)
  assert.equal(readLocation(url).shared.inputs.scenarioName, undefined)
})

test('un lien V1 reste lisible puis est converti en lien V2 sans query string', () => {
  const token = Buffer.from(JSON.stringify({ v: 1, name: 'Ancien', inputs: {
    purchasePrice: 250000, monthlyRent: 1250, horizonYears: 7, opportunityReturn: 3, loanDurationYears: 20,
  } })).toString('base64url')
  const url = new URL('https://example.com/?simulation=' + token)
  const session = readLocation(url)
  assert.equal(session.shared.legacy, true)
  assert.equal(session.shared.inputs.loanYears, 20)
  const v2 = new URL(migrateLocation(url, session), url)
  assert.equal(v2.search, '')
  assert.deepEqual(readLocation(v2).shared.inputs, session.shared.inputs)
})

test('les liens publics et le retour du navigateur gardent les bons écrans', () => {
  for (const [path, screen] of [
    ['/#/form', '/form'], ['/form/', '/form'], ['/methodologie#confidentialite', '/methodologie'], ['/scenarios', '/scenarios'],
  ]) assert.equal(readLocation(new URL('https://example.com' + path)).path, screen)
  assert.equal(readLocation(new URL('https://example.com/#simulation=%')).invalid, true)
})
