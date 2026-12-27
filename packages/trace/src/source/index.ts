import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import type { ExecutionTrace } from '../schema/index.ts';

/** Inclusive, 1-based lines in the displayed source, which has its region markers removed. */
export interface SourceRange {
  start: number;
  end: number;
}

export interface AnnotatedSource {
  code: string;
  anchors: Record<string, SourceRange>;
}

const OPEN = /^\s*\/\/ #region ([a-z0-9-]+)\s*$/;
const CLOSE = /^\s*\/\/ #endregion\s*$/;

/** Removes `// #region <anchor>` markers and returns the line range each one enclosed. */
export function readAnchors(text: string, file = 'source'): AnnotatedSource {
  const lines: string[] = [];
  const anchors: Record<string, SourceRange> = {};
  const open: { anchor: string; start: number }[] = [];

  for (const line of text.split(/\r?\n/)) {
    const anchor = OPEN.exec(line)?.[1];
    if (anchor !== undefined) {
      if (anchor in anchors || open.some((region) => region.anchor === anchor)) {
        throw new Error(`${file}: duplicate region "${anchor}"`);
      }
      open.push({ anchor, start: lines.length + 1 });
    } else if (CLOSE.test(line)) {
      const region = open.pop();
      if (!region) throw new Error(`${file}: #endregion without #region`);
      if (lines.length < region.start) throw new Error(`${file}: empty region "${region.anchor}"`);
      anchors[region.anchor] = { start: region.start, end: lines.length };
    } else {
      lines.push(line);
    }
  }
  const unclosed = open.at(-1);
  if (unclosed) throw new Error(`${file}: region "${unclosed.anchor}" is not closed`);
  return { code: lines.join('\n'), anchors };
}

/** Hashes the files that shape an execution: everything in `src`, and the Compose file. */
export async function hashLab(labDirectory: string): Promise<Record<string, string>> {
  const entries = await readdir(join(labDirectory, 'src'), {
    recursive: true,
    withFileTypes: true,
  });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
    .map((entry) => relative(labDirectory, join(entry.parentPath, entry.name)))
    .concat('docker-compose.yml')
    .map((file) => file.split(sep).join('/'))
    .sort();
  const hashes = await Promise.all(
    files.map(async (file) => {
      const text = await readFile(join(labDirectory, file), 'utf8');
      return [file, createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex')];
    }),
  );
  return Object.fromEntries(hashes) as Record<string, string>;
}

/** Lists lab files that differ from the ones a trace was recorded with. */
export function findStaleFiles(trace: ExecutionTrace, current: Record<string, string>): string[] {
  const recorded = trace.metadata.sourceHashes;
  return [...new Set([...Object.keys(recorded), ...Object.keys(current)])]
    .filter((file) => recorded[file] !== current[file])
    .sort();
}
