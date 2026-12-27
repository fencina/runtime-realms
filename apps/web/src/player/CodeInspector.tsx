import type { SourceReference } from '@runtime-realms/trace/schema';
import { useEffect, useRef, useState } from 'react';
import type { SourceFile } from '../data/episode.ts';
import type { UiText } from '../i18n/ui.ts';

/** Shows the code that ran. A file the reader opens stays open until the replay moves on. */
export function CodeInspector({
  files,
  reference,
  ui,
}: {
  files: SourceFile[];
  reference: SourceReference | undefined;
  ui: UiText;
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
    <section className="panel code" aria-labelledby="code-heading">
      <h3 id="code-heading">{ui.code}</h3>
      <p className="note">{ui.codeNote}</p>
      <select
        aria-label={ui.file}
        value={selected}
        onChange={(event) => setChoice({ path: event.target.value, reference })}
      >
        {files.map(({ path }) => (
          <option key={path}>{path}</option>
        ))}
      </select>
      <div className="scroll" ref={code} tabIndex={0} role="region" aria-label={selected}>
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
