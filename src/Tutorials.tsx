import { useState } from 'react'
import { ArrowRight, ArrowUpRight, BookOpen, PlayCircle, Search, Wrench } from 'lucide-react'
import { levels } from './catalog'
import './tutorials.css'

type Stage = {
  id: string
  step: string
  label: string
  blurb: string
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
  {
    id: 'basics',
    step: 'Step 1',
    label: 'Electronics & Power',
    blurb: 'Circuits, Ohm’s law, breadboards, multimeters and safe battery/power wiring.',
  },
  {
    id: 'firmware',
    step: 'Step 2',
    label: 'Microcontrollers & Code',
    blurb: 'Arduino C++, ESP32 Wi-Fi, Raspberry Pi Pico MicroPython, Linux & PlatformIO.',
  },
  {
    id: 'motion',
    step: 'Step 3',
    label: 'Motors & Sensors',
    blurb: 'Servos, DC gear motors, H-bridges, steppers, I²C/SPI/UART and distance/IMU sensors.',
  },
  {
    id: 'cad',
    step: 'Step 4',
    label: 'CAD & Mechanics',
    blurb: '3D modelling brackets and enclosures in Onshape/FreeCAD, tolerances and 3D printing.',
  },
  {
    id: 'pcb',
    step: 'Step 5',
    label: 'Soldering & PCBs',
    blurb: 'Soldering technique, KiCad schematics & PCB layout, and hardware debugging.',
  },
  {
    id: 'autonomy',
    step: 'Step 6',
    label: 'Autonomy, Vision & ROS',
    blurb: 'PID control loops, OpenCV computer vision, ROS 2 robotics middleware and Git.',
  },
]

