import { useId, useState } from 'react'
import { DEFAULT_INPUTS, FIELD_RULES, effectivePrices, parseNumber } from '../inputs.js'
import { formatEuro, formatNumber } from '../format.js'
import Icon from './Icons.jsx'

const fields = {
  purchasePrice: ['Prix d’achat', '€', 'Ex. 300 000'],
  monthlyRent: ['Loyer hors charges', '€/mois', 'Ex. 1 000'],
  surface: ['Surface du logement', 'm²', 'Ex. 60'],
  purchasePerSqm: ['Prix d’achat au m²', '€/m²', 'Ex. 5 000'],
  rentPerSqm: ['Loyer hors charges au m²', '€/m²/mois', 'Ex. 16,67'],
  horizonYears: ['Durée de détention', 'ans'],
  downPayment: ['Apport personnel', '€'],
  loanYears: ['Durée du prêt', 'ans'],
  mortgageRate: ['Taux nominal du prêt', '%', '', 'Hors assurance et frais de crédit.'],
  acquisitionRate: ['Frais d’acquisition', '%', '', 'Estimation appliquée au prix saisi. Ajustez avec votre décompte.'],
  agencyRate: ['Honoraires d’agence en plus', '%', '', 'Laissez à 0 s’ils sont déjà inclus dans le prix saisi.'],
  loanFees: ['Dossier et garantie', '€', '', 'Frais payés au départ si vous empruntez.'],
  borrowerInsurance: ['Assurance emprunteur', '€/mois', '', 'Montant mensuel constant tant que le crédit court.'],
  ownerCharges: ['Charges propriétaire', '€/mois', '', 'Copropriété et assurance habitation, hors taxe et entretien ci-dessous.'],
  rentCharges: ['Charges locataire', '€/mois', '', 'Charges locatives et assurance habitation.'],
  propertyTax: ['Taxe foncière', '€/an'],
  maintenance: ['Entretien courant', '€/an'],
  renovationCost: ['Montant des travaux ponctuels', '€'],
  renovationYear: ['Année des travaux', 'ans', '', 'Dépense à la fin de cette année de détention.'],
  entryFees: ['Frais d’entrée en location', '€', '', 'Frais d’agence et d’installation propres à la location.'],
  deposit: ['Dépôt de garantie', '€', '', 'Somme immobilisée et supposée récupérée intégralement au départ.'],
  saleRate: ['Frais de revente', '%', '', 'Part du prix de revente supportée par le vendeur.'],
  earlyRepayment: ['Indemnité de remboursement anticipé', '€', '', 'Indiquez l’estimation de la banque. Appliquée si le prêt court encore.'],
  growthHome: ['Évolution du prix du bien', '%/an'],
  growthRent: ['Évolution du loyer', '%/an', '', 'Hypothèse d’évolution à chaque anniversaire du bail.'],
  growthCharges: ['Évolution des charges et taxes', '%/an'],
  returnRate: ['Rendement de l’épargne', '%/an', '', 'Hypothèse après frais et fiscalité, potentiellement négative.'],
  inflation: ['Inflation générale', '%/an', '', 'Sert à afficher le pouvoir d’achat en euros d’aujourd’hui.'],
}

const financeKeys = ['downPayment', 'loanYears', 'mortgageRate', 'borrowerInsurance', 'acquisitionRate', 'agencyRate', 'loanFees']
const chargesKeys = ['ownerCharges', 'rentCharges', 'propertyTax', 'maintenance', 'renovationCost', 'renovationYear', 'entryFees', 'deposit']
const projectionKeys = ['growthHome', 'growthRent', 'returnRate', 'growthCharges', 'saleRate', 'earlyRepayment', 'inflation']
const guides = [
  { title: 'Le logement', description: 'Renseignez le prix d’achat et le loyer du même logement, ou de deux logements comparables.' },
  { title: 'Le budget', description: 'Ajoutez votre apport et les coûts liés au crédit et au logement.' },
  { title: 'Les projections', description: 'Ajustez vos hypothèses d’évolution et les frais que vous anticipez à la revente.' },
]

