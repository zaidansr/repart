export type PartId = 'pi' | 'uno' | 'breadboard' | 'esp32' | 'sonar' | 'servo' | 'stepper'

// Facts stay in the main bundle so they read instantly and survive without WebGL.
export const SHOWCASE: { id: PartId; name: string; facts: [string, string, string] }[] = [
  {
    id: 'pi',
    name: 'Raspberry Pi 4',
    facts: [
      'A full Linux computer the size of a bank card.',
      '40 pins for sensors, motors and screens.',
      'Pins use 3.3 V. 5 V can damage them.',
    ],
  },
  {
    id: 'uno',
    name: 'Arduino Uno R3',
    facts: [
      'Starts your program as soon as it has power.',
      'Has 14 digital pins and 6 analog inputs.',
      'Only 2 KB of RAM, yet enough to run a robot.',
    ],
  },
  {
    id: 'breadboard',
    name: 'Breadboard',
    facts: [
      'Build and change circuits with no soldering.',
      'Each short row of five holes is connected inside.',
      'Early ones were real wooden breadboards.',
    ],
  },
  {
    id: 'esp32',
    name: 'ESP32 dev board',
    facts: [
      'Wi-Fi and Bluetooth are built into the chip.',
      'Two cores run at up to 240 MHz.',
      'Deep sleep makes batteries last far longer.',
    ],
  },
  {
    id: 'sonar',
    name: 'Ultrasonic sensor',
    facts: [
      'Measures distance by timing an echo, like a bat.',
      'Its 40 kHz ping is too high for people to hear.',
      'The HC-SR04 reads from about 2 cm to 4 m.',
    ],
  },
  {
    id: 'servo',
    name: 'SG90 micro servo',
    facts: [
      'Turns to the angle you ask for and holds it.',
      'Weighs about 9 g, gears and motor included.',
      'Moves robot arms, pan-tilt mounts and feeders.',
    ],
  },
  {
    id: 'stepper',
    name: 'NEMA 17 stepper',
    facts: [
      'Most take 200 exact steps for each full turn.',
      'The 17 means a faceplate about 1.7 inches wide.',
      'Worth saving from a broken 3D printer.',
    ],
  },
]
