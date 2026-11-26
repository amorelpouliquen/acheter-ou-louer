const euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 })
export const formatEuro = (value) => euro.format(Math.abs(value) < 0.5 ? 0 : value)
export const formatNumber = (value) => decimal.format(value)
export const formatRate = (value) => `${formatNumber(value)}\u00a0%`

export function formatDuration(months) {
  const years = Math.floor(months / 12)
  const rest = months % 12
  if (years === 0) return `${rest} mois`
  return `${years} ${years === 1 ? 'an' : 'ans'}${rest > 0 ? ` et ${rest} mois` : ''}`
}

export const optionLabel = { buy: 'Achat', rent: 'Location', tie: 'Équilibre' }
