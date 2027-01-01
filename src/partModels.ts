import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { PartId } from './showcase'

// Every model is in millimetres. Boards lie flat: x runs right, z runs towards the viewer, y is up.
type V3 = [number, number, number]
type Parent = THREE.Object3D

const mat = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra })

function palette() {
  return {
    steel: mat('#cfd4da', 0.28, 0.95),
    dullSteel: mat('#aeb4bb', 0.42, 0.9),
    gold: mat('#e0b04a', 0.3, 0.95),
    black: mat('#17191d', 0.62),
    chip: mat('#22252a', 0.5),
    hole: mat('#050607', 0.95),
    tan: mat('#b8966a', 0.6),
    white: mat('#f3f3ee', 0.55),
    blue: mat('#1d6fd1', 0.45),
  }
}
type Palette = ReturnType<typeof palette>

function add(parent: Parent, geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], at: V3) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
/** A box whose `at` is the centre of its base, so parts sit on a board. */
function box(parent: Parent, material: THREE.Material, [x, y, z]: V3, [w, h, d]: V3, radius = 0) {
  const shape = radius ? new RoundedBoxGeometry(w, h, d, 3, radius) : new THREE.BoxGeometry(w, h, d)
  return add(parent, shape, material, [x, y + h / 2, z])
}
function cylinder(parent: Parent, material: THREE.Material, [x, y, z]: V3, r: number, h: number, top = r) {
  return add(parent, new THREE.CylinderGeometry(top, r, h, 40), material, [x, y + h / 2, z])
}
function repeat(parent: Parent, geometry: THREE.BufferGeometry, material: THREE.Material, spots: V3[]) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length)
  const m = new THREE.Matrix4()
  spots.forEach((at, i) => mesh.setMatrixAt(i, m.makeTranslation(...at)))
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
}
function wire(parent: Parent, color: string, points: V3[], r = 0.65) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
  add(parent, new THREE.TubeGeometry(curve, 40, r, 10), mat(color, 0.5), [0, 0, 0])
}

function canvasMap(w: number, h: number, scale: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.scale(scale, scale)
  paint(ctx)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  return map
}
/** A printed label lying flat, facing up. */
function label(parent: Parent, [x, y, z]: V3, w: number, d: number, paint: (ctx: CanvasRenderingContext2D) => void, scale = 16) {
  const map = canvasMap(w, d, scale, paint)
  const mesh = add(
    parent,
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6 }),
    [x, y + 0.03, z],
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.castShadow = false
  return mesh
}

const thick = 1.6
type Hole = [x: number, z: number, r: number]
type Board = { w: number; d: number; color: string; trace: string; outline?: [number, number][]; holes?: Hole[]; seed: number }

function outlineShape({ w, d, outline, holes = [] }: Board) {
  const shape = new THREE.Shape()
  if (outline) outline.forEach(([x, z], i) => (i ? shape.lineTo(x, d - z) : shape.moveTo(x, d - z)))
  else {
    const r = Math.min(3, d / 8)
    shape.moveTo(r, 0)
    shape.lineTo(w - r, 0)
    shape.absarc(w - r, r, r, -Math.PI / 2, 0, false)
    shape.absarc(w - r, d - r, r, 0, Math.PI / 2, false)
    shape.absarc(r, d - r, r, Math.PI / 2, Math.PI, false)
    shape.absarc(r, r, r, Math.PI, Math.PI * 1.5, false)
  }
  for (const [x, z, r] of holes) {
    const hole = new THREE.Path()
    hole.absarc(x, d - z, r, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }
  return shape
}

/** A circuit board. Children are placed with (0, 0) at its top-left corner, as in a datasheet. */
function board(spec: Board, silk: (ctx: CanvasRenderingContext2D) => void) {
  const { w, d, color, trace, holes = [], seed } = spec
  const root = new THREE.Group()
  const top = new THREE.Group()
  top.position.set(-w / 2, thick, -d / 2)
  root.add(top)
  const shape = outlineShape(spec)
  const slab = add(root, new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 20 }), mat(color, 0.5), [-w / 2, 0, d / 2])
  slab.rotation.x = -Math.PI / 2

  const map = canvasMap(w, d, 20, (ctx) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, w, d)
    let state = seed
    const random = () => (state = (state * 16807) % 2147483647) / 2147483647
    ctx.strokeStyle = trace
    ctx.lineWidth = 0.28
    ctx.lineCap = 'round'
    // Bundles of parallel tracks with 45° bends, each ending in a plated via.
    for (let i = 0; i < (w * d) / 55; i++) {
      const lanes = 1 + Math.floor(random() * 5)
      const x = random() * w
      const z = random() * d
      const run = 4 + random() * 12
      const bend = (2 + random() * 5) * (random() > 0.5 ? 1 : -1)
      const upright = random() > 0.5
      for (let lane = 0; lane < lanes; lane++) {
        const o = lane * 0.62
        const path: [number, number][] = [
          [0, o],
          [run, o],
          [run + Math.abs(bend), o + bend],
          [run * 1.7 + Math.abs(bend), o + bend],
        ]
        ctx.beginPath()
        for (const [a, b] of path) ctx.lineTo(x + (upright ? b : a), z + (upright ? a : b))
        ctx.stroke()
        const [a, b] = path[3]
        ctx.fillStyle = '#c9b070'
        ctx.beginPath()
        ctx.arc(x + (upright ? b : a), z + (upright ? a : b), 0.27, 0, 7)
        ctx.fill()
      }
    }
    ctx.fillStyle = '#d3b566'
    for (const [x, z, r] of holes) {
      ctx.beginPath()
      ctx.arc(x, z, r + 1.3, 0, 7)
      ctx.fill()
    }
    ctx.fillStyle = ctx.strokeStyle = '#f2f5f2'
    ctx.lineWidth = 0.22
    silk(ctx)
  })
  map.repeat.set(1 / w, 1 / d)
  const face = add(root, new THREE.ShapeGeometry(shape, 20), mat('#ffffff', 0.45, 0.05, { map }), [-w / 2, thick + 0.02, d / 2])
  face.rotation.x = -Math.PI / 2
  face.castShadow = false
  return { root, top }
}

