import { HORIZON_MAX, validateInputs } from './inputs.js'

const MONTHS_PER_YEAR = 12
const NEUTRAL_THRESHOLD = 0.5

export function loanPayment(principal, nominalRate, months) {
  if (principal === 0) return 0
  const monthly = nominalRate / 100 / MONTHS_PER_YEAR
  if (monthly === 0) return principal / months
  return principal * monthly / -Math.expm1(-months * Math.log1p(monthly))
}

export function winner(advantage) {
  if (Math.abs(advantage) < NEUTRAL_THRESHOLD) return 'tie'
  return advantage > 0 ? 'buy' : 'rent'
}

function initialPosition(inputs, price) {
  const fees = price * (inputs.acquisitionRate + inputs.agencyRate) / 100
  const amountToFinance = inputs.financeFees ? price + fees : price
  const principal = Math.max(0, amountToFinance - inputs.downPayment)
  const loanFees = principal > 0 ? inputs.loanFees : 0
  const ownerInitial = Math.min(inputs.downPayment, amountToFinance) + loanFees + (inputs.financeFees ? 0 : fees)
  const renterInitial = inputs.entryFees + inputs.deposit
  const commonCapital = Math.max(ownerInitial, renterInitial)
  return { fees, principal, loanFees, ownerInitial, renterInitial, commonCapital }
}

function simulate({ inputs, price, rent }, months) {
  const initial = initialPosition(inputs, price)
  const loanMonths = inputs.loanYears * MONTHS_PER_YEAR
  const payment = loanPayment(initial.principal, inputs.mortgageRate, loanMonths)
  const monthlyRate = inputs.mortgageRate / 100 / MONTHS_PER_YEAR
  const investmentFactor = (1 + inputs.returnRate / 100) ** (1 / MONTHS_PER_YEAR)
  const propertyFactor = (1 + inputs.growthHome / 100) ** (1 / MONTHS_PER_YEAR)
  const inflationFactor = (1 + inputs.inflation / 100) ** (1 / MONTHS_PER_YEAR)
  const operatingCost = inputs.ownerCharges + (inputs.propertyTax + inputs.maintenance) / MONTHS_PER_YEAR
  const insurance = initial.principal > 0 ? inputs.borrowerInsurance : 0
  const monthlyBuy = payment + insurance + operatingCost
  const monthlyRent = rent + inputs.rentCharges
  const renovationMonth = inputs.renovationYear * MONTHS_PER_YEAR
  let balance = initial.principal
  let savingsBuy = initial.commonCapital - initial.ownerInitial
  let savingsRent = initial.commonCapital - initial.renterInitial
  let rentPaid = 0
  let totalRentSpend = 0
  let totalOwnerSpend = 0
  let interestPaid = 0
  let insurancePaid = 0
  let workPaid = 0
  const points = []

  for (let month = 1; month <= months; month += 1) {
    const year = Math.floor((month - 1) / MONTHS_PER_YEAR)
    const loanActive = balance > 0 && month <= loanMonths
    const interest = loanActive ? balance * monthlyRate : 0
    const principalPaid = loanActive ? (month === loanMonths ? balance : Math.min(balance, payment - interest)) : 0
    const works = month === renovationMonth ? inputs.renovationCost : 0
    const chargeFactor = (1 + inputs.growthCharges / 100) ** year
    const rentDue = rent * (1 + inputs.growthRent / 100) ** year
    const rentCost = rentDue + inputs.rentCharges * chargeFactor
    const insuranceDue = loanActive ? insurance : 0
    const buyCost = principalPaid + interest + insuranceDue + operatingCost * chargeFactor + works

    balance = Math.max(0, balance - principalPaid)
    interestPaid += interest
    insurancePaid += insuranceDue
    workPaid += works
    rentPaid += rentDue
    totalOwnerSpend += buyCost
    totalRentSpend += rentCost
    savingsBuy = savingsBuy * investmentFactor + Math.max(0, rentCost - buyCost)
    savingsRent = savingsRent * investmentFactor + Math.max(0, buyCost - rentCost)

    const propertyValue = price * propertyFactor ** month
    const saleFees = propertyValue * inputs.saleRate / 100
    const repaymentFee = balance > 0 ? inputs.earlyRepayment : 0
    const equity = propertyValue - saleFees - balance - repaymentFee
    const buy = equity + savingsBuy
    const rentWealth = savingsRent + inputs.deposit
    points.push({
      month,
      buy,
      rent: rentWealth,
      advantage: buy - rentWealth,
      realFactor: inflationFactor ** month,
      equity,
      propertyValue,
      saleFees,
      repaymentFee,
      balance,
      savingsBuy,
      savingsRent,
      interestPaid,
      principalPaid: initial.principal - balance,
      insurancePaid,
      workPaid,
      rentPaid,
      totalRentSpend,
      totalOwnerSpend,
    })
  }
  return { points, payment, monthlyBuy, monthlyRent, ...initial }
}

export function findCrossings(points) {
  let lastWinner = 'tie'
  const crossings = []
  for (const point of points) {
    const next = winner(point.advantage)
    if (next === 'tie') continue
    if (lastWinner !== 'tie' && lastWinner !== next) crossings.push({ month: point.month, winner: next })
    lastWinner = next
  }
  return crossings
}

export function calculateScenario(raw) {
  const model = validateInputs(raw)
  if (!model.valid) return null

  const horizon = model.inputs.horizonYears * MONTHS_PER_YEAR
  const baseline = simulate(model, HORIZON_MAX * MONTHS_PER_YEAR)
  const result = baseline.points[horizon - 1]
  return {
    ...baseline,
    inputs: model.inputs,
    price: model.price,
    initialRent: model.rent,
    result,
    winner: winner(result.advantage),
    crossings: findCrossings(baseline.points),
  }
}

export function calculateSensitivity(scenario) {
  const variants = [
    { key: 'growthHome', label: 'Valeur du bien' },
    { key: 'returnRate', label: 'Rendement de l’épargne' },
    { key: 'growthRent', label: 'Évolution du loyer' },
  ]
  return variants.map(({ key, label }) => {
    const estimate = (change) => {
      const inputs = { ...scenario.inputs, [key]: scenario.inputs[key] + change }
      return simulate({ inputs, price: scenario.price, rent: scenario.initialRent }, scenario.result.month).points.at(-1).advantage
    }
    return { key, label, minus: estimate(-1), plus: estimate(1) }
  })
}
