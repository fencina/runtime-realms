import { Canvas, grid, type Grid } from './pixels.ts';

/** Item baskets, from a light one to a full one. 10 by 9. */
export const baskets: Grid[] = [
  grid(`
    ..........
    ..........
    ...kkkk...
    ..k....k..
    ..k....k..
    .kkkkkkkk.
    .knsnsnsk.
    .kNnNnNnk.
    ..kkkkkk..`),
  grid(`
    ..........
    ..kk.kkk..
    .krrkyyyk.
    .krrkyyyk.
    .krrkyyyk.
    .kkkkkkkk.
    .knsnsnsk.
    .kNnNnNnk.
    ..kkkkkk..`),
  grid(`
    ..kkk.kk..
    .kgggkook.
    kkgggkookk
    krkkkyybbk
    krrkyyybbk
    kkkkkkkkkk
    .knsnsnsk.
    .kNnNnNnk.
    ..kkkkkk..`),
];

/** Signs over a customer's head: a coin per charge, an alarm, and waiting for the confirm. 9 by 9. */
export const signs: Grid[] = [
  grid(`
    .........
    ..kkkkk..
    .kyyyyyk.
    .kywwyok.
    .kywyyok.
    .kywyyok.
    .kyyyook.
    ..kkkkk..
    .........`),
  grid(`
    ..kkkkk..
    .kwwrwwk.
    .kwwrwwk.
    .kwwrwwk.
    .kwwwwwk.
    .kwwrwwk.
    ..kkkkk..
    ....k....
    .........`),
  grid(`
    ..kkkkk..
    .kwwwwwk.
    .kwwwwwk.
    .kkwkwkk.
    .kwwwwwk.
    .kwwwwwk.
    ..kkkkk..
    ....k....
    .........`),
  // Dizzy stars, for a shopkeeper whose process was killed.
  grid(`
    .........
    .y.....y.
    yyy...yyy
    .y..y..y.
    ...yyy...
    ....y....
    .y.....y.
    yyy...yyy
    .y.....y.`),
];

export const STALL = { width: 48, height: 40, counter: 13 };

/** The awning and the dark inside of a stall. The shopkeeper stands in front of this. */
function stall(cloth: string, shade: string, inside: string): Canvas {
  const canvas = new Canvas(STALL.width, STALL.height);
  const bottom = STALL.height - STALL.counter;
  canvas.rect(3, 6, 42, bottom, 'k');
  canvas.rect(4, 8, 40, bottom - 2, 'N');
  canvas.rect(7, 8, 34, bottom - 2, inside);
  canvas.rect(1, 0, 46, 9, 'k');
  for (let x = 2; x < 46; x++) {
    const stripe = Math.floor((x - 2) / 4) % 2 === 0;
    canvas.rect(x, 1, 1, 6, stripe ? cloth : 'w');
    canvas.rect(x, 6, 1, 1, stripe ? shade : 's');
    // Scalloped edge.
    const along = (x - 2) % 4;
    const drop = along === 0 || along === 3 ? 8 : 9;
    canvas.rect(x, 7, 1, drop - 7, stripe ? shade : 's');
    canvas.set(x, drop, 'k');
  }
  return canvas;
}

/** Open in three colours, then closed for the day, then abandoned. */
export const stalls: Canvas[] = [
  stall('p', 'P', 'd'),
  stall('g', 'G', 'd'),
  stall('b', 'B', 'd'),
  closed(),
  stall('e', 'E', 'k'),
];

function closed(): Canvas {
  const canvas = stall('n', 'N', 'n');
  for (let y = 11; y < STALL.height - STALL.counter; y += 3) canvas.rect(7, y, 34, 1, 'N');
  return canvas;
}

