import { useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteResponse, publicPath, publicUrl, updateResponse } from '../lib/surveys'
import { FASCE, calcolaTotale, contaFascia, euro, persone, prezziOf } from '../lib/gita'
import { FasceCounter, TotaleBox } from './PublicGita'

function initials(nomeCognome = '') {
  return nomeCognome.trim().split(/\s+/).slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase()
}

function EditModal({ surveyId, riga, prezzi, onClose }) {
  const [nomeCognome, setNomeCognome] = useState(riga.nomeCognome ?? '')
  const [telefono, setTelefono] = useState(riga.telefono ?? '')
  const [counts, setCounts] = useState({
    adulti: riga.adulti || 0,
    bambini10: riga.bambini10 || 0,
    bambini12: riga.bambini12 || 0,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const valid = nomeCognome.trim() && telefono.trim() && persone(counts) >= 1

  async function save() {
    if (!valid || saving) return
    setSaving(true)
    setError('')
    try {
      await updateResponse(surveyId, riga.id, {
        nomeCognome: nomeCognome.trim(),
        telefono: telefono.trim(),
        ...counts,
        totaleEuro: calcolaTotale(counts, prezzi),
      })
      onClose()
    } catch {
      setError('Impossibile salvare le modifiche. Riprova.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog__title">Modifica prenotazione</h2>

        <div className="field">
          <label htmlFor="mod-nome">Nome e cognome <span className="req">*</span></label>
          <input id="mod-nome" type="text" value={nomeCognome} onChange={(e) => setNomeCognome(e.target.value)} required />
        </div>

        <div className="field">
          <label htmlFor="mod-tel">Telefono <span className="req">*</span></label>
          <input id="mod-tel" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} required />
        </div>

        <FasceCounter counts={counts} setCounts={setCounts} prezzi={prezzi} idPrefix="mod" />
        <TotaleBox counts={counts} prezzi={prezzi} />

        {error && <p className="alert">{error}</p>}

        <p className="warning">
          ⚠️ Una volta salvata, la versione precedente andrà persa e <strong>non potrà essere ripristinata</strong>.
        </p>

        <div className="dialog__azioni">
          <button className="btn btn--ghost" type="button" onClick={onClose} disabled={saving}>Annulla</button>
          <button className="btn btn--primary" type="button" onClick={save} disabled={!valid || saving}>
            {saving ? 'Salvataggio…' : 'Salva modifiche'}
          </button>
        </div>
      </div>
    </div>
  )
}

function DeleteModal({ surveyId, riga, onClose }) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const n = persone(riga)

  async function confirm() {
    setDeleting(true)
    setError('')
    try {
      await deleteResponse(surveyId, riga.id)
      onClose()
    } catch {
      setError('Impossibile eliminare la prenotazione. Riprova.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="dialog dialog--small" onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog__title">Eliminare questa prenotazione?</h2>
        <p className="dialog__testo">
          Stai per eliminare la prenotazione di <strong>{riga.nomeCognome}</strong>{' '}
          ({n} {n === 1 ? 'persona' : 'persone'}).
        </p>
        <p className="warning">
          ⚠️ Questa azione è <strong>definitiva</strong>: una volta eliminata, la prenotazione non potrà essere ripristinata.
        </p>
        {error && <p className="alert">{error}</p>}
        <div className="dialog__azioni">
          <button className="btn btn--ghost" type="button" onClick={onClose} disabled={deleting}>Annulla</button>
          <button className="btn btn--danger" type="button" onClick={confirm} disabled={deleting}>
            {deleting ? 'Eliminazione…' : 'Elimina definitivamente'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function GitaResults({ survey, surveyId, responses }) {
  const [editRiga, setEditRiga] = useState(null)
  const [deleteRiga, setDeleteRiga] = useState(null)
  const [copiato, setCopiato] = useState(false)

  const prezzi = prezziOf(survey)
  const somma = (key) => responses.reduce((s, r) => s + (r[key] || 0), 0)
  const tot = Object.fromEntries(FASCE.map((f) => [f.key, somma(f.key)]))
  const totalePersone = tot.adulti + tot.bambini10 + tot.bambini12
  const incasso = somma('totaleEuro')
  const minimo = survey.gita?.minPartecipanti || 0
  const pct = minimo ? Math.min(100, Math.round((totalePersone / minimo) * 100)) : 0

  async function copiaLink() {
    try {
      await navigator.clipboard.writeText(publicUrl({ ...survey, id: surveyId }))
      setCopiato(true)
      setTimeout(() => setCopiato(false), 2000)
    } catch { /* clipboard non disponibile */ }
  }

  return (
    <>
      <div className="wrap wrap--risultati">
        <div className="topbar">
          <h1 className="topbar__title">Prenotazioni</h1>
          <div className="topbar__actions">
            <Link className="btn btn--soft btn--sm" to={`/sondaggi/${surveyId}/locandina`}>🖼 Locandina</Link>
            <Link className="btn btn--soft btn--sm" to="/dashboard">← Sondaggi</Link>
          </div>
        </div>

        <div className="card">
          <div className="card__bar"></div>
          <header className="hero">
            <span className="eyebrow">Gita parrocchiale</span>
            <h1 className="hero__title">{survey.title}</h1>
            {survey.gita?.data && <p className="hero__desc">{survey.gita.data}</p>}
            <span className="chip">
              <span className="chip__dot" style={survey.status !== 'open' ? { background: 'var(--rosso)' } : {}}></span>
              {survey.status === 'open' ? 'Prenotazioni aperte' : 'Prenotazioni chiuse'}
            </span>
          </header>

          <div className="body">
            <div className="stats">
              <div className="stat">
                <span className="stat__num">{totalePersone}</span>
                <span className="stat__label">Persone</span>
              </div>
              {FASCE.map((f) => (
                <div key={f.key} className="stat">
                  <span className="stat__num">{tot[f.key]}</span>
                  <span className="stat__label">{f.label} {f.detail}</span>
                </div>
              ))}
              <div className="stat">
                <span className="stat__num" style={{ fontSize: '1.35rem' }}>{euro(incasso)}</span>
                <span className="stat__label">Incasso previsto</span>
              </div>
            </div>

            {minimo > 0 && (
              <div className="gita-minimo">
                <div className="gita-minimo__testo">
                  <span>
                    {totalePersone >= minimo
                      ? `Minimo di ${minimo} partecipanti raggiunto ✓`
                      : `Mancano ${minimo - totalePersone} persone per il minimo di ${minimo}`}
                  </span>
                  <span>{totalePersone}/{minimo}</span>
                </div>
                <div className="result-bar-track">
                  <div
                    className="result-bar-fill"
                    style={{ width: `${pct}%`, ...(totalePersone >= minimo ? { background: 'var(--verde)' } : {}) }}
                  />
                </div>
              </div>
            )}

            <div className="rsvp-list-header">
              <h2 className="section-title" style={{ fontSize: '1.05rem' }}>Chi ha prenotato</h2>
              <span className="rsvp-legenda">{responses.length} prenotazioni</span>
            </div>

            {responses.length === 0 ? (
              <p className="muted">Ancora nessuna prenotazione.</p>
            ) : (
              <div className="rsvp-scroll">
                <ul className="rsvp-elenco">
                  {responses.map((r) => (
                    <li key={r.id} className="rsvp-riga">
                      <div className="rsvp-iniz">{initials(r.nomeCognome)}</div>
                      <div className="rsvp-info">
                        <span className="rsvp-nome">{r.nomeCognome}</span>
                        {r.telefono && <a className="rsvp-tel" href={`tel:${r.telefono}`}>{r.telefono}</a>}
                        <span className="rsvp-nota">
                          {FASCE.filter((f) => r[f.key] > 0)
                            .map((f) => contaFascia(f, r[f.key]))
                            .join(' · ')}
                        </span>
                      </div>
                      <div className="gita-euro">{euro(r.totaleEuro)}</div>
                      <div className="rsvp-azioni">
                        <button className="icon-btn" type="button" aria-label="Modifica prenotazione" onClick={() => setEditRiga(r)}>✎</button>
                        <button className="icon-btn icon-btn--danger" type="button" aria-label="Elimina prenotazione" onClick={() => setDeleteRiga(r)}>🗑</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="actions" style={{ marginTop: 8 }}>
              <Link className="btn btn--primary btn--sm" to={publicPath({ ...survey, id: surveyId })}>Aggiungi prenotazione</Link>
              <button className="btn btn--link" type="button" onClick={copiaLink}>
                {copiato ? 'Link copiato ✓' : 'Copia invito'}
              </button>
            </div>
          </div>
        </div>

        <p className="foot">Parrocchia di San Gioacchino · Partinico</p>
      </div>

      {editRiga && (
        <EditModal surveyId={surveyId} riga={editRiga} prezzi={prezzi} onClose={() => setEditRiga(null)} />
      )}
      {deleteRiga && (
        <DeleteModal surveyId={surveyId} riga={deleteRiga} onClose={() => setDeleteRiga(null)} />
      )}
    </>
  )
}
