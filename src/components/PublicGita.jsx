import { useState } from 'react'
import { submitRsvpResponse } from '../lib/surveys'
import { FASCE, calcolaTotale, euro, parseProgramma, prezziOf } from '../lib/gita'

function votedKey(surveyId) {
  return `sondaggio-votato-${surveyId}`
}

const EMPTY = { adulti: 0, bambini10: 0, bambini12: 0 }

export function Stepper({ id, value, onChange }) {
  return (
    <div className="stepper">
      <button
        type="button"
        className="stepper__btn"
        aria-label="Togli uno"
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={value <= 0}
      >−</button>
      <input
        id={id}
        className="stepper__num"
        type="number"
        inputMode="numeric"
        min="0"
        max="99"
        value={value}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10)
          onChange(Number.isFinite(n) ? Math.min(99, Math.max(0, n)) : 0)
        }}
      />
      <button
        type="button"
        className="stepper__btn"
        aria-label="Aggiungi uno"
        onClick={() => onChange(Math.min(99, value + 1))}
      >+</button>
    </div>
  )
}

export function FasceCounter({ counts, setCounts, prezzi, idPrefix = 'gita' }) {
  return (
    <div className="gita-fasce">
      {FASCE.map((f) => (
        <div key={f.key} className="gita-fascia">
          <label htmlFor={`${idPrefix}-${f.key}`} className="gita-fascia__label">
            <span className="gita-fascia__nome">N. {f.label.toLowerCase()}</span>
            <span className="gita-fascia__det">{f.detail} · {euro(prezzi[f.key])} a testa</span>
          </label>
          <Stepper
            id={`${idPrefix}-${f.key}`}
            value={counts[f.key]}
            onChange={(n) => setCounts((c) => ({ ...c, [f.key]: n }))}
          />
        </div>
      ))}
    </div>
  )
}

export function TotaleBox({ counts, prezzi }) {
  const totale = calcolaTotale(counts, prezzi)
  const righe = FASCE.filter((f) => counts[f.key] > 0)
  return (
    <div className="gita-totale" aria-live="polite">
      <div className="gita-totale__head">
        <span className="gita-totale__label">Totale da pagare</span>
        <span className="gita-totale__num">{euro(totale)}</span>
      </div>
      {righe.length > 0 ? (
        <ul className="gita-totale__righe">
          {righe.map((f) => (
            <li key={f.key}>
              <span>{counts[f.key]} × {f.label.toLowerCase()} {f.detail}</span>
              <span>{euro(counts[f.key] * prezzi[f.key])}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="gita-totale__vuoto">Indica quante persone partecipano.</p>
      )}
    </div>
  )
}

export default function PublicGita({ survey, surveyId }) {
  const prezzi = prezziOf(survey)
  const gita = survey.gita ?? {}
  const programma = parseProgramma(gita.programma)

  const [nomeCognome, setNomeCognome] = useState('')
  const [telefono, setTelefono] = useState('')
  const [counts, setCounts] = useState(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(() => Boolean(localStorage.getItem(votedKey(surveyId))))
  const [totaleInviato, setTotaleInviato] = useState(null)

  const numPersone = counts.adulti + counts.bambini10 + counts.bambini12
  const valid = nomeCognome.trim() && telefono.trim() && numPersone >= 1
  const closed = survey.status !== 'open'

  async function handleSubmit(e) {
    e.preventDefault()
    if (!valid || submitting) return
    setError('')
    setSubmitting(true)
    try {
      const totaleEuro = calcolaTotale(counts, prezzi)
      await submitRsvpResponse(surveyId, {
        nomeCognome: nomeCognome.trim(),
        telefono: telefono.trim(),
        ...counts,
        totaleEuro,
      })
      localStorage.setItem(votedKey(surveyId), '1')
      setTotaleInviato(totaleEuro)
      setSent(true)
    } catch {
      setError('Invio non riuscito. Riprova.')
    } finally {
      setSubmitting(false)
    }
  }

  function clear() {
    setNomeCognome(''); setTelefono(''); setCounts(EMPTY); setError('')
  }

  return (
    <div className="wrap">
      <div className="card">
        <div className="card__bar"></div>

        <header className="hero">
          <span className="eyebrow">Gita parrocchiale</span>
          <h1 className="hero__title">{survey.title}</h1>
          {survey.description && <p className="hero__desc">{survey.description}</p>}
          {gita.data && (
            <span className="chip"><span className="chip__dot"></span>{gita.data}</span>
          )}
        </header>

        {(programma.length > 0 || gita.info) && (
          <details className="gita-dettagli">
            <summary>Programma, quote e menu</summary>
            {programma.length > 0 && (
              <ol className="gita-programma">
                {programma.map((p, i) => (
                  <li key={i}>
                    <span className="gita-programma__ora">{p.ora}</span>
                    <span>{p.testo}</span>
                  </li>
                ))}
              </ol>
            )}
            <ul className="gita-quote">
              {FASCE.map((f) => (
                <li key={f.key}>
                  <strong>{f.label} {f.detail}: {euro(prezzi[f.key])}</strong>
                </li>
              ))}
            </ul>
            {gita.notaQuote && <p className="gita-info">{gita.notaQuote}</p>}
            {gita.info && <p className="gita-info">{gita.info}</p>}
            {gita.minPartecipanti > 0 && (
              <p className="gita-info"><strong>Numero minimo di partecipanti: {gita.minPartecipanti}.</strong></p>
            )}
          </details>
        )}

        {sent ? (
          <div className="body" style={{ textAlign: 'center', alignItems: 'center' }}>
            <div className="done">✓</div>
            <h2 style={{ fontSize: '1.4rem' }}>Prenotazione ricevuta!</h2>
            <p className="muted" style={{ margin: 0 }}>
              {totaleInviato != null
                ? <>Totale da pagare: <strong>{euro(totaleInviato)}</strong>. Ci vediamo alla gita!</>
                : 'La tua prenotazione è stata registrata.'}
            </p>
            <button
              className="btn btn--link"
              type="button"
              onClick={() => { clear(); setSent(false); setTotaleInviato(null); localStorage.removeItem(votedKey(surveyId)) }}
              style={{ marginTop: 6 }}
            >
              Fai un'altra prenotazione
            </button>
          </div>
        ) : closed ? (
          <div className="body">
            <p className="muted" style={{ margin: 0 }}>Le prenotazioni per questa gita sono chiuse.</p>
          </div>
        ) : (
          <form className="body" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="nomeCognome">Nome e cognome di chi prenota <span className="req">*</span></label>
              <input
                id="nomeCognome"
                type="text"
                autoComplete="name"
                placeholder="Es. Mario Rossi"
                maxLength={120}
                value={nomeCognome}
                onChange={(e) => setNomeCognome(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="telefono">Numero di telefono <span className="req">*</span></label>
              <input
                id="telefono"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Es. 333 1234567"
                maxLength={30}
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                required
              />
            </div>

            <FasceCounter counts={counts} setCounts={setCounts} prezzi={prezzi} />

            <TotaleBox counts={counts} prezzi={prezzi} />

            {error && <p className="alert">{error}</p>}

            <div className="actions">
              <button type="submit" className="btn btn--primary" disabled={!valid || submitting}>
                {submitting ? 'Invio in corso…' : 'Prenota'}
              </button>
              <button type="button" className="btn btn--link" onClick={clear}>
                Svuota
              </button>
            </div>
          </form>
        )}
      </div>

      <p className="foot">Parrocchia di San Gioacchino · Partinico</p>
    </div>
  )
}
