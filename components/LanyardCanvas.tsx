'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, SpotLight, RoundedBox } from '@react-three/drei'
import { useRef, useMemo, useCallback, useEffect } from 'react'
import * as THREE from 'three'
import styles from './LanyardCanvas.module.css'

const SEG      = 8
const CARD_W   = 3.65
const CARD_H   = 5.475
const CARD_D   = 0.06
const GRAVITY  = 25
const DAMPING  = 0.96
const REST_LEN = 0.22
const STRAP_HW = 0.2

const TAGS = ['UX/UI', '웹디자인', '앱디자인', '상세페이지', 'JavaScript', '포트폴리오', '쇼핑몰']

function buildRibbonGeo(pts: THREE.Vector3[]): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts)
  const N = pts.length * 10
  const pos: number[] = [], uv: number[] = [], norm: number[] = [], idx: number[] = []

  for (let i = 0; i <= N; i++) {
    const t    = i / N
    const pt   = curve.getPoint(t)
    const tan  = curve.getTangent(t)
    const side = new THREE.Vector3(-tan.y, tan.x, 0).normalize()

    pos.push(
      pt.x + side.x * STRAP_HW, pt.y + side.y * STRAP_HW, pt.z,
      pt.x - side.x * STRAP_HW, pt.y - side.y * STRAP_HW, pt.z,
    )
    uv.push(0, t, 1, t)
    norm.push(0, 0, 1, 0, 0, 1)

    if (i < N) {
      const b = i * 2
      idx.push(b, b + 2, b + 1,  b + 1, b + 2, b + 3)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,  3))
  geo.setAttribute('uv',       new THREE.Float32BufferAttribute(uv,   2))
  geo.setAttribute('normal',   new THREE.Float32BufferAttribute(norm, 3))
  geo.setIndex(idx)
  return geo
}

