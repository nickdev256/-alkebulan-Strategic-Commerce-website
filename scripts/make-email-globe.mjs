// Generates public/images/email/globe.gif: a rotating gold wire-frame globe
// with an orbiting light, drawn on the navy email header colour (#071426).
//
// Email apps strip CSS animation and most don't show SVG, so an animated GIF
// is the reliable way to show motion. Outlook desktop shows the first frame.
//
// Run:  node scripts/make-email-globe.mjs
// No dependencies: includes a tiny GIF89a encoder.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../public/images/email/globe.gif'
);

const SIZE = 144;          // pixels (shown at 72px in the email = sharp on retina)
const SUPER = 3;           // supersampling for smooth edges
const FRAMES = 36;
const DELAY_CS = 7;        // centiseconds per frame (~2.5s loop)
const GRID_DEG = 30;       // meridian spacing; the globe turns one spacing per loop

const BG = [7, 20, 38];           // #071426 navy email header
const GOLD = [216, 182, 106];     // #d8b66a
const LIGHT = [255, 240, 196];    // highlight for the orbit light

// ---------- palette: bg -> gold (48 steps), gold -> light (16 steps) ----------
const palette = [];
const lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
for (let i = 0; i < 48; i += 1) palette.push(lerp(BG, GOLD, i / 47));
for (let i = 1; i <= 16; i += 1) palette.push(lerp(GOLD, LIGHT, i / 16));

// level in [0, 1] = bg..gold, (1, 2] = gold..light
const toIndex = (level) => {
  const v = Math.max(0, Math.min(2, level));
  return v <= 1 ? Math.round(v * 47) : 47 + Math.round((v - 1) * 16);
};

// ---------- drawing ----------
const R = 0.6;                       // globe radius (fraction of half-size)
const ORBIT_RX = 0.93;
const ORBIT_RY = 0.26;
const ORBIT_TILT = (-18 * Math.PI) / 180;
const DEG = Math.PI / 180;

// Angular distance (radians) from the nearest grid line.
const gridDistance = (angle, spacing) => {
  const s = spacing * DEG;
  const m = ((angle % s) + s) % s;
  return Math.min(m, s - m);
};

const sampleGlobe = (x, y, rotation) => {
  // x, y in [-1, 1]; returns brightness 0..1
  const r2 = (x * x + y * y) / (R * R);
  const edge = Math.abs(Math.sqrt(x * x + y * y) - R);

  // Rim of the globe
  let level = edge < 0.022 ? 0.95 : 0;

  if (r2 >= 1) return level;

  // Subtle body shading (lit from the upper left)
  const nx = x / R;
  const ny = y / R;
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  level = Math.max(level, 0.05 + 0.1 * Math.max(0, -0.5 * nx - 0.5 * ny + 0.7 * nz));

  const line = (px, py, pz, strength) => {
    const lat = Math.asin(-py);
    const lon = Math.atan2(px, pz) + rotation;
    const width = 0.045;
    // Scale meridian distance by cos(lat) so lines keep an even width.
    const dLat = gridDistance(lat, GRID_DEG);
    const dLon = gridDistance(lon, GRID_DEG) * Math.cos(lat);
    const d = Math.min(dLat, dLon);
    return d < width ? strength * (1 - d / width) ** 0.6 : 0;
  };

  // Lines on the back of the globe (faint), then the front (bright)
  level = Math.max(level, line(nx, ny, -nz, 0.32));
  level = Math.max(level, line(nx, ny, nz, 0.95));

  // Equator a little brighter
  if (Math.abs(ny) < 0.02 && nz > 0) level = Math.max(level, 1);

  return level;
};

