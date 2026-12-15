// Modulo "Gita": prenotazioni con quote diverse per fascia d'età e totale da pagare.

export const FASCE = [
  { key: 'adulti', label: 'Adulti', detail: 'oltre 12 anni', uno: 'adulto', tanti: 'adulti' },
  { key: 'bambini10', label: 'Bambini', detail: 'fino a 10 anni', uno: 'bambino fino a 10', tanti: 'bambini fino a 10' },
  { key: 'bambini12', label: 'Bambini', detail: '11-12 anni', uno: 'bambino 11-12', tanti: 'bambini 11-12' },
]

export function contaFascia(f, n) {
  return `${n} ${n === 1 ? f.uno : f.tanti}`
}

// Valori predefiniti presi dal programma della giornata parrocchiale del 5 gennaio 2027
export const GITA_DEFAULT = {
  title: 'Presepe Vivente di Cammarata',
  description:
    'Gita parrocchiale di martedì 5 gennaio 2027: pranzo insieme e visita al Presepe Vivente di Cammarata. ' +
    'Prenota indicando quante persone partecipano: il totale da pagare si calcola da solo.',
  data: 'Martedì 5 gennaio 2027',
  programma: [
    '9:30 Raduno in piazza Parini',
    '10:00 Partenza in autobus',
    '12:30 Arrivo a Cammarata e pranzo in struttura riservata',
    '15:00 Pomeriggio libero a Cammarata',
    '17:00 Visita del Presepe Vivente',
    '20:30 Rientro a Partinico',
  ].join('\n'),
  prezzi: { adulti: 50, bambini10: 30, bambini12: 35 },
  notaQuote: 'Comprendono autobus, pranzo in struttura riservata e ingresso al presepe (gratuito fino a 10 anni).',
  info:
    'Pranzo: antipasti, primo, dolce, caffè o digestivo, acqua e vino.\n' +
    'Pranzo bambini: antipasto all’italiana, primo (lasagna o pasta al sugo o in bianco), dolce.',
  minPartecipanti: 40,
}

// "9:30 Raduno…" → { ora: '9:30', testo: 'Raduno…' }
export function parseProgramma(text) {
  return (text ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(\d{1,2}[.:]\d{2})\s*[-–—]?\s*(.*)$/)
      return m ? { ora: m[1].replace('.', ':'), testo: m[2] } : { ora: '', testo: line }
    })
}

export function prezziOf(survey) {
  return { ...GITA_DEFAULT.prezzi, ...(survey?.gita?.prezzi ?? {}) }
}

export function calcolaTotale(counts, prezzi) {
  return FASCE.reduce((sum, f) => sum + (counts[f.key] || 0) * (prezzi[f.key] || 0), 0)
}

export function persone(r) {
  return (r.adulti || 0) + (r.bambini10 || 0) + (r.bambini12 || 0)
}

export function euro(n) {
  return `${Number(n || 0).toLocaleString('it-IT', { maximumFractionDigits: 2 })} €`
}

export function toCount(value) {
  const n = parseInt(value, 10)
  return Number.isFinite(n) && n > 0 ? n : 0
}
