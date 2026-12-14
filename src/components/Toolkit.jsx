import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// the kit fills one tool at a time, from a bare shell upwards
const STEPS = [
  { cmd: 'echo "hello, shell"', say: 'It starts with a shell', add: ['Linux', 'Bash'] },
  { cmd: 'python analysis.py', say: 'Learning to script', add: ['Python', 'R', 'Git'] },
  { cmd: 'gnina -r receptor.pdb -l ligand.sdf', say: 'Finding the pose', add: ['Maestro', 'Glide', 'AutoDock 4 / Vina', 'Smina / Gnina', 'Uni-Dock', 'Antibody engineering'] },
  { cmd: 'gmx mdrun -deffnm prod', say: 'Setting it in motion', add: ['GROMACS', 'OpenMM', 'Desmond'] },
  { cmd: 'gmx mdrun -plumed plumed.dat', say: 'Pushing past barriers', add: ['τRAMD', 'Metadynamics', 'Steered MD'] },
  { cmd: 'python run_fep.py --mode abfe', say: 'Measuring the binding', add: ['FEP · ABFE / RBFE', 'LIE', 'GIST'] },
  { cmd: 'python train.py --model xgb', say: 'Teaching models', add: ['RDKit', 'scikit-learn', 'XGBoost', 'LightGBM', 'DGEA'] },
  { cmd: 'torchrun train_gnn.py', say: 'Going deeper', add: ['PyTorch', 'PyTorch Geometric'] },
  { cmd: 'sbatch --array=1-1500 md.sh', say: 'Running at scale', add: ['Docker', 'SLURM / PBS'] },
]
const LANES = [
  { name: 'Prepare', color: '#3BA7E0', tools: STEPS[2].add },
  { name: 'Simulate', color: '#2A9FBF', tools: [...STEPS[3].add, ...STEPS[4].add] },
  { name: 'Quantify', color: '#1F9D6B', tools: STEPS[5].add },
  { name: 'Learn', color: '#7FA43A', tools: [...STEPS[6].add, ...STEPS[7].add] },
  { name: 'Scale', color: '#D4A21F', tools: [...STEPS[0].add, ...STEPS[1].add, ...STEPS[8].add] },
]
const FLAT = STEPS.flatMap((s, step) => s.add.map((t) => ({ t, step })))
const ORDER = Object.fromEntries(FLAT.map((f, i) => [f.t, i]))
const TOTAL = FLAT.length

const LANE_OF = Object.fromEntries(LANES.flatMap((l) => l.tools.map((t) => [t, l.name.toLowerCase()])))

export default function Toolkit() {
  const root = useRef()

  useLayoutEffect(() => {
    const el = root.current
    const $ = (s) => el.querySelector(s)
    const chips = Array.from(el.querySelectorAll('.tk-chip'))
    const lanes = Array.from(el.querySelectorAll('.tk-lane'))
    const [cmd, count, meter, say, log] = ['.tk-cmd', '.tk-count b', '.tk-meter i', '.tk-say', '.tk-log'].map($)
    let cur = -1
    let curStep = -1

    const set = (n) => {
      if (n === cur) return
      cur = n
      const step = FLAT[n - 1].step
      chips.forEach((c) => {
        const o = +c.dataset.o
        c.classList.toggle('on', o < n)
        c.classList.toggle('new', o < n && FLAT[o].step === step && n < TOTAL)
      })
      const last = FLAT[n - 1].t
      log.innerHTML = n === TOTAL ? `<b>✓</b> ${TOTAL} tools installed <i>toolkit ready</i>` : `<b>✓</b> ${last} <i>added to ${LANE_OF[last]}</i>`
      count.classList.remove('pop')
      void count.offsetWidth
      count.classList.add('pop')
      lanes.forEach((l) => l.classList.toggle('live', !!l.querySelector('.on')))
      count.textContent = n
      meter.style.transform = `scaleX(${n / TOTAL})`
      el.classList.toggle('done', n === TOTAL)
      say.textContent = n === TOTAL ? 'A professional toolkit, ready' : STEPS[step].say
      if (step !== curStep) {
        curStep = step
        cmd.textContent = STEPS[step].cmd
        cmd.style.setProperty('--ch', STEPS[step].cmd.length)
        cmd.classList.remove('typing')
        void cmd.offsetWidth
        cmd.classList.add('typing')
      }
    }

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (s) => set(Math.min(TOTAL, 2 + Math.floor((s.progress / 0.88) * (TOTAL - 2)))),
    })
    set(2)
    return () => st.kill()
  }, [])

  return (
    <section id="toolkit" className="toolkit" ref={root}>
      <div className="tk-sticky">
        <div className="tk-left">
          <span className="mono kicker">Toolkit</span>
          <h2>
            From a bare shell <em>to a full research toolkit.</em>
          </h2>
          <div className="tk-count">
            <b>2</b>
            <span className="mono">of {TOTAL} tools</span>
          </div>
          <p className="tk-say" />
        </div>


        <div className="tk-kit">
          <div className="tk-term mono">
            <span className="tk-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="tk-prompt">~/research $</span>
            <span className="tk-cmd" />
          </div>
          <div className="tk-log mono" />
          <div className="tk-lanes">
            {LANES.map((l) => (
              <div key={l.name} className="tk-lane" style={{ '--c': l.color }}>
                <span className="mono tk-lane-name">{l.name}</span>
                <div className="tk-chips">
                  {l.tools.map((t) => (
                    <span key={t} className="tk-chip" data-o={ORDER[t]}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="tk-meter">
            <i />
          </div>
        </div>
      </div>
    </section>
  )
}
