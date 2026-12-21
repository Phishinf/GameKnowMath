import { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  latex: string;
  block?: boolean;
  className?: string;
}

export function MathText({ latex, block = false, className = '' }: MathTextProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: block,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      return latex;
    }
  }, [latex, block]);

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
