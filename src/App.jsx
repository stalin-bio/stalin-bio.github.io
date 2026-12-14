import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Numbers from './components/Numbers'
import Publications from './components/Publications'
import Platforms from './components/Platforms'
import Path from './components/Path'
import Toolkit from './components/Toolkit'
import Runner from './components/Runner'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import structures from './data/structures.json'
import { profile, research } from './content'

const FoldScene = lazy(() => import('./components/FoldScene'))
gsap.registerPlugin(ScrollTrigger)
const BASE = import.meta.env.BASE_URL

/* ---------- pinned 1D → 2D → 3D sequence ---------- */
function FoldSection({ id, kind, data, steps, height = 420, intro, label, hero = false }) {
  const wrap = useRef()
  const progress = useRef(0)
  const capRefs = useRef([])
  const introRef = useRef()
  const barRef = useRef()
  const [mounted, setMounted] = useState(hero)
  const [active, setActive] = useState(hero)

  // mount the 3D scene once it comes near, then just pause rendering when it is off-screen
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        setActive(e.isIntersecting)
        if (e.isIntersecting) setMounted(true)
      },
      { rootMargin: '300px' },
    )
    // warm up off-screen scenes once the page is idle, so they never stutter on arrival
    const idle = setTimeout(() => setMounted(true), 2600)
    io.observe(wrap.current)
    return () => {
      io.disconnect()
      clearTimeout(idle)
    }
  }, [])

  useLayoutEffect(() => {
    const st = ScrollTrigger.create({
      trigger: wrap.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const p = self.progress
        progress.current = p
        if (barRef.current) barRef.current.style.transform = `scaleX(${p})`
        steps.forEach((s, i) => {
          const el = capRefs.current[i]
          if (!el) return
          const fadeIn = gsap.utils.clamp(0, 1, (p - s.from) / 0.06)
          const fadeOut = i === steps.length - 1 ? 1 : gsap.utils.clamp(0, 1, (s.to - p) / 0.06)
          const o = Math.min(fadeIn, fadeOut)
          el.style.opacity = o
          el.style.transform = `translateY(${(1 - o) * 18}px)`
        })
        if (introRef.current) {
          const o = 1 - gsap.utils.clamp(0, 1, p / 0.07)
          introRef.current.style.opacity = o
          introRef.current.style.pointerEvents = o < 0.2 ? 'none' : 'auto'
        }
      },
    })
    return () => st.kill()
  }, [steps])

  return (
    <section id={id} ref={wrap} className={`fold fold-${kind}`} style={{ height: `${height}vh` }}>
      <div className="fold-sticky">
        <div className="fold-canvas">
          <Suspense fallback={null}>{mounted && <FoldScene data={data} progressRef={progress} kind={kind} hero={hero} active={active} />}</Suspense>
        </div>
        {intro && (
          <div className="hero-intro" ref={introRef}>
            {intro}
          </div>
        )}
        <div className="fold-caps">
          {steps.map((s, i) => (
            <div key={i} className="fold-cap" ref={(el) => (capRefs.current[i] = el)} style={{ opacity: 0 }}>
              <span className="mono">{s.k}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
        <div className="fold-meta mono">
          <div className="fold-bar">
            <i ref={barRef} />
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- word-by-word scroll reveal ---------- */
function Statement({ children }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const words = ref.current.querySelectorAll('.w')
    const tw = gsap.fromTo(
      words,
      { opacity: 0.14 },
      { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 78%', end: 'bottom 45%', scrub: true } },
    )
    return () => tw.scrollTrigger?.kill()
  }, [])
  const parts = children.split(/(\*[^*]+\*)/).filter(Boolean)
  return (
    <p className="statement" ref={ref}>
      {parts.flatMap((part, pi) => {
        const em = part.startsWith('*')
        return part
          .replace(/\*/g, '')
          .split(' ')
          .filter(Boolean)
          .map((w, i) => (
            <span key={`${pi}-${i}`} className={`w${em ? ' em' : ''}`}>
              {w}{' '}
            </span>
          ))
      })}
    </p>
  )
}

export default function App() {
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.batch('.reveal', {
        start: 'top 88%',
        onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08 }),
      })
      gsap.utils.toArray('.r-img').forEach((el) => {
        gsap.fromTo(el, { yPercent: 7, rotate: -3, scale: 0.95 }, { yPercent: -7, rotate: 3, scale: 1.02, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } })
      })
    })
    return () => ctx.revert()
  }, [])

  const rnaSteps = [
    { from: 0.12, to: 0.52, k: '1D · Sequence → 2D', title: 'Base pairs zip the strand', text: 'Complementary bases find each other and the single strand folds into the classic cloverleaf: four stems, three loops.' },
    { from: 0.52, to: 0.88, k: '2D → 3D · Tertiary fold', title: 'Then it collapses into shape', text: 'Stems stack and loops reach across to form the L-shaped architecture. This 3D surface is what a small molecule actually recognises.' },
    { from: 0.88, to: 1, k: 'Why it matters', title: 'RNA is a drug target', text: 'Much of the genome is transcribed into RNA that never becomes protein. Predicting how ligands bind these folds is the problem I work on.' },
  ]
  const protSteps = [
    { from: 0.02, to: 0.14, k: '1D · Sequence', title: '259 amino acids', text: 'The kinase domain of WEE1, a cell-cycle checkpoint and cancer target, written as a string of residues.' },
    { from: 0.14, to: 0.64, k: '1D → 3D · Fold', title: 'Helices and strands assemble a pocket', text: 'Blue helices, green strands. The N- and C-lobes close around a cleft where ATP normally binds.' },
    { from: 0.64, to: 1, k: 'Binding', title: 'An inhibitor docks in the hinge', text: 'Adavosertib (MK-1775, gold) settles into the ATP site. I quantify exactly this event: how tightly it binds, and how long it stays.' },
  ]

  return (
    <>
      <nav className="nav">
        <a href="#top" className="nav-mark">
          SA<span>.</span>
        </a>
        <div className="nav-links">
          <a href="#research">Research</a>
          <a href="#publications">Publications</a>
          <a href="#platforms">Platforms</a>
          <a href="#path">Path</a>
          <a href="#contact" className="nav-cta">
            Contact
          </a>
        </div>
      </nav>

      <main id="top">
        <FoldSection
          id="hero"
          kind="rna"
          data={structures.rna}
          steps={rnaSteps}
          height={460}
          hero
          intro={
            <>
              <h1 className="sr-only">Stalin Arulsamy, computational chemist</h1>
              <div className="hi-top">
                <span className="mono kicker">Computational chemist</span>
                <span className="mono hi-now">
                  <i /> Currently at IIIT Hyderabad
                </span>
              </div>
              <div className="hi-bottom">
                <div>
                  <span className="mono">Focus</span>
                  <p>RNA–ligand binding, affinity &amp; kinetics</p>
                </div>
                <div>
                  <span className="mono">Methods</span>
                  <p>MD · Free energy · Graph ML</p>
                </div>
                <div className="hi-scroll">
                  <span className="mono">Scroll</span>
                  <p>
                    to fold the strand <i />
                  </p>
                </div>
              </div>
            </>
          }
        />

        <section className="block about">
          <Statement>
            {'I study how small molecules find, bind and leave their targets, *with RNA at the centre*. I combine molecular dynamics, free-energy methods and graph-based machine learning, and build the results into *tools other scientists can use*.'}
          </Statement>
        </section>

        <Numbers />

        <section id="research" className="block">
          <div className="block-head reveal">
            <span className="mono kicker">Research</span>
            <h2>
              Three questions I keep <em>coming back to.</em>
            </h2>
          </div>
          {research.map((r, i) => (
            <article key={r.n} className={`r-row ${i % 2 ? 'flip' : ''}`}>
              <figure className="r-fig">
                <div className="r-halo" />
                <img className="r-img" src={`${BASE}${r.img}`} alt={r.caption} loading="lazy" />
              </figure>
              <div className="r-text reveal">
                <span className="r-n mono">{r.n}</span>
                <h3>{r.title}</h3>
                <p>{r.body}</p>
                <div className="tags">
                  {r.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </section>

        <FoldSection id="protein" kind="protein" data={structures.protein} steps={protSteps} height={340} />

        <Publications />

        <Platforms />

        <Path />

        <Toolkit />

        <Runner />

        <section id="contact" className="contact">
          <span className="mono kicker reveal">Contact</span>
          <h2 className="reveal">
            Let’s talk <em>RNA.</em>
          </h2>
          <a className="contact-mail reveal" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <div className="contact-links reveal">
            {profile.links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener" className="mono">
                {l.label} ↗
              </a>
            ))}
          </div>
          <footer className="mono">
            <span>© 2026 Stalin Arulsamy</span>
          </footer>
        </section>
      </main>
    </>
  )
}