function text(ctx: CanvasRenderingContext2D, value: string, x: number, z: number, size: number, align: CanvasTextAlign = 'center', weight = 600) {
  ctx.font = `${weight} ${size}px Arial, sans-serif`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(value, x, z)
}

/** Flat chip with metal legs on two or four sides. */
function chip(parent: Parent, p: Palette, [x, z]: [number, number], [w, d]: [number, number], name: string, sides: 2 | 4 = 4, pitch = 0.8) {
  const h = 1.3
  box(parent, p.chip, [x, 0.15, z], [w, h, d], 0.15)
  const legs: V3[] = []
  const long: V3[] = []
  for (let a = -w / 2 + 0.8; a <= w / 2 - 0.7; a += pitch) legs.push([x + a, 0.25, z - d / 2 - 0.35], [x + a, 0.25, z + d / 2 + 0.35])
  if (sides === 4) for (let a = -d / 2 + 0.8; a <= d / 2 - 0.7; a += pitch) long.push([x - w / 2 - 0.35, 0.25, z + a], [x + w / 2 + 0.35, 0.25, z + a])
  repeat(parent, new THREE.BoxGeometry(pitch * 0.45, 0.3, 1), p.steel, legs)
  if (long.length) repeat(parent, new THREE.BoxGeometry(1, 0.3, pitch * 0.45), p.steel, long)
  label(parent, [x, h + 0.15, z], w, d, (ctx) => {
    ctx.fillStyle = '#a9adb3'
    text(ctx, name, w / 2, d / 2, Math.min(d * 0.28, (w / name.length) * 1.35))
    ctx.beginPath()
    ctx.arc(1, d - 1, 0.35, 0, 7)
    ctx.fill()
  })
}
/** Tiny surface-mount resistors and capacitors. */
function passives(parent: Parent, p: Palette, spots: [number, number][], body = p.tan) {
  repeat(parent, new THREE.BoxGeometry(1.1, 0.7, 0.95), body, spots.map(([x, z]) => [x, 0.35, z]))
  repeat(parent, new THREE.BoxGeometry(1.75, 0.62, 0.9), p.steel, spots.map(([x, z]) => [x, 0.32, z]))
}
function grid(x: number, z: number, cols: number, rows: number, y: number, pitch = 2.54): V3[] {
  return Array.from({ length: cols * rows }, (_, i) => [x + (i % cols) * pitch, y, z + Math.floor(i / cols) * pitch])
}
function maleHeader(parent: Parent, p: Palette, x: number, z: number, cols: number, rows: number) {
  box(parent, p.black, [x + (cols - 1) * 1.27, 0, z + (rows - 1) * 1.27], [cols * 2.54, 2.5, rows * 2.54], 0.2)
  repeat(parent, new THREE.BoxGeometry(0.64, 8.5, 0.64), p.gold, grid(x, z, cols, rows, 4.25))
}
function femaleHeader(parent: Parent, p: Palette, x: number, z: number, cols: number) {
  const w = cols * 2.54
  const mid = x + (cols - 1) * 1.27
  box(parent, p.black, [mid, 0, z], [w, 8.5, 2.5])
  label(parent, [mid, 8.5, z], w, 2.5, (ctx) => {
    ctx.fillStyle = '#25282d'
    ctx.fillRect(0, 0, w, 2.5)
    for (let i = 0; i < cols; i++) {
      ctx.fillStyle = '#8b7640'
      ctx.fillRect(i * 2.54 + 0.65, 0.62, 1.25, 1.25)
      ctx.fillStyle = '#000'
      ctx.fillRect(i * 2.54 + 0.82, 0.79, 0.9, 0.9)
    }
  })
}

