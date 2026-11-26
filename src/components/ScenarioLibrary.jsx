import { useMemo } from 'react'
import { formatDuration, formatEuro, optionLabel } from '../format.js'
import { calculateScenario } from '../model.js'
import Icon from './Icons.jsx'

const MAX_COMPARED = 3
const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' })

function labelDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date inconnue' : dateFormat.format(date)
}

function ComparisonTable({ entries }) {
  return <div className="table-wrap" tabIndex={0} role="region" aria-label="Comparaison des scénarios">
    <table className="comparison-table">
      <thead><tr><th scope="col">Indicateur</th>{entries.map((entry) => <th key={entry.id} scope="col">{entry.name}</th>)}</tr></thead>
      <tbody>
        <tr><th scope="row">Horizon</th>{entries.map(({ id, scenario }) => <td key={id}>{scenario ? formatDuration(scenario.result.month) : '—'}</td>)}</tr>
        <tr><th scope="row">Option en avance</th>{entries.map(({ id, scenario }) => <td key={id} className={scenario ? `scenario-${scenario.winner}` : ''}>{scenario ? optionLabel[scenario.winner] : 'À compléter'}</td>)}</tr>
        {[
          ['Écart absolu', (s) => Math.abs(s.result.advantage)],
          ['Patrimoine achat', (s) => s.result.buy],
          ['Patrimoine location', (s) => s.result.rent],
          ['Budget de départ achat / mois', (s) => s.monthlyBuy],
          ['Budget de départ location / mois', (s) => s.monthlyRent],
        ].map(([label, read]) => <tr key={label}><th scope="row">{label}</th>
          {entries.map(({ id, scenario }) => <td key={id}>{scenario ? formatEuro(read(scenario)) : '—'}</td>)}</tr>)}
      </tbody>
    </table>
  </div>
}

export default function ScenarioLibrary({ scenarios, current, selectedIds, onToggle, onLoad, onDelete, onShare, status, onNavigate }) {
  const computed = useMemo(() => scenarios.map((entry) => ({ ...entry, scenario: calculateScenario(entry.inputs) })), [scenarios])
  const selected = selectedIds.map((id) => computed.find((entry) => entry.id === id)).filter(Boolean)
  const comparison = current ? [{ id: 'draft', name: 'Projet en cours', scenario: current }, ...selected] : selected
  return (
    <div className="library-stack">
      <section className="panel library-panel">
        <div className="panel-heading"><div className="heading-with-icon"><span className="section-icon"><Icon name="save" /></span>
          <div><h2>Vos simulations enregistrées</h2><p>Disponibles dans ce navigateur et sur cette adresse.</p></div></div></div>
        {status === 'loading' && <p role="status">Chargement des simulations…</p>}
        {status === 'error' && <p className="message error" role="alert">Le stockage du navigateur est indisponible.</p>}
        {status === 'ready' && computed.length === 0 && <div className="library-empty">
          <p>Enregistrez un résultat pour le retrouver et le comparer ici.</p>
          <a href="/" className="button button-primary" onClick={onNavigate('/')}>Créer une simulation <Icon name="arrow" size={17} /></a>
        </div>}
        {computed.length > 0 && <div className="saved-grid">
          {computed.map((entry) => {
            const marked = selectedIds.includes(entry.id)
            const limit = !marked && selected.length === MAX_COMPARED
            return (
              <article className="saved-card" key={entry.id}>
                <h3>{entry.name}</h3>
                <p>{labelDate(entry.createdAt)}{entry.migrated ? ' · Repris de la version précédente' : ''}</p>
                {entry.scenario ? <p className={`saved-result scenario-${entry.scenario.winner}`}>
                  {optionLabel[entry.scenario.winner]} · {formatEuro(Math.abs(entry.scenario.result.advantage))} d’écart à {formatDuration(entry.scenario.result.month)}
                </p> : <p className="saved-result">Paramètres à compléter</p>}
                <div className="saved-actions">
                  <button type="button" className="button button-small button-primary" onClick={() => onLoad(entry)}>Ouvrir</button>
                  <button type="button" className="button button-small button-quiet" aria-pressed={marked} disabled={limit || !entry.scenario}
                    onClick={() => onToggle(entry.id)}>{marked ? 'Comparé' : 'Comparer'}</button>
                  <button type="button" className="button button-small button-text" disabled={!entry.scenario} onClick={() => onShare(entry.inputs)}>Partager</button>
                  <button type="button" className="button button-small button-text" onClick={() => onDelete(entry)}>Supprimer</button>
                </div>
              </article>
            )
          })}
        </div>}
      </section>
      <section className="panel compare-panel">
        <div className="panel-heading"><div className="heading-with-icon"><span className="section-icon"><Icon name="graph" /></span>
          <div><h2>Comparer</h2><p>Sélectionnez jusqu’à trois simulations enregistrées, en plus du projet en cours.</p></div></div></div>
        {selected.length === 0
          ? <p className="empty-comparison">Les simulations sélectionnées apparaîtront côte à côte.</p>
          : <>
            <ComparisonTable entries={comparison} />
            <p className="table-note">Montants en euros courants. Vérifiez les horizons et les hypothèses avant de comparer des écarts.</p>
          </>}
      </section>
    </div>
  )
}
