export const HORIZON_MAX = 40

export const DEFAULT_INPUTS = {
  pricingMode: 'total',
  homeType: 'ancien',
  purchasePrice: null,
  monthlyRent: null,
  surface: null,
  purchasePerSqm: null,
  rentPerSqm: null,
  horizonYears: 10,
  downPayment: 0,
  loanYears: 25,
  mortgageRate: 3.5,
  acquisitionRate: 7.5,
  agencyRate: 0,
  loanFees: 0,
  financeFees: true,
  borrowerInsurance: 0,
  ownerCharges: 0,
  rentCharges: 0,
  propertyTax: 0,
  maintenance: 0,
  renovationCost: 0,
  renovationYear: 5,
  entryFees: 0,
  deposit: 0,
  saleRate: 0,
  earlyRepayment: 0,
  growthHome: 2,
  growthRent: 2,
  growthCharges: 0,
  returnRate: 4,
  inflation: 0,
}

export const EXAMPLE_INPUTS = {
  ...DEFAULT_INPUTS,
  purchasePrice: 300000,
  monthlyRent: 1000,
  horizonYears: 5,
  downPayment: 60000,
  ownerCharges: 100,
  rentCharges: 75,
  propertyTax: 1200,
  maintenance: 1500,
}

export const FIELD_RULES = {
  purchasePrice: [1, 50_000_000, 2],
  monthlyRent: [0, 1_000_000, 2],
  surface: [1, 100_000, 2],
  purchasePerSqm: [0.01, 1_000_000, 2],
  rentPerSqm: [0, 100_000, 2],
  horizonYears: [1, HORIZON_MAX, 0],
  downPayment: [0, 50_000_000, 0],
  loanYears: [1, 40, 0],
  mortgageRate: [0, 25, 3],
  acquisitionRate: [0, 25, 2],
  agencyRate: [0, 25, 2],
  loanFees: [0, 1_000_000, 0],
  borrowerInsurance: [0, 100_000, 2],
  ownerCharges: [0, 100_000, 2],
  rentCharges: [0, 100_000, 2],
  propertyTax: [0, 1_000_000, 0],
  maintenance: [0, 1_000_000, 0],
  renovationCost: [0, 10_000_000, 0],
  renovationYear: [1, HORIZON_MAX, 0],
  entryFees: [0, 1_000_000, 0],
  deposit: [0, 1_000_000, 0],
  saleRate: [0, 30, 2],
  earlyRepayment: [0, 1_000_000, 0],
  growthHome: [-20, 25, 2],
  growthRent: [-20, 25, 2],
  growthCharges: [-20, 25, 2],
  returnRate: [-20, 25, 2],
  inflation: [0, 20, 2],
}

const requiredKeys = new Set(['purchasePrice', 'monthlyRent', 'surface', 'purchasePerSqm', 'rentPerSqm', 'horizonYears'])

export function parseNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string') return null
  const numeric = value.trim().replace(/[\s\u202f\u00a0]/g, '').replace(',', '.').replace('−', '-')
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(numeric)) return null
  const parsed = Number(numeric)
  return Number.isFinite(parsed) ? parsed : null
}

export function effectivePrices(inputs) {
  if (inputs.pricingMode !== 'sqm') {
    return { price: parseNumber(inputs.purchasePrice), rent: parseNumber(inputs.monthlyRent) }
  }
  const surface = parseNumber(inputs.surface)
  const price = parseNumber(inputs.purchasePerSqm)
  const rent = parseNumber(inputs.rentPerSqm)
  return {
    price: surface === null || price === null ? null : surface * price,
    rent: surface === null || rent === null ? null : surface * rent,
  }
}

export function changePricingMode(inputs, pricingMode) {
  if (pricingMode === inputs.pricingMode) return inputs
  const { price, rent } = effectivePrices(inputs)
  if (pricingMode === 'total') {
    return { ...inputs, pricingMode, purchasePrice: price === null ? inputs.purchasePrice : roundCents(price), monthlyRent: rent === null ? inputs.monthlyRent : roundCents(rent) }
  }
  const surface = parseNumber(inputs.surface)
  const divisor = surface > 0 ? surface : null
  return {
    ...inputs,
    pricingMode,
    purchasePerSqm: price === null || divisor === null ? null : roundCents(price / divisor),
    rentPerSqm: rent === null || divisor === null ? null : roundCents(rent / divisor),
  }
}

function roundCents(value) {
  return value === null ? null : Math.round(value * 100) / 100
}

