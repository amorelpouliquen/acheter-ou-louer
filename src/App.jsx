import { useEffect, useMemo, useRef, useState } from 'react'
import { changePricingMode, DEFAULT_INPUTS, EXAMPLE_INPUTS, validateInputs } from './inputs.js'
import { calculateScenario } from './model.js'
import { formatDuration, formatEuro, optionLabel } from './format.js'
import { makeShareUrl, migrateLocation, readLocation } from './share.js'
import { createScenarioStore } from './scenarioStore.js'
import SimulationForm, { GuideProgress } from './components/SimulationForm.jsx'
import Dialog, { ShareDialogContent } from './components/Dialog.jsx'
import Results from './components/Results.jsx'
import ScenarioLibrary from './components/ScenarioLibrary.jsx'
import Methodology from './components/Methodology.jsx'
import Icon from './components/Icons.jsx'
import facadeCompact from './assets/facade-paris-640.webp'
import facadeWide from './assets/facade-paris-1280.webp'

const routes = [
  ['/', 'Simulateur'],
  ['/scenarios', 'Mes simulations'],
  ['/methodologie', 'Méthodologie'],
]

function scrollTo(id) {
  requestAnimationFrame(() => {
    const target = document.getElementById(id)
    if (!target) return
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'start' })
  })
}

function Header({ route, onNavigate }) {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <a className="brand" href="/" onClick={onNavigate('/')}>
          <span className="brand-mark"><Icon name="doorway" size={21} /></span>
          <span>Louer ou acheter</span>
        </a>
        <nav aria-label="Navigation principale">
          {routes.map(([path, label]) => <a key={path} href={path} onClick={onNavigate(path)} aria-current={path === route ? 'page' : undefined}>{label}</a>)}
        </nav>
        <a className="button button-quiet header-guide" href={route === '/form' ? '/' : '/form'} onClick={onNavigate(route === '/form' ? '/' : '/form')}>
          {route === '/form' ? 'Simulateur' : 'Mode guidé'} <Icon name="arrow" size={16} />
        </a>
      </div>
    </header>
  )
}

function SimulatorIntro({ onExample }) {
  return (
    <header className="simulator-intro">
      <div className="intro-copy">
        <p className="intro-category">Résidence principale</p>
        <h1 id="page-title" tabIndex={-1}>Louer ou acheter&nbsp;?</h1>
        <p className="intro-description">Comparez votre budget mensuel et votre patrimoine à l’horizon de votre projet.</p>
        <button type="button" className="button button-quiet example-link" onClick={onExample}>
          <Icon name="file" size={16} /> Essayer un exemple
        </button>
      </div>
      <figure className="intro-photo">
        <img
          src={facadeCompact}
          srcSet={`${facadeCompact} 640w, ${facadeWide} 1280w`}
          sizes="(max-width: 760px) calc(100vw - 28px), (max-width: 1260px) 54vw, 650px"
          width="1280" height="853" fetchPriority="high" decoding="async"
          alt="Façade parisienne en pierre de taille, avec balcons en fer forgé."
        />
        <figcaption>
          <span>Façade haussmannienne, Paris</span>
          <a href="https://commons.wikimedia.org/wiki/File:Immeuble_haussmannien_(34321494015).jpg" target="_blank" rel="noreferrer">Dale Cruse</a>
          <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>
        </figcaption>
      </figure>
    </header>
  )
}

function PageIntro({ title, children }) {
  return <header className="page-intro"><h1 id="page-title" tabIndex={-1}>{title}</h1><p>{children}</p></header>
}

function Footer({ onNavigate }) {
  return <footer className="site-footer">
    <div className="shell footer-inner">
      <p><Icon name="lock" size={17} /> Calcul effectué dans votre navigateur.</p>
      <div>
        <a href="/methodologie#confidentialite" onClick={onNavigate('/methodologie#confidentialite')}>Confidentialité</a>
        <a href="https://github.com/amorelpouliquen/acheter-ou-louer">Code source</a>
      </div>
    </div>
  </footer>
}

