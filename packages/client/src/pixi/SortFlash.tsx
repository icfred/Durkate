import { useEffect, useState } from 'react';

interface SortFlashProps {
  readonly message: string | null;
  readonly x: number;
  readonly y: number;
}

const FADE_MS = 1500;

export function SortFlash({ message, x, y }: SortFlashProps) {
  const [shown, setShown] = useState<{ text: string; until: number } | null>(null);

  useEffect(() => {
    if (!message) return;
    setShown({ text: message, until: performance.now() + FADE_MS });
    const id = window.setTimeout(() => {
      setShown(null);
    }, FADE_MS);
    return () => {
      window.clearTimeout(id);
    };
  }, [message]);

  if (!shown) return null;
  return (
    <pixiContainer x={x} y={y}>
      <pixiText
        text={shown.text}
        x={0}
        y={0}
        anchor={0.5}
        style={{ fontSize: 14, fill: 0xc0e0c0 }}
      />
    </pixiContainer>
  );
}