const sampleOrbit = (x, y, dotAngle, globeLevel) => {
  // Rotate into the orbit's frame
  const cx = x * Math.cos(-ORBIT_TILT) - y * Math.sin(-ORBIT_TILT);
  const cy = x * Math.sin(-ORBIT_TILT) + y * Math.cos(-ORBIT_TILT);

  const e = (cx * cx) / (ORBIT_RX * ORBIT_RX) + (cy * cy) / (ORBIT_RY * ORBIT_RY);
  const insideGlobe = x * x + y * y < R * R;
  const behind = cy < 0; // upper half of the ellipse passes behind the globe

  let level = 0;

  // Thin orbit ring (hidden where it passes behind the globe)
  if (Math.abs(e - 1) < 0.06 && !(behind && insideGlobe)) {
    level = 0.55 * (1 - Math.abs(e - 1) / 0.06);
  }

  // Travelling light with a soft glow
  const dx = cx - ORBIT_RX * Math.cos(dotAngle);
  const dy = cy - ORBIT_RY * Math.sin(dotAngle);
  const dist = Math.sqrt(dx * dx + dy * dy);
  const dotBehind = Math.sin(dotAngle) < 0 && (
    (ORBIT_RX * Math.cos(dotAngle)) ** 2 + (ORBIT_RY * Math.sin(dotAngle)) ** 2 < R * R
  );
  if (!dotBehind) {
    if (dist < 0.05) level = Math.max(level, 2);
    else if (dist < 0.16) level = Math.max(level, 1.1 * (1 - (dist - 0.05) / 0.11));
  }

  return Math.max(globeLevel, level);
};

const renderFrame = (frame) => {
  const rotation = (frame / FRAMES) * GRID_DEG * DEG;
  const dotAngle = (frame / FRAMES) * Math.PI * 2;
  const pixels = new Uint8Array(SIZE * SIZE);

  for (let py = 0; py < SIZE; py += 1) {
    for (let px = 0; px < SIZE; px += 1) {
      let sum = 0;
      for (let sy = 0; sy < SUPER; sy += 1) {
        for (let sx = 0; sx < SUPER; sx += 1) {
          const x = ((px + (sx + 0.5) / SUPER) / SIZE) * 2 - 1;
          const y = ((py + (sy + 0.5) / SUPER) / SIZE) * 2 - 1;
          sum += sampleOrbit(x, y, dotAngle, sampleGlobe(x, y, rotation));
        }
      }
      pixels[py * SIZE + px] = toIndex(sum / (SUPER * SUPER));
    }
  }

  return pixels;
};

// ---------- minimal GIF89a encoder ----------
const lzwEncode = (indices, minCodeSize) => {
  const clear = 1 << minCodeSize;
  const end = clear + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = end + 1;
  let dict = new Map();

  const out = [];
  let bitBuffer = 0;
  let bitCount = 0;
  const write = (code) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      out.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  write(clear);
  let prefix = indices[0];

  for (let i = 1; i < indices.length; i += 1) {
    const k = indices[i];
    const key = prefix * 256 + k;
    const existing = dict.get(key);

    if (existing !== undefined) {
      prefix = existing;
      continue;
    }

    write(prefix);

    if (nextCode < 4096) {
      dict.set(key, nextCode);
      nextCode += 1;
      if (nextCode > 1 << codeSize && codeSize < 12) codeSize += 1;
    } else {
      write(clear);
      dict = new Map();
      codeSize = minCodeSize + 1;
      nextCode = end + 1;
    }

    prefix = k;
  }

  write(prefix);
  write(end);
  if (bitCount > 0) out.push(bitBuffer & 0xff);

  // Split into sub-blocks of at most 255 bytes
  const blocks = [];
  for (let i = 0; i < out.length; i += 255) {
    const chunk = out.slice(i, i + 255);
    blocks.push(chunk.length, ...chunk);
  }
  blocks.push(0);
  return blocks;
};

const bytes = [];
const push = (...values) => bytes.push(...values);
const word = (n) => [n & 0xff, (n >> 8) & 0xff];

// Header + logical screen descriptor with a 64-colour global table
push(...Buffer.from('GIF89a'));
push(...word(SIZE), ...word(SIZE), 0xf5, 0, 0); // 0xf5: global table, 6 bits/colour (64)
for (const [r, g, b] of palette) push(r, g, b);

// Loop forever (NETSCAPE2.0 extension)
push(0x21, 0xff, 0x0b, ...Buffer.from('NETSCAPE2.0'), 0x03, 0x01, 0, 0, 0);

for (let frame = 0; frame < FRAMES; frame += 1) {
  // Graphic control extension: delay, no transparency
  push(0x21, 0xf9, 0x04, 0x00, ...word(DELAY_CS), 0x00, 0x00);
  // Image descriptor (full frame, no local colour table)
  push(0x2c, ...word(0), ...word(0), ...word(SIZE), ...word(SIZE), 0x00);
  push(6, ...lzwEncode(renderFrame(frame), 6));
}

push(0x3b);

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, Buffer.from(bytes));
console.log(`Wrote ${OUT} (${(bytes.length / 1024).toFixed(1)} KB, ${FRAMES} frames)`);
