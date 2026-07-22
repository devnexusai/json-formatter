import { useMemo, useState } from 'react';
import { format, safeParse, stats, type JsonIssueLike } from '@devnexus/json-formatter';

/** A live JSON formatter + validator panel. */
export function JsonTool() {
  const [text, setText] = useState('{ "b": 1, "a": [2,3] }');

  const { output, error, size } = useMemo(() => {
    const parsed = safeParse(text);
    if (!parsed.ok) {
      return { output: '', error: parsed.error as JsonIssueLike, size: null };
    }
    return {
      output: format(parsed.value, { indent: 2, sortKeys: true }),
      error: null as JsonIssueLike | null,
      size: stats(parsed.value),
    };
  }, [text]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={12} />
      <div>
        {error ? (
          <div style={{ color: 'crimson' }}>
            <strong>
              {error.code} at {error.line}:{error.column}
            </strong>
            <pre>{error.codeFrame}</pre>
            {error.suggestion && <em>{error.suggestion}</em>}
          </div>
        ) : (
          <>
            <pre>{output}</pre>
            <small>
              {size?.nodes} nodes · depth {size?.depth} · {size?.uniqueKeys} unique keys
            </small>
          </>
        )}
      </div>
    </div>
  );
}
