import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { publications, pubThemes } from '../content'

gsap.registerPlugin(ScrollTrigger)

const COLORS = { sky: '#3BA7E0', leaf: '#1F9D6B', gold: '#D4A21F' }
const role = (a) => (a.startsWith('Arulsamy S') ? 'First author' : a.includes('Arulsamy S†') ? 'Co-first author' : 'Co-author')

/** Computes a tidy left-to-right tree (desktop) or an indented tree (mobile) */
function useLayout(width) {
  return useMemo(() => {
    const desktop = width >= 900
    const themes = pubThemes.map((t) => ({ ...t, papers: publications.filter((p) => p.th === t.id) }))
    const nodes = { root: null, themes: [], leaves: [] }
    const edges = []
    if (desktop) {
      const rowH = 64
      const gap = 40
      let y = 40
      themes.forEach((t, ti) => {
        const start = y
        t.papers.forEach((p) => {
          nodes.leaves.push({ ...p, yr: p.y, x: width * 0.5, y, color: COLORS[t.color], ti })
          y += rowH
        })
        const ys = nodes.leaves.filter((l) => l.ti === ti).map((l) => l.y)
        nodes.themes.push({ ...t, x: width * 0.29, y: (ys[0] + ys[ys.length - 1]) / 2, color: COLORS[t.color], first: start })
        y += gap
      })
      const ty = nodes.themes.map((t) => t.y)
      nodes.root = { x: 92, y: (ty[0] + ty[ty.length - 1]) / 2 }
      const rootR = nodes.root.x + 78
      const themeHalf = 122
      nodes.themes.forEach((t, ti) => {
        const x0 = rootR
        const x1 = t.x - themeHalf
        const mx = (x0 + x1) / 2
        edges.push({ d: `M${x0} ${nodes.root.y} C${mx} ${nodes.root.y} ${mx} ${t.y} ${x1} ${t.y}`, color: t.color, order: 0.02 + ti * 0.04, theme: ti, leaf: -1 })
      })
      nodes.leaves.forEach((l, li) => {
        const t = nodes.themes[l.ti]
        const x0 = t.x + themeHalf
        const x1 = l.x - 7
        const mx = (x0 + x1) / 2
        edges.push({ d: `M${x0} ${t.y} C${mx} ${t.y} ${mx} ${l.y} ${x1} ${l.y}`, color: l.color, order: 0.16 + (li / nodes.leaves.length) * 0.6, theme: l.ti, leaf: li })
      })
      return { desktop, nodes, edges, height: y }
    }
    // mobile: indented tree
    let y = 30
    nodes.root = { x: 0, y }
    y += 70
    themes.forEach((t, ti) => {
      const th = { ...t, x: 30, y, color: COLORS[t.color] }
      nodes.themes.push(th)
      edges.push({ d: `M14 ${nodes.root.y + 22} V${y} H30`, color: th.color, order: 0.02 + ti * 0.04, theme: ti, leaf: -1 })
      y += 100
      t.papers.forEach((p) => {
        const li = nodes.leaves.length
        nodes.leaves.push({ ...p, yr: p.y, x: 60, y, color: th.color, ti })
        edges.push({ d: `M44 ${th.y + 38} V${y} H53`, color: th.color, order: 0.12 + (li / publications.length) * 0.7, theme: ti, leaf: li })
        y += 96
      })
      y += 20
    })
    return { desktop, nodes, edges, height: y }
  }, [width])
}

