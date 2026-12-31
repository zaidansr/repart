// Keep ids in step with chatRooms in shared/rules.mjs.
export const ROOMS = [
  { id: 'general', name: 'General', blurb: 'Say hi, share what you’re building and ask anything.' },
  { id: 'wiring', name: 'Wiring & power', blurb: 'Brownouts, batteries, regulators and motor drivers.' },
  { id: 'code', name: 'Code & firmware', blurb: 'Arduino, ESP32, Pico, CircuitPython and libraries.' },
  { id: 'salvage', name: 'Salvage & parts', blurb: 'What to pull from old devices and where to find parts.' },
  { id: 'cad', name: 'CAD & 3D printing', blurb: 'Enclosures, tolerances and mounting brackets.' },
  { id: 'show', name: 'Show & tell', blurb: 'Finished a build? Tell people how it went.' },
] as const

export const roomName = (id: string) => ROOMS.find((r) => r.id === id)?.name
