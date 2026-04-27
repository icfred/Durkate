import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import type { Container } from 'pixi.js';

interface UseGsapEntryOptions {
  readonly fromAlpha?: number;
  readonly toAlpha?: number;
  readonly fromScale?: number;
  readonly toScale?: number;
  readonly duration?: number;
  readonly ease?: string;
}

/**
 * Run a one-shot entry animation when the target Pixi container mounts.
 * Tweens alpha and scale from `from*` to `to*`. Uses GSAP under the hood.
 */
export const useGsapEntry = (
  ref: RefObject<Container | null>,
  {
    fromAlpha = 0,
    toAlpha = 1,
    fromScale = 0.7,
    toScale = 1,
    duration = 0.18,
    ease = 'back.out(1.4)',
  }: UseGsapEntryOptions = {},
): void => {
  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    const tweenAlpha = gsap.fromTo(
      target,
      { alpha: fromAlpha },
      { alpha: toAlpha, duration, ease },
    );
    const tweenScale = gsap.fromTo(
      target.scale,
      { x: fromScale, y: fromScale },
      { x: toScale, y: toScale, duration, ease },
    );
    return () => {
      tweenAlpha.kill();
      tweenScale.kill();
    };
    // Run once per mount; targets and durations are read at run time.
  }, []);
};

/**
 * Run a looping pulse on a Pixi container. Returns nothing; cleans up on unmount.
 */
export const useGsapPulse = (
  ref: RefObject<Container | null>,
  {
    minAlpha = 0.7,
    maxAlpha = 1,
    duration = 1,
    ease = 'sine.inOut',
  }: { minAlpha?: number; maxAlpha?: number; duration?: number; ease?: string } = {},
): void => {
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    target.alpha = maxAlpha;
    tweenRef.current = gsap.to(target, {
      alpha: minAlpha,
      duration,
      ease,
      repeat: -1,
      yoyo: true,
    });
    return () => {
      tweenRef.current?.kill();
    };
    // Run once per mount.
  }, []);
};