function raspberryPi(p: Palette) {
  const { root, top } = board(
    { w: 85, d: 56, color: '#12703f', trace: '#1f8a52', seed: 31, holes: [[3.5, 3.5, 1.35], [61.5, 3.5, 1.35], [3.5, 52.5, 1.35], [61.5, 52.5, 1.35]] },
    (ctx) => {
      text(ctx, 'Raspberry Pi 4 Model B', 30, 43.5, 2.1)
      text(ctx, 'GPIO', 59.5, 8, 1.3)
      text(ctx, 'USB-C 5V 3A', 11.2, 45, 1.2)
      ctx.strokeRect(20.6, 17, 18, 18)
      ctx.strokeRect(6.9, 0.8, 51.6, 5.5)
    },
  )
  maleHeader(top, p, 8.4, 2.23, 20, 2)
  // Processor under its metal lid
  box(top, p.chip, [29.6, 0, 26], [15, 0.9, 15])
  box(top, p.steel, [29.6, 0.9, 26], [13.4, 1.3, 13.4], 0.5)
  label(top, [29.6, 2.2, 26], 13, 13, (ctx) => {
    ctx.fillStyle = '#5b6168'
    text(ctx, 'BROADCOM', 6.5, 5, 1.5)
    text(ctx, 'BCM2711', 6.5, 7.4, 1.5)
  })
  box(top, p.chip, [45, 0, 25.5], [10, 1.1, 14.5], 0.15)
  label(top, [45, 1.1, 25.5], 10, 14.5, (ctx) => {
    ctx.fillStyle = '#9da2a8'
    text(ctx, '4GB', 5, 6, 1.7)
    text(ctx, 'LPDDR4', 5, 8.6, 1.4)
  })
  // Wireless shield, USB controller, Ethernet controller, power chip
  box(top, p.dullSteel, [12.5, 0, 13.5], [12, 1.5, 9.5], 0.3)
  chip(top, p, [57, 40], [7, 7], 'VL805')
  chip(top, p, [56, 17], [6, 6], 'BCM54213', 4, 0.7)
  chip(top, p, [9, 37], [5, 5], 'PMIC', 4, 0.7)
  passives(top, p, [[17, 21], [17, 24], [17, 27], [17, 30], [24, 37], [27, 37], [30, 37], [33, 37], [36, 37], [40, 36], [43, 36], [46, 36], [51, 12], [47, 13], [43, 13], [39, 13], [35, 13], [31, 13], [51, 34], [51, 31], [8, 43], [14, 42], [18, 40]])
  passives(top, p, [[26, 12], [22, 12], [52, 45], [55, 46], [20, 34], [13, 32]], p.chip)
  // Display and camera ribbon sockets
  for (const [x, z, w, d] of [[3.8, 28, 3, 21], [46.5, 44.5, 3, 21]]) {
    box(top, p.white, [x, 0, z], [w, 4.2, d], 0.2)
    box(top, p.black, [x + 1, 4.2, z], [0.9, 1.1, d])
  }
  // Bottom edge: USB-C, two micro-HDMI, audio
  function port(x: number, w: number, h: number, d = 7) {
    const z = 56 - d / 2 + 1.2
    box(top, p.steel, [x, 0, z], [w, h, d], 0.5)
    box(top, p.hole, [x, 0.55, z + d / 2 - 0.4], [w - 1.2, h - 1.1, 0.9])
  }
  port(11.2, 9, 3.3)
  port(26, 7, 3.2)
  port(39.5, 7, 3.2)
  box(top, p.black, [54, 0, 49.5], [7, 6, 12], 0.3)
  const jack = cylinder(top, p.black, [54, 2, 56.2], 3, 2.4)
  jack.position.y = 3
  jack.rotation.x = Math.PI / 2
  const bore = cylinder(top, p.hole, [54, 0, 56.5], 1.75, 2.4)
  bore.position.y = 3
  bore.rotation.x = Math.PI / 2
  // Right edge: Ethernet, USB 3, USB 2
  box(top, p.steel, [77.3, 0, 10.25], [21, 13.5, 16], 0.3)
  box(top, p.hole, [87.6, 2.6, 10.25], [0.6, 8, 12])
  box(top, mat('#3ddc68', 0.4, 0, { emissive: '#1faa45', emissiveIntensity: 0.7 }), [87.7, 11, 5.4], [0.5, 1.4, 2.6])
  box(top, mat('#ffb52e', 0.4, 0, { emissive: '#c97a06', emissiveIntensity: 0.7 }), [87.7, 11, 15.1], [0.5, 1.4, 2.6])
  for (const [z, tongue] of [[29, p.blue], [47, p.black]] as const) {
    box(top, p.steel, [79.2, 0, z], [17.5, 16, 13.3], 0.3)
    for (const y of [1.6, 9]) {
      box(top, p.hole, [87.9, y, z], [0.5, 5.4, 11.8])
      box(top, tongue, [88.05, y + 2.6, z], [0.5, 1.9, 10])
    }
  }
  return root
}

