import { QRCodeSVG } from 'qrcode.react'
import { FASCE, euro, parseProgramma, prezziOf } from '../lib/gita'

// Stelline sullo sfondo: posizioni pseudo-casuali ma sempre uguali (seed fisso)
function makeStars(count, seed = 7) {
  let s = seed
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  return Array.from({ length: count }, () => ({
    x: rnd() * 210,
    y: rnd() * 190,
    r: 0.15 + rnd() * 0.45,
    o: 0.35 + rnd() * 0.6,
  }))
}
const STARS = makeStars(140)

function Cometa() {
  return (
    <svg className="poster__cometa" viewBox="0 0 200 120" aria-hidden="true">
      <defs>
        <linearGradient id="coda" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f6d27a" stopOpacity="0" />
          <stop offset="1" stopColor="#f6d27a" stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id="alone">
          <stop offset="0" stopColor="#fff4cc" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f6d27a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M8 96 Q90 70 160 40 L163 47 Q95 78 8 96Z" fill="url(#coda)" />
      <path d="M20 108 Q100 82 158 50 L160 54 Q100 88 20 108Z" fill="url(#coda)" opacity="0.5" />
      <circle cx="162" cy="42" r="30" fill="url(#alone)" />
      <path
        d="M162 14 L166 37 L188 42 L166 47 L162 70 L158 47 L136 42 L158 37Z"
        fill="#fff6d6"
      />
      <path d="M162 28 L164 40 L176 42 L164 44 L162 56 L160 44 L148 42 L160 40Z" fill="#f6c453" opacity="0.9" />
    </svg>
  )
}

function Colline() {
  return (
    // viewBox con le stesse proporzioni dell'area (100cqw × 16cqw): 1 unità = 1cqw
    <svg className="poster__colline" viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 6 Q14 2.5 30 5 T62 4.5 T100 5.5 V16 H0Z" fill="#26307a" />
      <path d="M0 10 Q20 6.5 42 9 T78 8.5 T100 9 V16 H0Z" fill="#161d4b" />
      {/* capanna con la luce accesa, appoggiata sulla collina */}
      <g transform="translate(82 3.4)">
        <path d="M-0.6 3.6 L3.5 0.4 L7.6 3.6Z" fill="#0e1433" />
        <rect x="0.6" y="3.3" width="5.8" height="5.2" fill="#0e1433" />
        <path d="M2.6 8.5 V6.3 Q3.5 5.3 4.4 6.3 V8.5Z" fill="#f6c453" />
      </g>
    </svg>
  )
}

export default function GitaPoster({ survey, url }) {
  const gita = survey.gita ?? {}
  const prezzi = prezziOf(survey)
  const programma = parseProgramma(gita.programma)

  const [titolo, ...resto] = (survey.title ?? '').split(/\s+(?=di\s)/i)
  const sottotitolo = resto.join(' ')

  return (
    <div className="poster">
      <svg className="poster__stelle" viewBox="0 0 210 190" preserveAspectRatio="none" aria-hidden="true">
        {STARS.map((st, i) => (
          <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#fff" opacity={st.o} />
        ))}
      </svg>
      <Cometa />

      <div className="poster__contenuto">
        <p className="poster__parrocchia">Parrocchia di San Gioacchino · Partinico</p>
        <span className="poster__eyebrow">Gita parrocchiale</span>

        <h1 className="poster__titolo">
          {titolo}
          {sottotitolo && <span className="poster__titolo-sub">{sottotitolo}</span>}
        </h1>

        {gita.data && <p className="poster__data">{gita.data}</p>}

        <div className="poster__griglia">
          <section className="poster__box">
            <h2 className="poster__h2">Programma</h2>
            <ol className="poster__programma">
              {programma.map((p, i) => (
                <li key={i}>
                  <span className="poster__ora">{p.ora}</span>
                  <span>{p.testo}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="poster__box">
            <h2 className="poster__h2">Quote</h2>
            <ul className="poster__quote">
              {FASCE.map((f) => (
                <li key={f.key}>
                  <div>
                    <span className="poster__quota-nome">{f.label}</span>
                    <span className="poster__quota-det">{f.detail}</span>
                  </div>
                  <span className="poster__quota-prezzo">{euro(prezzi[f.key])}</span>
                </li>
              ))}
            </ul>
            {gita.notaQuote && <p className="poster__incluso">{gita.notaQuote}</p>}
          </section>
        </div>

        <div className="poster__prenota">
          <div className="poster__qr">
            <QRCodeSVG value={url} size={256} level="M" fgColor="#141b44" bgColor="#ffffff" style={{ width: '100%', height: '100%' }} />
          </div>
          <div className="poster__prenota-testo">
            <span className="poster__prenota-big">Prenota subito!</span>
            <span>Inquadra il QR code con il telefono e compila il modulo di prenotazione.</span>
            {gita.minPartecipanti > 0 && (
              <span className="poster__minimo">Minimo {gita.minPartecipanti} partecipanti · posti in autobus limitati</span>
            )}
          </div>
        </div>
      </div>

      <Colline />
    </div>
  )
}