function MobileBar({ scenario, tab, onChange, onReview }) {
  return <div className="mobile-bar">
    <div>{scenario ? <>
      <strong className={`scenario-${scenario.winner}`}>{optionLabel[scenario.winner]} à {formatDuration(scenario.result.month)}</strong>
      <span>{formatEuro(Math.abs(scenario.result.advantage))} d’écart</span>
    </> : <strong>Votre simulation</strong>}</div>
    <button type="button" className="button button-primary" onClick={() => {
      if (tab === 'results') onChange('inputs')
      else onReview()
    }}>{tab === 'results' ? 'Modifier' : 'Voir le résultat'} <Icon name="arrow" size={15} /></button>
  </div>
}

function SaveFields({ dialog, busy, onSave }) {
  const [name, setName] = useState(dialog.entry?.name ?? '')
  return <form onSubmit={(event) => { event.preventDefault(); onSave(name) }}>
    <p>Cette simulation est enregistrée dans ce navigateur.</p>
    <div className="field"><label htmlFor="saved-name">Nom de la simulation</label><div className="field-control">
      <input id="saved-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex. Appartement à Nantes" maxLength={80} />
    </div></div>
    <div className="dialog-actions">
      <button type="submit" className="button button-primary" disabled={busy}>{dialog.entry ? 'Mettre à jour' : 'Enregistrer'}</button>
      {dialog.entry && <button type="button" className="button button-quiet" disabled={busy} onClick={() => onSave(name, true)}>Créer une copie</button>}
    </div>
  </form>
}