export function counter(): Canvas {
  const canvas = new Canvas(STALL.width, STALL.counter);
  canvas.rect(0, 0, STALL.width, STALL.counter, 'k');
  canvas.rect(1, 1, 46, 3, 'o');
  canvas.rect(1, 1, 46, 1, 'f');
  canvas.rect(2, 5, 44, 7, 'n');
  for (let x = 12; x < 46; x += 11) canvas.rect(x, 5, 1, 7, 'N');
  canvas.rect(2, 11, 44, 1, 'N');
  return canvas;
}

/** A cottage with a steep thatched or tiled roof. */
function cottage(canvas: Canvas, x: number, base: number, roof: string, shade: string): void {
  const width = 34;
  const eaves = base - 15;
  for (let row = 0; row < 16; row++) {
    const inset = Math.round((15 - row) * 0.8);
    canvas.rect(x + inset - 3, eaves - 14 + row, width - inset * 2 + 6, 1, 'k');
    if (row > 0 && row < 15) {
      const tiles = row % 3 === 0 ? shade : roof;
      canvas.rect(x + inset - 2, eaves - 14 + row, width - inset * 2 + 4, 1, tiles);
    }
  }
  canvas.rect(x, eaves + 2, width, 13, 'k');
  canvas.rect(x + 1, eaves + 2, width - 2, 12, 's');
  canvas.rect(x + 1, eaves + 2, width - 2, 1, '3');
  for (const beam of [1, 12, 21, width - 3]) canvas.rect(x + beam, eaves + 2, 2, 12, 'n');
  canvas.rect(x + 14, eaves + 5, 7, 9, 'k');
  canvas.rect(x + 15, eaves + 6, 5, 8, 'N');
  canvas.set(x + 18, eaves + 10, 'y');
  for (const window of [5, 25]) {
    canvas.rect(x + window - 1, eaves + 5, 6, 6, 'k');
    canvas.rect(x + window, eaves + 6, 4, 4, 'y');
    canvas.rect(x + window + 2, eaves + 6, 1, 4, 'O');
  }
  canvas.rect(x + 24, eaves - 14, 5, 8, 'k');
  canvas.rect(x + 25, eaves - 13, 3, 7, '5');
}

/** A block of castle stone: lit from the left, with scattered brick marks and battlements. */
function keep(canvas: Canvas, x: number, top: number, width: number, base: number): void {
  canvas.rect(x, top, width, base - top, 'k');
  canvas.rect(x + 1, top + 1, width - 2, base - top - 1, '4');
  canvas.rect(x + 1, top + 1, 1, base - top - 1, 'l');
  const shaded = Math.max(2, Math.floor(width / 4));
  canvas.rect(x + width - 1 - shaded, top + 1, shaded, base - top - 1, '5');
  for (let y = top + 4, row = 0; y < base - 1; y += 4, row++) {
    for (let brick = 3 + ((row * 5) % 7); brick < width - 5; brick += 9) {
      canvas.rect(x + brick, y, 3, 1, '5');
    }
  }
  for (let merlon = -1; merlon < width; merlon += 5) {
    canvas.rect(x + merlon, top - 4, 4, 5, 'k');
    canvas.rect(x + merlon + 1, top - 3, 2, 4, merlon + 4 > width - shaded ? '5' : '4');
  }
  canvas.rect(x, top + 1, width, 1, '5');
}

function spire(canvas: Canvas, x: number, top: number, width: number, base: number): void {
  keep(canvas, x, top, width, base);
  const height = width + 3;
  for (let row = 0; row < height; row++) {
    const half = Math.round(((row + 1) / height) * (width / 2 + 1));
    const middle = x + Math.floor(width / 2);
    canvas.rect(middle - half - 1, top - height + row, half * 2 + 2, 1, 'k');
    canvas.rect(middle - half, top - height + row, half, 1, 'b');
    canvas.rect(middle, top - height + row, half, 1, 'B');
  }
  canvas.rect(x - 2, top, width + 4, 1, 'k');
}

function slit(canvas: Canvas, x: number, y: number): void {
  canvas.rect(x - 1, y, 4, 6, 'k');
  canvas.rect(x, y + 1, 2, 4, 'y');
}

