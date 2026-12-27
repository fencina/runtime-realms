import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { Canvas, grid, mirror } from '../src/art/pixels.ts';
import { SHEETS } from '../src/art/sheets.ts';

describe('pixel art', () => {
  it('rejects a drawing with uneven rows or an unknown colour', () => {
    expect(() => grid('kk k')).toThrow('Row 1 is 1 wide');
    expect(() => grid('k?')).toThrow('no colour named ?');
  });

  it('mirrors half a drawing', () => {
    expect(mirror(['.kr'])).toEqual(['.krrk.']);
  });

  it('encodes pixels as an RGBA PNG', () => {
    const canvas = new Canvas(2, 1);
    canvas.set(1, 0, 'k');
    const png = canvas.toPng();
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    const start = png.indexOf('IDAT');
    const data = png.subarray(start + 4, start + 4 + png.readUInt32BE(start - 4));
    expect([...inflateSync(data)]).toEqual([0, 0, 0, 0, 0, 0x1f, 0x1a, 0x2e, 0xff]);
  });

  // scene.css cuts the sheets with these sizes.
  it.each([
    ['square', 320, 180],
    ['adventurers', 24 * 4, 30 * 10],
    ['monsters', 22 * 2, 21 * 3],
    ['baskets', 10 * 3, 9],
    ['signs', 9 * 4, 9],
    ['stalls', 48 * 5, 40],
    ['counter', 48, 13],
    ['slot', 14, 5],
  ])('draws the %s sheet at the size the scene expects', (name, width, height) => {
    const canvas = SHEETS[name]?.();
    expect([canvas?.width, canvas?.height]).toEqual([width, height]);
  });
});
