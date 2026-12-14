import { useLayoutEffect, useRef } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import gsap from 'gsap'
import { awards, certifications } from '../content'

gsap.registerPlugin(ScrollTrigger)

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const MONTHS = 'JanFebMarAprMayJunJulAugSepOctNovDec'
const when = (d) => {
  const [m, y] = d.includes(' ') ? d.split(' ') : ['', d]
  return +y * 100 + (m ? MONTHS.indexOf(m) / 3 + 1 : 0)
}
const MEDAL = { 1: '#D4A21F', 2: '#3BA7E0', 3: '#1F9D6B' }
const CERT = { NPTEL: '#D4A21F', Coursera: '#3BA7E0', 'Schrödinger': '#1F9D6B', 'Stanford Medicine': '#1D7FB8' }

const MILES = [
  ...awards.map(([title, org, date]) => {
    const m = title.match(/^(\d)(\w\w)/)
    return { kind: 'Award', title, org, date, place: m ? m[1] : '★', suf: m ? m[2] : '', c: m ? MEDAL[m[1]] : '#1D7FB8' }
  }),
  ...certifications.map(([title, org, date]) => ({ kind: 'Certification', title, org, date, c: CERT[org] })),
].sort((a, b) => when(a.date) - when(b.date))

/* ---------- runner: joints from a running gait ---------- */
const THIGH = 34
const SHIN = 34
const limb = (x, y, a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l]
const pts = (...p) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')
// e = effort: 0 is a light jog on the spot, 1 is a full sprint
function pose(phi, e) {
  const leg = (f) => {
    const a = 0.12 + 0.14 * e + (0.34 + 0.5 * e) * Math.sin(f)
    const knee = limb(0, 0, a, THIGH)
    const b = a - (0.14 + (0.4 + 0.32 * e) * (1 + Math.cos(f)))
    const foot = limb(...knee, b, SHIN)
    return { thigh: [[0, 0], knee], shin: [knee, foot], shoe: [limb(...foot, b - 1.5, 4), limb(...foot, b + 1.4, 11)], foot }
  }
  const lean = 0.1 + 0.24 * e
  const neck = [Math.sin(lean) * 46, -Math.cos(lean) * 46]
  const shoulder = [neck[0] * 0.9, neck[1] * 0.9]
  const arm = (f) => {
    const a = -0.1 - (0.4 + 0.55 * e) * Math.sin(f)
    const elbow = limb(...shoulder, a, 21)
    return [shoulder, elbow, limb(...elbow, a + 1.35 + 0.25 * e, 19)]
  }
  const L = leg(phi)
  const R = leg(phi + Math.PI)
  const low = Math.max(L.foot[1], R.foot[1])
  const air = (3 + 6 * e) * Math.abs(Math.sin(phi))
  return { L, R, aL: arm(phi), aR: arm(phi + Math.PI), neck, head: [neck[0] + Math.sin(lean) * 17, neck[1] - Math.cos(lean) * 17], y: -low - 6 - air, air }
}

const hills = (amp, n, seed) => {
  let d = 'M0 200'
  for (let i = 0; i <= 160; i++) {
    const x = (i / 160) * Math.PI * 2
    d += `L${i * 15} ${(120 - amp * (0.6 * Math.sin(x * n + seed) + 0.4 * Math.sin(x * (n * 2 + 1) + seed * 2))).toFixed(1)}`
  }
  return `${d}L2400 200Z`
}
const FAR = hills(44, 3, 0.6)
const NEAR = hills(36, 4, 2.1)

const Seal = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="20" r="13" />
    <path d="M17 31 L14 44 L20 40 L24 45 L24 33 M31 31 L34 44 L28 40 L24 45 M19 20 l3.5 3.5 l7 -7" />
  </svg>
)

