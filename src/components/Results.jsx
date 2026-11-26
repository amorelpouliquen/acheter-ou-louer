import { useMemo, useState } from 'react'
import { formatDuration, formatEuro, formatRate, optionLabel } from '../format.js'
import { calculateSensitivity, winner } from '../model.js'
import Icon from './Icons.jsx'

function series(point, key, real) {
  return point[key] / (real ? point.realFactor : 1)
}

function axisScale(points, real) {
  const values = points.flatMap((point) => [series(point, 'buy', real), series(point, 'rent', real)])
  const limit = Math.max(1, ...values)
  const low = Math.min(0, ...values)
  const roughStep = Math.max((limit - low) / 4, 1)
  const factor = 10 ** Math.floor(Math.log10(roughStep))
  const step = [1, 2, 2.5, 5, 10].map((increment) => increment * factor).find((size) => size >= roughStep)
  const min = Math.floor(low / step) * step
  const max = Math.ceil(limit / step) * step
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step)
  return { min, max, ticks }
}

const shortEuro = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 })
const displayTick = value => `${shortEuro.format(value)} €`

function WealthChart({ scenario, real }) {
  const [selectedMonth, setSelectedMonth] = useState(null)
  const maxYears = Math.max(25, Math.ceil(scenario.inputs.horizonYears / 5) * 5)
  const maxMonths = maxYears * 12
  const points = scenario.points.slice(0, maxMonths)
  const currentMonth = Math.min(selectedMonth ?? scenario.result.month, maxMonths)
  const chartPoint = points[currentMonth - 1]
  const { min, max, ticks } = axisScale(points, real)
  const left = 78
  const right = 622
  const top = 15
  const bottom = 204
  const x = month => left + month / maxMonths * (right - left)
  const y = value => bottom - (value - min) / (max - min) * (bottom - top)
  const line = key => points.map((point, index) => `${index ? 'L' : 'M'}${x(point.month).toFixed(1)},${y(series(point, key, real)).toFixed(1)}`).join(' ')
  const years = Array.from({ length: maxYears / 5 + 1 }, (_, i) => i * 5)
  const crossings = scenario.crossings.filter((crossing) => crossing.month <= maxMonths)
  const firstCrossing = crossings[0]

  return (
    <section className="panel chart-panel" aria-labelledby="chart-title">
      <div className="subsection-heading">
        <div><h3 id="chart-title">Trajectoire du patrimoine</h3><p>Valeur nette de chaque option sur {maxYears} ans.</p></div>
        <div className="chart-legend" aria-hidden="true"><span className="series-buy">Achat</span><span className="series-rent">Location</span></div>
      </div>
      <svg className="wealth-chart" viewBox="0 0 640 234" aria-hidden="true">
        {ticks.map((tick) => <g key={tick}>
          <line x1={left} x2={right} y1={y(tick)} y2={y(tick)} className={tick === 0 ? 'zero-line' : 'grid-line'} />
          <text x={left - 10} y={y(tick) + 4} textAnchor="end">{displayTick(tick)}</text>
        </g>)}
        {years.map((year) => <text key={year} x={x(year * 12)} y={bottom + 24} textAnchor={year === maxYears ? 'end' : 'middle'}>{year}</text>)}
        <path d={line('buy')} className="buy-line" />
        <path d={line('rent')} className="rent-line" />
        <line x1={x(scenario.result.month)} x2={x(scenario.result.month)} y1={top} y2={bottom} className="horizon-line" />
        <line x1={x(currentMonth)} x2={x(currentMonth)} y1={top} y2={bottom} className="selection-line" />
        <circle cx={x(currentMonth)} cy={y(series(chartPoint, 'buy', real))} r="5" className="buy-dot" />
        <circle cx={x(currentMonth)} cy={y(series(chartPoint, 'rent', real))} r="5" className="rent-dot" />
      </svg>
      <div className="chart-control">
        <div><label htmlFor="chart-month">Explorer la courbe</label><output htmlFor="chart-month">{formatDuration(currentMonth)}</output></div>
        <input id="chart-month" type="range" min="1" max={maxMonths} value={currentMonth}
          aria-valuetext={formatDuration(currentMonth)} onChange={(event) => setSelectedMonth(Number(event.target.value))} />
        <div className="chart-values"><span>Achat <strong>{formatEuro(series(chartPoint, 'buy', real))}</strong></span><span>Location <strong>{formatEuro(series(chartPoint, 'rent', real))}</strong></span></div>
      </div>
      <p className="chart-caption">{firstCrossing
        ? `Premier changement d’avantage à ${formatDuration(firstCrossing.month)} en faveur de ${firstCrossing.winner === 'buy' ? 'l’achat' : 'la location'}.${crossings.length > 1 ? ` ${crossings.length} changements sur la période.` : ''}`
        : `L’avantage ne change pas de camp sur les ${maxYears} années affichées.`}</p>
      <details className="data-disclosure">
        <summary>Lire les données annuelles</summary>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Patrimoines annuels">
          <table><thead><tr><th scope="col">Année</th><th scope="col">Achat</th><th scope="col">Location</th></tr></thead>
            <tbody>{points.filter((point) => point.month % 12 === 0).map((point) => (
              <tr key={point.month}><th scope="row">{point.month / 12}</th><td>{formatEuro(series(point, 'buy', real))}</td><td>{formatEuro(series(point, 'rent', real))}</td></tr>
            ))}</tbody></table>
        </div>
      </details>
    </section>
  )
}

