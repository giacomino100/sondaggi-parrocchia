import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSurvey } from '../lib/surveys'
import GitaPoster from '../components/GitaPoster'

export default function GitaLocandina() {
  const { surveyId } = useParams()
  const [survey, setSurvey] = useState(undefined)

  useEffect(() => { getSurvey(surveyId).then(setSurvey) }, [surveyId])

  if (survey === undefined) return <p className="status">Caricamento…</p>
  if (survey === null || survey.surveyType !== 'gita') {
    return <p className="status">Locandina disponibile solo per i moduli gita.</p>
  }

  return (
    <div className="poster-page">
      <div className="poster-toolbar">
        <Link className="btn btn--soft btn--sm" to={`/sondaggi/${surveyId}/risultati`}>← Prenotazioni</Link>
        <span className="poster-toolbar__hint">Stampa su A4 oppure scegli “Salva come PDF” per condividerla su WhatsApp.</span>
        <button className="btn btn--primary btn--sm" type="button" onClick={() => window.print()}>
          🖨 Stampa / Salva PDF
        </button>
      </div>
      <GitaPoster survey={survey} url={`${window.location.origin}/s/${surveyId}`} />
    </div>
  )
}
