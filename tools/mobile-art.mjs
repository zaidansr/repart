import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const ICON_SVG_PATH = path.join(ROOT, 'public', 'icon.svg');

const BRAND_BG = '#006957';
const BRAND_DOT = '#adf5af';

/**
 * Extract the inner mark elements (path + circle) from public/icon.svg
 * so generated mobile art always stays in sync with the canonical brand SVG.
 */
async function loadBrandMark() {
  const raw = await fs.readFile(ICON_SVG_PATH, 'utf8');
  const pathMatch = raw.match(/<path\b[^>]*\/>/);
  const circleMatch = raw.match(/<circle\b[^>]*\/>/);
  if (!pathMatch || !circleMatch) {
    throw new Error(`Could not extract brand mark from ${ICON_SVG_PATH}`);
  }
  // Optical centering nudge within the 40x40 viewBox:
  // Mark bounds with stroke (~4.3) are x:[7.85..31.15] (cx=19.5), y:[7.85..33.15] (cy=20.5).
  return `<g transform="translate(0.5 -0.5)">${pathMatch[0]}${circleMatch[0]}</g>`;
}

/**
 * Build an SVG string placing the 40x40 brand mark centered inside a width x height canvas.
 * @param {object} opts
 * @param {number} opts.width
 * @param {number} opts.height
 * @param {number} opts.markBox - Size of the 40x40 virtual mark box in canvas pixels.
 * @param {'full' | 'rounded' | 'circle' | 'none'} opts.bgShape
 * @param {string} opts.markSvg
 */