function makeStrapTexture(): THREE.CanvasTexture {
  const W = 128, H = 1024
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const c = cv.getContext('2d')!

  c.fillStyle = '#000000'
  c.fillRect(0, 0, W, H)

  c.save()
  c.translate(W / 2, H / 2)
  c.rotate(-Math.PI / 2)
  c.fillStyle = '#ffffff'
  c.font = 'bold 22px system-ui, Arial'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('SBS아카데미 · WEB / UX DESIGN · SBS아카데미 · WEB / UX DESIGN', 0, 0)
  c.restore()

  c.fillStyle = '#ffffff'
  c.fillRect(0,     0, 3, H)
  c.fillRect(W - 3, 0, 3, H)

  const tex = new THREE.CanvasTexture(cv)
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

function makeCardTexture(): THREE.CanvasTexture {
  const W = 600, H = 900
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const c = cv.getContext('2d')!

  const rr = (x: number, y: number, w: number, h: number, r: number) => {
    c.beginPath()
    c.moveTo(x + r, y)
    c.arcTo(x + w, y,     x + w, y + h, r)
    c.arcTo(x + w, y + h, x,     y + h, r)
    c.arcTo(x,     y + h, x,     y,     r)
    c.arcTo(x,     y,     x + w, y,     r)
    c.closePath()
  }

  rr(0, 0, W, H, 40)
  c.fillStyle = '#111111'
  c.fill()

  const shine = c.createLinearGradient(0, 0, W * 0.5, H * 0.4)
  shine.addColorStop(0, 'rgba(255,255,255,0.07)')
  shine.addColorStop(1, 'rgba(255,255,255,0)')
  rr(0, 0, W, H, 40)
  c.fillStyle = shine
  c.fill()

  rr(1.5, 1.5, W - 3, H - 3, 39)
  c.strokeStyle = 'rgba(255,255,255,0.12)'
  c.lineWidth = 1.5
  c.stroke()

  // Geometric pattern with spotlight
  const pc = document.createElement('canvas')
  pc.width = W; pc.height = H
  const p = pc.getContext('2d')!
  p.lineCap = 'round'
  p.lineJoin = 'round'

  const drawUnit = (cx: number, cy: number, size: number) => {
    p.strokeStyle = '#ffffff'
    p.lineWidth = size * 0.14
    p.beginPath()
    p.arc(cx, cy, size * 0.42, -0.35, Math.PI * 0.88)
    p.stroke()
    p.lineWidth = size * 0.11
    p.beginPath()
    p.arc(cx + size * 0.11, cy + size * 0.20, size * 0.24, Math.PI * 0.5, Math.PI * 1.72)
    p.stroke()
  }

  const S = 145
  p.globalAlpha = 0.9
  for (let row = -1; row < 8; row++) {
    const ofs = (row % 2) * S * 0.42
    for (let col = -1; col < 6; col++) {
      drawUnit(col * S * 0.84 + ofs, row * S * 0.86 - S * 0.1, S)
    }
  }

  p.globalCompositeOperation = 'destination-in'
  const cx = W * 0.58, cy = H * 0.46
  const mask = p.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.72)
  mask.addColorStop(0,    'rgba(255,255,255,1)')
  mask.addColorStop(0.35, 'rgba(255,255,255,0.85)')
  mask.addColorStop(0.65, 'rgba(255,255,255,0.45)')
  mask.addColorStop(0.88, 'rgba(255,255,255,0.18)')
  mask.addColorStop(1,    'rgba(255,255,255,0.08)')
  p.fillStyle = mask
  p.fillRect(0, 0, W, H)
  c.drawImage(pc, 0, 0)

  // Diagonal shadows
  const lg = c.createLinearGradient(0, H, W * 0.78, 0)
  lg.addColorStop(0,    'rgba(0,0,0,0.97)')
  lg.addColorStop(0.28, 'rgba(0,0,0,0.85)')
  lg.addColorStop(0.52, 'rgba(0,0,0,0.45)')
  lg.addColorStop(0.72, 'rgba(0,0,0,0.12)')
  lg.addColorStop(1,    'rgba(0,0,0,0)')
  c.fillStyle = lg
  c.fillRect(0, 0, W, H)

  const rg = c.createLinearGradient(W, 0, W * 0.22, H)
  rg.addColorStop(0,    'rgba(0,0,0,0.95)')
  rg.addColorStop(0.28, 'rgba(0,0,0,0.80)')
  rg.addColorStop(0.52, 'rgba(0,0,0,0.38)')
  rg.addColorStop(0.72, 'rgba(0,0,0,0.10)')
  rg.addColorStop(1,    'rgba(0,0,0,0)')
  c.fillStyle = rg
  c.fillRect(0, 0, W, H)

  c.fillStyle = 'rgba(255,255,255,0.88)'
  c.font = 'bold 22px system-ui, Arial'
  c.textAlign = 'left'
  c.fillText('✦WEB,UX/UI', 44, 72)

  c.fillStyle = 'rgba(255,255,255,0.4)'
  c.font = '17px system-ui, Arial'
  c.textAlign = 'right'
  c.fillText('2026', W - 44, 72)

  c.beginPath()
  c.arc(W / 2, 52, 14, 0, Math.PI * 2)
  c.fillStyle = '#000'
  c.fill()
  c.strokeStyle = 'rgba(255,255,255,0.18)'
  c.lineWidth = 2
  c.stroke()

  c.fillStyle = '#ffffff'
  c.font = 'bold 115px system-ui, Arial'
  c.textAlign = 'left'
  c.fillText('Kim', 40, 510)
  c.fillText('Taewan', 40, 635)

  c.fillStyle = 'rgba(255,255,255,0.5)'
  c.font = '600 20px system-ui, Arial'
  c.fillText('WEB,UX/UI Design', 40, 690)

  c.fillStyle = 'rgba(255,255,255,0.22)'
  c.font = '15px system-ui, Arial'
  c.fillText('SBS아카데미 대구지점', 40, 772)

  return new THREE.CanvasTexture(cv)
}

