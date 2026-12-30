import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Mascot } from './Mascot'
import './mascot3d.css'

export type MascotMood = 'idle' | 'welcome' | 'build' | 'give' | 'salvage'
export type Mascot3DProps = {
  size?: number
  mood?: MascotMood
  interactive?: boolean
  hint?: string
  speech?: string
  className?: string
}

type Point = [number, number, number]
type Resources = Set<{ dispose(): void }>
type Face = 'smile' | 'sparkle' | 'wink' | 'happy' | 'curious' | 'blink'
const expressions: Record<MascotMood, Face> = {
  idle: 'smile',
  welcome: 'smile',
  build: 'sparkle',
  give: 'happy',
  salvage: 'curious',
}
const reactions = [
  { face: 'wink', line: 'I’ve got a spare hand!' },
  { face: 'sparkle', line: 'You light up my LEDs!' },
  { face: 'happy', line: 'My servo says hi!' },
] as const

function surface(resources: Resources, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  const map = new THREE.CanvasTexture(canvas)
  resources.add(map)
  map.colorSpace = THREE.SRGBColorSpace
  return { ctx, map }
}

// Each character addresses one LED. The mouth keeps the stepped smile from the icon.
const eyes: Record<Face, string[]> = {
  smile: ['..........', '.##....##.', '.##....##.'],
  wink: ['..........', '.##.......', '.##....###'],
  happy: ['..........', '..#....#..', '.#.#..#.#.'],
  sparkle: ['..#....#..', '.###..###.', '..#....#..'],
  curious: ['.......##.', '.##....##.', '.##....##.'],
  blink: ['..........', '..........', '.##....##.'],
}

function matrix(resources: Resources) {
  const { ctx, map } = surface(resources, 320, 192)
  let previous: Face | undefined
  function show(face: Face) {
    if (face === previous) return
    previous = face
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, 320, 192)
    const rows = [...eyes[face], '..........', '..#....#..', '...####...']
    rows.forEach((row, y) => {
      for (let x = 0; x < 10; x++) {
        ctx.fillStyle = row[x] === '#' ? '#ffffff' : '#263245'
        ctx.fillRect(x * 32 + 4, y * 32 + 4, 24, 24)
      }
    })
    map.needsUpdate = true
  }
  show('smile')
  return { map, show }
}

function circuit(resources: Resources, color: string, label: string) {
  const { ctx, map } = surface(resources, 640, 448)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 640, 448)
  ctx.lineWidth = 3
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 5; col++) {
      const x = 8 + col * 126
      const y = 18 + row * 46
      const offset = (row * 19 + col * 31) % 58
      ctx.strokeStyle = row % 3 ? '#92eea84d' : '#06281860'
      for (let lane = 0; lane < 3; lane++) {
        const start = y + 7 * lane
        ctx.beginPath()
        ctx.moveTo(x, start)
        ctx.lineTo(x + 15 + offset, start)
        ctx.lineTo(x + 32 + offset, start + 17)
        ctx.lineTo(x + 117, start + 17)
        ctx.stroke()
      }
      ctx.fillStyle = '#c9dfae'
      ctx.fillRect(x + 114, y + 14, 6, 6)
    }
  }
  ctx.fillStyle = '#e0f2df'
  ctx.font = 'bold 21px monospace'
  ctx.fillText(label, 157, 87)
  ctx.strokeStyle = '#ffffff88'
  ctx.strokeRect(15, 15, 610, 418)
  return map
}

