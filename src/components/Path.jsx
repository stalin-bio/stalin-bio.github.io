import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { timeline } from '../content'

gsap.registerPlugin(ScrollTrigger)
const clamp = gsap.utils.clamp(0, 1)
const C = 2 * Math.PI * 44

export default function Path() {
  const root = useRef()

  useLayoutEffect(() => {
    const el = root.current
    const line = el.querySelector('.tl-line i')
    const items = Array.from(el.querySelectorAll('.tl-item')).map((it) => ({
      it,
      ring: it.querySelector('.tl-ring .val'),
      num: it.querySelector('.tl-ring b'),
      g: +it.dataset.g,
    }))
    const tl = el.querySelector('.tl')
    const sts = [
      ScrollTrigger.create({ trigger: tl, start: 'top 72%', end: 'bottom 62%', scrub: 0.4, onUpdate: (s) => (line.style.transform = `scaleY(${s.progress})`) }),
      ...items.map(({ it, ring, num, g }) =>
        ScrollTrigger.create({
          trigger: it,
          start: 'top 88%',
          end: 'top 45%',
          onUpdate: (s) => {
            const p = s.progress
            it.style.setProperty('--in', clamp(p * 2))
            it.classList.toggle('lit', p > 0.35)
            if (!ring) return
            const k = 1 - Math.pow(1 - clamp((p - 0.15) / 0.85), 2)
            ring.style.strokeDashoffset = C * (1 - (g / 10) * k)
            num.textContent = (g * k).toFixed(2)
          },
        }),
      ),
    ]
    return () => sts.forEach((s) => s.kill())
  }, [])

  return (
    <section id="path" className="block" ref={root}>
      <div className="block-head reveal">
        <span className="mono kicker">Path</span>
        <h2>
          Pharmacy by training, <em>computation by choice.</em>
        </h2>
      </div>
      <div className="tl">
        <div className="tl-line">
          <i />
        </div>
        {timeline.map((t) => (
          <div key={t.what} className="tl-item" data-g={t.cgpa}>
            <span className="mono tl-when">{t.when}</span>
            <div>
              <h3>{t.what}</h3>
              <span className="tl-where">{t.where}</span>
              {t.note && <p>{t.note}</p>}
            </div>
            {t.cgpa && (
              <div className="tl-ring">
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="44" />
                  <circle cx="50" cy="50" r="44" className="val" strokeDasharray={C} strokeDashoffset={C} />
                </svg>
                <b>0.00</b>
                <span className="mono">CGPA</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
