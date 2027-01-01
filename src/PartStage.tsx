import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildPart } from './partModels'
import type { PartId } from './showcase'

type Stage = { show(id: PartId): void; spin(on: boolean): void; dispose(): void }
const swapMs = 420

function release(root: THREE.Object3D) {
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return
    if (node instanceof THREE.InstancedMesh) node.dispose()
    node.geometry.dispose()
    for (const m of [node.material].flat() as THREE.MeshStandardMaterial[]) {
      m.map?.dispose()
      m.dispose()
    }
  })
}

function mount(host: HTMLElement, fail: () => void): Stage {
  const listeners = new AbortController()
  const on = { signal: listeners.signal }
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) throw new Error('WebGL unavailable')
  const view = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  view.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  view.toneMapping = THREE.ACESFilmicToneMapping
  view.toneMappingExposure = 1.05
  view.shadowMap.enabled = true
  host.appendChild(canvas)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(view)
  const room = new RoomEnvironment()
  const environment = pmrem.fromScene(room, 0.04)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.75
  room.dispose()
  pmrem.dispose()
  const key = new THREE.DirectionalLight('#fff6ea', 2.3)
  key.position.set(-2.2, 4, 2.6)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 5
  key.shadow.normalBias = 0.012
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 1, far: 9 })
  scene.add(key)

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20)
  const tilt = new THREE.Group()
  const turn = new THREE.Group()
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.2 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  tilt.add(turn, ground)
  scene.add(tilt)

  const built = new Map<PartId, ReturnType<typeof buildPart>>()
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const clamp = THREE.MathUtils.clamp
  const rest = 0.52
  let current: PartId | null = null
  let next: PartId | null = null
  let swapAt = 0
  let yaw = -0.6
  let pitch = rest
  let spinning = true
  let seen = true
  let drag: { id: number; x: number; y: number } | null = null
  let last = performance.now()
  let frame = 0

  function requestDraw() {
    if (!frame && seen && !listeners.signal.aborted) frame = requestAnimationFrame(draw)
  }
  function place(id: PartId) {
    if (!built.has(id)) built.set(id, buildPart(id))
    const part = built.get(id)!
    turn.clear()
    turn.add(part.holder)
    ground.position.y = part.floor - 0.01
    current = id
    yaw = -0.6
  }
  function draw(now: number) {
    frame = 0
    const dt = clamp((now - last) / 1000, 0, 0.05)
    last = now
    const still = motion.matches
    // Shrink the old part away, then grow the new one in.
    let size = 1
    if (swapAt) {
      const t = (now - swapAt) / swapMs
      if (t >= 0.5 && next) {
        place(next)
        next = null
      }
      size = t >= 1 ? 1 : Math.sin(Math.abs(t - 0.5) * Math.PI)
      if (t >= 1) swapAt = 0
    }
    turn.scale.setScalar(Math.max(size, 0.001))
    if (!drag && !still) {
      if (spinning) yaw += dt * 0.55
      pitch += (rest - pitch) * (1 - Math.exp(-dt * 3))
    }
    turn.rotation.y = yaw
    tilt.rotation.x = pitch
    view.render(scene, camera)
    if (swapAt || drag || (!still && (spinning || Math.abs(pitch - rest) > 0.002))) requestDraw()
  }

  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    view.setSize(w, h, false)
    camera.aspect = w / h
    // Keep a unit-radius part inside the narrower side.
    camera.position.z = 3.85 * Math.max(1, 1.18 / camera.aspect)
    camera.updateProjectionMatrix()
    requestDraw()
  })
  resize.observe(host)
  // No drawing while scrolled out of view.
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting
    last = performance.now()
    requestDraw()
  })
  sight.observe(host)
  motion.addEventListener('change', requestDraw, on)
  canvas.addEventListener('webglcontextlost', fail, on)
  host.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return
      host.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
      requestDraw()
    },
    on,
  )
  host.addEventListener(
    'pointermove',
    (e) => {
      if (drag?.id !== e.pointerId) return
      yaw += ((e.clientX - drag.x) / host.clientWidth) * Math.PI * 1.5
      pitch = clamp(pitch + ((e.clientY - drag.y) / host.clientHeight) * 2, 0.08, 1.35)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
      requestDraw()
    },
    on,
  )
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    host.addEventListener(type, () => (drag = null), on)

  return {
    show(id) {
      if (id === (next ?? current)) return
      if (!current || motion.matches) {
        next = null
        swapAt = 0
        place(id)
      } else {
        next = id
        swapAt = performance.now()
      }
      requestDraw()
    },
    spin(value) {
      spinning = value
      last = performance.now()
      requestDraw()
    },
    dispose() {
      listeners.abort()
      cancelAnimationFrame(frame)
      resize.disconnect()
      sight.disconnect()
      built.forEach((part) => release(part.holder))
      ground.geometry.dispose()
      ground.material.dispose()
      environment.dispose()
      key.dispose()
      view.dispose()
      if (!context.isContextLost()) view.forceContextLoss()
      canvas.remove()
    },
  }
}

export default function PartStage({ part, name, spin, onFail }: { part: PartId; name: string; spin: boolean; onFail: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage | null>(null)
  useEffect(() => {
    try {
      stage.current = mount(host.current!, onFail)
    } catch {
      onFail()
    }
    return () => {
      stage.current?.dispose()
      stage.current = null
    }
  }, [onFail])
  useEffect(() => stage.current?.show(part), [part, onFail])
  useEffect(() => stage.current?.spin(spin), [spin, onFail])
  return <div ref={host} className="showcase-canvas" role="img" aria-label={`3D model of a ${name}`} />
}