function arduinoUno(p: Palette) {
  const { root, top } = board(
    {
      w: 68.6, d: 53.4, color: '#00757c', trace: '#159aa1', seed: 77,
      outline: [[0, 0], [64.5, 0], [66, 1.5], [66, 12.7], [68.6, 15.3], [68.6, 48], [66, 50.6], [66, 53.4], [0, 53.4]],
      holes: [[14, 50.8, 1.5], [15.3, 2.6, 1.5], [66.1, 17.8, 1.4], [66.1, 45.7, 1.4]],
    },
    (ctx) => {
      text(ctx, 'UNO R3', 47, 22, 4.6, 'center', 800)
      text(ctx, 'DIGITAL (PWM ~)', 43, 8.8, 1.7)
      const digital = ['', '', '13', '12', '~11', '~10', '~9', '8', '7', '~6', '~5', '4', '~3', '2', '1', '0']
      digital.forEach((n, i) => n && text(ctx, n, 18.8 + i * 2.54 + (i > 9 ? 1.5 : 0) + 4, 5.6, 1.2))
      ;['5V', 'GND', 'GND', 'VIN'].forEach((n, i) => text(ctx, n, 37.5 + i * 2.7, 47.9, 1))
      ;['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].forEach((n, i) => text(ctx, n, 50.8 + i * 2.54, 47.9, 1.1))
      text(ctx, 'ON', 61, 15, 1.3)
      text(ctx, 'RESET', 6.5, 8.8, 1.2)
    },
  )
  femaleHeader(top, p, 18.8, 2.5, 10)
  femaleHeader(top, p, 45.7, 2.5, 8)
  femaleHeader(top, p, 27.9, 50.8, 8)
  femaleHeader(top, p, 50.8, 50.8, 6)
  // USB-B and the power jack overhang the left edge
  box(top, p.steel, [1.9, 0, 15.2], [16, 10.8, 12], 0.4)
  box(top, p.hole, [-6, 1.5, 15.2], [0.5, 7.8, 8.6])
  box(top, p.white, [-6.1, 3.7, 15.2], [0.5, 3.4, 5.6])
  box(top, p.black, [5.3, 0, 45], [14, 11, 9], 0.5)
  const ring = cylinder(top, p.hole, [-1.8, 0, 45], 3.3, 0.5)
  ring.position.y = 6.3
  ring.rotation.z = Math.PI / 2
  const pin = cylinder(top, p.steel, [-1.9, 0, 45], 1, 0.9)
  pin.position.y = 6.3
  pin.rotation.z = Math.PI / 2
  // The socketed DIP chip that makes an Uno easy to spot
  box(top, p.black, [46.5, 0, 39.3], [36, 3.6, 8.4])
  box(top, p.chip, [46.5, 3.9, 39.3], [34.8, 3.4, 6.9], 0.25)
  repeat(top, new THREE.BoxGeometry(1.1, 2.4, 0.4), p.steel, [...grid(30, 35.6, 14, 1, 4.8), ...grid(30, 43, 14, 1, 4.8)])
  label(top, [46.5, 7.3, 39.3], 34, 6.6, (ctx) => {
    ctx.fillStyle = '#c0c4c9'
    text(ctx, 'ATMEGA328P-PU', 18, 3.3, 2.5)
    ctx.fillStyle = '#0c0d0f'
    ctx.beginPath()
    ctx.arc(0.3, 3.3, 1.2, 0, 7)
    ctx.fill()
  })
  chip(top, p, [21, 17.5], [5.5, 5.5], '16U2', 4, 0.7)
  box(top, p.steel, [14, 0, 26], [11, 3.4, 4.4], 1.5)
  maleHeader(top, p, 62.6, 26.5, 2, 3)
  maleHeader(top, p, 16, 8, 3, 2)
  for (const x of [15.5, 22.5]) {
    box(top, p.black, [x, 0, 35.5], [6.4, 0.9, 6.4])
    cylinder(top, p.steel, [x, 0.9, 35.5], 3, 5)
  }
  box(top, p.steel, [6.3, 0, 4.6], [6, 2, 6], 0.3)
  cylinder(top, mat('#b3261e', 0.5), [6.3, 2, 4.6], 1.6, 1.3)
  box(top, mat('#5cff7d', 0.4, 0, { emissive: '#25d14f', emissiveIntensity: 1.1 }), [58, 0, 15], [1.6, 0.8, 0.9])
  box(top, mat('#ffb640', 0.4, 0, { emissive: '#d87f05', emissiveIntensity: 0.9 }), [28.5, 0, 12.5], [1.6, 0.8, 0.9])
  passives(top, p, [[28, 17], [28, 20], [28, 23], [31, 28], [34, 28], [37, 28], [24, 25], [27, 30], [56, 31], [52, 31], [21, 45], [24, 45]])
  return root
}

function breadboard(p: Palette) {
  const w = 82
  const d = 54.5
  const h = 8.5
  const root = new THREE.Group()
  const abs = mat('#eeeeea', 0.5)
  for (const side of [-1, 1]) box(root, abs, [0, 0, side * (d / 4 + 0.65)], [w, h, d / 2 - 1.3], 0.5)
  box(root, abs, [0, 0, 0], [w - 1, h - 3, 4])
  const colX = (i: number) => 4.17 + i * 2.54
  // Rows a to j sit either side of the centre gap; two power rails run along each long edge.
  const rows = [14.55, 17.09, 19.63, 22.17, 24.71].flatMap((z) => [z, d - z]).sort((a, b) => a - b)
  const rails = [3.4, 5.94, d - 5.94, d - 3.4]
  const paint = (offset: number) => (ctx: CanvasRenderingContext2D) => {
    ctx.translate(0, -offset)
    ctx.fillStyle = '#eeeeea'
    ctx.fillRect(0, 0, w, d)
    const hole = (x: number, z: number) => {
      ctx.fillStyle = '#c9c9c2'
      ctx.fillRect(x - 0.72, z - 0.72, 1.44, 1.44)
      ctx.fillStyle = '#26282b'
      ctx.fillRect(x - 0.5, z - 0.5, 1, 1)
    }
    for (let i = 0; i < 30; i++) for (const z of rows) hole(colX(i), z)
    for (const z of rails) for (let i = 0; i < 29; i++) if (i % 6 !== 5) hole(colX(i) + 1.27, z)
    for (const [z, color] of [[1.5, '#2563c9'], [7.9, '#d2322d'], [d - 7.9, '#2563c9'], [d - 1.5, '#d2322d']] as const) {
      ctx.fillStyle = color
      ctx.fillRect(4, z - 0.2, w - 8, 0.4)
      text(ctx, color === '#d2322d' ? '+' : '−', 2, z, 2.6, 'center', 800)
    }
    ctx.fillStyle = '#6c6f72'
    for (let i = 0; i < 30; i++) if (i === 0 || i % 5 === 4) for (const z of [12, d - 12]) text(ctx, String(i + 1), colX(i), z, 1.5)
    rows.forEach((z, i) => text(ctx, 'jihgfedcba'[i], 1.7, z, 1.6))
  }
  const half = d / 2 - 1.3
  label(root, [0, h, -(d / 4 + 0.65)], w - 0.8, half - 0.5, paint(0.25), 20)
  label(root, [0, h, d / 4 + 0.65], w - 0.8, half - 0.5, paint(d / 2 + 1.55), 20)

  const at = (col: number, z: number): [number, number] => [colX(col) - w / 2, z - d / 2]
  const jump = (color: string, a: [number, number], b: [number, number], rise: number) => {
    const [ax, az] = a
    const [bx, bz] = b
    wire(root, color, [[ax, h - 1, az], [ax, h + rise * 0.6, az], [(ax + bx) / 2, h + rise, (az + bz) / 2], [bx, h + rise * 0.6, bz], [bx, h - 1, bz]])
    for (const [x, z] of [a, b]) box(root, mat(color, 0.55), [x, h, z], [1.9, 5, 1.9], 0.3)
  }
  jump('#d9322b', at(2, 5.94), at(2, 14.55), 9)
  jump('#22262b', at(19, d - 5.94), at(19, d - 14.55), 9)
  jump('#f2b51d', at(10, 17.09), at(25, 17.09), 15)
  jump('#2a7de1', at(8, d - 19.63), at(23, d - 22.17), 13)
  // A chip straddling the gap, the reason the gap exists
  const [cx] = at(14, 0)
  box(root, p.chip, [cx + 1.27, h + 0.7, 0], [20, 3.3, 6.4], 0.25)
  repeat(root, new THREE.BoxGeometry(0.9, 3.4, 0.4), p.steel, [...grid(cx + 1.27 - 8.89, -3.6, 8, 1, h + 1), ...grid(cx + 1.27 - 8.89, 3.6, 8, 1, h + 1)])
  label(root, [cx + 1.27, h + 4, 0], 19, 6, (ctx) => {
    ctx.fillStyle = '#b6babf'
    text(ctx, 'SN74HC595N', 9.5, 3, 2)
  })
  // LED
  const [lx, lz] = at(4, d - 17.09)
  const led = mat('#ff3b30', 0.15, 0, { emissive: '#d3140a', emissiveIntensity: 0.55, transparent: true, opacity: 0.9 })
  repeat(root, new THREE.CylinderGeometry(0.25, 0.25, 7, 8), p.steel, [[lx, h + 2.5, lz], [lx + 2.54, h + 2.5, lz]])
  cylinder(root, led, [lx + 1.27, h + 5.5, lz], 2.9, 1)
  cylinder(root, led, [lx + 1.27, h + 6.5, lz], 2.5, 4.6)
  add(root, new THREE.SphereGeometry(2.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), led, [lx + 1.27, h + 11.1, lz])
  // Resistor with colour bands
  const [rx, rz] = at(27, d - 19.63)
  const resistor = new THREE.Group()
  resistor.position.set(rx, h + 3, rz + 1)
  resistor.rotation.x = Math.PI / 2
  root.add(resistor)
  add(resistor, new THREE.CapsuleGeometry(1.15, 4.2, 8, 20), mat('#d9b98a', 0.6), [0, 0, 0])
  ;['#c0392b', '#c0392b', '#6b3e1d', '#c9a227'].forEach((c, i) => add(resistor, new THREE.CylinderGeometry(1.2, 1.2, 0.55, 20), mat(c, 0.5), [0, -1.8 + i * 1.15, 0]))
  wire(root, '#b9bec4', [[rx, h - 1, rz - 4], [rx, h + 2.6, rz - 3.8], [rx, h + 3, rz - 2]], 0.28)
  wire(root, '#b9bec4', [[rx, h + 3, rz + 4], [rx, h + 2.6, rz + 5.8], [rx, h - 1, rz + 6]], 0.28)
  return root
}

function esp32(p: Palette) {
  const names = ['3V3', 'EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', '13', 'GND']
  const { root, top } = board(
    { w: 54, d: 28, color: '#1b1d21', trace: '#2b2f35', seed: 9, holes: [[2.6, 2.6, 1.2], [51.4, 2.6, 1.2], [2.6, 25.4, 1.2], [51.4, 25.4, 1.2]] },
    (ctx) => {
      names.forEach((n, i) => {
        text(ctx, n, 9.2 + i * 2.54, 4, 0.95)
        text(ctx, String(i + 1), 9.2 + i * 2.54, 24, 0.95)
        for (const z of [1.7, 26.3]) {
          ctx.save()
          ctx.fillStyle = '#d6b45f'
          ctx.beginPath()
          ctx.arc(9.2 + i * 2.54, z, 0.95, 0, 7)
          ctx.fill()
          ctx.restore()
        }
      })
      text(ctx, 'EN', 46.5, 10.2, 1.2)
      text(ctx, 'BOOT', 46.5, 18, 1.2)
    },
  )
  // Radio module: shield can plus the printed antenna
  box(top, mat('#101216', 0.5), [12.5, 0, 14], [25.5, 0.9, 18])
  label(top, [3.2, 0.9, 14], 6.6, 17.6, (ctx) => {
    ctx.strokeStyle = '#d9ae4e'
    ctx.lineWidth = 0.75
    ctx.beginPath()
    ctx.moveTo(6.4, 1.6)
    for (let i = 0; i < 6; i++) {
      const z = 1.6 + i * 2.5
      ctx.lineTo(1.2, z)
      ctx.lineTo(1.2, z + 1.25)
      ctx.lineTo(4.8, z + 1.25)
      ctx.lineTo(4.8, z + 2.5)
    }
    ctx.stroke()
  })
  box(top, p.steel, [15.8, 0.9, 14], [17.6, 2.3, 15.8], 0.45)
  label(top, [15.8, 3.2, 14], 17, 15, (ctx) => {
    ctx.fillStyle = '#4d535a'
    text(ctx, 'ESP32', 8.5, 5.4, 3.1, 'center', 800)
    text(ctx, 'Wi-Fi + Bluetooth', 8.5, 9, 1.5)
  })
  chip(top, p, [34, 14], [5, 5], 'USB', 4, 0.7)
  box(top, p.chip, [34, 0, 20.5], [6.3, 1.6, 3.4], 0.2)
  box(top, p.steel, [52, 0, 14], [6, 2.7, 7.6], 0.6)
  box(top, p.hole, [54.9, 0.6, 14], [0.5, 1.5, 6])
  for (const z of [7.2, 20.8]) {
    box(top, p.dullSteel, [46.5, 0, z], [4.2, 1.7, 3.4], 0.2)
    cylinder(top, p.black, [46.5, 1.7, z], 0.9, 0.7)
  }
  box(top, mat('#ff5147', 0.4, 0, { emissive: '#e02015', emissiveIntensity: 1.1 }), [41, 0, 8], [1.6, 0.8, 0.9])
  passives(top, p, [[28.5, 8], [28.5, 10.5], [28.5, 17.5], [28.5, 20], [39.5, 12], [39.5, 14.5], [39.5, 17], [37, 8]])
  // Header pins point down, ready for a breadboard
  for (const z of [1.7, 26.3]) {
    box(top, p.black, [9.2 + 14 * 1.27, -thick - 2.5, z], [15 * 2.54, 2.5, 2.5], 0.2)
    repeat(top, new THREE.BoxGeometry(0.64, 11.5, 0.64), p.gold, grid(9.2, z, 15, 1, -4.6))
  }
  return root
}

function sonar(p: Palette) {
  const { root, top } = board(
    { w: 45, d: 20, color: '#14539c', trace: '#2a6fc0', seed: 53, holes: [[2, 2, 0.9], [43, 2, 0.9], [2, 18, 0.9], [43, 18, 0.9]] },
    (ctx) => {
      text(ctx, 'HC-SR04', 22.5, 10.6, 1.7, 'center', 800)
      ;['Vcc', 'Trig', 'Echo', 'Gnd'].forEach((n, i) => text(ctx, n, 18.7 + i * 2.54, 15.6, 0.95))
      text(ctx, 'T', 2.6, 6, 2)
      text(ctx, 'R', 42.4, 6, 2)
    },
  )
  const mesh = canvasMap(16, 16, 16, (ctx) => {
    ctx.fillStyle = '#4b5057'
    ctx.fillRect(0, 0, 16, 16)
    ctx.strokeStyle = '#a7adb4'
    ctx.lineWidth = 0.22
    for (let i = 0; i <= 16; i += 0.8) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, 16)
      ctx.moveTo(0, i)
      ctx.lineTo(16, i)
      ctx.stroke()
    }
  })
  for (const x of [9.5, 35.5]) {
    cylinder(top, p.steel, [x, 0, 10], 8, 12)
    const rim = add(top, new THREE.TorusGeometry(7.3, 0.7, 12, 48), p.steel, [x, 12, 10])
    rim.rotation.x = Math.PI / 2
    const face = add(top, new THREE.CircleGeometry(6.7, 40), mat('#ffffff', 0.5, 0.4, { map: mesh }), [x, 12.1, 10])
    face.rotation.x = -Math.PI / 2
  }
  box(top, p.steel, [22.5, 0, 4.4], [9.5, 3.4, 4], 1.4)
  // Chips live on the back
  for (const [x, z] of [[11, 10], [24, 10], [35, 10]]) {
    box(top, p.chip, [x, -thick - 1.5, z], [8.6, 1.5, 3.9], 0.2)
    repeat(top, new THREE.BoxGeometry(0.45, 0.3, 1), p.steel, [...grid(x - 3.8, z - 2.3, 7, 1, -thick - 0.2, 1.27), ...grid(x - 3.8, z + 2.3, 7, 1, -thick - 0.2, 1.27)])
  }
  box(top, p.black, [22.5, 0, 18.2], [10.2, 2.5, 2.5], 0.2)
  repeat(top, new THREE.BoxGeometry(0.64, 0.64, 9), p.gold, grid(18.7, 23, 4, 1, 1.25))
  // Stand it up so the two "eyes" face the viewer
  root.rotation.x = Math.PI / 2
  const stand = new THREE.Group()
  stand.add(root)
  return stand
}

