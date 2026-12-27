import { crc32, deflateSync } from 'node:zlib';

/** An image as rows of palette characters. `.` is transparent. */
export type Grid = readonly string[];

/** One palette for everything, so that characters and places look like one world. */
export const PALETTE: Record<string, string> = {
  k: '#1f1a2e',
  w: '#f6efdc',
  s: '#d4c3a3',
  f: '#f0c79a',
  m: '#e58fa0',
  r: '#c8483f',
  R: '#8a2b37',
  o: '#e08a3c',
  O: '#a85a2a',
  y: '#f2cc5b',
  g: '#6fae55',
  G: '#3d7347',
  b: '#5688cc',
  B: '#2e4b8a',
  t: '#5cc4b0',
  T: '#2b7572',
  p: '#8d63b8',
  P: '#573a80',
  n: '#8b5a3a',
  N: '#573626',
  e: '#a19eb0',
  E: '#66627c',
  d: '#332c4a',
  // Skin in shade, and a darker skin with its shade.
  a: '#c98d68',
  q: '#a86f4a',
  Q: '#7d4c33',
  // Blond in shade, indigo, polished steel, and dark pink.
  Y: '#c08f35',
  v: '#43508f',
  V: '#2a3163',
  l: '#d3dbe6',
  M: '#a84f6d',
  // Sky, distant mountains and snow.
  u: '#6c9fd4',
  U: '#8fbde2',
  W: '#c3dfec',
  9: '#6478a3',
  0: '#8799bd',
  // Paving and grass, kept low in contrast so that characters stand out.
  1: '#b9a98c',
  2: '#a9987b',
  3: '#8f7f66',
  6: '#6d9a50',
  7: '#557d42',
  8: '#86b061',
  // Castle stone, from lit to shaded.
  4: '#a9afc0',
  5: '#7f869c',
};

/** Splits a drawing into rows, and rejects one whose rows differ in width. */
export function grid(drawing: string): Grid {
  const rows = drawing.trim().split(/\s+/);
  const width = rows[0]?.length;
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Row ${y} is ${row.length} wide, not ${width}`);
    for (const char of row) {
      if (char !== '.' && !PALETTE[char]) throw new Error(`Row ${y}: no colour named ${char}`);
    }
  });
  return rows;
}

/** Completes a front view drawn as its left half. */
export const mirror = (half: Grid): Grid => half.map((row) => row + [...row].reverse().join(''));

/** A surface to paint on. Anything outside it is clipped. */
export class Canvas {
  readonly width: number;
  readonly height: number;
  readonly #cells: string[];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.#cells = Array<string>(width * height).fill('.');
  }

  set(x: number, y: number, color: string): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || color === '.') return;
    this.#cells[y * this.width + x] = color;
  }

  rect(x: number, y: number, width: number, height: number, color: string): void {
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) this.set(x + dx, y + dy, color);
    }
  }

  draw(image: Grid, x: number, y: number): void {
    image.forEach((row, dy) => [...row].forEach((color, dx) => this.set(x + dx, y + dy, color)));
  }

  toGrid(): Grid {
    return Array.from({ length: this.height }, (_, y) =>
      this.#cells.slice(y * this.width, (y + 1) * this.width).join(''),
    );
  }

  toPng(): Buffer {
    const rowBytes = this.width * 4 + 1;
    const raw = Buffer.alloc(rowBytes * this.height);
    this.#cells.forEach((color, index) => {
      const hex = PALETTE[color];
      if (!hex) return;
      const x = index % this.width;
      const y = Math.floor(index / this.width);
      raw.writeUInt32BE(Number.parseInt(`${hex.slice(1)}ff`, 16), y * rowBytes + 1 + x * 4);
    });
    const header = Buffer.alloc(13);
    header.writeUInt32BE(this.width, 0);
    header.writeUInt32BE(this.height, 4);
    header.set([8, 6], 8); // 8 bits per channel, RGBA
    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]);
  }
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}
