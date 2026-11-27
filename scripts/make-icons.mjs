// Generates public/icon-192.png and public/icon-512.png with zero dependencies.
// Design: dark rounded square, play triangle with TikTok-style cyan/pink offset.
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const BG = [0x0f, 0x0f, 0x14];
const CYAN = [0x25, 0xf4, 0xee];
const PINK = [0xfe, 0x2c, 0x55];
const WHITE = [0xff, 0xff, 0xff];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function inTriangle(px, py, cx, cy, s) {
  // Right-pointing triangle centred near (cx, cy), size s.
  const ax = cx - s * 0.38, ay = cy - s * 0.45;
  const bx = cx - s * 0.38, by = cy + s * 0.45;
  const qx = cx + s * 0.48, qy = cy;
  const d = (x1, y1, x2, y2, x3, y3) => (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
  const d1 = d(px, py, ax, ay, bx, by), d2 = d(px, py, bx, by, qx, qy), d3 = d(px, py, qx, qy, ax, ay);
  const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(neg && pos);
}

function make(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const c = size / 2, tri = size * 0.42, off = size * 0.03;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let col = BG;
      if (inTriangle(x, y, c - off, c - off, tri)) col = CYAN;
      if (inTriangle(x, y, c + off, c + off, tri)) col = PINK;
      if (inTriangle(x, y, c, c, tri)) col = WHITE;
      const i = y * (size * 3 + 1) + 1 + x * 3;
      raw[i] = col[0]; raw[i + 1] = col[1]; raw[i + 2] = col[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

for (const s of [192, 512]) {
  writeFileSync(new URL(`../public/icon-${s}.png`, import.meta.url), make(s));
  console.log(`public/icon-${s}.png written`);
}
