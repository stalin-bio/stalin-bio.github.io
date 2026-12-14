import { useLayoutEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3)
const bounce = (t) => {
  t = clamp(t)
  const n = 7.5625
  const d = 2.75
  if (t < 1 / d) return n * t * t
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375
  return n * (t -= 2.625 / d) * t + 0.984375
}

const STAGES = [
  {
    key: 'sim',
    value: 1500,
    suffix: '+',
    label: 'Molecular dynamics simulations',
    text: 'Equilibrium and non-equilibrium runs at IIIT Hyderabad, each one tracing how a ligand crosses the free-energy landscape to bind, and how long it takes to leave.',
    color: 'var(--leaf)',
    tint: 'rgba(31,157,107,0.07)',
  },
]

/* ---------- energy landscape ---------- */
const g = (x, m, s) => Math.exp(-(((x - m) / s) ** 2))
const E = (x) => 0.5 - 0.14 * g(x, 0.14, 0.07) + 0.3 * g(x, 0.44, 0.08) - 0.62 * g(x, 0.77, 0.085) + 0.08 * x + 0.05 * Math.sin(x * 30) * (1 - g(x, 0.77, 0.2))
const LX = (x) => 30 + x * 540
const LY = (e) => 330 - (e + 0.2) * 300
const landPath = (fn = E, jitter = () => 0) => {
  let d = ''
  for (let i = 0; i <= 120; i++) {
    const x = i / 120
    d += `${i ? 'L' : 'M'}${LX(x).toFixed(1)} ${(LY(fn(x)) + jitter(x)).toFixed(1)}`
  }
  return d
}

export default function Numbers() {
  const root = useRef()
  const traces = useMemo(
    () =>
      Array.from({ length: 9 }, (_, j) => landPath(E, (x) => Math.sin(x * (9 + j * 2.3) + j * 1.7) * (10 + (j % 3) * 6) * (1 - g(x, 0.77, 0.12) * 0.8))),
    [],
  )
  const land = useMemo(() => landPath(), [])

  useLayoutEffect(() => {
    const el = root.current
    const $ = (s) => el.querySelector(s)
    const $$ = (s) => Array.from(el.querySelectorAll(s))
    const layers = $$('.ns-layer')
    const visuals = $$('.ns-vis')
    const nums = $$('.ns-num')
    const ticks = $$('.ns-tick')
    const bg = $('.ns-sticky')

    const len = (p) => p.getTotalLength()
    const landEl = $('.ns-land')
    const landLen = len(landEl)
    const traceEls = $$('.ns-trace')
    const traceLen = traceEls.map(len)
    ;[landEl, ...traceEls].forEach((p) => (p.style.strokeDasharray = len(p)))

    const ball = $('.ns-ball')
    const well = $('.ns-well')
    const pnodes = $$('.ns-pnode')
    const dots = $$('.ns-cdot')
    const confLabs = $$('.ns-conflab')

    const vis = [
      (t) => {
        landEl.style.strokeDashoffset = landLen * (1 - smooth(0, 0.35, t))
        traceEls.forEach((p, j) => (p.style.strokeDashoffset = traceLen[j] * (1 - smooth(0.08 + j * 0.03, 0.45 + j * 0.03, t))))
        const k = smooth(0.42, 0.92, t)
        const x = 0.05 + (0.77 - 0.05) * k * k
        ball.setAttribute('cx', LX(x))
        ball.setAttribute('cy', LY(E(x)) - 11)
        ball.style.opacity = smooth(0.36, 0.42, t)
        well.style.opacity = smooth(0.86, 0.96, t)
      },
    ]

    const N = STAGES.length
    const update = (p) => {
      const P = p * N
      for (let i = 0; i < N; i++) {
        const inn = i === 0 ? 1 : smooth(i, i + 0.07, P)
        const out = i === N - 1 ? 1 : 1 - smooth(i + 0.92, i + 0.995, P)
        const o = inn * out
        const shift = (1 - inn) * 60 - (1 - out) * 60
        layers[i].style.opacity = o
        layers[i].style.transform = `translateY(${shift}px)`
        layers[i].style.pointerEvents = o > 0.5 ? 'auto' : 'none'
        visuals[i].style.opacity = o
        visuals[i].style.transform = `translateY(${shift * 0.6}px) scale(${0.96 + 0.04 * o})`
        const local = clamp(P - i)
        if (o > 0.001) vis[i](i === N - 1 ? clamp(local * 1.25) : local)
        const s = STAGES[i]
        const v = s.value * easeOut(smooth(0.02, 0.55, local))
        nums[i].textContent = (s.dec ? v.toFixed(s.dec) : Math.round(v).toLocaleString('en-US')) + (s.suffix || '')
        ticks[i].classList.toggle('on', P >= i - 0.05 && (P < i + 1 || i === N - 1))
      }
      const cur = Math.min(N - 1, Math.floor(P))
      bg.style.setProperty('--tint', STAGES[cur].tint)
    }

    const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: (s) => update(s.progress) })
    update(0)
    return () => st.kill()
  }, [])

  return (
    <section className="nums" ref={root}>
      <div className="ns-sticky">
        <div className="ns-head">
          <span className="mono kicker">By the numbers</span>
          <div className="ns-rail">
            {STAGES.map((s, i) => (
              <span key={s.key} className="ns-tick mono">
                <i />
                {String(i + 1).padStart(2, '0')}
              </span>
            ))}
          </div>
        </div>

        <div className="ns-left">
          {STAGES.map((s) => (
            <div key={s.key} className="ns-layer">
              <span className="ns-num" style={{ color: s.color }}>
                0
              </span>
              <span className="mono ns-label">{s.label}</span>
              <p>{s.text}</p>
            </div>
          ))}
        </div>

        <div className="ns-right">
          {/* 1 — simulations */}
          <svg className="ns-vis" viewBox="0 0 600 380">
            <defs>
              <linearGradient id="ns-g1" x1="0" x2="1">
                <stop offset="0" stopColor="#3BA7E0" />
                <stop offset="0.7" stopColor="#1F9D6B" />
                <stop offset="1" stopColor="#D4A21F" />
              </linearGradient>
              <radialGradient id="ns-ballg" cx="35%" cy="35%">
                <stop offset="0" stopColor="#FFE9A8" />
                <stop offset="1" stopColor="#C9971F" />
              </radialGradient>
            </defs>
            <text x="30" y="24" className="svg-mono">
              Free energy, ΔG
            </text>
            <line x1="30" y1="350" x2="570" y2="350" className="axis" />
            <text x="570" y="372" textAnchor="end" className="svg-mono">
              unbound ← binding coordinate → bound
            </text>
            {traces.map((d, j) => (
              <path key={j} d={d} className="ns-trace" />
            ))}
            <path d={land} className="ns-land" stroke="url(#ns-g1)" />
            <g className="ns-well">
              <circle cx={LX(0.77)} cy={LY(E(0.77))} r="26" className="ns-well-ring" />
              <text x={LX(0.77)} y={LY(E(0.77)) + 50} textAnchor="middle" className="svg-mono gold">
                bound state
              </text>
            </g>
            <circle className="ns-ball" r="11" cx={LX(0.05)} cy={LY(E(0.05)) - 11} fill="url(#ns-ballg)" />
          </svg>

        </div>
      </div>
    </section>
  )
}