export default function Publications() {
  const root = useRef()
  const box = useRef()
  const [width, setWidth] = useState(1200)
  const [hot, setHot] = useState(null) // { theme, leaf }
  const L = useLayout(width)

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  useLayoutEffect(() => {
    const el = box.current
    const paths = Array.from(el.querySelectorAll('.pt-edge'))
    const lens = paths.map((p) => p.getTotalLength())
    paths.forEach((p, i) => (p.style.strokeDasharray = lens[i]))
    const leafEls = Array.from(el.querySelectorAll('.pt-leaf'))
    const themeEls = Array.from(el.querySelectorAll('.pt-theme'))
    const rootEl = el.querySelector('.pt-root')
    const clamp = gsap.utils.clamp(0, 1)
    const leafOrders = L.edges.filter((e) => e.leaf >= 0).map((e) => e.order)
    const themeOrders = L.edges.filter((e) => e.leaf < 0).map((e) => e.order)
    const update = (p) => {
      rootEl.style.opacity = clamp(p / 0.03)
      paths.forEach((path, i) => (path.style.strokeDashoffset = lens[i] * (1 - clamp((p - L.edges[i].order) / 0.1))))
      themeEls.forEach((t, i) => t.style.setProperty('--in', clamp((p - themeOrders[i] - 0.06) / 0.06)))
      leafEls.forEach((l, i) => l.style.setProperty('--in', clamp((p - leafOrders[i] - 0.07) / 0.06)))
    }
    const st = ScrollTrigger.create({ trigger: el, start: 'top 78%', end: 'bottom 88%', scrub: 0.6, onUpdate: (s) => update(s.progress) })
    update(st.progress)
    ScrollTrigger.refresh()
    return () => st.kill()
  }, [L])

  const isHot = (e) => hot && (e.leaf === hot.leaf || (e.leaf < 0 && e.theme === hot.theme))

  return (
    <section id="publications" className="ptree" ref={root}>
      <div className="ptree-head">
        <div>
          <span className="mono kicker">Publications</span>
          <h2>
            Thirteen papers, <em>one question:</em> how molecules find their targets.
          </h2>
        </div>
        <div className="ptree-metrics">
          {[
            ['13', 'papers'],
            ['12', 'first / co-first'],
            ['10', 'journals'],
            ['3', 'research themes'],
          ].map(([v, l]) => (
            <div key={l}>
              <b>{v}</b>
              <span className="mono">{l}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={`ptree-box ${L.desktop ? 'd' : 'm'} ${hot ? 'has-hot' : ''}`} ref={box} style={{ height: L.height }}>
        <svg className="pt-svg" width="100%" height={L.height}>
          {L.edges.map((e, i) => (
            <path key={i} className={`pt-edge ${isHot(e) ? 'hot' : ''}`} d={e.d} stroke={e.color} />
          ))}
          {L.nodes.leaves.map((l, i) => (
            <circle key={i} className={`pt-dot ${hot?.leaf === i ? 'hot' : ''}`} cx={l.x} cy={l.y} r="6" stroke={l.color} />
          ))}
        </svg>

        <div className="pt-root" style={{ left: L.nodes.root.x, top: L.nodes.root.y }}>
          <b>13</b>
          <span className="mono">Publications</span>
        </div>

        {L.nodes.themes.map((t, ti) => (
          <div
            key={t.id}
            className={`pt-theme ${hot && hot.theme === ti ? 'hot' : ''}`}
            style={{ left: t.x, top: t.y, '--c': t.color }}
            onMouseEnter={() => setHot({ theme: ti, leaf: -2 })}
            onMouseLeave={() => setHot(null)}
          >
            <span className="mono">{String(t.papers.length).padStart(2, '0')} papers</span>
            <b>{t.title}</b>
          </div>
        ))}

        {L.nodes.leaves.map((l, i) => {
          const Tag = l.doi ? 'a' : 'div'
          return (
            <Tag
              key={l.t}
              className={`pt-leaf ${hot?.leaf === i ? 'hot' : ''} ${hot && hot.theme === l.ti && hot.leaf === -2 ? 'warm' : ''}`}
              style={{ left: l.x + 20, top: l.y, '--c': l.color }}
              onMouseEnter={() => setHot({ theme: l.ti, leaf: i })}
              onMouseLeave={() => setHot(null)}
              {...(l.doi ? { href: `https://doi.org/${l.doi}`, target: '_blank', rel: 'noopener' } : {})}
            >
              <span className="pt-t">{l.t}</span>
              <span className="pt-meta">
                <span className="pt-m1 mono">
                  <em>{l.doi ? l.j : 'Under review'}</em>
                  <i>{l.doi ? l.yr : 'Paper'}</i>
                  <i className="role">{role(l.a)}</i>
                  {l.doi && <i className="go">DOI ↗</i>}
                </span>
                <span className="pt-m2">{l.s}</span>
              </span>
            </Tag>
          )
        })}
      </div>
      <p className="ptree-note mono">
        Hover a branch to trace it · † equal contribution ·{' '}
        <a href="https://scholar.google.com/citations?user=sN2RYlAAAAAJ&hl=en" target="_blank" rel="noopener">
          Google Scholar ↗
        </a>
      </p>
    </section>
  )
}
