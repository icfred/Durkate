import { useEffect, useState, type ReactNode } from 'react';

const FALLBACK_TIMEOUT_MS = 2500;

/**
 * Holds children back until the design-system web fonts finish loading, so
 * Pixi's text baking captures the right glyphs (Pixi rasterises text into
 * a texture once and won't re-render it if the font arrives later).
 *
 * We wait on `document.fonts.ready` but always release after a short
 * timeout so a slow Google Fonts request doesn't strand the page.
 */
export function FontGate({ children }: { readonly children: ReactNode }) {
  const [ready, setReady] = useState(() => {
    if (typeof document === 'undefined') return true;
    return document.fonts.status === 'loaded';
  });

  useEffect(() => {
    if (ready) return;
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      if (!cancelled) setReady(true);
    }, FALLBACK_TIMEOUT_MS);
    document.fonts.ready
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [ready]);

  if (!ready) return null;
  return <>{children}</>;
}
