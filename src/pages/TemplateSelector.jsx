import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { createGitaSurvey, createRsvpSurvey, makeQuestionId } from '../lib/surveys'
import { FASCE, GITA_DEFAULT, toCount } from '../lib/gita'

const TEMPLATES = [
  {
    id: 'presenze',
    label: 'Modulo presenze',
    desc: 'Raccoglie nome, cognome, telefono e numero di partecipanti. Ideale per eventi e cene.',
    icon: '👥',
    fields: [
      { label: 'Nome', type: 'text', note: 'Obbligatorio' },
      { label: 'Cognome', type: 'text', note: 'Obbligatorio' },
      { label: 'Telefono', type: 'tel', note: 'Obbligatorio' },
      { label: 'Partecipanti', type: 'number', note: 'Obbligatorio, min 1' },
      { label: 'Di cui bambini', type: 'number', note: 'Facoltativo' },
      { label: 'Note', type: 'textarea', note: 'Facoltativo' },
    ],
  },
  {
    id: 'gita',
    label: 'Gita parrocchiale',
    desc: 'Prenotazioni con quote per adulti e bambini: il totale da pagare si calcola da solo. Include la locandina con QR code.',
    icon: '🚌',
    fields: [
      { label: 'Nome e cognome', type: 'text', note: 'Obbligatorio' },
      { label: 'Telefono', type: 'tel', note: 'Obbligatorio' },
      { label: 'N. adulti (oltre 12 anni)', type: 'number', note: 'Quota adulti' },
      { label: 'N. bambini fino a 10 anni', type: 'number', note: 'Quota bambini' },
      { label: 'N. bambini 11-12 anni', type: 'number', note: 'Quota bambini 11-12' },
      { label: 'Totale da pagare', type: 'number', note: 'Calcolato in automatico' },
    ],
  },
  {
    id: 'sondaggio',
    label: 'Sondaggio generico',
    desc: 'Crea domande a scelta singola, scelta multipla o risposta libera.',
    icon: '📋',
    fields: [
      { label: 'Domanda 1', type: 'single', note: 'Scelta singola — A / B / C …' },
      { label: 'Domanda 2', type: 'multiple', note: 'Scelta multipla' },
      { label: 'Domanda 3', type: 'text', note: 'Risposta libera' },
    ],
  },
]

function FieldPreview({ fields }) {
  return (
    <ul className="tpl-fields">
      {fields.map((f) => (
        <li key={f.label} className="tpl-field">
          <span className="tpl-field__label">{f.label}</span>
          <span className={`tpl-field__type tpl-field__type--${f.type}`}>{f.note}</span>
        </li>
      ))}
    </ul>
  )
}

