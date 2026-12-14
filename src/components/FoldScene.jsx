import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Text } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

const BASE = import.meta.env.BASE_URL
const SERIF = `${BASE}fonts/InstrumentSerif-Regular.ttf`
const SERIF_I = `${BASE}fonts/InstrumentSerif-Italic.ttf`

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 4)
// staggered local progress: residues travel one after another like a wave
const wave = (s, i, n, spread = 0.45) => smooth(0, 1, s * (1 + spread) - spread * (i / n))

const RNA_PAL = { A: '#3BA7E0', U: '#1F9D6B', G: '#D4A21F', C: '#123B5E' }
const SS_PAL = { H: '#3BA7E0', E: '#1F9D6B', C: '#A9BCCD' }

/** Snake (boustrophedon) layout: a long sequence reads like text but stays one continuous strand */
function layout1D(n, width, spacing, yOffset = 0) {
  const rows = Math.max(1, Math.ceil((n * spacing) / width))
  const perRow = Math.ceil(n / rows)
  const sp = Math.min(spacing * 1.15, width / perRow)
  const rowGap = sp * 2.8
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / perRow)
    let c = i % perRow
    const inRow = Math.min(perRow, n - r * perRow)
    if (r % 2 === 1) c = inRow - 1 - c
    out[i * 3] = (c - (inRow - 1) / 2) * sp
    out[i * 3 + 1] = ((rows - 1) / 2 - r) * rowGap + yOffset
    out[i * 3 + 2] = 0
  }
  return out
}