const TUTORIALS: Tutorial[] = [
  // Step 1: Electronics & Power
  {
    id: 'greatscott-basics',
    stage: 'basics',
    title: 'Electronic Basics series (Ohm’s law, MOSFETs, Op-Amps, Power)',
    summary:
      'Clear, practical lab explanations of voltage, current, buck converters, relays, and lithium battery safety.',
    source: 'GreatScott! · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@greatscottlab/playlists',
    project: ['bench-psu', 'Adjustable bench PSU'],
  },
  {
    id: 'adafruit-multimeter',
    stage: 'basics',
    title: 'How to use a multimeter & test salvaged parts',
    summary:
      'Step-by-step guide to measuring continuity, resistance, DC voltage, and checking scrap motors or switches before wiring.',
    source: 'Adafruit Learning System',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://learn.adafruit.com/multimeters',
    project: ['component-tester', 'Component tester'],
  },
  {
    id: 'ben-eater-breadboard',
    stage: 'basics',
    title: 'Breadboarding, digital logic & clean wiring habits',
    summary:
      'Learn how breadboard power rails work, why pull-up resistors matter, and how to wire prototypes that are easy to debug.',
    source: 'Ben Eater · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@BenEater/playlists',
  },
  {
    id: 'sparkfun-power',
    stage: 'basics',
    title: 'Choosing power supplies, batteries & voltage regulators',
    summary:
      'Avoid brownouts and fried boards by sizing current ratings properly for servos, motors, ESP32s and LED strips.',
    source: 'SparkFun Tutorials',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://learn.sparkfun.com/tutorials/how-to-power-a-project',
    project: ['arm', 'Robotic arm'],
  },

  // Step 2: Microcontrollers & Code
  {
    id: 'mcwhorter-arduino',
    stage: 'firmware',
    title: 'Complete Arduino beginner-to-project course',
    summary:
      'Hands-on C++ lessons covering GPIO, PWM, analog inputs, serial debugging, servos and sensor libraries from scratch.',
    source: 'Paul McWhorter · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@paulmcwhorter/playlists',
    project: ['rover', 'Line-following robot'],
  },
  {
    id: 'rnt-esp32',
    stage: 'firmware',
    title: 'Getting started with ESP32 (Wi-Fi, Web Servers, MQTT, Deep Sleep)',
    summary:
      'Comprehensive written & code tutorials for ESP32 boards in Arduino IDE and MicroPython—ideal for Singapore IoT builds.',
    source: 'Random Nerd Tutorials',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://randomnerdtutorials.com/getting-started-with-esp32/',
    project: ['weather', 'Mini weather station'],
  },
  {
    id: 'pico-micropython',
    stage: 'firmware',
    title: 'Raspberry Pi Pico official MicroPython & C/C++ documentation',
    summary:
      'Pinout diagrams, Thonny IDE setup, PIO state machines, USB HID (for macro pads/MIDI), and hardware PWM.',
    source: 'Raspberry Pi Official Docs',
    format: 'Docs',
    level: 'Beginner',
    url: 'https://www.raspberrypi.com/documentation/microcontrollers/',
    project: ['keypad', 'Custom macro pad'],
  },
  {
    id: 'spiess-iot',
    stage: 'firmware',
    title: 'ESP32, LoRa, power consumption & real-world IoT deep dives',
    summary:
      'Engineering tests on antennas, LoRa range, battery life, sensors, and Home Assistant / MQTT integration.',
    source: 'Andreas Spiess · YouTube',
    format: 'YouTube',
    level: 'Intermediate',
    url: 'https://www.youtube.com/@AndreasSpiess/playlists',
    project: ['lora-pager', 'Off-grid LoRa pager'],
  },
  {
    id: 'platformio-vscode',
    stage: 'firmware',
    title: 'Moving from Arduino IDE to VS Code + PlatformIO',
    summary:
      'Manage libraries per project, get real autocomplete, and flash Arduino, ESP32 and RP2040 boards from one editor.',
    source: 'PlatformIO Official Docs',
    format: 'Docs',
    level: 'Intermediate',
    url: 'https://docs.platformio.org/en/latest/tutorials/index.html',
  },

  // Step 3: Motors & Sensors
  {
    id: 'dronebot-motors',
    stage: 'motion',
    title: 'DC motors, H-bridges (TB6612FNG/L298N), servos & steppers',
    summary:
      'In-depth video & wiring diagrams for driving motors safely with separate power supplies, PWM speed control and encoders.',
    source: 'DroneBot Workshop · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@Dronebotworkshop/playlists',
    project: ['obstacle-bot', 'Obstacle-avoiding rover'],
  },
  {
    id: 'adafruit-servos',
    stage: 'motion',
    title: 'Controlling multiple servos with PCA9685 over I²C',
    summary:
      'Wire 4 to 16 servos for robotic arms and quadrupeds without jitter or overloading your microcontroller’s 5V pin.',
    source: 'Adafruit Learning System',
    format: 'Guide',
    level: 'Intermediate',
    url: 'https://learn.adafruit.com/16-channel-pwm-servo-driver',
    project: ['hexapod', 'Mini spider quadruped'],
  },
  {
    id: 'sparkfun-protocols',
    stage: 'motion',
    title: 'Understanding I²C, SPI and UART serial communication',
    summary:
      'How to wire OLED screens, IMUs, GPS modules and SD cards, scan I²C addresses, and fix pull-up or logic-level mismatches.',
    source: 'SparkFun Tutorials',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://learn.sparkfun.com/tutorials/i2c',
    project: ['air-quality', 'Indoor air quality monitor'],
  },
  {
    id: 'steppers-cnc',
    stage: 'motion',
    title: 'Stepper motors, A4988/TMC2209 drivers & current limiting',
    summary:
      'Set Vref current limits properly so your salvaged DVD-drive or NEMA 17 steppers run cool and skip zero steps.',
    source: 'Last Minute Engineers',
    format: 'Guide',
    level: 'Intermediate',
    url: 'https://lastminuteengineers.com/a4988-stepper-motor-driver-arduino-tutorial/',
    project: ['plotter', 'Mini pen plotter'],
  },

  // Step 4: CAD & Mechanics
  {
    id: 'onshape-cad',
    stage: 'cad',
    title: 'Onshape CAD for robotics (free for students, runs in browser)',
    summary:
      'Parametric sketching, mates, assemblies, and exporting STL files for 3D-printed brackets, chassis and enclosures.',
    source: 'Onshape Learning Center',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://learn.onshape.com/',
    project: ['pan-tilt', 'Pan-tilt camera tracker'],
  },
  {
    id: 'freecad-tutorials',
    stage: 'cad',
    title: 'FreeCAD open-source 3D CAD for enclosures & mechanical parts',
    summary:
      'Learn PartDesign workflows, M3 screw clearances, and exporting DXF/STL files completely free and offline.',
    source: 'MangoJelly Solutions · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@MangoJellySolutions/playlists',
  },
  {
    id: 'teaching-tech-3dp',
    stage: 'cad',
    title: '3D printing calibration, tolerances & functional robot parts',
    summary:
      'Dial in bed levelling, wall strength, press-fit tolerances for bearings/servos, and heat-set threaded inserts.',
    source: 'Teaching Tech · YouTube',
    format: 'YouTube',
    level: 'Beginner',
    url: 'https://www.youtube.com/@TeachingTech/playlists',
    project: ['smart-blinds', 'Motorized roller blinds'],
  },

  // Step 5: Soldering & PCBs
  {
    id: 'adafruit-soldering',
    stage: 'pcb',
    title: 'Guide to excellent soldering & desoldering salvaged boards',
    summary:
      'Temperature settings, flux, solder wick, fixing cold joints, and safely salvaging headers, switches and pots.',
    source: 'Adafruit Learning System',
    format: 'Guide',
    level: 'Beginner',
    url: 'https://learn.adafruit.com/adafruit-guide-excellent-soldering',
    project: ['fume-extractor', 'Soldering fume extractor'],
  },
  {
    id: 'phils-lab-kicad',
    stage: 'pcb',
    title: 'KiCad schematic capture & PCB layout from scratch',
    summary:
      'Design clean 2-layer and 4-layer custom PCBs for ESP32/RP2040 robots, ground planes, decoupling caps and Gerber export.',
    source: 'Phil’s Lab · YouTube',
    format: 'YouTube',
    level: 'Intermediate',
    url: 'https://www.youtube.com/@PhilS94/playlists',
  },
  {
    id: 'kicad-docs',
    stage: 'pcb',
    title: 'KiCad official getting-started & footprint guide',
    summary:
      'Official reference for the free, open-source PCB design suite used by university robotics teams and hardware startups.',
    source: 'KiCad Official Docs',
    format: 'Docs',
    level: 'Intermediate',
    url: 'https://docs.kicad.org/',
  },
  {
    id: 'sigrok-logic',
    stage: 'pcb',
    title: 'Debugging I²C, SPI and UART signals with PulseView',
    summary:
      'Decode real bus traffic with a $5 logic analyzer or Raspberry Pi Pico when a sensor refuses to respond.',
    source: 'sigrok / PulseView Docs',
    format: 'Docs',
    level: 'Intermediate',
    url: 'https://sigrok.org/wiki/PulseView',
    project: ['logic-probe', 'USB logic analyzer'],
  },

  // Step 6: Autonomy, Vision & ROS
  {
    id: 'pid-control',
    stage: 'autonomy',
    title: 'PID control loops explained for robotics (line followers & balancers)',
    summary:
      'Intuitive visual breakdown of Proportional, Integral and Derivative tuning so your robots move smoothly without oscillating.',
    source: 'Brian Douglas · YouTube',
    format: 'YouTube',
    level: 'Intermediate',
    url: 'https://www.youtube.com/@BrianBDouglas/playlists',
    project: ['balancer', 'Self-balancing robot'],
  },
  {
    id: 'articulated-ros2',
    stage: 'autonomy',
    title: 'Building a real autonomous mobile robot with ROS 2',
    summary:
      'URDF robot models, Gazebo simulation, lidar SLAM mapping, Nav2 autonomous navigation, and bridging ROS 2 to Arduino/ESP32.',
    source: 'Articulated Robotics · YouTube',
    format: 'YouTube',
    level: 'Advanced',
    url: 'https://www.youtube.com/@ArticulatedRobotics/playlists',
    project: ['mecanum', 'Mecanum omnidirectional bot'],
  },
  {
    id: 'ros2-docs',
    stage: 'autonomy',
    title: 'ROS 2 official tutorials (Nodes, Topics, Services, TF2, Nav2)',
    summary:
      'The official step-by-step ROS 2 curriculum in Python and C++ for autonomous robots and university competitions.',
    source: 'ROS 2 Official Docs',
    format: 'Docs',
    level: 'Advanced',
    url: 'https://docs.ros.org/en/jazzy/Tutorials.html',
  },
  {
    id: 'opencv-python',
    stage: 'autonomy',
    title: 'OpenCV Python tutorials for Raspberry Pi robot vision',
    summary:
      'Colour blob tracking, ArUco marker detection, lane following and camera calibration on a Raspberry Pi + USB webcam.',
    source: 'OpenCV Official Docs',
    format: 'Docs',
    level: 'Intermediate',
    url: 'https://docs.opencv.org/4.x/d6/d00/tutorial_py_root.html',
    project: ['pan-tilt', 'Pan-tilt camera tracker'],
  },
]

