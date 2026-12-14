import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
const BASE = import.meta.env.BASE_URL

const ITEMS = [
  {
    key: 'targetgen',
    name: 'TargetGen',
    kind: 'Target-aware molecular design',
    color: '#3BA7E0',
    soft: '#E8F5FD',
    href: 'https://targetgen.sphinovex.com',
    body: 'Detects binding pockets, generates ligands that fit them, and reranks every candidate live by drug-likeness.',
    caption: 'Imatinib in the Abl kinase pocket',
  },
  {
    key: 'pharmdex',
    name: 'PharmDEx',
    kind: 'Drug–excipient compatibility',
    color: '#1F9D6B',
    soft: '#E4F5EC',
    href: 'https://www.drppresearchlab.in/pharmdex/',
    body: 'Physics-informed models and graph neural networks that predict drug–excipient compatibility, before a formulation is ever made.',
    caption: 'Amlodipine and lactose, a classic Maillard-reaction pair',
  },
  {
    key: 'breastcar',
    name: 'BreastCAR',
    kind: 'Breast-cancer drug activity',
    color: '#D4A21F',
    soft: '#FBF3DC',
    href: 'https://breastcar.dcubix.com/',
    body: 'A multi-target machine-learning framework that predicts breast-cancer drug activity, trained on large-scale bioactivity data.',
    caption: '4-Hydroxytamoxifen in estrogen receptor α',
  },
]

/** builds the ring + connector paths from the measured orb positions */
function buildPaths(centers, R, vertical) {
  const out = []
  const ring = (c, theta) => {
    const p0 = [c.x + R * Math.cos(theta), c.y + R * Math.sin(theta)]
    const p1 = [c.x - R * Math.cos(theta), c.y - R * Math.sin(theta)]
    return `M${p0[0]} ${p0[1]} A${R} ${R} 0 1 1 ${p1[0]} ${p1[1]} A${R} ${R} 0 1 1 ${p0[0]} ${p0[1]}`
  }
  centers.forEach((c, i) => {
    const prev = centers[i - 1]
    const theta = prev ? Math.atan2(prev.y - c.y, prev.x - c.x) : Math.PI
    out.push({ kind: 'ring', d: ring(c, theta), i })
    const next = centers[i + 1]
    if (next) {
      const a = Math.atan2(next.y - c.y, next.x - c.x)
      const s = [c.x + R * Math.cos(a), c.y + R * Math.sin(a)]
      const e = [next.x - R * Math.cos(a), next.y - R * Math.sin(a)]
      const dx = e[0] - s[0]
      const dy = e[1] - s[1]
      const bow = vertical ? 0.04 : 0.35
      out.push({
        kind: 'link',
        d: `M${s[0]} ${s[1]} C${s[0] + dx * 0.35 - dy * bow} ${s[1] + dy * 0.35 + dx * bow} ${e[0] - dx * 0.35 - dy * bow} ${e[1] - dy * 0.35 + dx * bow} ${e[0]} ${e[1]}`,
        i,
      })
    }
  })
  return out
}

export default function Platforms() {
  const root = useRef()
  const row = useRef()
  const [geo, setGeo] = useState({ w: 0, h: 0, paths: [] })

  // measure orb centres whenever the layout changes
  useLayoutEffect(() => {
    const measure = () => {
      const box = { width: row.current.offsetWidth, height: row.current.offsetHeight }
      const orbs = Array.from(row.current.querySelectorAll('.pl-orb'))
      // layout (untransformed) geometry, so the rings sit outside the fully-grown orbs
      const centers = orbs.map((o) => {
        const item = o.offsetParent
        return { x: item.offsetLeft + o.offsetLeft + o.offsetWidth / 2, y: item.offsetTop + o.offsetTop + o.offsetHeight / 2, r: o.offsetWidth / 2 }
      })
      const R = centers[0].r + 14
      setGeo({ w: box.width, h: box.height, paths: buildPaths(centers, R, centers.length > 1 && Math.abs(centers[1].x - centers[0].x) < 20) })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(row.current)
    return () => ro.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!geo.paths.length) return
    const el = root.current
    const paths = Array.from(el.querySelectorAll('.pl-path'))
    const lens = paths.map((p) => p.getTotalLength())
    paths.forEach((p, i) => {
      p.style.strokeDasharray = lens[i]
      p.style.strokeDashoffset = lens[i]
    })
    const cards = Array.from(el.querySelectorAll('.pl-item'))
    const n = paths.length
    const clamp = gsap.utils.clamp(0, 1)
    const update = (p) => {
      paths.forEach((path, i) => {
        const t = clamp((p - i / n) * n * 1.05)
        path.style.strokeDashoffset = lens[i] * (1 - t)
      })
      cards.forEach((c, i) => {
        const ringIdx = i * 2
        const t = clamp((p - ringIdx / n) * n * 0.9)
        c.style.setProperty('--in', t)
      })
    }
    const mm = gsap.matchMedia()
    mm.add('(min-width: 861px)', () => {
      // pinned: the section stays centred while the drawing plays, then releases
      const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5, onUpdate: (s) => update(Math.min(1, s.progress / 0.85)) })
      update(st.progress)
      return () => st.kill()
    })
    mm.add('(max-width: 860px)', () => {
      const st = ScrollTrigger.create({ trigger: row.current, start: 'top 80%', end: 'bottom 70%', scrub: 0.6, onUpdate: (s) => update(s.progress) })
      update(st.progress)
      return () => st.kill()
    })
    return () => mm.revert()
  }, [geo])

  return (
    <section id="platforms" className="plat2" ref={root}>
      <div className="pl-sticky">
      <div className="pl-head">
        <span className="mono kicker">Platforms</span>
        <h2>
          Models are only useful <em>when people can use them.</em>
        </h2>
      </div>

      <div className="pl-row" ref={row}>
        <svg className="pl-svg" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w || 1} ${geo.h || 1}`}>
          <defs>
            <linearGradient id="pl-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={geo.w || 1} y2={geo.h || 1}>
              <stop offset="0" stopColor="#3BA7E0" />
              <stop offset="0.5" stopColor="#1F9D6B" />
              <stop offset="1" stopColor="#D4A21F" />
            </linearGradient>
          </defs>
          {geo.paths.map((p, k) => (
            <path key={k} d={p.d} className={`pl-path ${p.kind}`} stroke={p.kind === 'ring' ? ITEMS[p.i].color : 'url(#pl-grad)'} />
          ))}
        </svg>

        {ITEMS.map((it, i) => (
          <article key={it.key} className="pl-item" style={{ '--c': it.color, '--soft': it.soft }}>
            <a className="pl-orb" href={it.href} target="_blank" rel="noopener" aria-label={`Open ${it.name}`}>
              <img src={`${BASE}platforms/${it.key}.webp`} alt={it.caption} loading="lazy" />
            </a>
            <div className="pl-text">
              <span className="mono pl-n">0{i + 1}</span>
              <h3>{it.name}</h3>
              <span className="mono pl-kind">{it.kind}</span>
              <p>{it.body}</p>
              <a className="pl-open mono" href={it.href} target="_blank" rel="noopener">
                Open {it.name} <i>↗</i>
              </a>
            </div>
          </article>
        ))}
      </div>
      </div>
    </section>
  )
}