function makeClipTexture(): THREE.CanvasTexture {
  const W = 512, H = 512
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const c = cv.getContext('2d')!

  // Brushed stainless steel — horizontal micro-grain
  for (let y = 0; y < H; y++) {
    const v = 205
      + Math.sin(y * 1.9) * 8
      + Math.sin(y * 11.4) * 3
      + Math.sin(y * 47.2) * 1.5
      + (Math.random() - 0.5) * 7
    const b = Math.round(Math.max(168, Math.min(245, v)))
    c.fillStyle = `rgb(${b},${b},${b})`
    c.fillRect(0, y, W, 1)
  }

  // Vertical specular streak (curved-surface reflection bake)
  const spec = c.createLinearGradient(0, 0, W, 0)
  spec.addColorStop(0,    'rgba(255,255,255,0)')
  spec.addColorStop(0.32, 'rgba(255,255,255,0.04)')
  spec.addColorStop(0.5,  'rgba(255,255,255,0.22)')
  spec.addColorStop(0.68, 'rgba(255,255,255,0.04)')
  spec.addColorStop(1,    'rgba(255,255,255,0)')
  c.fillStyle = spec
  c.fillRect(0, 0, W, H)

  // Edge shadow — 4 sides (baked depth)
  ;[
    c.createLinearGradient(0, 0, W * 0.18, 0),
    c.createLinearGradient(W, 0, W * 0.82, 0),
    c.createLinearGradient(0, 0, 0, H * 0.14),
    c.createLinearGradient(0, H, 0, H * 0.86),
  ].forEach(g => {
    g.addColorStop(0, 'rgba(0,0,0,0.42)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
  })

  // Spring groove — horizontal indent line at 60% height
  const gy = H * 0.6
  const groove = c.createLinearGradient(0, gy - 6, 0, gy + 6)
  groove.addColorStop(0,   'rgba(0,0,0,0)')
  groove.addColorStop(0.4, 'rgba(0,0,0,0.28)')
  groove.addColorStop(0.6, 'rgba(255,255,255,0.18)')
  groove.addColorStop(1,   'rgba(0,0,0,0)')
  c.fillStyle = groove
  c.fillRect(W * 0.08, gy - 6, W * 0.84, 12)

  // Embossed SBS mark
  c.save()
  c.font = '700 54px system-ui, Arial'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = 'rgba(100,100,100,0.45)'
  c.fillText('SBS', W / 2 + 1.5, H * 0.3 + 1.5)
  c.fillStyle = 'rgba(252,252,252,0.45)'
  c.fillText('SBS', W / 2, H * 0.3)
  c.restore()

  return new THREE.CanvasTexture(cv)
}

function LanyardScene() {
  const { viewport, raycaster, pointer, camera } = useThree()

  const isMobile = viewport.width < 9
  const anchorX  = isMobile ? 0 : viewport.width * 0.26 - 2.0
  const anchorY  = (viewport.height / 2) * 0.96
  const totalLen = SEG * REST_LEN

  const pos  = useRef<THREE.Vector3[]>([])
  const prev = useRef<THREE.Vector3[]>([])

  const initialized = useRef(false)
  if (!initialized.current && anchorY !== 0) {
    initialized.current = true
    pos.current = Array.from({ length: SEG + 1 }, (_, i) => {
      const t = i / SEG
      return new THREE.Vector3(anchorX + Math.sin(t * Math.PI) * 0.3, anchorY - i * REST_LEN, 0)
    })
    prev.current = pos.current.map(p => p.clone())
  }

  const cardPos  = useRef(new THREE.Vector3(anchorX + 0.3, anchorY - totalLen - CARD_H / 2, 0))
  const cardPrev = useRef(new THREE.Vector3(anchorX + 0.3, anchorY - totalLen - CARD_H / 2, 0))

  const dragging   = useRef(false)
  const dragPlane  = useRef(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0))
  const dragOffset = useRef(new THREE.Vector3())

  const ribbonRef = useRef<THREE.Mesh>(null)
  const cardRef   = useRef<THREE.Group>(null)

  const cardTexture  = useMemo(() => makeCardTexture(), [])
  const strapTexture = useMemo(() => makeStrapTexture(), [])
  const clipTexture  = useMemo(() => makeClipTexture(), [])

  const initRibbonGeo = useMemo(() => {
    const pts = Array.from({ length: SEG + 1 }, (_, i) =>
      new THREE.Vector3(anchorX, anchorY - i * REST_LEN, 0))
    pts.push(new THREE.Vector3(anchorX, anchorY - totalLen + 0.148, 0))
    return buildRibbonGeo(pts)
  }, [anchorX, anchorY, totalLen])

  useEffect(() => {
    const up = () => { dragging.current = false }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])

  useFrame((_, dt) => {
    const pts = pos.current
    const prv = prev.current
    if (!pts.length) return

    raycaster.setFromCamera(pointer, camera)

    const cPos = cardPos.current
    const cPrv = cardPrev.current

    if (dragging.current) {
      const hit = new THREE.Vector3()
      if (raycaster.ray.intersectPlane(dragPlane.current, hit)) {
        cPrv.copy(cPos)
        cPos.set(hit.x - dragOffset.current.x, hit.y - dragOffset.current.y, 0)
      }
    } else {
      const vx = (cPos.x - cPrv.x) * DAMPING
      const vy = (cPos.y - cPrv.y) * DAMPING
      cPrv.copy(cPos)
      cPos.x += vx
      cPos.y += vy - GRAVITY * dt * dt
      cPos.z = 0
    }

    for (let i = 1; i < pts.length; i++) {
      const vx = (pts[i].x - prv[i].x) * DAMPING
      const vy = (pts[i].y - prv[i].y) * DAMPING
      prv[i].copy(pts[i])
      pts[i].x += vx
      pts[i].y += vy - GRAVITY * dt * dt
      pts[i].z = 0
    }

    for (let iter = 0; iter < 8; iter++) {
      pts[0].set(anchorX, anchorY, 0)

      for (let i = 0; i < SEG; i++) {
        const a = pts[i], b = pts[i + 1]
        const dx = b.x - a.x, dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001
        const diff = (dist - REST_LEN) / dist
        if (i === 0) {
          b.x -= dx * diff
          b.y -= dy * diff
        } else {
          const half = diff * 0.5
          a.x += dx * half; a.y += dy * half
          b.x -= dx * half; b.y -= dy * half
        }
      }

      const last = pts[SEG]
      const topX = cPos.x, topY = cPos.y + CARD_H / 2 + 0.148
      const dx = topX - last.x, dy = topY - last.y
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001
      const diff = (dist - REST_LEN) / dist * 0.5
      last.x += dx * diff; last.y += dy * diff
      cPos.x -= dx * diff; cPos.y -= dy * diff
    }

    if (ribbonRef.current) {
      const curvePts = [...pts.map(p => p.clone()), new THREE.Vector3(cPos.x, cPos.y + CARD_H / 2 + 0.148, 0)]
      const geo = buildRibbonGeo(curvePts)
      ribbonRef.current.geometry.dispose()
      ribbonRef.current.geometry = geo
    }

    if (cardRef.current) {
      cardRef.current.position.copy(cPos)
    }
  })

  const onPointerDown = useCallback((e: any) => {
    e.stopPropagation()
    dragging.current = true
    dragPlane.current.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), e.point)
    dragOffset.current.set(e.point.x - cardPos.current.x, e.point.y - cardPos.current.y, 0)
  }, [])

  return (
    <>
      <Environment preset="city" />
      <ambientLight intensity={0.3} />
      <pointLight position={[4, 4, 7]}  intensity={2.5} color="#5588ff" />
      <pointLight position={[-3, 1, 6]} intensity={1.0} color="#ffffff" />
      <SpotLight position={[2, 6, 8]} angle={0.35} penumbra={0.6} intensity={60} color="#ffffff" castShadow={false} />

      <mesh ref={ribbonRef} geometry={initRibbonGeo}>
        <meshBasicMaterial map={strapTexture} side={THREE.DoubleSide} />
      </mesh>

      <group ref={cardRef} position={[anchorX, anchorY - totalLen - CARD_H / 2, 0]}>
        <RoundedBox args={[CARD_W, CARD_H, CARD_D]} radius={0.12} smoothness={6} onPointerDown={onPointerDown}>
          <meshPhysicalMaterial
            color="#111111"
            roughness={0.05}
            metalness={0.0}
            clearcoat={1.0}
            clearcoatRoughness={0.05}
            reflectivity={0.8}
            envMapIntensity={1.5}
            transparent
            opacity={0.97}
          />
        </RoundedBox>
        <mesh position={[0, 0, CARD_D / 2 + 0.001]}>
          <planeGeometry args={[CARD_W, CARD_H]} />
          <meshBasicMaterial map={cardTexture} transparent />
        </mesh>
        <RoundedBox args={[CARD_W + 0.025, CARD_H + 0.025, CARD_D * 0.5]} radius={0.13} smoothness={6}>
          <meshBasicMaterial color="#ffffff" transparent opacity={0.18} depthWrite={false} />
        </RoundedBox>
        <RoundedBox args={[CARD_W + 0.09, CARD_H + 0.09, CARD_D * 0.2]} radius={0.14} smoothness={6}>
          <meshBasicMaterial color="#ffffff" transparent opacity={0.05} depthWrite={false} />
        </RoundedBox>
        {/* Badge clip — front plate */}
        <RoundedBox args={[STRAP_HW * 2, 0.28, 0.022]} radius={0.007} smoothness={4}
          position={[0, CARD_H / 2 - 0.02, CARD_D / 2 + 0.021]}>
          <meshStandardMaterial color="#cecece" metalness={0.98} roughness={0.04} envMapIntensity={3.2} />
        </RoundedBox>
        {/* Brushed metal texture overlay on front face */}
        <mesh position={[0, CARD_H / 2 - 0.02, CARD_D / 2 + 0.033]}>
          <planeGeometry args={[STRAP_HW * 2 - 0.015, 0.265]} />
          <meshBasicMaterial map={clipTexture} transparent opacity={0.82} />
        </mesh>
        {/* Badge clip — back plate */}
        <RoundedBox args={[STRAP_HW * 2, 0.28, 0.022]} radius={0.007} smoothness={4}
          position={[0, CARD_H / 2 - 0.02, -(CARD_D / 2 + 0.021)]}>
          <meshStandardMaterial color="#c8c8c8" metalness={0.98} roughness={0.04} envMapIntensity={3.2} />
        </RoundedBox>
        {/* Badge clip — rounded top bar */}
        <RoundedBox args={[STRAP_HW * 2, 0.072, CARD_D + 0.086]} radius={0.034} smoothness={8}
          position={[0, CARD_H / 2 + 0.112, 0]}>
          <meshStandardMaterial color="#c0c0c0" metalness={0.98} roughness={0.03} envMapIntensity={3.5} />
        </RoundedBox>
      </group>
    </>
  )
}

export default function LanyardCanvas() {
  return (
    <div className={styles.root}>
      <Canvas camera={{ position: [0, 0, 10], fov: 45 }} dpr={[1, 2]} gl={{ antialias: true, alpha: false }}>
        <color attach="background" args={['#000000']} />
        <LanyardScene />
      </Canvas>

      <div className={styles.overlay}>
        <div className={styles.badge}>
          <span className={styles.badgeLabel}>SBS아카데미 대구지점</span>
        </div>
        <h1>UX.UI & WEB Design</h1>
        <p className={styles.instructorName}>강사 · 김태완</p>
        <p className={styles.desc}>
          UI/UX 디자인 및 웹 퍼블리싱 전문 강사.<br />
          커리큘럼을 통해 학생들을 지도합니다. 포트폴리오 제작부터 취업까지 함께합니다.
        </p>
        <div className={styles.tags}>
          {TAGS.map(tag => (
            <span key={tag} className={styles.tag}>{tag}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
