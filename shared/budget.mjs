import { currencyFor } from './regions.mjs'

// Planning allowances in USD per checklist unit, for entry-level compatible parts.
// These are editorial estimates, not a feed of storefront prices. Tools and shipping are excluded.
const unitUSD = {
  uno: 12,
  nano: 6,
  esp: 6,
  esp8266: 4,
  pi: 55,
  pizero: 19,
  pico: 4,
  sd: 7,
  ssd: 35,
  lan: 3,
  'pi-power': 10,
  usb: 3,
  hdmi: 5,
  display: 40,
  'mini-kb': 15,
  oled: 5,
  tft: 9,
  epaper: 23,
  matrix: 8,
  ring: 6,
  leds: 8,
  mirror: 7,
  frame: 15,
  case: 4,
  mount: 2,
  stand: 3,
  base: 6,
  plate: 4,
  wires: 2,
  board: 3,
  level: 1.5,
  power: 8,
  pack: 3,
  lead: 1,
  resistors: 2,
  servo: 5,
  stepper: 6,
  driver: 3,
  nema: 12,
  dc: 3,
  wheel: 1.5,
  dual: 4,
  pwm: 5,
  bracket: 3,
  pulley: 4,
  bearing: 5,
  'mecanum-wheel': 5,
  stepper28: 4,
  pen: 2,
  solar: 8,
  'sd-mod': 2,
  pump: 4,
  'pump-driver': 2,
  tank: 3,
  soil: 3,
  fan: 5,
  guard: 1.5,
  carbon: 4,
  switch: 0.5,
  keycap: 0.4,
  encoder: 2,
  pad: 12,
  buttons: 0.5,
  pot: 1,
  speaker: 5,
  amp: 6,
  dac: 4,
  jack: 1.5,
  footswitch: 4,
  piezo: 0.75,
  buzzer: 1,
  'mic-analog': 4,
  webcam: 16,
  rtc: 3,
  humidity: 5,
  ultrasonic: 2.5,
  pir: 2,
  imu: 4,
  bme: 9,
  co2: 42,
  ir: 4,
  irrx: 2,
  reed: 1.5,
  rfid: 4,
  flex: 11,
  tds: 13,
  ds18b20: 4,
  ina219: 4,
  gps: 10,
  uv: 9,
  max30102: 5,
  lora: 10,
  antenna: 4,
  loadcell: 7,
  buck: 13,
  banana: 1.5,
  zif: 2,
  clips: 5,
  adc: 4,
  opamp: 1.5,
  glove: 3,
  stencil: 5,
  panel: 4,
  regulator: 3,
  glass: 4,
}
const variants = {
  arm: { power: 12 },
  arcade: { case: 20, power: 12 },
  'photo-frame': { frame: 8, epaper: 65 },
  balancer: { pack: 22, wheel: 4 },
  hexapod: { servo: 6, power: 15, mount: 10 },
  'sumo-bot': { dc: 7, wheel: 4, ir: 1.5 },
  'smart-blinds': { power: 12, driver: 6 },
  'rfid-lock': { servo: 8 },
  'guitar-pedal': { case: 10 },
  'magic-mirror': { display: 50, mount: 12 },
  cyberdeck: { power: 20, case: 12, display: 50 },
  'bench-psu': { power: 18, case: 8 },
  'bike-tail': { leds: 3 },
  'gps-tracker': { pack: 12 },
  'word-clock': { leds: 14, case: 9 },
}