function servo(p: Palette) {
  const root = new THREE.Group()
  const shell = mat('#1f6fe0', 0.25, 0, { transparent: true, opacity: 0.93 })
  box(root, shell, [0, 0, 0], [22.8, 22.5, 12.2], 0.7)
  // Mounting ears with screw slots
  const ears = new THREE.Shape()
  ears.moveTo(-16.1, -6.1)
  for (const [x, y] of [[16.1, -6.1], [16.1, 6.1], [-16.1, 6.1]]) ears.lineTo(x, y)
  for (const x of [-13.9, 13.9]) {
    const slot = new THREE.Path()
    slot.absarc(x, 0, 1.05, 0, Math.PI * 2, true)
    ears.holes.push(slot)
  }
  const tabs = add(root, new THREE.ExtrudeGeometry(ears, { depth: 2.4, bevelEnabled: false, curveSegments: 20 }), shell, [0, 15.8, 0])
  tabs.rotation.x = -Math.PI / 2
  cylinder(root, shell, [5.3, 22.5, 0], 5.9, 4)
  cylinder(root, shell, [-1.2, 22.5, 0], 2.7, 4)
  cylinder(root, mat('#e9e6da', 0.5), [5.3, 26.5, 0], 2.3, 2.6)
  // Horn
  const horn = new THREE.Group()
  horn.position.set(5.3, 28.2, 0)
  horn.rotation.y = 0.55
  root.add(horn)
  cylinder(horn, p.white, [0, 0, 0], 3.5, 3)
  const arm = new THREE.Shape()
  arm.absarc(0, 0, 2.9, Math.PI / 2, Math.PI * 1.5, false)
  arm.lineTo(16, -1.9)
  arm.absarc(16, 0, 1.9, -Math.PI / 2, Math.PI / 2, false)
  for (const x of [7, 9.6, 12.2, 14.8]) {
    const dot = new THREE.Path()
    dot.absarc(x, 0, 0.55, 0, Math.PI * 2, true)
    arm.holes.push(dot)
  }
  const blade = add(horn, new THREE.ExtrudeGeometry(arm, { depth: 1.4, bevelEnabled: false, curveSegments: 16 }), p.white, [0, 1.3, 0])
  blade.rotation.x = -Math.PI / 2
  cylinder(horn, p.steel, [0, 3, 0], 1.5, 0.7)
  // Sticker on both long sides
  for (const side of [1, -1]) {
    const sticker = label(root, [0, 8, side * 6.14], 19, 11, (ctx) => {
      ctx.fillStyle = '#101c33'
      ctx.fillRect(0, 0, 19, 11)
      ctx.fillStyle = '#ffffff'
      text(ctx, 'SG90', 9.5, 4.4, 4.4, 'center', 800)
      text(ctx, 'MICRO SERVO 9g', 9.5, 8.4, 1.6)
    })
    sticker.rotation.set(0, side > 0 ? 0 : Math.PI, 0)
  }
  // Ribbon lead: ground, power, signal
  ;['#6b3a1e', '#d2322d', '#f08a1c'].forEach((color, i) => {
    const z = (i - 1) * 1.35
    wire(root, color, [[-11, 4, z], [-15, 3.6, z], [-20, 1.2, z + 1], [-23, 0.8, z + 6], [-20, 0.8, z + 12]], 0.66)
  })
  const plug = box(root, p.black, [-18.6, 0, 13.4], [5, 2.6, 7.6], 0.3)
  plug.rotation.y = -0.9
  return root
}

