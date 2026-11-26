import assert from 'node:assert/strict'
import test from 'node:test'
import { DEFAULT_INPUTS, EXAMPLE_INPUTS, changePricingMode, normalizeStoredInputs, validateInputs } from '../src/inputs.js'
import { calculateScenario, calculateSensitivity, findCrossings, loanPayment, winner } from '../src/model.js'

const simple = {
  ...DEFAULT_INPUTS,
  purchasePrice: 300000,
  monthlyRent: 1000,
  horizonYears: 5,
  mortgageRate: 0,
  acquisitionRate: 0,
  growthHome: 0,
  growthRent: 0,
  returnRate: 0,
}
const closeTo = (value, expected, tolerance = 0.01) => assert.ok(Math.abs(value - expected) < tolerance, `${value}, attendu ${expected}`)

test('le cas de l’audit donne 3 106 € d’avance à la location à cinq ans', () => {
  const scenario = calculateScenario(EXAMPLE_INPUTS)
  assert.equal(scenario.winner, 'rent')
  assert.equal(Math.round(scenario.result.advantage), -3106)
  assert.equal(Math.round(scenario.monthlyBuy), 1639)
  assert.equal(scenario.monthlyRent, 1075)
  assert.equal(Math.round(calculateScenario({ ...EXAMPLE_INPUTS, horizonYears: 10 }).result.advantage), 23209)
  assert.equal(calculateSensitivity(scenario).some(({ minus, plus }) => winner(minus) !== winner(plus)), true)
})

test('un prêt à 0 % transforme exactement les paiements de principal en patrimoine', () => {
  const scenario = calculateScenario(simple)
  assert.equal(scenario.payment, 1000)
  closeTo(scenario.result.buy, 60000)
  closeTo(scenario.result.rent, 0)
  closeTo(scenario.result.principalPaid, 60000)
  closeTo(scenario.result.balance, 240000)
})

test('à prix stable, achat comptant et location gratuite laissent le même patrimoine', () => {
  const scenario = calculateScenario({ ...simple, downPayment: 300000, monthlyRent: 0 })
  assert.equal(scenario.payment, 0)
  assert.equal(scenario.winner, 'tie')
  assert.equal(scenario.crossings.length, 0)
  closeTo(scenario.result.buy, 300000)
  closeTo(scenario.result.rent, 300000)
})

test('le rendement de l’apport intervient une seule fois dans un achat comptant', () => {
  const scenario = calculateScenario({ ...simple, downPayment: 300000, monthlyRent: 0, returnRate: 4 })
  closeTo(scenario.result.advantage, 300000 * (1 - 1.04 ** 5))
})

test('assurance et indemnité anticipée cessent à l’extinction, l’écart épargné continue', () => {
  const scenario = calculateScenario({ ...simple, purchasePrice: 12000, loanYears: 1, horizonYears: 2, borrowerInsurance: 10, earlyRepayment: 400 })
  closeTo(scenario.points[10].balance, 1000)
  assert.equal(scenario.points[10].repaymentFee, 400)
  assert.equal(scenario.points[11].repaymentFee, 0)
  assert.equal(scenario.result.insurancePaid, 120)
  closeTo(scenario.result.savingsBuy, 12000)
  closeTo(scenario.result.savingsRent, 120)
})

test('un rendement négatif s’applique aussi à l’épargne constituée après le prêt', () => {
  const scenario = calculateScenario({ ...simple, purchasePrice: 12000, loanYears: 1, horizonYears: 3, returnRate: -10 })
  const factor = 0.9 ** (1 / 12)
  const expected = Array.from({ length: 24 }, (_, month) => 1000 * factor ** month).reduce((a, b) => a + b, 0)
  closeTo(scenario.result.savingsBuy, expected)
  assert.ok(scenario.result.savingsBuy < 24000)
})