function RsvpForm({ onCancel }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState('Anniversario Don Pietro')
  const [description, setDescription] = useState(
    'Conferma la tua presenza alla Santa Messa e alla cena.',
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleCreate(e) {
    e.preventDefault()
    if (!title.trim()) { setError('Il titolo è obbligatorio.'); return }
    setSaving(true)
    try {
      const ref = await createRsvpSurvey({ title: title.trim(), description: description.trim(), uid: user.uid })
      navigate(`/sondaggi/${ref.id}/risultati`)
    } catch {
      setError('Creazione non riuscita. Riprova.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="tpl-form" onSubmit={handleCreate}>
      <div className="field">
        <label htmlFor="rsvp-title">Titolo <span className="req">*</span></label>
        <input
          id="rsvp-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Es. Anniversario Don Pietro"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="rsvp-desc">Descrizione <span className="opt">(facoltativo)</span></label>
        <textarea
          id="rsvp-desc"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Dettagli sull'evento…"
        />
      </div>
      {error && <p className="alert">{error}</p>}
      <div className="actions">
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Creazione…' : 'Crea modulo'}
        </button>
        <button type="button" className="btn btn--link" onClick={onCancel}>
          Annulla
        </button>
      </div>
    </form>
  )
}

function GitaForm({ onCancel }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: GITA_DEFAULT.title,
    description: GITA_DEFAULT.description,
    data: GITA_DEFAULT.data,
    programma: GITA_DEFAULT.programma,
    notaQuote: GITA_DEFAULT.notaQuote,
    info: GITA_DEFAULT.info,
    minPartecipanti: String(GITA_DEFAULT.minPartecipanti),
    ...Object.fromEntries(FASCE.map((f) => [`prezzo_${f.key}`, String(GITA_DEFAULT.prezzi[f.key])])),
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function handleCreate(e) {
    e.preventDefault()
    if (!form.title.trim()) { setError('Il titolo è obbligatorio.'); return }
    const prezzi = {}
    for (const f of FASCE) {
      const n = Number(String(form[`prezzo_${f.key}`]).replace(',', '.'))
      if (!Number.isFinite(n) || n < 0) { setError(`Quota ${f.label.toLowerCase()} non valida.`); return }
      prezzi[f.key] = n
    }
    setSaving(true)
    try {
      const ref = await createGitaSurvey({
        title: form.title.trim(),
        description: form.description.trim(),
        gita: {
          data: form.data.trim(),
          programma: form.programma.trim(),
          prezzi,
          notaQuote: form.notaQuote.trim(),
          info: form.info.trim(),
          minPartecipanti: toCount(form.minPartecipanti),
        },
        uid: user.uid,
      })
      navigate(`/sondaggi/${ref.id}/risultati`)
    } catch {
      setError('Creazione non riuscita. Riprova.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="tpl-form" onSubmit={handleCreate}>
      <div className="field">
        <label htmlFor="gita-title">Titolo <span className="req">*</span></label>
        <input id="gita-title" value={form.title} onChange={set('title')} required />
      </div>
      <div className="field">
        <label htmlFor="gita-data">Data</label>
        <input id="gita-data" value={form.data} onChange={set('data')} placeholder="Es. Martedì 5 gennaio 2027" />
      </div>
      <div className="field">
        <label htmlFor="gita-desc">Descrizione <span className="opt">(facoltativo)</span></label>
        <textarea id="gita-desc" rows={3} value={form.description} onChange={set('description')} />
      </div>
      <div className="field">
        <label htmlFor="gita-prog">Programma <span className="opt">(una tappa per riga, con l'orario davanti)</span></label>
        <textarea id="gita-prog" rows={6} value={form.programma} onChange={set('programma')} />
      </div>
      <div className="row row--3">
        {FASCE.map((f) => (
          <div key={f.key} className="field">
            <label htmlFor={`gita-prezzo-${f.key}`}>Quota {f.label.toLowerCase()} (€) <span className="opt">{f.detail}</span></label>
            <input
              id={`gita-prezzo-${f.key}`}
              type="number"
              min="0"
              step="0.5"
              inputMode="decimal"
              value={form[`prezzo_${f.key}`]}
              onChange={set(`prezzo_${f.key}`)}
              required
            />
          </div>
        ))}
      </div>
      <div className="field">
        <label htmlFor="gita-nota">Cosa comprendono le quote</label>
        <input id="gita-nota" value={form.notaQuote} onChange={set('notaQuote')} />
      </div>
      <div className="field">
        <label htmlFor="gita-info">Altre informazioni <span className="opt">(menu, cosa portare…)</span></label>
        <textarea id="gita-info" rows={3} value={form.info} onChange={set('info')} />
      </div>
      <div className="field">
        <label htmlFor="gita-min">Numero minimo di partecipanti <span className="opt">(0 = nessun minimo)</span></label>
        <input id="gita-min" type="number" min="0" inputMode="numeric" value={form.minPartecipanti} onChange={set('minPartecipanti')} />
      </div>
      {error && <p className="alert">{error}</p>}
      <div className="actions">
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Creazione…' : 'Crea modulo gita'}
        </button>
        <button type="button" className="btn btn--link" onClick={onCancel}>
          Annulla
        </button>
      </div>
    </form>
  )
}

function GenericForm({ onCancel }) {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  function handleContinue(e) {
    e.preventDefault()
    if (!title.trim()) { setError('Il titolo è obbligatorio.'); return }
    navigate('/sondaggi/crea', {
      state: {
        title: title.trim(),
        description: description.trim(),
        questions: [
          { id: makeQuestionId(), text: '', type: 'single', options: ['', ''] },
        ],
      },
    })
  }

  return (
    <form className="tpl-form" onSubmit={handleContinue}>
      <div className="field">
        <label htmlFor="gen-title">Titolo <span className="req">*</span></label>
        <input
          id="gen-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Es. Sondaggio gradimento messa"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="gen-desc">Descrizione <span className="opt">(facoltativo)</span></label>
        <textarea
          id="gen-desc"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descrizione del sondaggio…"
        />
      </div>
      {error && <p className="alert">{error}</p>}
      <div className="actions">
        <button type="submit" className="btn btn--primary">
          Continua →
        </button>
        <button type="button" className="btn btn--link" onClick={onCancel}>
          Annulla
        </button>
      </div>
    </form>
  )
}

export default function TemplateSelector() {
  const [selected, setSelected] = useState(null)

  function select(id) {
    setSelected((prev) => (prev === id ? null : id))
  }

  return (
    <div className="wrap wrap--wide">
      <div className="topbar">
        <h1 className="topbar__title">Nuovo sondaggio</h1>
        <div className="topbar__actions">
          <Link className="btn btn--ghost btn--sm" to="/dashboard">Annulla</Link>
        </div>
      </div>

      <p className="muted" style={{ marginBottom: 20 }}>
        Scegli un tipo di sondaggio per cominciare.
      </p>

      <div className="tpl-grid">
        {TEMPLATES.map((tpl) => {
          const isSelected = selected === tpl.id
          return (
            <button
              key={tpl.id}
              type="button"
              className={`tpl-card ${isSelected ? 'tpl-card--selected' : ''}`}
              onClick={() => select(tpl.id)}
            >
              <div className="tpl-card__icon">{tpl.icon}</div>
              <div className="tpl-card__body">
                <span className="tpl-card__name">{tpl.label}</span>
                <span className="tpl-card__desc">{tpl.desc}</span>
              </div>
              <FieldPreview fields={tpl.fields} />
              <span className="tpl-card__cta">
                {isSelected ? 'Selezionato ✓' : 'Usa template →'}
              </span>
            </button>
          )
        })}
      </div>

      {selected === 'presenze' && (
        <div className="tpl-expand">
          <h2 className="section-title" style={{ marginBottom: 16 }}>Configura il modulo presenze</h2>
          <RsvpForm onCancel={() => setSelected(null)} />
        </div>
      )}

      {selected === 'gita' && (
        <div className="tpl-expand">
          <h2 className="section-title" style={{ marginBottom: 16 }}>Configura la gita</h2>
          <GitaForm onCancel={() => setSelected(null)} />
        </div>
      )}

      {selected === 'sondaggio' && (
        <div className="tpl-expand">
          <h2 className="section-title" style={{ marginBottom: 16 }}>Configura il sondaggio</h2>
          <GenericForm onCancel={() => setSelected(null)} />
        </div>
      )}
    </div>
  )
}
