import { useState } from 'react'
import { ArrowUpRight, BookOpen, Play, Search } from 'lucide-react'
import { Mascot } from './Mascot'
import './tutorials.css'

type Stage = {
  id: string
  short: string
  label: string
}

type Tutorial = {
  id: string
  stage: string
  title: string
  summary: string
  source: string
  format: 'YouTube' | 'Guide' | 'Docs'
  level: string
  url: string
  project?: [string, string]
}

const STAGES: Stage[] = [
  { id: 'basics', short: '1. Basics', label: '1. Electronics & power' },
  { id: 'firmware', short: '2. Code', label: '2. Microcontrollers & firmware' },
  { id: 'motion', short: '3. Motors & sensors', label: '3. Motors, servos & sensors' },
  { id: 'cad', short: '4. CAD', label: '4. CAD & 3D printing' },
  { id: 'pcb', short: '5. PCBs', label: '5. Soldering & PCB design' },
  { id: 'autonomy', short: '6. Autonomy', label: '6. PID, vision & ROS 2' },
]

const TUTORIALS: Tutorial[] = [
  {
    id: 'greatscott-basics',
    stage: 'basics',
    title: 'Electronic Basics series (Ohm’s law, MOSFETs, power)',
    summary: 'Voltage, current, buck converters, relays and battery safety explained clearly.',
    source: 'GreatScott! · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@greatscottlab/playlists',
    project: ['bench-psu', 'Adjustable bench PSU'],
  },
  {
    id: 'adafruit-multimeter',
    stage: 'basics',
    title: 'Using a multimeter to test salvaged parts',
    summary: 'Measure continuity, resistance and DC voltage before wiring scrap hardware.',
    source: 'Adafruit',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://learn.adafruit.com/multimeters',
    project: ['component-tester', 'Component tester'],
  },
  {
    id: 'ben-eater-breadboard',
    stage: 'basics',
    title: 'Breadboarding & clean prototyping habits',
    summary: 'Power rails, pull-up resistors and wiring layouts that stay easy to debug.',
    source: 'Ben Eater · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@BenEater/playlists',
  },
  {
    id: 'sparkfun-power',
    stage: 'basics',
    title: 'How to power a robotics project safely',
    summary: 'Size current ratings properly for servos, motors, ESP32 boards and LED strips.',
    source: 'SparkFun',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://learn.sparkfun.com/tutorials/how-to-power-a-project',
    project: ['arm', 'Robotic arm'],
  },
  {
    id: 'mcwhorter-arduino',
    stage: 'firmware',
    title: 'Complete Arduino beginner-to-project playlist',
    summary: 'C++ fundamentals, GPIO, PWM, analog sensors, serial debugging and servos.',
    source: 'Paul McWhorter · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@paulmcwhorter/playlists',
    project: ['rover', 'Line-following robot'],
  },
  {
    id: 'rnt-esp32',
    stage: 'firmware',
    title: 'Getting started with ESP32 (Wi-Fi, web servers & MQTT)',
    summary: 'Step-by-step ESP32 code walkthroughs in Arduino IDE and MicroPython.',
    source: 'Random Nerd Tutorials',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://randomnerdtutorials.com/getting-started-with-esp32/',
    project: ['weather', 'Mini weather station'],
  },
  {
    id: 'pico-micropython',
    stage: 'firmware',
    title: 'Raspberry Pi Pico MicroPython & C/C++ docs',
    summary: 'Pinouts, Thonny setup, PIO state machines, USB HID and hardware PWM.',
    source: 'Raspberry Pi Docs',
    format: 'Docs',
    level: 'Beginner',
    url: 'https://www.raspberrypi.com/documentation/microcontrollers/',
    project: ['keypad', 'Custom macro pad'],
  },
  {
    id: 'spiess-iot',
    stage: 'firmware',
    title: 'ESP32, LoRa & low-power IoT deep dives',
    summary: 'Real bench tests on antennas, LoRa range, battery life and Home Assistant.',
    source: 'Andreas Spiess · YouTube',
    format: 'YouTube',
    level: 'Intermediate',
    url: 'https://www.youtube.com/@AndreasSpiess/playlists',
    project: ['lora-pager', 'Off-grid LoRa pager'],
  },
  {
    id: 'platformio-vscode',
    stage: 'firmware',
    title: 'VS Code + PlatformIO workflow for embedded projects',
    summary: 'Per-project libraries, autocomplete and multi-board builds in one editor.',
    source: 'PlatformIO Docs',
    format: 'Docs',
    level: 'Intermediate',
    url: 'https://docs.platformio.org/en/latest/tutorials/index.html',
  },
  {
    id: 'dronebot-motors',
    stage: 'motion',
    title: 'DC motors, H-bridges, servos & steppers',
    summary: 'Wiring diagrams and code for TB6612FNG, L298N, encoders and PWM speed control.',
    source: 'DroneBot Workshop · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@Dronebotworkshop/playlists',
    project: ['obstacle-bot', 'Obstacle-avoiding rover'],
  },
  {
    id: 'adafruit-servos',
    stage: 'motion',
    title: 'Driving 4–16 servos cleanly with PCA9685',
    summary: 'Eliminate jitter and brownouts on robotic arms and multi-legged walkers.',
    source: 'Adafruit',
    format: 'Guide',
    level: 'Intermediate',
    url: 'https://learn.adafruit.com/16-channel-pwm-servo-driver',
    project: ['hexapod', 'Mini spider quadruped'],
  },
  {
    id: 'sparkfun-protocols',
    stage: 'motion',
    title: 'I²C, SPI and UART serial communication',
    summary: 'Wire OLEDs, IMUs, GPS and SD cards, scan addresses and fix logic levels.',
    source: 'SparkFun',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://learn.sparkfun.com/tutorials/i2c',
    project: ['air-quality', 'Air quality monitor'],
  },
  {
    id: 'steppers-cnc',
    stage: 'motion',
    title: 'Stepper drivers (A4988 / TMC2209) & current limiting',
    summary: 'Tune Vref properly so salvaged DVD-drive or NEMA 17 steppers run cool.',
    source: 'Last Minute Engineers',
    format: 'Guide',
    level: 'Intermediate',
    url: 'https://lastminuteengineers.com/a4988-stepper-motor-driver-arduino-tutorial/',
    project: ['plotter', 'Mini pen plotter'],
  },
  {
    id: 'onshape-cad',
    stage: 'cad',
    title: 'Onshape CAD for robotics (free for students)',
    summary: 'Browser-based parametric sketches, assemblies and STL export for 3D printing.',
    source: 'Onshape Learning',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://learn.onshape.com/',
    project: ['pan-tilt', 'Pan-tilt tracker'],
  },
  {
    id: 'freecad-tutorials',
    stage: 'cad',
    title: 'FreeCAD open-source 3D CAD for enclosures',
    summary: 'PartDesign workflows, M3 screw tolerances and offline STL/DXF export.',
    source: 'MangoJelly · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@MangoJellySolutions/playlists',
  },
  {
    id: 'teaching-tech-3dp',
    stage: 'cad',
    title: '3D printing calibration & functional robot parts',
    summary: 'Bed levelling, wall strength, bearing press-fits and heat-set inserts.',
    source: 'Teaching Tech · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@TeachingTech/playlists',
    project: ['smart-blinds', 'Smart roller blinds'],
  },
  {
    id: 'adafruit-soldering',
    stage: 'pcb',
    title: 'Soldering & desoldering salvaged electronics',
    summary: 'Iron temperatures, flux, solder wick and safely recovering scrap components.',
    source: 'Adafruit',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://learn.adafruit.com/adafruit-guide-excellent-soldering',
    project: ['fume-extractor', 'Fume extractor'],
  },
  {
    id: 'phils-lab-kicad',
    stage: 'pcb',
    title: 'KiCad schematic capture & PCB layout from scratch',
    summary: 'Design 2-layer and 4-layer ESP32/RP2040 robot PCBs and export Gerbers.',
    source: 'Phil’s Lab · YouTube',
    format: 'YouTube',
    level: 'Intermediate',
    url: 'https://www.youtube.com/@PhilS94/playlists',
  },
  {
    id: 'kicad-docs',
    stage: 'pcb',
    title: 'KiCad official getting-started docs',
    summary: 'Reference manual for the free open-source PCB suite used by makers worldwide.',
    source: 'KiCad Docs',
    format: 'Docs',
    level: 'Intermediate',
    url: 'https://docs.kicad.org/',
  },
  {
    id: 'sigrok-logic',
    stage: 'pcb',
    title: 'Debugging I²C, SPI & UART with PulseView',
    summary: 'Decode live signals using a $5 logic analyzer or Raspberry Pi Pico.',
    source: 'sigrok Docs',
    format: 'Docs',
    level: 'Intermediate',
    url: 'https://sigrok.org/wiki/PulseView',
    project: ['logic-probe', 'USB logic analyzer'],
  },
  {
    id: 'pid-control',
    stage: 'autonomy',
    title: 'PID control loops explained visually',
    summary: 'Tune Proportional, Integral and Derivative gains for smooth robot motion.',
    source: 'Brian Douglas · YouTube',
    format: 'YouTube',
    level: 'Intermediate',
    url: 'https://www.youtube.com/@BrianBDouglas/playlists',
    project: ['balancer', 'Self-balancing robot'],
  },
  {
    id: 'articulated-ros2',
    stage: 'autonomy',
    title: 'Building a real autonomous robot with ROS 2',
    summary: 'URDF models, Gazebo simulation, lidar SLAM, Nav2 and ESP32/Arduino bridges.',
    source: 'Articulated Robotics · YouTube',
    format: 'YouTube',
    level: 'Advanced',
    url: 'https://www.youtube.com/@ArticulatedRobotics/playlists',
    project: ['mecanum', 'Mecanum bot'],
  },
  {
    id: 'ros2-docs',
    stage: 'autonomy',
    title: 'ROS 2 official tutorials (Python & C++)',
    summary: 'Nodes, topics, services, TF2 transforms and autonomous navigation.',
    source: 'ROS 2 Docs',
    format: 'Docs',
    level: 'Advanced',
    url: 'https://docs.ros.org/en/jazzy/Tutorials.html',
  },
  {
    id: 'opencv-python',
    stage: 'autonomy',
    title: 'OpenCV Python tutorials for Raspberry Pi vision',
    summary: 'Colour tracking, ArUco markers, lane detection and camera calibration.',
    source: 'OpenCV Docs',
    format: 'Docs',
    level: 'Intermediate',
    url: 'https://docs.opencv.org/4.x/d6/d00/tutorial_py_root.html',
    project: ['pan-tilt', 'Pan-tilt tracker'],
  },
]