/** One texture holding every glyph we need, so all letters render in a single draw call */
function useGlyphAtlas(chars) {
  const [atlas, setAtlas] = useState(null)
  useEffect(() => {
    let dead = false
    const build = () => {
      if (dead) return
      const cell = 128
      const cols = Math.ceil(Math.sqrt(chars.length))
      const rows = Math.ceil(chars.length / cols)
      const cv = document.createElement('canvas')
      cv.width = cols * cell
      cv.height = rows * cell
      const ctx = cv.getContext('2d')
      ctx.font = `500 ${cell * 0.74}px "Geist Mono", ui-monospace, monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#fff'
      chars.forEach((c, i) => ctx.fillText(c, ((i % cols) + 0.5) * cell, (Math.floor(i / cols) + 0.54) * cell))
      const tex = new THREE.CanvasTexture(cv)
      tex.anisotropy = 4
      tex.generateMipmaps = true
      tex.minFilter = THREE.LinearMipmapLinearFilter
      setAtlas({ tex, cols, rows, index: Object.fromEntries(chars.map((c, i) => [c, i])) })
    }
    if (document.fonts?.load) document.fonts.load('500 64px "Geist Mono"').then(build, build)
    else build()
    return () => {
      dead = true
    }
  }, [chars])
  return atlas
}

const letterVert = /* glsl */ `
  attribute vec3 aPos; attribute float aChar; attribute vec3 aColor; attribute float aAlpha; attribute float aScale;
  uniform vec2 uGrid;
  varying vec2 vUv; varying vec3 vColor; varying float vAlpha;
  void main() {
    float col = mod(aChar, uGrid.x);
    float row = floor(aChar / uGrid.x);
    vUv = vec2((col + uv.x) / uGrid.x, 1.0 - (row + 1.0 - uv.y) / uGrid.y);
    vColor = aColor; vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(aPos, 1.0);
    mv.xy += position.xy * aScale;
    gl_Position = projectionMatrix * mv;
  }`
const letterFrag = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv; varying vec3 vColor; varying float vAlpha;
  void main() {
    float a = texture2D(uMap, vUv).a * vAlpha;
    if (a < 0.02) discard;
    gl_FragColor = vec4(vColor, a);
    #include <colorspace_fragment>
  }`

const UP = new THREE.Vector3(0, 1, 0)

function Molecule({ data, progressRef, kind, hero }) {
  const { viewport, size } = useThree()
  const rna = kind === 'rna'
  const n = data.seq.length
  const mobile = size.width < 760
  const SUB = rna ? 4 : 3
  const M = (n - 1) * SUB + 1 // points on the smoothed backbone

  const group = useRef()
  const beads = useRef()
  const segs = useRef()
  const joints = useRef()
  const pairLines = useRef()
  const ligand = useRef()
  const ligAtoms = useRef()
  const ligBonds = useRef()
  const nameA = useRef()
  const nameB = useRef()
  const smoothP = useRef(0)
  const lastP = useRef(-1)
  const born = useRef(null)

  const scale3D = rna ? (mobile ? 1.75 : 2.9) : mobile ? 1.7 : 2.3
  const spacing = rna ? (mobile ? 0.13 : 0.132) : mobile ? 0.07 : 0.098
  const lift = mobile ? viewport.height * 0.14 : 0
  const letterSize = rna ? (mobile ? 0.13 : 0.16) : mobile ? 0.075 : 0.1

  // ---------- target layouts ----------
  const p1 = useMemo(
    () =>
      layout1D(
        n,
        viewport.width * (mobile ? 0.86 : rna ? 0.9 : 0.6),
        spacing,
        rna ? (hero ? 0 : -viewport.height * 0.2) : mobile ? lift : 0,
      ),
    [n, viewport.width, viewport.height, mobile, spacing, rna, hero, lift],
  )
  const p2 = useMemo(() => {
    if (!data.xy) return null
    const a = new Float32Array(n * 3)
    const s = mobile ? 1.5 : 2.2
    data.xy.forEach(([x, y], i) => {
      a[i * 3] = x * s
      a[i * 3 + 1] = -y * s + lift
    })
    return a
  }, [data, n, mobile, lift])
  const p3 = useMemo(() => {
    const a = new Float32Array(n * 3)
    data.xyz.forEach(([x, y, z], i) => {
      a[i * 3] = x * scale3D
      a[i * 3 + 1] = y * scale3D + lift
      a[i * 3 + 2] = z * scale3D
    })
    return a
  }, [data, n, scale3D, lift])

  const pairs = useMemo(() => {
    if (!data.db) return []
    const st = []
    const out = []
    for (let i = 0; i < data.db.length; i++) {
      if (data.db[i] === '(') st.push(i)
      else if (data.db[i] === ')') out.push([st.pop(), i])
    }
    return out
  }, [data])

  const colors = useMemo(() => {
    const key = rna ? data.seq : data.ss
    const pal = rna ? RNA_PAL : SS_PAL
    return Array.from(key).map((k) => new THREE.Color(pal[k] || '#A9BCCD'))
  }, [data, rna])

  // ---------- letters (single instanced draw) ----------
  const chars = useMemo(() => Array.from(new Set(data.seq)).sort(), [data])
  const atlas = useGlyphAtlas(chars)
  const letterGeo = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1))
    g.instanceCount = n
    g.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('aChar', new THREE.InstancedBufferAttribute(new Float32Array(n), 1))
    g.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(new Float32Array(n), 1))
    g.setAttribute('aScale', new THREE.InstancedBufferAttribute(new Float32Array(n).fill(letterSize), 1))
    return g
  }, [n, letterSize])
  const letterMat = useMemo(() => {
    if (!atlas) return null
    return new THREE.ShaderMaterial({
      uniforms: { uMap: { value: atlas.tex }, uGrid: { value: new THREE.Vector2(atlas.cols, atlas.rows) } },
      vertexShader: letterVert,
      fragmentShader: letterFrag,
      transparent: true,
      depthWrite: false,
    })
  }, [atlas])
  useEffect(() => {
    if (!atlas) return
    const ch = letterGeo.attributes.aChar.array
    const co = letterGeo.attributes.aColor.array
    const slate = new THREE.Color('#6B7F93')
    Array.from(data.seq).forEach((c, i) => {
      ch[i] = atlas.index[c]
      const col = !rna && data.ss[i] === 'C' ? slate : colors[i]
      co[i * 3] = col.r
      co[i * 3 + 1] = col.g
      co[i * 3 + 2] = col.b
    })
    letterGeo.attributes.aChar.needsUpdate = true
    letterGeo.attributes.aColor.needsUpdate = true
    lastP.current = -1
  }, [atlas, letterGeo, data, colors, rna])

  // ---------- static per-instance colours ----------
  useEffect(() => {
    colors.forEach((c, i) => beads.current.setColorAt(i, c))
    beads.current.instanceColor.needsUpdate = true
    for (let k = 0; k < M; k++) {
      const c = colors[Math.min(n - 1, Math.floor(k / SUB))]
      joints.current.setColorAt(k, c)
      if (k < M - 1) segs.current.setColorAt(k, c)
    }
    joints.current.instanceColor.needsUpdate = true
    segs.current.instanceColor.needsUpdate = true
  }, [colors, M, n, SUB])

  // ---------- ligand (two instanced draws) ----------
  const lig = useMemo(() => {
    if (!data.ligand) return null
    const V = data.ligand.map((a) => new THREE.Vector3(...a).multiplyScalar(scale3D).add(new THREE.Vector3(0, lift, 0)))
    let d0 = Infinity
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) d0 = Math.min(d0, V[i].distanceTo(V[j]))
    const bonds = []
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (V[i].distanceTo(V[j]) < d0 * 1.38) bonds.push([i, j])
    return { V, bonds }
  }, [data, scale3D, lift])
  useEffect(() => {
    if (!lig) return
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3()
    lig.V.forEach((v, i) => ligAtoms.current.setMatrixAt(i, m.compose(v, q.identity(), s.setScalar(0.04))))
    lig.bonds.forEach(([i, j], k) => {
      const a = lig.V[i]
      const b = lig.V[j]
      const mid = a.clone().add(b).multiplyScalar(0.5)
      q.setFromUnitVectors(UP, b.clone().sub(a).normalize())
      ligBonds.current.setMatrixAt(k, m.compose(mid, q, s.set(0.017, a.distanceTo(b), 0.017)))
    })
    ligAtoms.current.instanceMatrix.needsUpdate = true
    ligBonds.current.instanceMatrix.needsUpdate = true
  }, [lig])

  // ---------- scratch buffers ----------
  const cur = useMemo(() => new Float32Array(n * 3), [n])
  const sp = useMemo(() => new Float32Array(M * 3), [M])
  const tmp = useMemo(
    () => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), d: new THREE.Vector3(), s: new THREE.Vector3(), e: new THREE.Quaternion() }),
    [],
  )
  const pairGeom = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(1, pairs.length) * 6), 3))
    return g
  }, [pairs])

  const nameSize = mobile ? Math.min(viewport.width * 0.245, 1.0) : Math.min(viewport.width * 0.165, viewport.height * 0.3)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    if (born.current === null) born.current = t
    const age = t - born.current
    smoothP.current += (progressRef.current - smoothP.current) * Math.min(1, dt * 6)
    const p = smoothP.current

    const s0 = rna && hero ? smooth(0.0, 0.1, p) : 1 // living wave -> straight 1D line
    const sA = rna ? smooth(0.12, 0.42, p) : smooth(0.12, 0.62, p)
    const sB = rna ? smooth(0.5, 0.86, p) : 0
    const intro = hero ? clamp((age - 0.35) / 1.8) : 1
    const animating = s0 < 0.999 || intro < 1
    if (animating || Math.abs(p - lastP.current) > 0.0003) {
      lastP.current = p
      const W = viewport.width
      const amp = mobile ? 0.42 : 0.85
      const k = (Math.PI * 2) / (W * (mobile ? 0.9 : 0.62))
      const wSp = mobile ? 0.085 : (W * 1.06) / n
      const aPos = letterGeo.attributes.aPos.array
      const aAlpha = letterGeo.attributes.aAlpha.array
      const aScale = letterGeo.attributes.aScale.array
      const grow = hero ? easeOut(age - 0.3) : 1

      for (let i = 0; i < n; i++) {
        const a = wave(sA, i, n)
        const b = rna ? wave(sB, i, n, 0.3) : 0
        const j = i * 3
        let x1 = p1[j]
        let y1 = p1[j + 1]
        let z1 = 0
        let depth = 0
        if (s0 < 1) {
          const wx = (i - (n - 1) / 2) * wSp
          const ph = wx * k + t * 0.55
          const wy = Math.sin(ph) * amp * 0.5 + Math.sin(ph * 0.5 + 1.3) * amp * 0.18
          const wz = Math.cos(ph) * amp * 1.3
          const e = 1 - s0
          depth = Math.cos(ph) * e
          x1 = wx + (x1 - wx) * s0
          y1 = wy * e + y1 * s0
          z1 = wz * e
        }
        let x, y, z
        if (rna) {
          const mx = x1 + (p2[j] - x1) * a
          const my = y1 + (p2[j + 1] - y1) * a
          const mz = z1 * (1 - a)
          x = mx + (p3[j] - mx) * b
          y = my + (p3[j + 1] - my) * b
          z = mz + (p3[j + 2] - mz) * b
        } else {
          x = x1 + (p3[j] - x1) * a
          y = y1 + (p3[j + 1] - y1) * a
          z = z1 + (p3[j + 2] - z1) * a
        }
        z += Math.sin(Math.PI * a) * (rna ? 0.35 : 0.6) + Math.sin(Math.PI * b) * 0.25
        cur[j] = x
        cur[j + 1] = y
        cur[j + 2] = z

        // letters: brighter and larger when the strand swings toward you
        const fade = rna ? 1 - smooth(0.0, 0.55, a) : 1 - smooth(0.0, 0.35, a)
        const appear = hero ? easeOut((age - 0.6 - i * 0.012) / 0.6) : 1
        aPos[j] = x
        aPos[j + 1] = y + fade * (rna ? 0.12 : 0.075) * s0
        aPos[j + 2] = z + 0.06
        aAlpha[i] = fade * appear * (0.62 + 0.38 * depth * 0.5 + 0.19)
        aScale[i] = letterSize * (1 + 0.3 * depth)

        const bs = rna ? 0.062 * smooth(0.0, 0.6, a) : 0.04 * (1 - 0.8 * smooth(0.45, 1, a))
        tmp.m.compose(tmp.v.set(x, y, z), tmp.e, tmp.s.setScalar(Math.max(bs * grow, 1e-4)))
        beads.current.setMatrixAt(i, tmp.m)
      }
      letterGeo.attributes.aPos.needsUpdate = true
      letterGeo.attributes.aAlpha.needsUpdate = true
      letterGeo.attributes.aScale.needsUpdate = true
      beads.current.instanceMatrix.needsUpdate = true

      // smoothed backbone (Catmull-Rom) as instanced cylinders + joints
      for (let i = 0; i < n - 1; i++) {
        const i0 = Math.max(0, i - 1) * 3
        const i1 = i * 3
        const i2 = (i + 1) * 3
        const i3 = Math.min(n - 1, i + 2) * 3
        for (let s = 0; s < SUB; s++) {
          const u = s / SUB
          const u2 = u * u
          const u3 = u2 * u
          const o = (i * SUB + s) * 3
          for (let c = 0; c < 3; c++) {
            const P0 = cur[i0 + c]
            const P1 = cur[i1 + c]
            const P2 = cur[i2 + c]
            const P3 = cur[i3 + c]
            sp[o + c] = 0.5 * (2 * P1 + (-P0 + P2) * u + (2 * P0 - 5 * P1 + 4 * P2 - P3) * u2 + (-P0 + 3 * P1 - 3 * P2 + P3) * u3)
          }
        }
      }
      sp.set(cur.subarray((n - 1) * 3, n * 3), (M - 1) * 3)
      const r = Math.max((rna ? 0.008 + 0.016 * sA : 0.01 + 0.022 * sA) * grow, 1e-4)
      for (let q = 0; q < M; q++) {
        const o = q * 3
        tmp.v.set(sp[o], sp[o + 1], sp[o + 2])
        joints.current.setMatrixAt(q, tmp.m.compose(tmp.v, tmp.e, tmp.s.setScalar(r)))
        if (q < M - 1) {
          tmp.d.set(sp[o + 3] - sp[o], sp[o + 4] - sp[o + 1], sp[o + 5] - sp[o + 2])
          const len = tmp.d.length() || 1e-4
          tmp.q.setFromUnitVectors(UP, tmp.d.divideScalar(len))
          tmp.v.set(sp[o] + sp[o + 3], sp[o + 1] + sp[o + 4], sp[o + 2] + sp[o + 5]).multiplyScalar(0.5)
          segs.current.setMatrixAt(q, tmp.m.compose(tmp.v, tmp.q, tmp.s.set(r, len, r)))
        }
      }
      joints.current.instanceMatrix.needsUpdate = true
      segs.current.instanceMatrix.needsUpdate = true

      if (pairLines.current) {
        const arr = pairLines.current.geometry.attributes.position.array
        pairs.forEach(([i, j], q) => {
          arr.set(cur.subarray(i * 3, i * 3 + 3), q * 6)
          arr.set(cur.subarray(j * 3, j * 3 + 3), q * 6 + 3)
        })
        pairLines.current.geometry.attributes.position.needsUpdate = true
        pairLines.current.material.opacity = smooth(0.3, 0.45, p) * (1 - 0.7 * sB) * 0.85
      }

      if (ligand.current) {
        const d = smooth(0.66, 0.92, p)
        const off = (1 - d) * 3.2
        ligand.current.position.set(off * 0.8, off * 0.9, off * 0.6)
        ligand.current.scale.setScalar(Math.max(0.4 + 0.6 * d, 1e-4))
        ligand.current.visible = d > 0.01
      }
    }

    // hero name: rises in on load, drifts up and away on scroll
    if (nameA.current && nameB.current) {
      const fo = 1 - smooth(0.0, 0.08, p)
      const ia = easeOut((age - 0.1) / 1.3)
      const ib = easeOut((age - 0.28) / 1.3)
      nameA.current.fillOpacity = ia * fo
      nameB.current.fillOpacity = ib * fo
      nameA.current.position.y = nameSize * 0.45 - (1 - ia) * 0.4 + p * 6
      nameB.current.position.y = -nameSize * 0.42 - (1 - ib) * 0.4 + p * 5
      nameA.current.visible = nameB.current.visible = fo > 0.005
    }

    const spin = rna ? sB : sA
    group.current.rotation.y = spin * (Math.sin(t * 0.22) * 0.55 + t * 0.12) + state.pointer.x * (0.12 * spin + (1 - s0) * 0.06)
    group.current.rotation.x = spin * (0.18 + Math.sin(t * 0.17) * 0.12) - state.pointer.y * (0.08 * spin + (1 - s0) * 0.05)
  })

  return (
    <>
      {hero && (
        <group>
          <Text
            ref={nameA}
            font={SERIF}
            fontSize={nameSize}
            letterSpacing={-0.03}
            color="#0c1a2a"
            anchorX="center"
            anchorY="middle"
            position={[mobile ? -viewport.width * 0.08 : -viewport.width * 0.14, nameSize * 0.45, 0]}
            renderOrder={1}
            fillOpacity={0}
          >
            Stalin
          </Text>
          <Text
            ref={nameB}
            font={SERIF_I}
            fontSize={nameSize}
            letterSpacing={-0.02}
            color="#1d7fb8"
            anchorX="center"
            anchorY="middle"
            position={[mobile ? 0 : viewport.width * 0.1, -nameSize * 0.42, 0]}
            renderOrder={1}
            fillOpacity={0}
          >
            Arulsamy
          </Text>
        </group>
      )}
      <group ref={group}>
        <instancedMesh ref={beads} args={[null, null, n]} frustumCulled={false}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial roughness={0.28} metalness={0.06} />
        </instancedMesh>
        <instancedMesh ref={segs} args={[null, null, M - 1]} frustumCulled={false}>
          <cylinderGeometry args={[1, 1, 1, 8, 1, true]} />
          <meshStandardMaterial roughness={0.34} metalness={0.04} />
        </instancedMesh>
        <instancedMesh ref={joints} args={[null, null, M]} frustumCulled={false}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial roughness={0.34} metalness={0.04} />
        </instancedMesh>
        {pairs.length > 0 && (
          <lineSegments ref={pairLines} geometry={pairGeom} frustumCulled={false}>
            <lineBasicMaterial color="#D4A21F" transparent opacity={0} />
          </lineSegments>
        )}
        {letterMat && <mesh geometry={letterGeo} material={letterMat} frustumCulled={false} renderOrder={2} />}
        {lig && (
          <group ref={ligand} visible={false}>
            <instancedMesh ref={ligAtoms} args={[null, null, lig.V.length]} frustumCulled={false}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color="#D4A21F" roughness={0.2} metalness={0.3} emissive="#7a5a00" emissiveIntensity={0.18} />
            </instancedMesh>
            <instancedMesh ref={ligBonds} args={[null, null, lig.bonds.length]} frustumCulled={false}>
              <cylinderGeometry args={[1, 1, 1, 8, 1, true]} />
              <meshStandardMaterial color="#E2B53A" roughness={0.25} metalness={0.25} />
            </instancedMesh>
          </group>
        )}
      </group>
    </>
  )
}

export default function FoldScene({ data, progressRef, kind, hero = false, active = true }) {
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.75) : 1
  return (
    <Canvas
      dpr={dpr}
      frameloop={active ? 'always' : 'demand'}
      camera={{ position: [0, 0, 10], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 8]} intensity={1.5} />
      <directionalLight position={[-6, -2, 4]} intensity={0.5} color="#bfe6ff" />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={2} position={[0, 4, 6]} scale={[10, 4, 1]} />
        <Lightformer intensity={1} color="#d8f0ff" position={[-6, 0, 2]} scale={[4, 6, 1]} />
        <Lightformer intensity={0.8} color="#fff2cc" position={[6, -2, 2]} scale={[4, 6, 1]} />
      </Environment>
      <Molecule data={data} progressRef={progressRef} kind={kind} hero={hero} />
    </Canvas>
  )
}