export default function Runner() {
  const root = useRef()

  useLayoutEffect(() => {
    const el = root.current
    const $ = (q) => el.querySelector(q)
    const scene = $('.rn-scene')
    const stage = $('.rn-stage')
    const world = $('.rn-world')
    const ground = $('.rn-ground i')
    const far = $('.rn-far')
    const near = $('.rn-near')
    const man = $('.rn-man')
    const body = $('.rn-body')
    const torso = $('.torso')
    const head = $('.rn-skull')
    const scarf = $('.scarf')
    const shadow = $('.rn-shadow')
    const part = (q) => ['.thigh', '.shin', '.shoe', '.arm'].map((k) => $(`.${q} ${k}`))
    const back = part('bk')
    const front = part('ft')
    const miles = Array.from(el.querySelectorAll('.rn-mile'))
    const end = $('.rn-end')
    const pct = $('.rn-pct b')
    const bar = $('.rn-bar i')
    const pin = $('.rn-bar span')
    const got = $('.rn-got b')
    const cv = $('.rn-fx')
    const cx = cv.getContext('2d')
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

    let W, H, G, gap, start, runX, travel, size, badgeY
    let goalP = 0 // where the scroll is
    let d = 0 // where the runner is, easing towards it
    let first = true
    let speed = 0
    let phi = 0
    let face = 1
    let dir = 1
    let hop = 0
    let passed = -1
    let step = 1
    let live = false
    let bits = []

    const measure = () => {
      W = scene.offsetWidth
      H = scene.offsetHeight
      G = $('.rn-ground').offsetHeight
      const phone = W < 700
      size = phone ? 0.92 : 1.3
      gap = phone ? 235 : Math.max(300, W * 0.24)
      runX = phone ? W * 0.2 : W * 0.24
      start = W * 0.62
      miles.forEach((m, i) => (m.style.left = `${start + i * gap}px`))
      badgeY = miles.map((m) => m.offsetTop + 28)
      travel = start + (miles.length - 1) * gap + 240
      const r = Math.min(1.5, devicePixelRatio || 1)
      cv.width = W * r
      cv.height = H * r
      cx.setTransform(r, 0, 0, r, 0, 0)
    }

    const spawn = (n, make) => {
      for (let i = 0; i < n && bits.length < 160; i++) bits.push({ t: 0, ...make() })
    }
    const rnd = (a, b) => a + Math.random() * (b - a)

    // a long RNA duplex drifting through the sky, turning as the runner moves
    const helix = (time, alpha) => {
      if (alpha < 0.01) return
      const y = H * 0.17
      const A = Math.min(30, H * 0.06)
      const turn = d * 0.005 + time * 0.35
      const gapX = 17
      const off = (d * 0.1) % gapX
      const k0 = Math.floor((d * 0.1) / gapX)
      const cols = ['#3BA7E0', '#1F9D6B', '#D4A21F', '#8CCBEE']
      cx.lineCap = 'round'
      for (let i = -1; i * gapX < W + 40; i++) {
        const x = i * gapX - off
        const w = (i + k0) * 0.3 + turn
        const wave = Math.sin(x * 0.004 + time * 0.2) * 10
        const y1 = y + wave + Math.sin(w) * A
        const y2 = y + wave + Math.sin(w + 2.5) * A
        const z = Math.cos(w)
        const c = cols[(((i + k0) % 4) + 4) % 4]
        cx.globalAlpha = alpha * (0.2 + 0.14 * z)
        cx.strokeStyle = c
        cx.lineWidth = 2
        cx.beginPath()
        cx.moveTo(x, y1)
        cx.lineTo(x, y2)
        cx.stroke()
        cx.fillStyle = '#3BA7E0'
        cx.globalAlpha = alpha * (0.42 + 0.3 * z)
        cx.beginPath()
        cx.arc(x, y1, 3.6 + 1.4 * z, 0, 7)
        cx.fill()
        cx.fillStyle = '#1F9D6B'
        cx.globalAlpha = alpha * (0.42 - 0.3 * z)
        cx.beginPath()
        cx.arc(x, y2, 3.6 - 1.4 * z, 0, 7)
        cx.fill()
      }
      cx.globalAlpha = 1
    }

    const draw = (time, dt) => {
      const run = clamp(goalP / 0.8)
      const target = run * travel
      const prev = d
      d = first || calm ? target : d + (target - d) * (1 - Math.exp(-dt * 9))
      const moved = first ? 0 : d - prev
      first = false
      speed += (Math.abs(moved) / dt - speed) * (1 - Math.exp(-dt * 7))
      const e = clamp(speed / 900)
      if (Math.abs(moved) > 1.2) dir = moved > 0 ? 1 : -1
      face += (dir - face) * (1 - Math.exp(-dt * 12))
      // cadence follows the ground, with a light jog on the spot when the scroll rests
      phi += Math.min(Math.abs(moved) / 40, dt * 22) + (calm ? 0 : dt * 6.5 * (1 - e))

      world.style.transform = `translate3d(${-d}px,0,0)`
      ground.style.transform = `translate3d(${-(d % 120)}px,0,0)`
      far.style.transform = `translate3d(${-d * 0.06}px,0,0)`
      near.style.transform = `translate3d(${-d * 0.16}px,0,0)`

      let n = 0
      const mx = runX + (d / travel) * W * 0.03
      miles.forEach((m, i) => {
        const on = start + i * gap - d <= mx + 24
        if (on) n++
        m.classList.toggle('got', on)
      })
      if (n !== passed) {
        if (n > passed && passed >= 0 && !calm) {
          hop = 1
          const c = MILES[n - 1].c
          const bx = start + (n - 1) * gap - d
          spawn(22, () => {
            const a = rnd(0, 6.28)
            const v = rnd(60, 230)
            return { x: bx, y: badgeY[n - 1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 260, r: rnd(2, 5), life: rnd(0.6, 1.1), c: Math.random() < 0.3 ? '#D4A21F' : c, w: 1 }
          })
        }
        passed = n
        got.textContent = n
        got.classList.remove('pop')
        void got.offsetWidth
        got.classList.add('pop')
      }
      hop = Math.max(0, hop - dt * 1.9)
      const jump = Math.sin(hop * Math.PI) * 30

      const q = pose(phi, e)
      man.style.transform = `translate3d(${mx}px,${-jump}px,0) scale(${size * (Math.abs(face) < 0.12 ? 0.12 : face)},${size})`
      body.setAttribute('transform', `translate(80 ${(170 + q.y).toFixed(1)})`)
      const put = (els, L, arm) => {
        els[0].setAttribute('points', pts(...L.thigh))
        els[1].setAttribute('points', pts(...L.shin))
        els[2].setAttribute('points', pts(...L.shoe))
        els[3].setAttribute('points', pts(...arm))
      }
      put(back, q.L, q.aR)
      put(front, q.R, q.aL)
      torso.setAttribute('points', pts([0, -1], q.neck))
      head.setAttribute('transform', `translate(${q.head[0].toFixed(1)} ${q.head[1].toFixed(1)})`)
      // scarf streams out behind, flatter the faster the run
      let path = `M${q.neck[0].toFixed(1)} ${(q.neck[1] - 4).toFixed(1)}`
      for (let i = 1; i <= 9; i++) {
        const k = i / 9
        const x = q.neck[0] - k * (26 + 30 * e)
        const y = q.neck[1] - 4 + k * (22 - 20 * e) + Math.sin(time * 9 + phi * 0.4 - i * 0.95) * 6 * k
        path += `L${x.toFixed(1)} ${y.toFixed(1)}`
      }
      scarf.setAttribute('d', path)
      const lift = clamp((q.air + jump) / 40)
      shadow.style.transform = `translate3d(${mx}px,0,0) scaleX(${size * (1 - lift * 0.45)})`
      shadow.style.opacity = 0.3 - lift * 0.18

      // a puff of dust each time a foot lands
      const now = Math.floor(phi / Math.PI)
      if (now !== step) {
        step = now
        if (e > 0.12) spawn(5, () => ({ x: mx + rnd(-16, 8), y: H - G - 3, vx: -dir * rnd(40, 170), vy: rnd(-70, -15), g: 60, r: rnd(3, 8), life: rnd(0.35, 0.7), c: '#a9c4d6', w: 0.5 }))
      }

      cx.clearRect(0, 0, W, H)
      const e2 = clamp((goalP - 0.79) / 0.05)
      helix(time, 1 - e2)
      if (e > 0.35) {
        cx.strokeStyle = '#3BA7E0'
        cx.lineWidth = 2
        for (let i = 0; i < 5; i++) {
          const l = (40 + i * 13) * e
          const x = mx - dir * (48 + ((time * 420 + i * 47) % 70))
          const y = H - G - (34 + i * 27) * size * 0.9
          cx.globalAlpha = 0.35 * (e - 0.35)
          cx.beginPath()
          cx.moveTo(x, y)
          cx.lineTo(x - dir * l, y)
          cx.stroke()
        }
      }
      bits = bits.filter((b) => (b.t += dt) < b.life)
      bits.forEach((b) => {
        b.vy += b.g * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        const k = 1 - b.t / b.life
        cx.globalAlpha = k * b.w
        cx.fillStyle = b.c
        cx.beginPath()
        cx.arc(b.x, b.y, b.r * (0.4 + 0.6 * k), 0, 7)
        cx.fill()
      })
      cx.globalAlpha = 1

      const f = d / travel
      pct.textContent = f.toFixed(1)
      bar.style.transform = `scaleX(${f * 0.01})`
      pin.style.left = `${f}%`
      end.style.opacity = e2
      end.style.transform = `translateY(${(1 - e2) * 30}px)`
      // the whole scene is gone before the last screen arrives
      const out = clamp((goalP - 0.885) / 0.04)
      stage.style.opacity = 1 - out
      stage.style.visibility = out >= 1 ? 'hidden' : 'visible'
    }

    const tick = (time, ms) => live && draw(time, Math.min(0.05, Math.max(0.001, ms / 1000)))
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (t) => (goalP = t.progress),
      onRefresh: (t) => {
        goalP = t.progress
        first = true
        measure()
        draw(0, 0.016)
      },
    })
    measure()
    draw(0, 0.016)
    const io = new IntersectionObserver(([en]) => (live = en.isIntersecting))
    io.observe(el)
    gsap.ticker.add(tick)
    return () => {
      st.kill()
      io.disconnect()
      gsap.ticker.remove(tick)
    }
  }, [])

  return (
    <section id="recognition" className="runner" ref={root}>
      <div className="rn-sticky">
      <div className="rn-stage">
        <div className="rn-head">
          <div>
            <span className="mono kicker">Awards &amp; certifications</span>
            <h2>
              Every milestone counts, <em>and the goal is still ahead.</em>
            </h2>
          </div>
          <span className="mono rn-got">
            <b>0</b> / {MILES.length} passed
          </span>
        </div>

        <div className="rn-scene">
          <svg className="rn-far" viewBox="0 0 2400 200" preserveAspectRatio="none" aria-hidden="true">
            <path d={FAR} />
          </svg>
          <svg className="rn-near" viewBox="0 0 2400 200" preserveAspectRatio="none" aria-hidden="true">
            <path d={NEAR} />
          </svg>

          <canvas className="rn-fx" aria-hidden="true" />

          <div className="rn-goal">
            <span className="mono">The goal</span>
            <svg viewBox="0 0 60 110" aria-hidden="true">
              <path d="M12 108 V6" className="pole" />
              <path d="M12 8 C26 0 36 18 54 9 V38 C36 47 26 29 12 38 Z" className="flag" />
            </svg>
          </div>

          <div className="rn-world">
            {MILES.map((m) => (
              <article key={m.title + m.org} className="rn-mile" style={{ '--c': m.c }}>
                <div className="rn-badge">
                  {m.place ? (
                    <span>
                      {m.place}
                      {m.suf && <sup>{m.suf}</sup>}
                    </span>
                  ) : (
                    <Seal />
                  )}
                </div>
                <span className="mono rn-date">
                  {m.date} · {m.kind}
                </span>
                <h3>{m.title}</h3>
                <p>{m.org}</p>
                <i className="rn-post" />
              </article>
            ))}
          </div>

          <div className="rn-end">
            <b>1% there.</b>
            <em>A lot still to go.</em>
          </div>

          <i className="rn-shadow" />
          <svg className="rn-man" viewBox="0 0 160 180" aria-hidden="true">
            <g className="rn-body">
              <g className="bk">
                <polyline className="arm" />
                <polyline className="shin" />
                <polyline className="shoe" />
                <polyline className="thigh" />
              </g>
              <path className="scarf" />
              <polyline className="torso" />
              <g className="rn-skull">
                <circle r="12" />
                <path d="M-11.5 -3 L11.6 -3" />
              </g>
              <g className="ft">
                <polyline className="shin" />
                <polyline className="shoe" />
                <polyline className="thigh" />
                <polyline className="arm" />
              </g>
            </g>
          </svg>
          <div className="rn-ground">
            <i />
          </div>
        </div>

        <div className="rn-foot mono">
          <span className="rn-pct">
            <b>0.0</b>%
          </span>
          <div className="rn-bar">
            <i />
            <span />
          </div>
          <span className="rn-hundred">100%</span>
        </div>
      </div>
      </div>
    </section>
  )
}