export default function Tutorials() {
  const [stage, setStage] = useState('')
  const [level, setLevel] = useState('')
  const [format, setFormat] = useState('')
  const [q, setQ] = useState('')

  const activeStage = STAGES.find((s) => s.id === stage)
  const query = q.trim().toLowerCase()

  const rows = TUTORIALS.filter(
    (t) =>
      (!stage || t.stage === stage) &&
      (!level || t.level === level) &&
      (!format || t.format === format) &&
      (!query ||
        `${t.title} ${t.summary} ${t.source} ${t.stage} ${t.format} ${t.level}`
          .toLowerCase()
          .includes(query)),
  )

  return (
    <div className="wrap page">
      <div className="tut-hero">
        <h1>Robotics &amp; hardware tutorials</h1>
        <p>
          A complete roadmap from your first breadboard to PID control, custom PCBs, CAD and ROS 2.
          Pick the stage you’re on or search for a topic, software tool or YouTube series.
        </p>
      </div>

      <div className="tut-roadmap" role="group" aria-label="Robotics process stages">
        {STAGES.map((s) => (
          <button
            key={s.id}
            type="button"
            className="tut-stage"
            aria-pressed={stage === s.id}
            onClick={() => setStage((cur) => (cur === s.id ? '' : s.id))}
          >
            <small>{s.step}</small>
            <b>{s.label}</b>
          </button>
        ))}
      </div>

      {activeStage && (
        <div className="notice" style={{ marginBottom: 18 }}>
          <Wrench size={18} />
          <span>
            <strong>
              {activeStage.step} — {activeStage.label}:
            </strong>{' '}
            {activeStage.blurb}
          </span>
        </div>
      )}

      <div className="tut-bar">
        <label className="tut-search">
          <Search />
          <input
            type="search"
            aria-label="Search tutorials"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search ESP32, KiCad, PID, ROS 2, soldering…"
          />
        </label>
        <div className="tut-pills" role="group" aria-label="Filter by format or level">
          {(['', 'YouTube', 'Guide', 'Docs'] as const).map((f) => (
            <button
              key={f || 'all-format'}
              type="button"
              aria-pressed={format === f}
              onClick={() => setFormat(f)}
            >
              {f || 'All formats'}
            </button>
          ))}
          {levels.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={level === l}
              onClick={() => setLevel((cur) => (cur === l ? '' : l))}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="tut-grid">
        {rows.map((t) => {
          const st = STAGES.find((s) => s.id === t.stage)
          return (
            <article key={t.id} className="tut-card">
              <div className="tut-tags">
                <span className={'tut-tag ' + (t.format === 'YouTube' ? 'yt' : 'docs')}>
                  {t.format === 'YouTube' ? <PlayCircle size={13} /> : <BookOpen size={13} />}
                  {t.format}
                </span>
                <span className="tut-tag">{st?.step}</span>
                <span className="tut-tag">{t.level}</span>
              </div>
              <h3>{t.title}</h3>
              <p>{t.summary}</p>
              <span className="tut-source">{t.source}</span>
              <div className="tut-foot">
                <a className="outline" href={t.url} target="_blank" rel="noopener noreferrer">
                  {t.format === 'YouTube' ? 'Watch on YouTube' : 'Open tutorial'}
                  <ArrowUpRight size={15} />
                </a>
                {t.project && (
                  <a className="text" href={'/plan/' + t.project[0]}>
                    Try: {t.project[1]} <ArrowRight size={14} />
                  </a>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {!rows.length && (
        <div className="empty">
          <h3>No tutorials match</h3>
          <p>Try clearing a filter or searching for a broader topic like Arduino, CAD or PID.</p>
          <button
            className="outline"
            onClick={() => {
              setStage('')
              setLevel('')
              setFormat('')
              setQ('')
            }}
          >
            Reset filters
          </button>
        </div>
      )}
    </div>
  )
}