function buildSvg({ width, height, markBox, bgShape, markSvg }) {
  const scale = markBox / 40;
  const tx = (width - markBox) / 2;
  const ty = (height - markBox) / 2;

  let bg = '';
  if (bgShape === 'full') {
    bg = `<rect width="${width}" height="${height}" fill="${BRAND_BG}"/>`;
  } else if (bgShape === 'rounded') {
    const r = Math.round(Math.min(width, height) * 0.22);
    bg = `<rect width="${width}" height="${height}" rx="${r}" ry="${r}" fill="${BRAND_BG}"/>`;
  } else if (bgShape === 'circle') {
    const r = Math.min(width, height) / 2;
    bg = `<circle cx="${width / 2}" cy="${height / 2}" r="${r}" fill="${BRAND_BG}"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
${bg}
<g transform="translate(${tx.toFixed(3)} ${ty.toFixed(3)}) scale(${scale.toFixed(6)})">
${markSvg}
</g>
</svg>`;
}

async function renderPng({ dest, width, height, markBox, bgShape, opaque, markSvg }) {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  const svg = buildSvg({ width, height, markBox, bgShape, markSvg });
  let img = sharp(Buffer.from(svg), { density: 300 }).resize(width, height);
  if (opaque) {
    img = img.flatten({ background: BRAND_BG }).removeAlpha();
  }
  await img.png({ compressionLevel: 9 }).toFile(dest);
}

async function main() {
  const markSvg = await loadBrandMark();

  const androidRes = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
  const iosAssets = path.join(ROOT, 'ios', 'App', 'App', 'Assets.xcassets');
  const playIconDest = path.join(ROOT, 'release', 'assets', 'play-icon.png');

  // 1. Update Android adaptive icon background color resource
  const bgColorXmlPath = path.join(androidRes, 'values', 'ic_launcher_background.xml');
  const bgColorXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${BRAND_BG}</color>
</resources>
`;
  await fs.writeFile(bgColorXmlPath, bgColorXml, 'utf8');

  // 2. Android mipmap launcher icons (legacy, round, adaptive foreground)
  const androidDensities = [
    { dir: 'mipmap-mdpi', legacy: 48, fg: 108 },
    { dir: 'mipmap-hdpi', legacy: 72, fg: 162 },
    { dir: 'mipmap-xhdpi', legacy: 96, fg: 216 },
    { dir: 'mipmap-xxhdpi', legacy: 144, fg: 324 },
    { dir: 'mipmap-xxxhdpi', legacy: 192, fg: 432 },
  ];

  const jobs = [];

  for (const d of androidDensities) {
    const dirPath = path.join(androidRes, d.dir);
    // Legacy rounded-square icon
    jobs.push(
      renderPng({
        dest: path.join(dirPath, 'ic_launcher.png'),
        width: d.legacy,
        height: d.legacy,
        markBox: d.legacy * 0.92,
        bgShape: 'rounded',
        opaque: false,
        markSvg,
      })
    );
    // Legacy round icon
    jobs.push(
      renderPng({
        dest: path.join(dirPath, 'ic_launcher_round.png'),
        width: d.legacy,
        height: d.legacy,
        markBox: d.legacy * 0.88,
        bgShape: 'circle',
        opaque: false,
        markSvg,
      })
    );
    // Adaptive icon foreground (safe zone is inner 66/108 = 61.1%; markBox 64% keeps the R+dot well inside)
    jobs.push(
      renderPng({
        dest: path.join(dirPath, 'ic_launcher_foreground.png'),
        width: d.fg,
        height: d.fg,
        markBox: d.fg * 0.64,
        bgShape: 'none',
        opaque: false,
        markSvg,
      })
    );
  }

  // 3. Android splash screens (opaque full-bleed deep teal)
  const androidSplashes = [
    { dir: 'drawable', width: 480, height: 320 },
    { dir: 'drawable-land-mdpi', width: 480, height: 320 },
    { dir: 'drawable-land-hdpi', width: 800, height: 480 },
    { dir: 'drawable-land-xhdpi', width: 1280, height: 720 },
    { dir: 'drawable-land-xxhdpi', width: 1600, height: 960 },
    { dir: 'drawable-land-xxxhdpi', width: 1920, height: 1280 },
    { dir: 'drawable-port-mdpi', width: 320, height: 480 },
    { dir: 'drawable-port-hdpi', width: 480, height: 800 },
    { dir: 'drawable-port-xhdpi', width: 720, height: 1280 },
    { dir: 'drawable-port-xxhdpi', width: 960, height: 1600 },
    { dir: 'drawable-port-xxxhdpi', width: 1280, height: 1920 },
  ];

  for (const s of androidSplashes) {
    const minDim = Math.min(s.width, s.height);
    jobs.push(
      renderPng({
        dest: path.join(androidRes, s.dir, 'splash.png'),
        width: s.width,
        height: s.height,
        markBox: minDim * 0.34,
        bgShape: 'full',
        opaque: true,
        markSvg,
      })
    );
  }

  // 4. iOS AppIcon (1024x1024, full-bleed, no alpha)
  jobs.push(
    renderPng({
      dest: path.join(iosAssets, 'AppIcon.appiconset', 'AppIcon-512@2x.png'),
      width: 1024,
      height: 1024,
      markBox: 1024 * 0.92,
      bgShape: 'full',
      opaque: true,
      markSvg,
    })
  );

  // 5. iOS Splash screens (2732x2732 universal, full-bleed, no alpha)
  const iosSplashFiles = [
    'splash-2732x2732.png',
    'splash-2732x2732-1.png',
    'splash-2732x2732-2.png',
  ];
  for (const filename of iosSplashFiles) {
    jobs.push(
      renderPng({
        dest: path.join(iosAssets, 'Splash.imageset', filename),
        width: 2732,
        height: 2732,
        markBox: 2732 * 0.24,
        bgShape: 'full',
        opaque: true,
        markSvg,
      })
    );
  }

  // 6. Google Play Store 512x512 icon (full-bleed, no alpha)
  jobs.push(
    renderPng({
      dest: playIconDest,
      width: 512,
      height: 512,
      markBox: 512 * 0.92,
      bgShape: 'full',
      opaque: true,
      markSvg,
    })
  );

  await Promise.all(jobs);
  console.log(`Generated ${jobs.length} mobile art PNGs and updated ic_launcher_background.xml (bg=${BRAND_BG}, dot=${BRAND_DOT}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