function buildRobot(scene: THREE.Scene, resources: Resources) {
  function material(color: string, metalness = 0.04, roughness = 0.55, map?: THREE.Texture) {
    const mat = new THREE.MeshStandardMaterial({ color, metalness, roughness, map: map ?? null })
    resources.add(mat)
    return mat
  }
  function group(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
    const part = new THREE.Group()
    part.position.set(x, y, z)
    parent.add(part)
    return part
  }
  function mesh(parent: THREE.Object3D, shape: THREE.BufferGeometry, mat: THREE.Material, at: Point) {
    resources.add(shape)
    resources.add(mat)
    const part = new THREE.Mesh(shape, mat)
    part.position.set(...at)
    parent.add(part)
    return part
  }
  function box(parent: THREE.Object3D, mat: THREE.Material, at: Point, dims: Point, radius = 0) {
    const shape = radius ? new RoundedBoxGeometry(...dims, 1, radius) : new THREE.BoxGeometry(...dims)
    return mesh(parent, shape, mat, at)
  }
  function disc(
    parent: THREE.Object3D,
    mat: THREE.Material,
    at: Point,
    r: number,
    depth: number,
    sides = 24,
  ) {
    const part = mesh(parent, new THREE.CylinderGeometry(r, r, depth, sides), mat, at)
    part.rotation.x = Math.PI / 2
    return part
  }
  function wire(parent: THREE.Object3D, mat: THREE.Material, r: number, points: Point[]) {
    const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
    return mesh(parent, new THREE.TubeGeometry(path, Math.max(16, points.length * 2), r, 8), mat, [0, 0, 0])
  }
  function repeat(
    parent: THREE.Object3D,
    mat: THREE.Material,
    dims: Point,
    count: number,
    position: (part: THREE.Object3D, i: number) => void,
  ) {
    const geometry = new THREE.BoxGeometry(...dims)
    const copies = new THREE.InstancedMesh(geometry, mat, count)
    resources.add(copies)
    resources.add(geometry)
    const part = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      position(part, i)
      part.updateMatrix()
      copies.setMatrixAt(i, part.matrix)
    }
    parent.add(copies)
  }

  const black = material('#101829')
  const slate = material('#334155', 0.28)
  const brushed = surface(resources, 128, 128)
  for (let y = 0; y < 128; y++) {
    const shade = 232 + Math.round(10 * Math.sin(y * 13) + 12 * Math.sin(y * 0.12))
    brushed.ctx.fillStyle = `rgb(${shade},${shade},${shade})`
    brushed.ctx.fillRect(0, y, 128, 1)
  }
  const silver = material('#d8e3ed', 0.49, 0.29, brushed.map)
  const steel = material('#92a6bd', 0.53, 0.36, brushed.map)
  const brass = material('#ffbb36', 0.51, 0.29)
  const gold = material('#ffda54', 0.36, 0.36)
  const white = material('#f8fafc')
  const yellow = material('#eab308')
  const blue = material('#2563eb')
  const servo = material('#2563eb', 0.04, 0.27)
  servo.transparent = true
  servo.opacity = 0.84
  const red = material('#ef3038')
  const orange = material('#f97316')
  const green = material('#22c55e')
  const glow = surface(resources, 128, 128)
  const fade = glow.ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0, '#fff')
  fade.addColorStop(0.45, '#ffffff77')
  fade.addColorStop(1, '#ffffff00')
  glow.ctx.fillStyle = fade
  glow.ctx.fillRect(0, 0, 128, 128)
  function halo(parent: THREE.Object3D, color: string, at: Point, size: number) {
    const mat = new THREE.SpriteMaterial({
      color,
      map: glow.map,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    })
    resources.add(mat)
    const light = new THREE.Sprite(mat)
    light.position.set(...at)
    light.scale.setScalar(size)
    parent.add(light)
    return light
  }
  function lit(color: string) {
    const mat = material(color, 0.12, 0.18)
    mat.emissive.set(color)
    mat.emissiveIntensity = 0.85
    return mat
  }
  function board(parent: THREE.Group, w: number, h: number, tint: string, label: string, pad: number) {
    const finish = material('#fff', 0.1, 0.52, circuit(resources, tint, label))
    box(parent, finish, [0, 0, 0], [w, h, 4], 2)
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const mount = group(parent, x * (w / 2 - pad), y * (h / 2 - pad))
        disc(mount, gold, [0, 0, 0], 3.9, 4.7)
        disc(mount, black, [0, 0, 0], 2.1, 4.9)
      }
  }

  // Y points up. Keep the head pivot inside the socket so the wires stay seated during a tilt.
  const orbit = group(scene)
  const robot = group(orbit)
  const neck = group(robot, 0, 34, 0)
  const head = group(neck, 0, 31, 0)
  board(head, 104, 64, '#155e34', 'MAX7219   VCC GND DIN CS CLK', 6)
  box(head, slate, [0, 0, 7], [84, 57, 12], 3)
  box(head, black, [0, 0, 12], [81, 54, 6], 2.4)
  const face = matrix(resources)
  mesh(head, new THREE.PlaneGeometry(77, 46.2), new THREE.MeshBasicMaterial({ map: face.map }), [0, 0, 15.1])
  // Driver and solder pads are also visible from the back when spun.
  box(head, black, [0, -3, -4], [43, 14, 5], 1)
  repeat(head, silver, [1.8, 5, 1.5], 24, (part, i) =>
    part.position.set(((i % 12) - 5.5) * 3.5, i < 12 ? 5 : -11, -3),
  )
  box(head, black, [0, 32, 0], [40, 5, 7], 1)
  for (let i = -2; i <= 2; i++) {
    box(head, silver, [8 * i, 37, 0], [3, 12 - Math.abs(i), 3], 0.6)
  }
  wire(head, orange, 1.65, [
    [16, 40, 0],
    [20, 46, 0],
    [29, 49, 0],
    [37, 47, 0],
  ])
  mesh(head, new THREE.SphereGeometry(4.3, 18, 12), lit('#38bdf8'), [37, 47, 0])
  halo(head, '#38bdf8', [37, 47, 3], 19)
  for (const sign of [-1, 1]) {
    const bolt = group(head, sign * 52, 0, 0)
    bolt.rotation.y = (sign * Math.PI) / 2
    disc(bolt, steel, [0, 0, 1], 5, 9)
    disc(bolt, silver, [0, 0, 7], 8.1, 7, 6)
    disc(bolt, slate, [0, 0, 10.6], 3.9, 0.4, 6)
  }
  const body = group(robot, 0, -13, 0)
  board(body, 106, 78, '#1b7a3d', 'Raspberry Pi 4 Model B', 7)
  box(body, black, [0, 31, 4], [72, 9, 5], 1)
  repeat(body, gold, [1.65, 1.65, 10], 40, (part, i) =>
    part.position.set(((i % 20) - 9.5) * 3.5, i < 20 ? 29 : 33, 7),
  )
  box(body, black, [0, 33, 11], [15, 5, 11], 0.7)
  box(neck, black, [0, 1, 2], [32, 5, 8], 1)
  ;[red, yellow, green, blue].forEach((mat, i) => {
    const x = (i - 1.5) * 3.5
    wire(robot, mat, 1.56, [
      [x, 20, 15],
      [x, 23, 17],
      [x * 1.7, 29, 12],
      [x * 2.1, 35, 2],
    ])
  })

  const chip = surface(resources, 256, 256)
  const label = chip.ctx
  label.fillStyle = '#e2e8f0'
  label.fillRect(0, 0, 256, 256)
  label.fillStyle = '#334155'
  label.textAlign = 'center'
  label.font = 'bold 116px monospace'
  label.fillText('Pi', 128, 141)
  label.font = 'bold 32px monospace'
  label.fillText('BCM2711', 128, 201)
  box(body, black, [-9, -2, 3], [34, 34, 3], 1)
  box(body, steel, [-9, -2, 5], [32, 32, 4], 1.6)
  box(body, silver, [-9, -2, 7], [29, 29, 3], 1)
  mesh(body, new THREE.PlaneGeometry(27, 27), material('#fff', 0.24, 0.46, chip.map), [-9, -2, 8.6])
  box(body, black, [-38, -3, 4], [16, 21, 4.5], 1)
  disc(body, slate, [-43, 4, 6.3], 1.3, 0.3)
  box(body, silver, [-38, 15, 5], [17, 11, 6], 1.4)
  box(body, black, [21, -5, 3.5], [10, 10, 3], 0.8).rotation.z = Math.PI / 4
  for (const [x, y] of [
    [13, 6],
    [29, -13],
  ]) {
    box(body, white, [x, y, 4], [5, 21, 5], 0.6)
    box(body, slate, [x + 1, y, 6.5], [2, 19, 1])
  }
  // Port openings face the board edges. The rear of each shell sits flush against the PCB.
  for (const [index, y] of [15.5, -0.5, -16.5].entries()) {
    const port = group(body, 45, y, 11)
    box(port, index === 2 ? steel : silver, [0, 0, 0], [23, 15, 18], 1)
    if (index === 2) {
      box(port, black, [11.5, 0, 0], [0.5, 12, 14])
      repeat(port, brass, [1, 0.75, 4], 8, (part, i) => part.position.set(11.8, i * 1.3 - 4.55, -4))
      box(port, slate, [8, 0, 9], [4, 7, 0.4])
    } else {
      for (const z of [-4, 4]) {
        box(port, black, [11.5, 0, z], [0.5, 12, 6])
        box(port, index === 0 ? blue : slate, [11.9, 0, z - 1], [0.7, 10, 2.6])
      }
      for (const offset of [-3, 3]) box(port, steel, [3, offset, 9], [5, 2.2, 0.4])
    }
  }
  for (const x of [-24, -5, 10]) {
    const width = x === -24 ? 14 : 11
    const port = group(body, x, -36, 5.5)
    box(port, silver, [0, 0, 0], [width, 9, 7], x === -24 ? 2.8 : 1)
    box(port, black, [0, -4.5, 0], [width - 2, 0.6, 4.7], 0.3)
    box(port, steel, [0, -4.8, 0], [width - 5, 0.4, 1])
  }
  box(body, black, [24, -32, 7], [11, 14, 10], 1)
  disc(body, slate, [24, -40, 7], 5, 5).rotation.x = 0
  disc(body, black, [24, -42.5, 7], 3, 0.4).rotation.x = 0
  const act = lit('#4ade80')
  box(body, lit('#ef4444'), [-44, -21, 3.5], [5, 3.5, 3], 0.6)
  box(body, act, [-36, -21, 3.5], [5, 3.5, 3], 0.6)
  halo(body, '#ef4444', [-44, -21, 5.3], 13)
  const activity = halo(body, '#4ade80', [-36, -21, 5.3], 13)
  box(body, steel, [-42, -8, -3.5], [23, 17, 3], 0.8)
  box(body, black, [-48, -8, -4], [17, 14, 1.4])
  repeat(body, silver, [2, 2, 1], 40, (part, i) =>
    part.position.set(((i % 20) - 9.5) * 3.5, i < 20 ? 29 : 33, -2.3),
  )

  function sg90(parent: THREE.Group, at: Point) {
    const motor = group(parent, ...at)
    box(motor, blue, [0, 0, -1], [12, 19, 11], 2)
    box(motor, servo, [0, 0, 0], [18, 26, 17], 2)
    box(motor, blue, [0, 0, 6], [18, 30, 3], 1)
    disc(motor, white, [0, -4, 9], 5, 5)
    disc(motor, steel, [0, -4, 12], 1.8, 2, 6)
    return motor
  }
  const shoulder = sg90(robot, [-61, 3, 0])
  box(shoulder, white, [-6, -4, 10], [16, 6, 2], 1)
  disc(shoulder, slate, [-11, -4, 11], 1.2, 0.5)
  // Braid around a shared centreline instead of letting three wires cross in one plane.
  for (const [i, mat] of [red, yellow, black].entries()) {
    const points: Point[] = Array.from({ length: 27 }, (_, n) => {
      const t = n / 26
      const a = (t * 1.25 + i / 3) * 2 * Math.PI
      return [-68 - 20 * t + 2.4 * Math.cos(a), -1 - 29 * t, 3 + 2.4 * Math.sin(a)]
    })
    wire(robot, mat, 1.63, points)
  }
  const clip = group(robot, -88, -30, 3)
  clip.rotation.z = -0.69
  box(clip, black, [0, 0, 0], [10, 9, 9], 1)
  box(clip, red, [0, -10, 0], [13, 15, 11], 2.2)
  disc(clip, steel, [0, -13, 5.5], 2, 1, 6)
  for (const side of [-1, 1]) {
    const jaw = group(clip, side * 3, -16, 0)
    jaw.rotation.z = side * 0.13
    box(jaw, silver, [0, -6, 0], [3, 13, 5], 0.6)
    for (let i = 0; i < 4; i++)
      box(jaw, steel, [-side * 1.5, -3 - 2.7 * i, 0], [2, 2, 4]).rotation.z = Math.PI / 4
  }

  const motor = group(robot, 64, 6, 0)
  box(motor, yellow, [0, 0, 0], [25, 19, 17], 2.8)
  box(motor, steel, [-6, 0, -9], [13, 14, 10], 2)
  disc(motor, white, [4, 0, 0], 5.5, 23)
  const arm = group(motor, 4, 0, 11)
  const bar = new THREE.Shape()
  bar.moveTo(-5, 0)
  bar.lineTo(-5, 34)
  bar.absarc(0, 34, 5, Math.PI, 0, true)
  bar.lineTo(5, 0)
  bar.absarc(0, 0, 5, 0, Math.PI, true)
  for (const y of [9, 17, 25]) {
    const hole = new THREE.Path()
    hole.absarc(0, y, 2.1, 0, Math.PI * 2, false)
    bar.holes.push(hole)
  }
  mesh(
    arm,
    new THREE.ExtrudeGeometry(bar, {
      depth: 3,
      bevelSize: 0.45,
      bevelThickness: 0.45,
      bevelSegments: 1,
      curveSegments: 10,
    }),
    silver,
    [0, 0, 0],
  )
  disc(arm, white, [0, 0, 4], 5.1, 2)
  disc(arm, steel, [0, 0, 5], 2.5, 1, 6)
  for (const [i, mat] of [orange, green].entries()) {
    wire(arm, mat, 1.42, [
      [0, 0, -2],
      [10 + i * 4, 6, -4],
      [12 + i * 4, 18, -4],
      [3, 32, 0],
    ])
  }
  const hand = group(arm, 0, 34, 2)
  disc(hand, slate, [0, 0, 0], 6.6, 9)
  disc(hand, silver, [0, 0, 5], 3, 2, 6)
  for (const side of [-1, 1]) {
    box(hand, black, [side * 6, 6, 0], [3.5, 12, 5], 0.7).rotation.z = -side * 0.42
    box(hand, slate, [side * 5.8, 12, 0], [8, 3.5, 5], 0.8).rotation.z = side * 0.4
    disc(hand, steel, [side * 8, 11, 2.5], 1.5, 1)
    box(hand, silver, [side * 1.7, 11, 0], [1.1, 13, 1.1])
  }
  const bulb = lit('#ff333b')
  disc(hand, bulb, [0, 17, 0], 5.5, 2).rotation.x = 0
  disc(hand, bulb, [0, 19, 0], 4.6, 4).rotation.x = 0
  mesh(hand, new THREE.SphereGeometry(4.6, 18, 12), bulb, [0, 21, 0])
  halo(hand, '#ff4545', [0, 21, 4], 22)

  const sink = group(robot, -27, -64, -2)
  box(sink, black, [0, 0, -2], [25, 26, 10], 1)
  repeat(sink, slate, [2.3, 25, 9], 6, (part, i) => part.position.set(i * 4.4 - 11, 0, 7))
  disc(sink, brass, [0, -24, -4], 5.3, 28, 6).rotation.x = 0
  for (const y of [-13, -18, -23]) disc(sink, gold, [0, y, -4], 5.5, 1.8, 6).rotation.x = 0
  disc(robot, steel, [-27, -101, 0], 4.3, 20)
  const wheel = group(robot, -27, -101, 6)
  disc(wheel, black, [0, 0, 0], 15.3, 14, 40)
  repeat(wheel, black, [3.3, 2.3, 14.5], 22, (part, i) => {
    const angle = (Math.PI * i) / 11
    part.rotation.z = angle
    part.position.set(-15.4 * Math.sin(angle), 15.4 * Math.cos(angle), 0)
  })
  disc(wheel, yellow, [0, 0, 0], 11, 15.4)
  for (let i = 0; i < 3; i++) box(wheel, gold, [0, 0, 0], [2.2, 21, 17]).rotation.z = (Math.PI * i) / 3
  disc(wheel, white, [0, 0, 0], 4, 19, 6)
  disc(wheel, steel, [0, 0, 10], 2.3, 1.5, 6)

  const bread = surface(resources, 160, 160)
  bread.ctx.fillStyle = '#f8fafc'
  bread.ctx.fillRect(0, 0, 160, 160)
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 4; col++) {
      bread.ctx.fillStyle = '#94a3b8'
      bread.ctx.fillRect(15 + 36 * col, 15 + 36 * row, 22, 22)
      bread.ctx.fillStyle = '#334155'
      bread.ctx.fillRect(19 + 36 * col, 19 + 36 * row, 14, 14)
    }
  const thigh = group(robot, 25, -64, 0)
  box(thigh, white, [0, 0, 0], [24, 26, 13], 1.7)
  mesh(thigh, new THREE.PlaneGeometry(22, 22), material('#fff', 0, 0.7, bread.map), [0, 0, 6.6])
  wire(thigh, red, 1.1, [
    [-7.4, 2.5, 6],
    [-7.4, 2.5, 10],
    [0, 5, 13],
    [7.4, 2.5, 10],
    [7.4, 2.5, 6],
  ])
  sg90(robot, [25, -85, 0]).rotation.z = Math.PI / 2
  box(robot, steel, [25, -104, -2], [31, 23, 7], 1.6)
  box(robot, silver, [25, -114, 6], [38, 7, 31], 2)
  for (const x of [16, 34]) disc(robot, brass, [x, -102, 2], 3.8, 4, 6)

  const shadow = mesh(
    scene,
    new THREE.PlaneGeometry(163, 98),
    new THREE.MeshBasicMaterial({
      map: glow.map,
      color: '#0369a1',
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
    [0, -118, 0],
  )
  shadow.rotation.x = -Math.PI / 2
  scene.add(new THREE.HemisphereLight('#f0f9ff', '#bed5f4', 1.68), new THREE.AmbientLight('#fff', 0.54))
  const key = new THREE.DirectionalLight('#fff4e6', 2.35)
  key.position.set(-4, 6, 7)
  const rim = new THREE.DirectionalLight('#38bdf8', 3.25)
  rim.position.set(5, 3, -4)
  scene.add(key, rim)

  return { orbit, robot, neck, arm, hand, wheel, face, act, activity }
}

type Controls = { mood: (value: MascotMood) => void; dispose: () => void }

function mount(
  host: HTMLElement,
  interactive: boolean,
  react: (line: string) => void,
  fallback: () => void,
): Controls {
  const resources: Resources = new Set()
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const canvas = document.createElement('canvas')
  let renderer: THREE.WebGLRenderer | undefined
  let observer: ResizeObserver | undefined
  let wake: number | undefined
  let frame = 0
  function dispose() {
    if (listeners.signal.aborted) return
    listeners.abort()
    cancelAnimationFrame(frame)
    window.clearTimeout(wake)
    observer?.disconnect()
    resources.forEach((resource) => resource.dispose())
    renderer?.dispose()
    if (renderer && !renderer.getContext().isContextLost()) renderer.forceContextLoss()
    canvas.remove()
  }
  function fail() {
    dispose()
    fallback()
  }

  try {
    canvas.addEventListener('webglcontextlost', fail, options)
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
    if (!context) throw new Error('WebGL unavailable')
    const view = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    renderer = view
    view.outputColorSpace = THREE.SRGBColorSpace
    view.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    host.appendChild(canvas)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(23.6, 1 / 1.12, 100, 1000)
    camera.position.set(0, 87, 636)
    camera.lookAt(0, 1, 0)
    const { orbit, robot, neck, arm, hand, wheel, face, act, activity } = buildRobot(scene, resources)
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const home = -0.28
    let mood: MascotMood = 'idle'
    let yaw = home,
      pitch = 0,
      gazeX = 0,
      gazeY = 0
    let velocity = 0,
      returnAt = 0,
      last = performance.now()
    let waveAt = -Infinity,
      tappedAt = -Infinity,
      reaction = -1
    let drag: { id: number; x: number; y: number; yaw: number; pitch: number } | null = null
    let moved = false
    const clamp = THREE.MathUtils.clamp
    orbit.rotation.y = home

    function requestDraw() {
      if (!frame && !listeners.signal.aborted) frame = requestAnimationFrame(draw)
    }

    function draw(now: number) {
      frame = 0
      const dt = clamp((now - last) / 1000, 0, 0.05)
      last = now
      const reduced = motion.matches
      const t = reduced ? 0 : now / 1000
      const follow = reduced ? 1 : 1 - Math.exp(-dt * 16)
      if (!drag && now > returnAt) {
        // Return via the closest full turn, even after several revolutions.
        const delta = Math.atan2(Math.sin(home - yaw), Math.cos(home - yaw))
        velocity += (delta * 62 - velocity * 12) * dt
        yaw = reduced ? home : yaw + velocity * dt
        pitch *= reduced ? 0 : Math.exp(-dt * 7)
      }
      orbit.rotation.y += (yaw - orbit.rotation.y) * follow
      orbit.rotation.x += (pitch - orbit.rotation.x) * follow
      const elapsed = clamp((now - waveAt) / 1000, 0, 1.35)
      const wave = elapsed < 1.35 && !reduced ? Math.sin((elapsed * Math.PI) / 1.35) : 0
      const tapping = now - tappedAt < 1900
      const tilt = mood === 'salvage' ? -0.15 : mood === 'give' ? 0.11 : 0.035
      neck.rotation.z += (tilt + wave * 0.08 + Math.sin(t * 1.8) * 0.023 - neck.rotation.z) * follow
      neck.rotation.y += (gazeX * 0.18 + 0.15 - neck.rotation.y) * follow
      neck.rotation.x += (gazeY * 0.13 - 0.055 - neck.rotation.x) * follow
      robot.position.y = Math.sin(t * 2) * 1.32 + wave * 2
      arm.rotation.z = -0.82 + wave * (0.25 + 0.24 * Math.sin(15 * elapsed))
      hand.rotation.z = 0.56 + wave * 0.25 * Math.sin(15 * elapsed - 0.8)
      if (!reduced) wheel.rotation.z -= dt * (0.32 + (tapping ? wave * 9 : 0))
      const blink = t % 4.8 > 4.63
      face.show(blink ? 'blink' : tapping ? reactions[reaction].face : expressions[mood])
      activity.visible = reduced || t % 2.7 < 0.22 || t % 2.7 > 2.3
      act.emissiveIntensity = activity.visible ? 1.2 : 0
      try {
        view.render(scene, camera)
      } catch {
        fail()
        return
      }
      // Reduced motion only needs another frame when a temporary pose expires.
      window.clearTimeout(wake)
      if (!reduced) requestDraw()
      else {
        const next = Math.min(tapping ? tappedAt + 1900 : Infinity, now < returnAt ? returnAt : Infinity)
        if (Number.isFinite(next)) wake = window.setTimeout(requestDraw, next - now + 1)
      }
    }

    observer = new ResizeObserver(() => {
      if (!host.clientWidth || !host.clientHeight) return
      view.setSize(host.clientWidth, host.clientHeight, false)
      camera.aspect = host.clientWidth / host.clientHeight
      camera.updateProjectionMatrix()
      requestDraw()
    })
    observer.observe(host)
    motion.addEventListener('change', requestDraw, options)
    if (interactive) {
      host.addEventListener(
        'pointerdown',
        (e) => {
          if (!e.isPrimary || e.button !== 0) return
          host.setPointerCapture(e.pointerId)
          moved = false
          drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch }
          velocity = 0
        },
        options,
      )
      host.addEventListener(
        'pointermove',
        (e) => {
          if (!e.isPrimary) return
          const rect = host.getBoundingClientRect()
          if (drag && drag.id === e.pointerId) {
            const dx = e.clientX - drag.x,
              dy = e.clientY - drag.y
            if (!moved && Math.hypot(dx, dy) < 5) return
            moved = true
            yaw = drag.yaw + (dx * 2 * Math.PI) / rect.width
            pitch = clamp(drag.pitch + (dy * 2) / rect.height, -0.45, 0.45)
          } else if (!motion.matches) {
            gazeX = clamp((2 * (e.clientX - rect.left)) / rect.width - 1, -1, 1)
            gazeY = clamp((2 * (e.clientY - rect.top)) / rect.height - 1, -1, 1)
          }
          requestDraw()
        },
        options,
      )
      host.addEventListener(
        'pointerleave',
        () => {
          gazeX = gazeY = 0
        },
        options,
      )
      function release(e: PointerEvent) {
        if (!drag || drag.id !== e.pointerId) return
        drag = null
        returnAt = performance.now() + (motion.matches ? 1200 : 360)
        requestDraw()
      }
      host.addEventListener('pointerup', release, options)
      host.addEventListener('pointercancel', release, options)
      host.addEventListener('lostpointercapture', release, options)
      host.addEventListener(
        'keydown',
        (e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
          e.preventDefault()
          yaw += e.key === 'ArrowLeft' ? -Math.PI / 4 : Math.PI / 4
          velocity = 0
          returnAt = performance.now() + 1300
          requestDraw()
        },
        options,
      )
      host.addEventListener(
        'click',
        (e) => {
          if (e.detail && moved) return
          reaction = (reaction + 1) % reactions.length
          tappedAt = waveAt = performance.now()
          react(reactions[reaction].line)
          requestDraw()
        },
        options,
      )
    }
    return {
      mood(value) {
        if (value === 'welcome' && mood === 'idle') waveAt = performance.now()
        mood = value
        tappedAt = -Infinity
        requestDraw()
      },
      dispose,
    }
  } catch {
    fail()
    return { mood() {}, dispose }
  }
}

