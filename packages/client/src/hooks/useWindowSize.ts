import { useEffect, useState } from 'react';

export interface WindowSize {
  readonly width: number;
  readonly height: number;
}

const read = (): WindowSize => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

export const useWindowSize = (): WindowSize => {
  const [size, setSize] = useState<WindowSize>(read);
  useEffect(() => {
    const handler = () => {
      setSize(read());
    };
    window.addEventListener('resize', handler);
    return () => {
      window.removeEventListener('resize', handler);
    };
  }, []);
  return size;
};