function NumberField({ name, value, error, showErrors, onChange }) {
  const [label, unit, placeholder, helper] = fields[name]
  const assumed = DEFAULT_INPUTS[name]
  const [touched, setTouched] = useState(false)
  const parsed = parseNumber(value)
  const displayed = typeof value === 'number' ? formatNumber(value) : (value ?? '')
  const message = (showErrors || touched) && error
  const describedBy = [`${name}-unit`, helper && `${name}-hint`, message && `${name}-error`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className={`field-control${message ? ' has-error' : ''}`}>
        <input
          id={name} name={name} type="text" inputMode={FIELD_RULES[name][2] ? 'decimal' : 'numeric'}
          placeholder={placeholder || (typeof assumed === 'number' && name !== 'horizonYears' ? formatNumber(assumed) : undefined)} maxLength={30} autoComplete="off"
          aria-invalid={message ? true : undefined} aria-describedby={describedBy || undefined}
          value={displayed}
          onChange={(event) => onChange(name, event.target.value)}
          onBlur={() => {
            setTouched(true)
            if (parsed !== null && !error) onChange(name, formatNumber(parsed))
          }}
        />
        <span id={`${name}-unit`}>{unit}</span>
      </div>
      {helper && <small id={`${name}-hint`}>{helper}</small>}
      {message && <small id={`${name}-error`} className="field-error">{message}</small>}
    </div>
  )
}