export default function App() {
  const [initial] = useState(() => readLocation(window.location))
  const [route, setRoute] = useState(initial.path)
  const [draft, setDraft] = useState(initial.shared?.inputs ?? DEFAULT_INPUTS)
  const [shared, setShared] = useState(initial.shared ? (initial.shared.legacy ? 'legacy' : 'current') : null)
  const [badLink, setBadLink] = useState(initial.invalid)
  const [guideStep, setGuideStep] = useState(0)
  const [mobileTab, setMobileTab] = useState('inputs')
  const [scenarios, setScenarios] = useState([])
  const [storageStatus, setStorageStatus] = useState('loading')
  const [selectedIds, setSelectedIds] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState('')
  const [storageError, setStorageError] = useState('')
  const [busy, setBusy] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const store = useRef(null)
  const channel = useRef(null)
  const validation = useMemo(() => validateInputs(draft), [draft])
  const scenario = useMemo(() => calculateScenario(draft), [draft])
  const guided = route === '/form'

  useEffect(() => {
    const migrated = migrateLocation(window.location, initial)
    if (migrated) window.history.replaceState({}, '', migrated)
    if (window.location.hash === '#confidentialite') scrollTo('confidentialite')
    function syncHistory(event) {
      if (event.type === 'hashchange' && window.location.hash === '#main-content') return
      const session = readLocation(window.location)
      setRoute(session.path)
      setMobileTab('inputs')
      setGuideStep(0)
      setBadLink(session.invalid)
      if (session.shared) {
        setActiveId(null)
        setDraft(session.shared.inputs)
        setShared(session.shared.legacy ? 'legacy' : 'current')
      }
      if (window.location.hash === '#confidentialite') scrollTo('confidentialite')
    }
    window.addEventListener('popstate', syncHistory)
    window.addEventListener('hashchange', syncHistory)
    return () => {
      window.removeEventListener('popstate', syncHistory)
      window.removeEventListener('hashchange', syncHistory)
    }
  }, [initial])

  useEffect(() => {
    let disposed = false
    let localStore
    if (typeof BroadcastChannel !== 'undefined') channel.current = new BroadcastChannel('louer-ou-acheter-v2')
    async function refresh() {
      if (!localStore) return
      try {
        const entries = await localStore.list()
        if (!disposed) {
          setScenarios(entries)
          setStorageStatus('ready')
        }
      } catch {
        if (!disposed) setStorageStatus('error')
      }
    }
    createScenarioStore().then((opened) => {
      if (disposed) {
        opened.close()
        return
      }
      localStore = opened
      store.current = opened
      refresh()
    }).catch(() => { if (!disposed) setStorageStatus('error') })
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    channel.current?.addEventListener('message', refresh)
    return () => {
      disposed = true
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
      channel.current?.close()
      localStore?.close()
    }
  }, [])

  function navigate(destination, results = false) {
    const [path, hash] = destination.split('#')
    if (destination !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.pushState({}, '', destination)
    }
    setRoute(path)
    if (path === '/form') setGuideStep(0)
    setMobileTab(results ? 'results' : 'inputs')
    scrollTo(hash || (results ? 'result-heading' : 'page-title'))
  }

  function intercept(destination) {
    return (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      navigate(destination)
    }
  }

  function focusError(key) {
    if (guided && !document.getElementById(key)) {
      setGuideStep(validation.essential.includes(key) ? 0 : 1)
    }
    requestAnimationFrame(() => {
      const input = document.getElementById(key)
      const details = input?.closest('details')
      if (details) details.open = true
      input?.focus()
    })
  }

  function review() {
    if (validation.valid) {
      if (guided) navigate('/', true)
      else {
        setMobileTab('results')
        scrollTo('result-heading')
      }
    } else if (guided) focusError(Object.keys(validation.errors)[0])
    else document.querySelector('.form-panel')?.requestSubmit()
  }

  function updateField(key, value) {
    setDraft((current) => {
      if (key === 'homeType') return { ...current, homeType: value, acquisitionRate: value === 'neuf' ? 2.5 : 7.5 }
      return { ...current, [key]: value }
    })
  }

  function replaceDraft(inputs, id = null) {
    setDraft(inputs)
    setActiveId(id)
    setShared(null)
    setBadLink(false)
    setFormKey((current) => current + 1)
    if (window.location.search || window.location.hash.startsWith('#simulation=')) {
      window.history.replaceState({}, '', window.location.pathname)
    }
  }

  function beginDialog(value) {
    setStorageError('')
    setDialog(value)
  }

  async function save(name, copy = false) {
    const currentStore = store.current
    if (!currentStore) {
      setStorageError('Le stockage n’est pas disponible.')
      return
    }
    const entry = dialog.entry
    const input = validation.inputs
    const next = {
      id: !copy && entry ? entry.id : crypto.randomUUID(),
      name: name.trim() || `Simulation · ${formatEuro(validation.price)}`,
      createdAt: new Date().toISOString(),
      inputs: input,
      migrated: false,
    }
    setBusy(true)
    try {
      await currentStore.put(next)
      setScenarios((current) => [next, ...current.filter((item) => item.id !== next.id)])
      setActiveId(next.id)
      setDialog(null)
      setNotice('Simulation enregistrée.')
      channel.current?.postMessage('updated')
    } catch {
      setStorageError('Enregistrement impossible. Vous pouvez partager ou copier le lien pour retrouver votre simulation.')
    } finally {
      setBusy(false)
    }
  }

  async function remove(entry) {
    setBusy(true)
    try {
      await store.current.remove(entry.id)
      setScenarios((current) => current.filter((item) => item.id !== entry.id))
      setSelectedIds((current) => current.filter((id) => id !== entry.id))
      if (activeId === entry.id) setActiveId(null)
      setDialog(null)
      setNotice('Simulation supprimée.')
      channel.current?.postMessage('updated')
    } catch {
      setStorageError('Suppression impossible dans ce navigateur.')
    } finally {
      setBusy(false)
    }
  }

  function shareDraft(inputs) {
    beginDialog({ kind: 'share', url: makeShareUrl(window.location, inputs) })
  }

  function changeGuideStep(step) {
    setGuideStep(step)
    scrollTo('form-heading')
  }

  return <>
    <a className="skip-link" href="#main-content">Aller au contenu</a>
    <Header route={route} onNavigate={intercept} />
    <main id="main-content" className="shell main-content" tabIndex={-1}>
      {route === '/' && <SimulatorIntro onExample={() => replaceDraft(EXAMPLE_INPUTS)} />}
      {guided && <PageIntro title="Questionnaire guidé">Préparez votre comparaison pas à pas.</PageIntro>}
      {route === '/scenarios' && <PageIntro title="Mes simulations">Retrouvez vos projets et comparez leurs résultats.</PageIntro>}
      {route === '/methodologie' && <PageIntro title="Comment ça marche ?">La méthode de calcul, les hypothèses et la confidentialité de vos données.</PageIntro>}
      {notice && <div className="message success" role="status"><span><Icon name="check" size={17} /> {notice}</span>
        <button type="button" className="icon-button" aria-label="Masquer la confirmation" onClick={() => setNotice('')}><Icon name="close" size={17} /></button></div>}
      {route === '/' && shared && <p className="message info">{shared === 'legacy'
        ? 'Ancien lien ouvert. Les paramètres sont repris et le résultat est recalculé avec la nouvelle méthode.'
        : 'Simulation partagée ouverte. Enregistrez-la pour la retrouver dans ce navigateur.'}</p>}
      {route === '/' && badLink && <p className="message error" role="alert">Ce lien de simulation est incomplet ou illisible. Vous pouvez saisir un nouveau projet.</p>}
      {(route === '/' || guided) && <div className={`workspace ${guided ? 'workspace-guide' : `mobile-view-${mobileTab}`}`}>
        <SimulationForm key={`${route}-${formKey}`} draft={draft} validation={validation} onChange={updateField}
          onMode={(mode) => setDraft((current) => changePricingMode(current, mode))}
          onReview={review}
          onReset={() => beginDialog({ kind: 'reset' })}
          guideStep={guided ? guideStep : null} onGuideStep={changeGuideStep} focusError={focusError} />
        {guided ? <GuideProgress step={guideStep} onStep={changeGuideStep} /> : <Results scenario={scenario}
          onSave={() => beginDialog({ kind: 'save', entry: scenarios.find((entry) => entry.id === activeId) })}
          onShare={() => shareDraft(validation.inputs)} onMethod={intercept('/methodologie')} />}
      </div>}
      {route === '/scenarios' && <ScenarioLibrary scenarios={scenarios} current={scenario} status={storageStatus} selectedIds={selectedIds}
        onToggle={(id) => setSelectedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id].slice(0, 3))}
        onLoad={(entry) => { replaceDraft(entry.inputs, entry.id); navigate('/', Boolean(calculateScenario(entry.inputs))) }}
        onDelete={(entry) => beginDialog({ kind: 'delete', entry })} onShare={shareDraft} onNavigate={intercept} />}
      {route === '/methodologie' && <Methodology />}
    </main>
    <Footer onNavigate={intercept} />
    {route === '/' && <MobileBar scenario={scenario} tab={mobileTab} onReview={review} onChange={(tab) => {
      setMobileTab(tab)
      scrollTo('form-heading')
    }} />}
    {dialog && <Dialog title={{ share: 'Partager la simulation', save: 'Enregistrer la simulation', delete: 'Supprimer la simulation ?', reset: 'Réinitialiser le projet ?' }[dialog.kind]}
      onClose={() => { if (!busy) setDialog(null) }}>
      {dialog.kind === 'share' && <ShareDialogContent url={dialog.url} />}
      {dialog.kind === 'save' && <SaveFields dialog={dialog} busy={busy} onSave={save} />}
      {dialog.kind === 'delete' && <>
        <p>« {dialog.entry.name} » sera supprimée de ce navigateur.</p>
        <div className="dialog-actions"><button type="button" className="button button-danger" disabled={busy} onClick={() => remove(dialog.entry)}>Supprimer</button>
          <button type="button" className="button button-quiet" disabled={busy} onClick={() => setDialog(null)}>Annuler</button></div>
      </>}
      {dialog.kind === 'reset' && <>
        <p>Les modifications du projet en cours seront effacées.</p>
        <div className="dialog-actions"><button type="button" className="button button-primary" onClick={() => {
          replaceDraft(DEFAULT_INPUTS)
          setDialog(null)
          setMobileTab('inputs')
          scrollTo('form-heading')
        }}>Réinitialiser</button><button type="button" className="button button-quiet" onClick={() => setDialog(null)}>Annuler</button></div>
      </>}
      {storageError && <p className="message error" role="alert">{storageError}</p>}
    </Dialog>}
  </>
}