test('le dépôt est récupéré et les frais payés au départ réduisent le capital placé', () => {
  const scenario = calculateScenario({ ...simple, downPayment: 50000, deposit: 1200, entryFees: 300, monthlyRent: 0 })
  assert.equal(scenario.commonCapital, 50000)
  assert.equal(scenario.renterInitial, 1500)
  closeTo(scenario.result.savingsRent - (scenario.result.rent - 1200), 0)
  closeTo(scenario.result.rent, 50000 - 300 + 50000)
})

test('les frais financés et payés comptant consomment chacun une seule fois des ressources', () => {
  const inputs = { ...simple, purchasePrice: 120000, downPayment: 20000, acquisitionRate: 5, loanFees: 1000, saleRate: 4 }
  const financed = calculateScenario(inputs)
  const upfront = calculateScenario({ ...inputs, financeFees: false })
  assert.equal(financed.principal, 106000)
  assert.equal(upfront.principal, 100000)
  assert.equal(financed.ownerInitial, 21000)
  assert.equal(upfront.ownerInitial, 27000)
  closeTo(financed.result.advantage, upfront.result.advantage)
  closeTo(financed.result.saleFees, 4800)
})

test('travaux, inflation et horizon de 40 ans se réconcilient avec les flux', () => {
  const scenario = calculateScenario({ ...simple, renovationCost: 5000, renovationYear: 3, horizonYears: 40, inflation: 2 })
  assert.equal(scenario.points[34].workPaid, 0)
  assert.equal(scenario.points[35].workPaid, 5000)
  assert.equal(scenario.points.length, 480)
  assert.equal(scenario.result.month, 480)
  closeTo(scenario.result.realFactor, 1.02 ** 40)
  closeTo(scenario.result.advantage, 480000 - 5000)
})

test('les montants au m² dérivent du mode actif après une modification et un changement de mode', () => {
  const scenario = { ...simple, pricingMode: 'sqm', surface: '60', purchasePerSqm: '5 000', rentPerSqm: '25,5' }
  const active = calculateScenario(scenario)
  assert.equal(active.price, 300000)
  assert.equal(active.initialRent, 1530)
  assert.equal(calculateScenario({ ...scenario, surface: 80 }).price, 400000)
  const total = changePricingMode(scenario, 'total')
  assert.equal(total.purchasePrice, 300000)
  assert.equal(total.monthlyRent, 1530)
})

test('un projet incomplet, un taux invalide, un apport impossible ou un horizon hors plage bloquent le verdict', () => {
  assert.equal(calculateScenario(DEFAULT_INPUTS), null)
  for (const changes of [{ horizonYears: 41 }, { horizonYears: 5.5 }, { mortgageRate: -2 }, { returnRate: '3,556' }, { downPayment: 400000 }]) {
    assert.equal(validateInputs({ ...simple, ...changes }).valid, false)
  }
})

test('les scénarios hérités gardent les valeurs du mode sélectionné et leurs hypothèses', () => {
  const result = normalizeStoredInputs({
    pricingMode: 'sqm', surfaceSqm: 45, purchasePricePerSqm: 2000, monthlyRentPerSqm: 20,
    purchasePrice: 15, monthlyRent: 15, horizonYears: 10, loanDurationYears: 15, opportunityReturn: -2,
    notaryFeePercent: 0, agencyFeePercent: 0,
  }, true)
  assert.equal(result.downPayment, 90000)
  assert.equal(calculateScenario(result).price, 90000)
  assert.equal(calculateScenario(result).initialRent, 900)
  assert.equal(result.loanYears, 15)
  assert.equal(result.returnRate, -2)
})

test('l’égalité prolongée ne compte pas comme un croisement et les changements multiples sont conservés', () => {
  const points = [0, 12, 0, 0, -30, 0.49, 10, 0].map((advantage, index) => ({ month: index + 1, advantage }))
  assert.deepEqual(findCrossings(points), [{ month: 5, winner: 'rent' }, { month: 7, winner: 'buy' }])
  closeTo(loanPayment(120000, 0.000001, 120), 1000, 0.001)
})