function ModePicker({ selected, onChange }) {
  const group = useId()
  return (
    <fieldset className="segmented mode-picker">
      <legend>Mode de saisie</legend>
      {[['total', 'Prix total'], ['sqm', 'Prix au m²']].map(([mode, label]) => (
        <label key={mode}>
          <input name={group} type="radio" checked={mode === selected} onChange={() => onChange(mode)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  )
}

function Essentials({ draft, onMode, onChange, field }) {
  const sqm = draft.pricingMode === 'sqm'
  const { price, rent } = effectivePrices(draft)
  return (
    <div className="essentials">
      <ModePicker selected={draft.pricingMode} onChange={onMode} />
      <div className="field-grid">
        {sqm && field('surface')}
        {sqm ? field('purchasePerSqm') : field('purchasePrice')}
        {sqm ? field('rentPerSqm') : field('monthlyRent')}
        {sqm && (
          <p className="derived-prices">
            <span>Achat {price === null ? '—' : formatEuro(price)}</span>
            <span>Loyer {rent === null ? '—' : `${formatEuro(rent)} / mois`}</span>
          </p>
        )}
      </div>
      <div className="horizon-field">
        {field('horizonYears')}
        <div className="chips" aria-label="Durées de détention proposées">
          {[5, 10, 15, 25].map((years) => <button className="chip" type="button" key={years}
            aria-pressed={parseNumber(draft.horizonYears) === years}
            onClick={() => onChange('horizonYears', years)}>{years} ans</button>)}
        </div>
      </div>
    </div>
  )
}

function Finance({ draft, onChange, field }) {
  return (
    <div className="details-content">
      <div className="field-grid">
        <div className="field field-select">
          <label htmlFor="homeType">Type de logement</label>
          <select id="homeType" value={draft.homeType} onChange={(event) => onChange('homeType', event.target.value)}>
            <option value="ancien">Ancien</option>
            <option value="neuf">Neuf</option>
          </select>
        </div>
        {financeKeys.map(field)}
      </div>
      <label className="check-field">
        <input type="checkbox" checked={draft.financeFees} onChange={(event) => onChange('financeFees', event.target.checked)} />
        Les frais d’acquisition et d’agence peuvent être financés par le prêt
      </label>
    </div>
  )
}

function DetailsGroup({ title, description, icon, children }) {
  return (
    <details className="details-group">
      <summary>
        <span className="details-label">
          <Icon name={icon} size={17} />
          <span><strong>{title}</strong><small>{description}</small></span>
        </span>
        <Icon name="chevron" size={16} />
      </summary>
      {children}
    </details>
  )
}

function FocusError({ count }) {
  return count ? <p className="message error" role="alert">Vérifiez les champs signalés pour continuer.</p> : null
}

export default function SimulationForm({ draft, validation, onChange, onMode, onReview, onReset, guideStep, onGuideStep, focusError }) {
  const [showErrors, setShowErrors] = useState(false)
  const guided = guideStep !== null
  const currentStep = guided ? guides[guideStep] : null
  const invalidEntries = Object.keys(validation.errors)
  const stepKeys = guideStep === 0 ? validation.essential : guideStep === 1 ? [...financeKeys, ...chargesKeys] : Object.keys(fields)
  const stepErrors = invalidEntries.filter((key) => stepKeys.includes(key))

  function field(name) {
    return <NumberField key={name} name={name} value={draft[name]} error={validation.errors[name]} showErrors={showErrors} onChange={onChange} />
  }

  function submit(event) {
    event.preventDefault()
    const errors = guided ? stepErrors : invalidEntries
    if (errors.length) {
      setShowErrors(true)
      focusError(errors[0])
      return
    }
    if (guided && guideStep < 2) {
      setShowErrors(false)
      onGuideStep(guideStep + 1)
      return
    }
    onReview()
  }

  return (
    <form className="form-panel panel" aria-labelledby="form-heading" onSubmit={submit} noValidate>
      <div className="panel-heading">
        <div className="heading-with-icon"><span className="section-icon"><Icon name="home" /></span>
          <div>
            <h2 id="form-heading" tabIndex={-1}>{guided ? currentStep.title : 'Votre projet'}</h2>
            <p>{guided ? currentStep.description : 'Comparez deux logements équivalents.'}</p>
          </div>
        </div>
      </div>
      {(!guided || guideStep === 0) && <Essentials draft={draft} onMode={onMode} onChange={onChange} field={field} />}

      {!guided && <div className="form-details">
        <DetailsGroup icon="finance" title="Crédit et frais d’achat" description={`Apport ${formatEuro(validation.inputs.downPayment || 0)} · Prêt sur ${validation.inputs.loanYears || '—'} ans`}>
          <Finance draft={draft} onChange={onChange} field={field} />
        </DetailsGroup>
        <DetailsGroup icon="expenses" title="Charges, entretien et travaux" description="Les dépenses propres à chaque option">
          <div className="details-content field-grid">{chargesKeys.map(field)}</div>
        </DetailsGroup>
        <DetailsGroup icon="graph" title="Épargne, évolution et revente" description="Les hypothèses à long terme">
          <div className="details-content field-grid">{projectionKeys.map(field)}</div>
        </DetailsGroup>
      </div>}

      {guided && guideStep === 1 && <>
        <Finance draft={draft} onChange={onChange} field={field} />
        <DetailsGroup icon="expenses" title="Charges, entretien et travaux" description="Les dépenses propres à chaque option">
          <div className="details-content field-grid">{chargesKeys.map(field)}</div>
        </DetailsGroup>
      </>}
      {guided && guideStep === 2 && <div className="field-grid">{projectionKeys.map(field)}</div>}
      {showErrors && <FocusError count={guided ? stepErrors.length : invalidEntries.length} />}

      <div className="form-actions">
        {guided && guideStep > 0 && <button className="button button-quiet" type="button" onClick={() => {
          setShowErrors(false)
          onGuideStep(guideStep - 1)
        }}>Retour</button>}
        {!guided && <button className="button button-text" type="button" onClick={() => { setShowErrors(false); onReset() }}><Icon name="reset" size={16} /> Réinitialiser</button>}
        <button className="button button-primary" type="submit">
          {guided && guideStep < 2 ? 'Continuer' : 'Voir le résultat'} <Icon name="arrow" size={17} />
        </button>
      </div>
    </form>
  )
}

export function GuideProgress({ step, onStep }) {
  return <aside className="panel guide-progress" aria-label="Progression du questionnaire">
    <div className="guide-step-count">Étape {step + 1} sur {guides.length}</div>
    <ol>
      {guides.map((item, index) => <li key={item.title}>
        {index < step ? <button type="button" className="guide-step" onClick={() => onStep(index)}><span><Icon name="check" size={16} /></span>{item.title}</button>
          : <div className="guide-step" aria-current={index === step ? 'step' : undefined}><span>{index + 1}</span>{item.title}</div>}
      </li>)}
    </ol>
    <p>Vos réponses restent disponibles si vous revenez au simulateur.</p>
  </aside>
}