function pennant(canvas: Canvas, x: number, y: number): void {
  canvas.rect(x, y, 1, 9, 'k');
  canvas.rect(x + 1, y, 7, 2, 'r');
  canvas.rect(x + 1, y + 2, 5, 1, 'R');
}

function banner(canvas: Canvas, x: number, y: number): void {
  canvas.rect(x, y, 7, 13, 'k');
  canvas.rect(x + 1, y, 5, 11, 'r');
  canvas.rect(x + 5, y, 1, 11, 'R');
  canvas.rect(x + 3, y + 2, 1, 6, 'y');
  canvas.rect(x + 2, y + 4, 3, 1, 'y');
  canvas.set(x + 3, y + 11, 'k');
  canvas.set(x + 3, y + 12, '.');
}

function castle(canvas: Canvas, x: number, base: number): void {
  spire(canvas, x + 24, base - 48, 13, base);
  spire(canvas, x + 57, base - 48, 13, base);
  pennant(canvas, x + 30, base - 72);
  pennant(canvas, x + 63, base - 72);
  keep(canvas, x + 32, base - 39, 30, base);
  slit(canvas, x + 40, base - 33);
  slit(canvas, x + 52, base - 33);
  keep(canvas, x + 6, base - 23, 82, base);
  spire(canvas, x, base - 32, 14, base);
  spire(canvas, x + 80, base - 32, 14, base);
  slit(canvas, x + 27, base - 40);
  slit(canvas, x + 65, base - 40);
  slit(canvas, x + 6, base - 25);
  slit(canvas, x + 86, base - 25);
  banner(canvas, x + 24, base - 18);
  banner(canvas, x + 63, base - 18);
  // The gatehouse, with its portcullis down.
  canvas.rect(x + 37, base - 17, 20, 17, 'k');
  canvas.rect(x + 39, base - 19, 16, 3, 'k');
  canvas.rect(x + 39, base - 16, 16, 16, 'N');
  for (let bar = 41; bar < 55; bar += 4) canvas.rect(x + bar, base - 16, 1, 16, 'k');
  for (const y of [12, 7, 2]) canvas.rect(x + 39, base - y, 16, 1, 'k');
}

const PINE = grid(`
  ......kk......
  .....kGGk.....
  .....kgGk.....
  ....kggGGk....
  ...kkgGGGkk...
  ....kggGGk....
  ...kgggGGGk...
  ..kkggGGGGkk..
  ...kgggGGGk...
  ..kgggGGGGGk..
  .kggggGGGGGGk.
  .kkkkkkkkkkkk.
  .....knNk.....
  .....knNk.....
  .....kkkk.....`);

const POST = grid(`
  .kk.
  kyyk
  .kk.
  .nN.
  .nN.
  .nN.
  .nN.
  kkkk`);

/** A pseudo-random number that is the same in every build. */
const scatter = (x: number, y: number) => ((x * 73 + y * 179 + x * y * 7) % 97) / 97;

