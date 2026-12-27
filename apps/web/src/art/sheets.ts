import { shopkeeperFrames, villagerFrames } from './characters.ts';
import { baskets, counter, signs, slot, square, stalls, STALL } from './market.ts';
import { Canvas, type Grid } from './pixels.ts';

/** Lays drawings out on one sheet: a row per subject, a column per frame. */
function sheet(rows: readonly (readonly Grid[])[]): Canvas {
  const width = rows[0]?.[0]?.[0]?.length ?? 0;
  const height = rows[0]?.[0]?.length ?? 0;
  const canvas = new Canvas(width * (rows[0]?.length ?? 0), height * rows.length);
  rows.forEach((frames, row) =>
    frames.forEach((frame, column) => canvas.draw(frame, column * width, row * height)),
  );
  return canvas;
}

/** Every image of the scene by file name. Drawn at build time; the browser only gets the PNGs. */
export const SHEETS: Record<string, () => Canvas> = {
  square,
  villagers: () => sheet(villagerFrames),
  shopkeepers: () => sheet(shopkeeperFrames),
  baskets: () => sheet([baskets]),
  signs: () => sheet([signs]),
  slot: () => sheet([[slot]]),
  counter,
  stalls: () => {
    const canvas = new Canvas(STALL.width * stalls.length, STALL.height);
    stalls.forEach((stall, index) => canvas.draw(stall.toGrid(), index * STALL.width, 0));
    return canvas;
  },
};