function stepper(p: Palette) {
  const size = 42.3
  const profile = (half: number, cut: number, holes = false) => {
    const s = new THREE.Shape()
    const pts = [[half - cut, -half], [half, -half + cut], [half, half - cut], [half - cut, half], [-half + cut, half], [-half, half - cut], [-half, -half + cut], [-half + cut, -half]]
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
    s.closePath()
    if (holes)
      for (const x of [-15.5, 15.5])
        for (const y of [-15.5, 15.5]) {
          const hole = new THREE.Path()
          hole.absarc(x, y, 1.6, 0, Math.PI * 2, true)
          s.holes.push(hole)
        }
    return s
  }
  const root = new THREE.Group()
  function slab(material: THREE.Material, y: number, h: number, half: number, cut: number, holes = false) {
    const m = add(root, new THREE.ExtrudeGeometry(profile(half, cut, holes), { depth: h, bevelEnabled: false, curveSegments: 18 }), material, [0, y, 0])
    m.rotation.x = -Math.PI / 2
  }
  const aluminium = mat('#c3c8ce', 0.36, 0.85)
  const core = mat('#202327', 0.5, 0.35)
  const seam = mat('#3a3f45', 0.45, 0.5)
  slab(aluminium, 0, 9, size / 2, 4.5)
  slab(core, 9, 21, size / 2 - 0.5, 5.5)
  // Steel laminations show as fine lines around the black core
  for (let y = 10.2; y < 29.5; y += 1.6) slab(seam, y, 0.35, size / 2 - 0.42, 5.5)
  slab(aluminium, 30, 9, size / 2, 4.5, true)
  cylinder(root, aluminium, [0, 39, 0], 11, 2)
  cylinder(root, p.dullSteel, [0, 41, 0], 5, 0.25)
  const shaft = new THREE.Shape()
  shaft.absarc(0, 0, 2.5, -Math.PI / 2 + 0.65, Math.PI * 1.5 - 0.65, false)
  const rod = add(root, new THREE.ExtrudeGeometry(shaft, { depth: 21, bevelEnabled: false, curveSegments: 30 }), p.steel, [0, 41, 0])
  rod.rotation.x = -Math.PI / 2
  // A toothed pulley, as found on printers
  cylinder(root, aluminium, [0, 46, 0], 7, 1.2)
  cylinder(root, aluminium, [0, 47.2, 0], 5, 7)
  repeat(root, new THREE.BoxGeometry(0.8, 7, 0.8), p.dullSteel, Array.from({ length: 20 }, (_, i) => [Math.cos((i * Math.PI) / 10) * 5.1, 50.7, Math.sin((i * Math.PI) / 10) * 5.1]))
  cylinder(root, aluminium, [0, 54.2, 0], 7, 1.2)
  const sticker = label(root, [0, 19.5, size / 2 - 0.02], 27, 15, (ctx) => {
    ctx.fillStyle = '#f4f4f1'
    ctx.fillRect(0, 0, 27, 15)
    ctx.fillStyle = '#1b2026'
    text(ctx, 'NEMA 17', 13.5, 5, 4.2, 'center', 800)
    text(ctx, '1.8° / STEP', 13.5, 10.6, 2.5)
  })
  sticker.rotation.set(0, 0, 0)
  sticker.position.y = 19.5
  box(root, p.white, [0, 1.5, -size / 2 - 2], [16, 6.5, 5], 0.4)
  ;['#22262b', '#1f9d55', '#d2322d', '#2a7de1'].forEach((color, i) => {
    const x = (i - 1.5) * 2.5
    wire(root, color, [[x, 5, -size / 2 - 4], [x, 4, -size / 2 - 9], [x + 6, 1, -size / 2 - 13], [x + 17, 0.9, -size / 2 - 11 + i * 1.5]], 0.75)
  })
  return root
}

const builders: Record<PartId, (p: Palette) => THREE.Group> = { pi: raspberryPi, uno: arduinoUno, breadboard, esp32, sonar, servo, stepper }

/** Builds a part centred on the origin and scaled so its full turn fits a unit-radius stage. */
export function buildPart(id: PartId) {
  const part = builders[id](palette())
  const bounds = new THREE.Box3().setFromObject(part)
  const size = bounds.getSize(new THREE.Vector3())
  const centre = bounds.getCenter(new THREE.Vector3())
  part.position.sub(centre)
  const holder = new THREE.Group()
  holder.add(part)
  const reach = Math.hypot(size.x, size.z) / 2
  // Seen from above, height on screen mixes the part's height with its depth.
  const scale = 1 / Math.max(reach, (size.y * 0.43 + reach * 0.5) / 0.79)
  holder.scale.setScalar(scale)
  return { holder, floor: (-size.y / 2) * scale }
}