function landscape(canvas: Canvas): void {
  canvas.rect(0, 0, 320, 18, 'u');
  canvas.rect(0, 18, 320, 14, 'U');
  canvas.rect(0, 32, 320, 20, 'W');
  // The bands of sky blend through a checkerboard.
  for (const [edge, above, below] of [
    [18, 'u', 'U'],
    [32, 'U', 'W'],
  ] as const) {
    for (let y = edge - 2; y < edge + 2; y++) {
      for (let x = y % 2; x < 320; x += 2) canvas.set(x, y, y < edge ? below : above);
    }
  }
  for (const [x, y, width] of [
    [12, 10, 30],
    [186, 7, 38],
    [282, 14, 26],
  ] as const) {
    canvas.rect(x, y, width, 3, 'w');
    canvas.rect(x + 6, y - 2, width - 16, 2, 'w');
    canvas.rect(x + 3, y + 3, width - 8, 1, 'W');
  }
  for (const [peak, top, slope] of [
    [30, 20, 1.5],
    [205, 14, 1.4],
    [258, 22, 1.7],
    [305, 17, 1.4],
    [160, 24, 1.6],
  ] as const) {
    for (let y = top; y < 52; y++) {
      const half = Math.round((y - top) * slope) + 1;
      canvas.rect(peak - half, y, half, 1, '0');
      canvas.rect(peak, y, half, 1, '9');
      const snow = y < top + 7 ? half : y < top + 9 ? Math.round(half / 2) : 0;
      canvas.rect(peak - snow, y, snow, 1, 'w');
      canvas.rect(peak, y, Math.max(0, snow - 1), 1, 'W');
    }
  }
  canvas.rect(0, 48, 320, 18, '6');
  canvas.rect(0, 48, 320, 1, '7');
}

function plaza(canvas: Canvas): void {
  canvas.rect(0, 62, 320, 118, '1');
  for (let y = 64, row = 0; y < 180; y += 8, row++) {
    for (let x = -((row * 7) % 14), column = 0; x < 320; x += 14, column++) {
      const worn = scatter(column, row);
      if (worn < 0.25) canvas.rect(x + 1, y + 1, 12, 6, '2');
      // Rounded cobbles: only the corners and a shadow underneath.
      canvas.rect(x + 2, y + 7, 10, 1, '2');
      canvas.rect(x, y + 1, 1, 5, '2');
      if (worn > 0.93) {
        canvas.rect(x + 4, y + 6, 3, 2, '7');
        canvas.set(x + 5, y + 5, '6');
      }
    }
  }
  // The lawn meets the paving in an uneven edge.
  for (let x = 0; x < 320; x++) {
    const edge = 61 + Math.round(scatter(x >> 2, 3) * 3);
    canvas.rect(x, 58, 1, edge - 58, '6');
    canvas.set(x, edge, '7');
    if (scatter(x, 9) > 0.8) canvas.rect(x, 52 + Math.round(scatter(x, 5) * 7), 1, 2, '8');
  }
}

/** The town gate that customers come through. */
function townGate(canvas: Canvas): void {
  keep(canvas, -2, 76, 30, 106);
  canvas.rect(4, 87, 16, 19, 'k');
  canvas.rect(6, 85, 12, 3, 'k');
  canvas.rect(6, 88, 12, 18, 'd');
  canvas.rect(7, 86, 10, 3, 'd');
  for (const x of [0, 21]) {
    canvas.rect(x, 90, 4, 3, 'k');
    canvas.rect(x + 1, 87, 2, 4, 'o');
    canvas.set(x + 1, 88, 'y');
    canvas.set(x + 2, 89, 'y');
  }
}

/** The square of a castle town: a gate on the left, a roped line, and room for stalls. */
export function square(): Canvas {
  const canvas = new Canvas(320, 180);
  landscape(canvas);
  plaza(canvas);
  for (const x of [28, 142, 156, 306]) canvas.draw(PINE, x, 38);
  cottage(canvas, 2, 58, 'o', 'O');
  cottage(canvas, 178, 58, 'r', 'R');
  cottage(canvas, 222, 56, 'y', 'Y');
  cottage(canvas, 268, 58, 'o', 'O');
  castle(canvas, 46, 66);
  townGate(canvas);
  // Ropes along the line.
  for (const y of [100, 156]) {
    canvas.rect(34, y + 3, 120, 1, 'r');
    canvas.rect(34, y + 4, 120, 1, 'R');
    for (let x = 32; x <= 152; x += 24) canvas.draw(POST, x, y);
  }
  return canvas;
}

/** One place that a cashier's prefetch allows, painted on the ground. */
export const slot: Grid = grid(`
    ...wwwwwwww...
    .ww........ww.
    w............w
    .ww........ww.
    ...wwwwwwww...`);