export function Mascot3D({
  size = 200,
  mood = 'idle',
  interactive = true,
  hint = 'Drag to spin · Tap to wave',
  speech,
  className = '',
}: Mascot3DProps) {
  const host = useRef<HTMLElement | null>(null)
  const controls = useRef<Controls | null>(null)
  const [failed, setFailed] = useState(false)
  const [quip, setQuip] = useState('')

  useEffect(() => {
    if (!host.current || failed) return
    let timer: number | undefined
    const instance = mount(
      host.current,
      interactive,
      (line) => {
        setQuip(line)
        window.clearTimeout(timer)
        timer = window.setTimeout(() => setQuip(''), 2100)
      },
      () => setFailed(true),
    )
    controls.current = instance
    return () => {
      window.clearTimeout(timer)
      instance.dispose()
      controls.current = null
    }
  }, [interactive, failed])

  useEffect(() => {
    setQuip('')
    controls.current?.mood(mood)
  }, [mood, interactive, failed])

  function stage(element: HTMLElement | null) {
    host.current = element
  }
  return (
    <div className={`mascot3d ${className}`} style={{ '--mascot-size': `${size}px` } as React.CSSProperties}>
      {failed ? (
        <Mascot size={size} />
      ) : interactive ? (
        <button
          ref={stage}
          className="mascot3d-stage"
          type="button"
          aria-label="Wave to the FindHardware scrap-bot. Use the left and right arrow keys to rotate."
        />
      ) : (
        <div ref={stage} className="mascot3d-stage" role="img" aria-label="FindHardware scrap-bot" />
      )}
      <div className="mascot3d-caption">
        <div className="mascot3d-bubble" role="status" aria-live="polite" aria-atomic="true">
          {quip || speech}
        </div>
        {interactive && !failed && hint && <span className="mascot3d-hint">{hint}</span>}
      </div>
    </div>
  )
}

export default Mascot3D
