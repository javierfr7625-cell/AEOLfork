import { useEffect, useRef } from 'react';
import { safeSetHTML } from '../utils/sanitize';

interface SafeHtmlProps {
  html: string;
  className?: string;
  as?: 'div' | 'span';
}

export function SafeHtml({ html, className = '', as = 'div' }: SafeHtmlProps) {
  const ref = useRef<HTMLDivElement & HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    safeSetHTML(el, html).catch(() => {
      if (!cancelled && ref.current) {
        ref.current.textContent = html.replace(/<[^>]+>/g, '');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [html]);

  if (as === 'span') {
    return <span ref={ref} className={`aeol-html ${className}`} />;
  }
  return <div ref={ref} className={`aeol-html ${className}`} />;
}
