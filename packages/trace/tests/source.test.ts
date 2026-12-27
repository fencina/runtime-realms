import { describe, expect, it } from 'vitest';
import { findStaleFiles, readAnchors } from '../src/source/index.ts';
import { syntheticTrace } from './fixtures.ts';

describe('readAnchors', () => {
  it('strips markers and maps nested regions to displayed lines', () => {
    const text = [
      'a',
      '// #region outer',
      'b',
      '  // #region inner',
      '  c',
      '  // #endregion',
      '// #endregion',
      'd',
    ];
    expect(readAnchors(text.join('\n'))).toEqual({
      code: 'a\nb\n  c\nd',
      anchors: { outer: { start: 2, end: 3 }, inner: { start: 3, end: 3 } },
    });
  });

  it.each([
    ['// #region a\nx', /not closed/],
    ['// #endregion', /without/],
    ['// #region a\n// #endregion', /empty/],
    ['// #region a\nx\n// #endregion\n// #region a\ny\n// #endregion', /duplicate/],
  ])('rejects malformed markers %#', (text, message) => {
    expect(() => readAnchors(text)).toThrow(message);
  });
});

it('findStaleFiles reports changed, added and removed files', () => {
  const trace = syntheticTrace();
  trace.metadata.sourceHashes = { same: '1', changed: '1', removed: '1' };
  expect(findStaleFiles(trace, { same: '1', changed: '2', added: '1' })).toEqual([
    'added',
    'changed',
    'removed',
  ]);
});