export default function Tutorials() {
  const [stage, setStage] = useState('')
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()

  const filtered = TUTORIALS.filter(
    (t) =>
      (!stage || t.stage === stage) &&
      (!query || `${t.title} ${t.summary} ${t.source} ${t.level}`.toLowerCase().includes(query)),
  )

  const visibleStages = STAGES.filter((s) => filtered.some((t) => t.stage === s.id))

  return (
    <div className="wrap page tut-page">
      <div className="tut-head">
        <div>
          <h1>Robotics tutorials</h1>
          <p>
            A clean, step-by-step directory of YouTube courses, software docs and hands-on guides
            for every stage of building a robot.
          </p>
        </div>
        <Mascot size={78} />
      </div>

      <div className="tut-controls">
        <label className="tut-search">
          <Search />
          <input
            type="search"
            aria-label="Search tutorials"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Arduino, ESP32, KiCad, PID, ROS 2…"
          />
        </label>
        <div className="tut-tabs" role="group" aria-label="Filter by robotics stage">
          <button type="button" aria-pressed={stage === ''} onClick={() => setStage('')}>
            All ({TUTORIALS.length})
          </button>
          {STAGES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={stage === s.id}
              onClick={() => setStage(s.id)}
            >
              {s.short}
            </button>
          ))}
        </div>
      </div>

      {visibleStages.map((s) => {
        const items = filtered.filter((t) => t.stage === s.id)
        return (
          <section key={s.id} className="tut-group">
            <div className="tut-group-head">
              <h2>{s.label}</h2>
              <span>{items.length} resources</span>
            </div>
            <div className="tut-list">
              {items.map((t) => (
                <article key={t.id} className="tut-row">
                  <div className="tut-row-main">
                    <div className="tut-icon" aria-hidden="true">
                      {t.format === 'YouTube' ? <Play size={16} /> : <BookOpen size={16} />}
                    </div>
                    <div className="tut-row-body">
                      <a
                        className="tut-row-title"
                        href={t.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t.title}
                      </a>
                      <p>{t.summary}</p>
                      <div className="tut-row-meta">
                        <span>{t.source}</span>
                        <span>·</span>
                        <span>{t.level}</span>
                        {t.project && (
                          <>
                            <span>·</span>
                            <a href={'/plan/' + t.project[0]}>Try with {t.project[1]} →</a>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <a className="tut-go" href={t.url} target="_blank" rel="noopener noreferrer">
                    {t.format === 'YouTube' ? 'Watch' : 'Read'}
                    <ArrowUpRight size={14} />
                  </a>
                </article>
              ))}
            </div>
          </section>
        )
      })}

      {!filtered.length && (
        <div className="empty">
          <Mascot size={84} />
          <h3>No tutorials match</h3>
          <p>Try a simpler term like Arduino, CAD, KiCad or PID.</p>
          <button
            className="outline"
            onClick={() => {
              setStage('')
              setQ('')
            }}
          >
            Reset search
          </button>
        </div>
      )}
    </div>
  )
}
