import { useEffect, useState } from 'react';
import { Assets, Texture } from 'pixi.js';

const cache = new Map<string, Texture>();

/**
 * Loads a texture from a URL via Pixi's Assets system. Returns `Texture.EMPTY`
 * until the image is fetched and decoded. `Texture.from(url)` does NOT trigger
 * loading in pixi 8 — Assets.load is the correct entry point.
 */
export const useTexture = (url: string | undefined): Texture | null => {
  const [texture, setTexture] = useState<Texture | null>(() => {
    if (!url) return null;
    return cache.get(url) ?? null;
  });

  useEffect(() => {
    if (!url) {
      setTexture(null);
      return;
    }
    const cached = cache.get(url);
    if (cached) {
      setTexture(cached);
      return;
    }
    let cancelled = false;
    Assets.load<Texture>(url)
      .then((t) => {
        cache.set(url, t);
        if (!cancelled) setTexture(t);
      })
      .catch(() => {
        if (!cancelled) setTexture(null);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return texture;
};
