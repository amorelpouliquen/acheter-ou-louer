import { useEffect, useRef, useState } from 'react'
import Icon from './Icons.jsx'

export function ShareDialogContent({ url }) {
  const input = useRef(null)
  const [feedback, setFeedback] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setFeedback('Lien copié.')
    } catch {
      input.current.focus()
      input.current.select()
      setFeedback('Le lien est sélectionné. Copiez-le avec le menu de votre navigateur.')
    }
  }
  return <>
    <p>Les personnes qui ouvrent ce lien pourront lire les montants et les hypothèses. Le nom de la simulation est exclu.</p>
    <div className="field">
      <label htmlFor="share-url">Lien de partage</label>
      <div className="field-control"><input ref={input} id="share-url" value={url} readOnly onFocus={(event) => event.target.select()} /></div>
    </div>
    <button className="button button-primary" type="button" onClick={copy}><Icon name="link" size={17} /> Copier le lien</button>
    <p className="dialog-feedback" role="status">{feedback}</p>
  </>
}

export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const element = ref.current
    element.showModal()
    return () => element.close()
  }, [])
  return <dialog ref={ref} className="dialog" aria-labelledby="dialog-title" onCancel={(event) => { event.preventDefault(); onClose() }}>
    <div className="dialog-heading"><h2 id="dialog-title">{title}</h2>
      <button type="button" className="icon-button" aria-label="Fermer" onClick={onClose}><Icon name="close" /></button></div>
    {children}
  </dialog>
}