function SummaryComparison({ scenario, realFactor = 1 }) {
  const rows = [
    [
      'Patrimoine net',
      'À l’horizon choisi',
      scenario && formatEuro(scenario.result.buy / realFactor),
      scenario && formatEuro(scenario.result.rent / realFactor),
    ],
    [
      'Budget logement',
      'Par mois au départ',
      scenario && formatEuro(scenario.monthlyBuy),
      scenario && formatEuro(scenario.monthlyRent),
    ],
  ]

  return (
    <table className="summary-comparison" aria-label="Comparaison achat et location">
      <thead>
        <tr>
          <th scope="col">Indicateur</th>
          <th scope="col"><span className="summary-option option-buy">Achat</span></th>
          <th scope="col"><span className="summary-option option-rent">Location</span></th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, detail, buy, rent]) => (
          <tr key={label}>
            <th scope="row">{label}<small>{detail}</small></th>
            <td>{buy ?? '—'}</td>
            <td>{rent ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function sensitivityValue(value, realFactor) {
  const side = winner(value)
  if (side === 'tie') return 'Équilibre'
  const displayed = Math.abs(value / realFactor)
  return `${optionLabel[side]} ${displayed < 0.5 ? '+<1 €' : '+' + formatEuro(displayed)}`
}

function Sensitivity({ sensitivity, scenario, realFactor }) {
  return (
    <section className="panel sensitivity-panel" aria-labelledby="sensitivity-title">
      <div className="subsection-heading"><div><h3 id="sensitivity-title">Qu’est-ce qui change le résultat ?</h3><p>Chaque ligne modifie une seule hypothèse de ±1 point.</p></div></div>
      <div className="table-wrap sensitivity-table" tabIndex={0} role="region" aria-label="Variantes de la simulation">
        <table>
          <thead><tr><th scope="col">Hypothèse</th><th scope="col">−1 point</th><th scope="col">+1 point</th></tr></thead>
          <tbody>{sensitivity.map(({ key, label, minus, plus }) => (
            <tr key={key}>
              <th scope="row">{label} <small>{formatRate(scenario.inputs[key])} / an</small></th>
              <td className={`scenario-${winner(minus)}`}>{sensitivityValue(minus, realFactor)}</td>
              <td className={`scenario-${winner(plus)}`}>{sensitivityValue(plus, realFactor)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  )
}

function Breakdown({ scenario, real }) {
  const { result, inputs } = scenario
  const finalFactor = real ? result.realFactor : 1
  const rows = [
    ['Capital disponible au départ', scenario.commonCapital, scenario.commonCapital, 1],
    ['Somme mobilisée au départ', scenario.ownerInitial, scenario.renterInitial, 1],
    ['Montant emprunté', scenario.principal, null, 1],
    ['Dépenses de logement cumulées', result.totalOwnerSpend, result.totalRentSpend, 1],
    ['Intérêts du prêt', result.interestPaid, null, 1],
    ['Principal remboursé', result.principalPaid, null, 1],
    ['Assurance emprunteur', result.insurancePaid, null, 1],
    ['Travaux ponctuels payés', result.workPaid, null, 1],
    ['Loyers hors charges versés', null, result.rentPaid, 1],
    ['Épargne à l’horizon', result.savingsBuy, result.savingsRent, finalFactor],
    ['Valeur du bien à la revente', result.propertyValue, null, finalFactor],
    ['Frais à la revente et remboursement', result.saleFees + result.repaymentFee, null, finalFactor],
    ['Dette restante', result.balance, null, finalFactor],
    ['Dépôt de garantie récupéré', null, inputs.deposit, finalFactor],
    ['Patrimoine net', result.buy, result.rent, finalFactor],
  ]
  return (
    <details className="panel breakdown">
      <summary><span><strong>Voir le détail des calculs</strong><small>Du financement jusqu’au patrimoine final.</small></span><Icon name="chevron" size={17} /></summary>
      <p>Mensualité du prêt hors assurance {formatEuro(scenario.payment)}. Frais d’achat et d’agence {formatEuro(scenario.fees)}. Frais de crédit au départ {formatEuro(scenario.loanFees)}.</p>
      {real && <p>Les dépenses passées sont affichées en euros courants. Les soldes à l’horizon sont exprimés en euros d’aujourd’hui.</p>}
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Détail achat et location">
        <table><thead><tr><th scope="col">Poste</th><th scope="col">Achat</th><th scope="col">Location</th></tr></thead>
          <tbody>{rows.map(([label, buy, rent, factor]) => <tr key={label}>
            <th scope="row">{label}</th><td>{buy === null ? '—' : formatEuro(buy / factor)}</td><td>{rent === null ? '—' : formatEuro(rent / factor)}</td>
          </tr>)}</tbody></table>
      </div>
    </details>
  )
}

function ScenarioResults({ scenario, onSave, onShare, onMethod }) {
  const [real, setReal] = useState(false)
  const sensitivity = useMemo(() => calculateSensitivity(scenario), [scenario])
  const { inputs, result, winner: favored } = scenario
  const realActive = real && inputs.inflation > 0
  const realFactor = realActive ? result.realFactor : 1
  const difference = Math.abs(result.advantage / realFactor)
  const fragile = sensitivity.some(({ minus, plus }) => winner(minus) !== favored || winner(plus) !== favored)
  const slogan = favored === 'tie' ? 'Achat et location à l’équilibre'
    : favored === 'buy' ? 'L’achat est en avance' : 'La location est en avance'
  return <>
    <section className="panel result-overview">
      <div className="panel-heading">
        <div className="heading-with-icon">
          <span className="section-icon"><Icon name="graph" /></span>
          <div><h2 id="result-heading" tabIndex={-1}>Votre résultat</h2><p>À {formatDuration(result.month)} · {realActive ? 'euros d’aujourd’hui' : 'euros courants'}</p></div>
        </div>
        {inputs.inflation > 0 && <button className="button button-small button-quiet" type="button" aria-pressed={realActive} onClick={() => setReal(!realActive)}>Euros d’aujourd’hui</button>}
      </div>
      <div className={`verdict verdict-${favored}`}>
        <span className="verdict-icon"><Icon name={favored === 'rent' ? 'key' : favored === 'buy' ? 'home' : 'graph'} size={20} /></span>
        <div className="verdict-text">
          <strong>{slogan}</strong>
          <p>{favored === 'tie' ? 'Moins d’un euro d’écart avec ces hypothèses.' : 'Écart de patrimoine net à l’horizon choisi'}</p>
        </div>
        {favored !== 'tie' && <b className="verdict-amount">{difference < 0.5 ? 'Moins de 1 €' : '+' + formatEuro(difference)}</b>}
      </div>
      {fragile && <p className="fragility">Le résultat peut s’inverser si les hypothèses varient.</p>}
      <SummaryComparison scenario={scenario} realFactor={realFactor} />
      <div className="assumptions">
        <span>Bien {formatRate(inputs.growthHome)}/an</span><span>Loyer {formatRate(inputs.growthRent)}/an</span>
        <span>Épargne {formatRate(inputs.returnRate)}/an</span><span>Revente {formatRate(inputs.saleRate)} de frais</span>
        <a href="/methodologie" onClick={onMethod}>Comment c’est calculé <Icon name="arrow" size={14} /></a>
      </div>
      <div className="result-actions">
        <button className="button button-small button-quiet" type="button" onClick={onSave}><Icon name="save" size={17} /> Enregistrer</button>
        <button className="button button-small button-quiet" type="button" onClick={onShare}><Icon name="link" size={17} /> Partager</button>
      </div>
    </section>
    <WealthChart key={`${result.month}`} scenario={scenario} real={realActive} />
    <Sensitivity scenario={scenario} realFactor={realFactor} sensitivity={sensitivity} />
    <Breakdown scenario={scenario} real={realActive} />
  </>
}

function EmptyResult() {
  return (
    <section className="panel result-overview result-empty">
      <div className="panel-heading">
        <div className="heading-with-icon">
          <span className="section-icon"><Icon name="graph" /></span>
          <div><h2 id="result-heading" tabIndex={-1}>Votre résultat</h2><p>Comparaison à budget égal</p></div>
        </div>
        <span className="result-status">En attente de saisie</span>
      </div>
      <SummaryComparison />
      <p className="empty-result-note">Renseignez un prix d’achat, un loyer et une durée pour afficher les montants.</p>
    </section>
  )
}

export default function Results(props) {
  return <div className="result-panel" aria-labelledby="result-heading">
    {props.scenario ? <ScenarioResults {...props} /> : <EmptyResult />}
  </div>
}
