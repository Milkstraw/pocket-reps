// Draws the app icon (warm canvas, white block with ink border and hard shadow,
// yellow square with an ink edge) as PNGs using only node stdlib. Run: npm run icons
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const C = { ground: [0xf7, 0xf4, 0xee], ink: [0x1a, 0x1a, 0x1a], paper: [0xff, 0xff, 0xff], yellow: [0xff, 0xd8, 0x4d] }
// Shapes in a 64-unit grid, painted in order (same as favicon.svg)
const shapes = [
  [0, 0, 64, 64, C.ground],
  [18, 18, 34, 34, C.ink], // shadow
  [10, 10, 38, 38, C.ink], // border
  [14, 14, 30, 30, C.paper],
  [19, 19, 20, 20, C.ink],
  [21, 21, 16, 16, C.yellow],
]

function png(size) {
  const raw = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) * 64 / size, v = (y + 0.5) * 64 / size
      let c = C.ground
      for (const [sx, sy, w, h, col] of shapes) if (u >= sx && u < sx + w && v >= sy && v < sy + h) c = col
      raw.set(c, y * (size * 3 + 1) + 1 + x * 3)
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
    const td = Buffer.concat([Buffer.from(type), data])
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
    return Buffer.concat([len, td, crc])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

function crc32(buf) {
  let c = ~0
  for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)) }
  return ~c >>> 0
}

for (const [name, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) writeFileSync(`public/${name}`, png(size))