// Selected regional reference prices checked 30–31 Dec 2026. A local reference replaces
// the USD allowance only when it describes the same part in that country's currency.
export const localReferences = {
  US: {
    esp: [
      7.99,
      'Micro Center',
      'https://www.microcenter.com/product/704601/esp32-wroom-core-board-with-usb-c-wifi-bluetooth-dual-core-microcontroller-for-arduino',
    ],
    pico: [4, 'Adafruit', 'https://www.adafruit.com/product/4864'],
    pizero: [19.05, 'Adafruit', 'https://www.adafruit.com/product/5291'],
    bme: [
      16.95,
      'SparkFun',
      'https://www.sparkfun.com/sparkfun-atmospheric-sensor-breakout-bme280-qwiic.html',
    ],
  },
  GB: {
    pico: [3.8, 'The Pi Hut', 'https://thepihut.com/products/raspberry-pi-pico'],
    pizero: [14.4, 'The Pi Hut', 'https://thepihut.com/products/raspberry-pi-zero-2'],
  },
  SG: {
    esp: [10.36, 'Cytron', 'https://sg.cytron.io/c-wifi/p-nodemcu-esp32-with-expansion-board'],
    pico: [6.43, 'Cytron', 'https://sg.cytron.io/p-raspberry-pi-pico-board'],
    pizero: [26.75, 'Cytron', 'https://sg.cytron.io/p-raspberry-pi-zero-2-w'],
  },
  IN: {
    esp: [447, 'FlyRobo', 'https://www.flyrobo.in/esp32-development-board-with-type-c-and-ch340'],
    pico: [422, 'Robu', 'https://robu.in/product-category/raspberry-pi-pico/'],
  },
  DE: {
    esp: [6.8, 'BerryBase', 'https://www.berrybase.de/esp32-nodemcu-development-board'],
  },
  AU: { pico: [6.6, 'Core Electronics', 'https://core-electronics.com.au/raspberry-pi-pico.html'] },
  CA: {
    esp: [12.99, 'Canada Robotix', 'https://www.canadarobotix.com/products/2594'],
    pico: [6.94, 'RobotShop', 'https://ca.robotshop.com/products/raspberry-pi-pico'],
  },
}

export function convert(value, from, to, rates) {
  if (
    !Number.isFinite(value) ||
    value < 0 ||
    !Object.hasOwn(rates, from) ||
    !Object.hasOwn(rates, to)
  )
    return null
  if (
    !Number.isFinite(rates[from]) ||
    rates[from] <= 0 ||
    !Number.isFinite(rates[to]) ||
    rates[to] <= 0
  )
    return null
  const result = from === to ? value : value * (rates[to] / rates[from])
  return Number.isFinite(result) ? result : null
}

export function createBudget(country, rates) {
  const currency = currencyFor(country)
  const locale = country ? 'en-' + country : 'en'
  const options = { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }
  const unit = new Intl.NumberFormat(locale, options)
  const digits = unit.resolvedOptions().maximumFractionDigits ?? 2
  const factor = 10 ** digits
  const round = (n) => Math.round((n + Number.EPSILON) * factor) / factor
  const whole = new Intl.NumberFormat(locale, {
    ...options,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
  const money = (n) => (Number.isInteger(round(n)) ? whole : unit).format(n)
  const convertQuote = (lead) => convert(lead.price, lead.currency || 'SGD', currency, rates)
  const line = (item, template, links) => {
    const key = item.key
    const reference = localReferences[country]?.[key]
    const base = variants[template]?.[key] ?? unitUSD[key]
    const converted = reference?.[0] ?? convert(base, 'USD', currency, rates)
    const allowance = converted === null ? null : round(converted)
    const selected = links?.[key]?.find((lead) => lead.chosen)
    const selectedPrice = selected ? convertQuote(selected) : null
    const quote = selectedPrice === null ? null : round(selectedPrice)
    const price = quote ?? allowance
    const missing = Math.max(0, item.qty - item.have)
    return {
      allowance,
      reference,
      quote,
      missing,
      price,
      cost: price === null ? null : round(price * missing),
      owned: allowance === null ? 0 : round(allowance * Math.min(item.have, item.qty)),
    }
  }
  const estimate = (plan) => {
    let cost = 0,
      owned = 0,
      quoted = 0,
      unpriced = 0,
      priced = 0
    for (const item of plan.items) {
      const result = line(item, plan.template || plan.id, plan.links)
      owned += result.owned
      if (!result.missing) continue
      if (result.cost === null) unpriced++
      else {
        cost += result.cost
        priced++
        if (result.quote !== null) quoted++
      }
    }
    return { cost: round(cost), owned: round(owned), quoted, unpriced, priced }
  }
  return { currency, digits, round, money, convertQuote, line, estimate }
}