export function validateInputs(raw) {
  const inputs = { ...DEFAULT_INPUTS, ...raw }
  const errors = {}
  const essential = inputs.pricingMode === 'sqm'
    ? ['surface', 'purchasePerSqm', 'rentPerSqm', 'horizonYears']
    : ['purchasePrice', 'monthlyRent', 'horizonYears']
  for (const [key, [minimum, maximum, decimals]] of Object.entries(FIELD_RULES)) {
    if (requiredKeys.has(key) && !essential.includes(key)) continue
    const value = inputs[key]
    const parsed = parseNumber(value)
    const blank = value === '' || value === null || value === undefined
    if (blank && !requiredKeys.has(key)) {
      inputs[key] = DEFAULT_INPUTS[key]
    } else if (blank) {
      errors[key] = 'Champ requis.'
    } else if (parsed === null) {
      errors[key] = 'Saisissez un nombre.'
    } else if (parsed < minimum || parsed > maximum) {
      errors[key] = `Entre ${minimum.toLocaleString('fr-FR')} et ${maximum.toLocaleString('fr-FR')}.`
    } else if (decimals === 0 && !Number.isInteger(parsed)) {
      errors[key] = 'Saisissez un nombre entier.'
    } else if (Math.abs(parsed - Number(parsed.toFixed(decimals))) > 1e-8) {
      errors[key] = `Saisissez au plus ${decimals} décimales.`
    } else {
      inputs[key] = parsed
    }
  }
  const { price, rent } = effectivePrices(inputs)
  if (inputs.pricingMode === 'sqm' && price > FIELD_RULES.purchasePrice[1]) {
    errors.purchasePerSqm = 'Le prix total dépasse 50 millions d’euros.'
  }
  if (inputs.pricingMode === 'sqm' && rent > FIELD_RULES.monthlyRent[1]) {
    errors.rentPerSqm = 'Le loyer total dépasse 1 million d’euros par mois.'
  }
  if (price > 0) {
    const eligibleCost = inputs.financeFees ? price * (1 + (inputs.agencyRate + inputs.acquisitionRate) / 100) : price
    if (inputs.downPayment - eligibleCost > 0.01) {
      errors.downPayment = inputs.financeFees ? 'L’apport dépasse le prix et les frais d’acquisition.' : 'L’apport dépasse le prix du bien.'
    }
  }
  return { inputs, price, rent, errors, essential, valid: Object.keys(errors).length === 0 }
}

export function normalizeStoredInputs(source, legacy = false) {
  const raw = source && typeof source === 'object' ? source : {}
  if (legacy) {
    const migrated = normalizeStoredInputs({
      ...raw,
      surface: raw.surfaceSqm,
      purchasePerSqm: raw.purchasePricePerSqm,
      rentPerSqm: raw.monthlyRentPerSqm,
      loanYears: raw.loanDurationYears ?? 25,
      acquisitionRate: raw.notaryFeePercent ?? 7.5,
      agencyRate: raw.agencyFeePercent ?? 5,
      ownerCharges: raw.ownerMonthlyCharges ?? 0,
      rentCharges: raw.renterMonthlyCharges ?? 0,
      propertyTax: raw.yearlyPropertyTax ?? 0,
      maintenance: raw.yearlyMaintenanceBudget ?? 0,
      growthHome: raw.yearlyPropertyGrowth ?? 0,
      growthRent: raw.yearlyRentInflation ?? 0,
      returnRate: raw.opportunityReturn ?? 0,
      downPayment: raw.downPayment ?? 100000,
      financeFees: true,
    })
    const { price } = effectivePrices(migrated)
    if (price > 0) {
      const maximum = price * (1 + (migrated.acquisitionRate + migrated.agencyRate) / 100)
      if (migrated.downPayment > maximum) migrated.downPayment = Math.floor(maximum)
    }
    return migrated
  }
  const inputs = {
    ...DEFAULT_INPUTS,
    pricingMode: raw.pricingMode === 'sqm' ? 'sqm' : 'total',
    homeType: raw.homeType === 'neuf' ? 'neuf' : 'ancien',
    financeFees: typeof raw.financeFees === 'boolean' ? raw.financeFees : DEFAULT_INPUTS.financeFees,
  }
  for (const key of Object.keys(FIELD_RULES)) {
    if (Object.hasOwn(raw, key)) inputs[key] = parseNumber(raw[key])
  }
  return inputs
}
