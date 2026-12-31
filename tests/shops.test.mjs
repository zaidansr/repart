import test from 'node:test'
import assert from 'node:assert/strict'
import { marketplace, validatedLink } from '../shared/shops.mjs'

test('marketplace builds encoded SG search URLs for all four shops', () => {
  const links = marketplace('  ESP32 DevKit + USB-C  ')
  assert.equal(links.carousell, 'https://www.carousell.sg/search/ESP32%20DevKit%20%2B%20USB-C/')
  assert.equal(
    links.facebook,
    'https://www.facebook.com/marketplace/singapore/search/?query=ESP32%20DevKit%20%2B%20USB-C',
  )
  assert.equal(links.shopee, 'https://shopee.sg/search?keyword=ESP32%20DevKit%20%2B%20USB-C')
  assert.equal(links.amazon, 'https://www.amazon.sg/s?k=ESP32%20DevKit%20%2B%20USB-C')
})

test('validatedLink accepts valid HTTPS Carousell, Facebook, Shopee SG, and Amazon.sg product/share links', () => {
  const valid = [
    'https://www.carousell.sg/p/esp32-devkit-123456789/',
    'https://carousell.app.link/abc123XYZ',
    'https://www.facebook.com/marketplace/item/123456789012345/',
    'https://m.facebook.com/share/1AbCdEfGh/',
    'https://shopee.sg/ESP32-DevKit-V1-i.123456.789012345',
    'https://shopee.com.my/ESP32-i.123.456',
    'https://www.amazon.com/dp/B08N5WRWNW',
    'https://www.shopee.sg/product/123456/789012345',
    'https://s.shopee.sg/9f1Ab2Cd3E',
    'https://shp.ee/abcd1234',
    'https://www.amazon.sg/dp/B08N5WRWNW',
    'https://www.amazon.sg/ESP32-Board/dp/B08N5WRWNW/ref=sr_1_1',
    'https://m.amazon.sg/gp/aw/d/B08N5WRWNW',
    'https://www.amazon.sg/gp/product/B08N5WRWNW',
    'https://amzn.asia/d/0a1b2c3d',
  ]
  for (const url of valid) {
    assert.equal(validatedLink(url), new URL(url).href, `expected valid: ${url}`)
  }
})

test('validatedLink rejects non-HTTPS, unrecognized stores, search/homepages, credentials, ports, and invalid URLs', () => {
  const invalid = [
    '',
    'not-a-url',
    'http://shopee.sg/ESP32-i.123.456',
    'http://www.amazon.sg/dp/B08N5WRWNW',
    'https://user:pass@shopee.sg/ESP32-i.123.456',
    'https://www.amazon.sg:8443/dp/B08N5WRWNW',
    'https://shopee.sg/',
    'https://shopee.sg/search?keyword=esp32',
    'https://shopee.sg/shop/123456',
    'https://shopee.com.my/search?keyword=ESP32',
    'https://s.shopee.sg/',
    'https://www.amazon.sg/',
    'https://www.amazon.sg/s?k=esp32',
    'https://www.amazon.com.example.com/dp/B08N5WRWNW',
    'https://www.amazon.sg/dp/SHORT',
    'https://amzn.asia/d/',
    'https://evil.example/shopee.sg/ESP32-i.123.456',
  ]
  for (const url of invalid) {
    assert.equal(validatedLink(url), '', `expected rejected: ${url}`)
  }
})
