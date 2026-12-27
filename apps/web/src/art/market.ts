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

const HOUSE = { width: 52, wall: 26 };

function house(canvas: Canvas, x: number, base: number, roof: string, shade: string): void {
  const top = base - HOUSE.wall;
  for (let row = 0; row < 16; row++) {
    const inset = Math.max(0, 10 - row);
    canvas.rect(x + inset - 2, top - 12 + row, HOUSE.width - inset * 2 + 4, 1, 'k');
    canvas.rect(
      x + inset - 1,
      top - 12 + row,
      HOUSE.width - inset * 2 + 2,
      1,
      row === 0 || row === 15 ? 'k' : row % 4 === 3 ? shade : roof,
    );
  }
  canvas.rect(x, top + 4, HOUSE.width, HOUSE.wall - 4, 'k');
  canvas.rect(x + 1, top + 4, HOUSE.width - 2, HOUSE.wall - 5, 's');
  canvas.rect(x + 1, top + 4, HOUSE.width - 2, 2, '3');
  for (const beam of [0, 25, HOUSE.width - 3]) canvas.rect(x + beam, top + 4, 3, 21, 'n');
  for (const window of [8, 35]) {
    canvas.rect(x + window, top + 9, 10, 10, 'k');
    canvas.rect(x + window + 1, top + 10, 8, 8, 'y');
    canvas.rect(x + window + 4, top + 10, 1, 8, 'N');
    canvas.rect(x + window + 1, top + 13, 8, 1, 'N');
  }
}

const TREE = grid(`
  .....kkkkkk.....
  ...kkggggggkk...
  ..kggggggggggk..
  .kggwggggggggGk.
  .kgggggggggGgGk.
  kggggggGgggggGGk
  kgggggggggggGGGk
  kgGggggggggGGGGk
  .kGGggGggGGGGGk.
  .kGGGGGGGGGGGGk.
  ..kkGGGGGGGGkk..
  ....kkknNkkk....
  ......knNk......
  ......knNk......
  .....knnNNk.....
  .....kkkkkk.....`);

const POST = grid(`
  .kk.
  kyyk
  .kk.
  .nN.
  .nN.
  .nN.
  .nN.
  kkkk`);

/** The market square: a gate on the left, a roped line in the middle, room for stalls on the right. */
export function square(): Canvas {
  const canvas = new Canvas(320, 180);
  canvas.rect(0, 0, 320, 40, '4');
  for (const [x, y, width] of [
    [30, 7, 26],
    [128, 4, 34],
    [236, 8, 30],
  ] as const) {
    canvas.rect(x, y, width, 3, 'w');
    canvas.rect(x + 5, y - 2, width - 12, 2, 'w');
  }
  // Paving, laid like bricks. The odd darker stone breaks the repetition.
  canvas.rect(0, 38, 320, 142, '1');
  for (let y = 40, row = 0; y < 180; y += 10, row++) {
    canvas.rect(0, y, 320, 1, '2');
    for (let x = (row % 2) * 10; x < 320; x += 20) {
      canvas.rect(x, y, 1, 10, '2');
      if ((x * 7 + row * 13) % 11 === 0) canvas.rect(x + 2, y + 2, 17, 7, '2');
    }
  }
  house(canvas, 34, 40, 'r', 'R');
  house(canvas, 104, 40, 'b', 'B');
  house(canvas, 174, 40, 'o', 'O');
  house(canvas, 256, 40, 'r', 'R');
  for (const x of [87, 157, 230]) canvas.draw(TREE, x, 27);
  canvas.rect(0, 40, 320, 1, '3');

  // The gate that customers come through.
  canvas.rect(0, 72, 25, 26, 'k');
  for (let y = 73; y < 97; y += 6) {
    canvas.rect(0, y, 24, 5, '4');
    canvas.rect(((y / 6) | 0) % 2 ? 7 : 15, y, 1, 5, '5');
    canvas.rect(0, y + 5, 24, 1, '5');
  }
  canvas.rect(0, 68, 27, 5, 'k');
  canvas.rect(0, 69, 26, 3, 'e');
  canvas.rect(4, 81, 14, 17, 'k');
  canvas.rect(5, 82, 12, 16, 'd');

  // Ropes along the line.
  for (const y of [100, 154]) {
    canvas.rect(32, y + 3, 120, 1, 'r');
    canvas.rect(32, y + 4, 120, 1, 'R');
    for (let x = 30; x <= 150; x += 24) canvas.draw(POST, x, y);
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
