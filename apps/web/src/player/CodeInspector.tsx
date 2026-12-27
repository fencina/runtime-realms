import type { SourceReference } from '@runtime-realms/trace/schema';
import { useEffect, useRef, useState } from 'react';
import type { SourceFile } from '../data/episode.ts';

/** Shows the code that ran. A file the reader opens stays open until the replay moves on. */
export function CodeInspector({
  files,
  reference,
}: {
  files: SourceFile[];
  reference: SourceReference | undefined;
}) {
  const [choice, setChoice] = useState<{ path: string; reference: SourceReference | undefined }>();
  const code = useRef<HTMLDivElement>(null);
  const followed = reference?.file ?? files[0]?.path;
  const selected = choice && choice.reference === reference ? choice.path : followed;
  const file = files.find(({ path }) => path === selected);
  const range =
    reference && reference.file === selected ? file?.anchors[reference.anchor] : undefined;

  useEffect(() => {
    // Scroll only this panel; scrollIntoView would also move the page.
    const line = code.current?.querySelector<HTMLElement>('[data-active]');
    if (line && code.current) code.current.scrollTop = line.offsetTop - 48;
  }, [range]);

  return (
    <section className="panel code" aria-label="Source code">
      <select
        aria-label="File"
        value={selected}
        onChange={(event) => setChoice({ path: event.target.value, reference })}
      >
        {files.map(({ path }) => (
          <option key={path}>{path}</option>
        ))}
      </select>
      <div className="scroll" ref={code} tabIndex={0} role="region" aria-label="Code">
        <pre>
          {file?.lines.map((line, index) => {
            const active = range && index + 1 >= range.start && index + 1 <= range.end;
            return (
              <code key={index} className="line" data-active={active ? '' : undefined}>
                {line.map(([text, color], piece) => (
                  <span key={piece} style={{ color }}>
                    {text}
                  </span>
                ))}
                {'\n'}
              </code>
            );
          })}
        </pre>
      </div>
    </section>
  );
}
