import { describe, expect, it } from "vitest";
import { CARD_BACKGROUND_COUNT } from "./cardBackgrounds.js";
import { rollCode, rollSpec } from "./code.js";
import { COLORWAY_COUNT } from "./colorway.js";
import { mulberry32 } from "./rng.js";
import {
  CODE_LENGTH,
  decode,
  encode,
  FINISHES,
  isValidCode,
  PATTERN_VARIANTS,
  type SkinSpec,
} from "./spec.js";

describe("rollCode", () => {
  it("produces valid codes", () => {
    const rand = mulberry32(42);
    for (let i = 0; i < 100; i += 1) {
      const code = rollCode(rand);
      expect(isValidCode(code)).toBe(true);
      expect(code.length).toBe(CODE_LENGTH);
    }
  });

  it("is deterministic from seed", () => {
    const a = rollCode(mulberry32(1));
    const b = rollCode(mulberry32(1));
    expect(a).toBe(b);
  });
});

describe("decode", () => {
  it("is deterministic", () => {
    const code = encode(rollSpec(mulberry32(7)));
    expect(decode(code)).toEqual(decode(code));
  });

  it("produces values in declared ranges", () => {
    for (let seed = 1; seed < 50; seed += 1) {
      const spec = decode(rollCode(mulberry32(seed)));
      expect(spec.pattern.index).toBeGreaterThanOrEqual(0);
      expect(spec.pattern.index).toBeLessThan(PATTERN_VARIANTS);
      expect(spec.pattern.offsetX).toBeGreaterThanOrEqual(0);
      expect(spec.pattern.offsetX).toBeLessThanOrEqual(1);
      expect(spec.pattern.offsetY).toBeGreaterThanOrEqual(0);
      expect(spec.pattern.offsetY).toBeLessThanOrEqual(1);
      expect(spec.pattern.scale).toBeGreaterThanOrEqual(0.5);
      expect(spec.pattern.scale).toBeLessThanOrEqual(3);
      expect(spec.pattern.overlayAlpha).toBeGreaterThanOrEqual(0);
      expect(spec.pattern.overlayAlpha).toBeLessThanOrEqual(1);
      expect(spec.cardBackground).toBeGreaterThanOrEqual(0);
      expect(spec.cardBackground).toBeLessThan(CARD_BACKGROUND_COUNT);
      expect(spec.colorway).toBeGreaterThanOrEqual(0);
      expect(spec.colorway).toBeLessThan(COLORWAY_COUNT);
      expect(spec.tint.hue).toBeGreaterThanOrEqual(-1);
      expect(spec.tint.hue).toBeLessThanOrEqual(1);
      expect(spec.tint.saturation).toBeGreaterThanOrEqual(0);
      expect(spec.tint.saturation).toBeLessThanOrEqual(2);
      expect(spec.tint.brightness).toBeGreaterThanOrEqual(0);
      expect(spec.tint.brightness).toBeLessThanOrEqual(2);
      expect(FINISHES).toContain(spec.finish);
      expect(spec.finishStrength).toBeGreaterThanOrEqual(0);
      expect(spec.finishStrength).toBeLessThanOrEqual(1);
      expect(spec.cellSize).toBeGreaterThanOrEqual(1);
      expect(spec.cellSize).toBeLessThanOrEqual(8);
      expect(spec.coverageBias).toBeGreaterThanOrEqual(0);
      expect(spec.coverageBias).toBeLessThanOrEqual(1);
      expect(spec.depth).toBeGreaterThanOrEqual(0);
      expect(spec.depth).toBeLessThanOrEqual(1.5);
      expect(spec.wear).toBeGreaterThanOrEqual(0);
      expect(spec.wear).toBeLessThanOrEqual(1);
    }
  });
});

describe("encode/decode round-trip", () => {
  it("preserves the spec within quantisation tolerance", () => {
    // Tolerance per field is determined by its bit budget. With 6 bits
    // (64 steps) across a unit range a value can shift by up to ~0.016;
    // we use 0.03 to cover the widest ranges (0..2, 0..1.5).
    const tolerance = 0.03;
    for (let seed = 1; seed < 30; seed += 1) {
      const original = rollSpec(mulberry32(seed));
      const round = decode(encode(original));
      expect(round.pattern.index).toBe(original.pattern.index);
      expect(round.cardBackground).toBe(original.cardBackground);
      expect(round.colorway).toBe(original.colorway);
      expect(round.finish).toBe(original.finish);
      expectClose(round.pattern.offsetX, original.pattern.offsetX, tolerance);
      expectClose(round.pattern.offsetY, original.pattern.offsetY, tolerance);
      expectClose(round.pattern.scale, original.pattern.scale, tolerance * 3);
      expectClose(round.pattern.overlayAlpha, original.pattern.overlayAlpha, tolerance);
      expectClose(round.tint.hue, original.tint.hue, tolerance * 2);
      expectClose(round.tint.saturation, original.tint.saturation, tolerance * 2);
      expectClose(round.tint.brightness, original.tint.brightness, tolerance * 2);
      expectClose(round.finishStrength, original.finishStrength, tolerance);
      expectClose(round.cellSize, original.cellSize, 0.5);
      expectClose(round.coverageBias, original.coverageBias, tolerance);
      expectClose(round.depth, original.depth, tolerance * 1.5);
      expectClose(round.wear, original.wear, tolerance);
    }
  });

  it("is idempotent after a single round-trip", () => {
    // Once a spec has been encoded and decoded it sits on a grid point;
    // further round-trips should not drift.
    const once = decode(encode(rollSpec(mulberry32(99))));
    const twice = decode(encode(once));
    expect(twice).toEqual(once);
  });
});

describe("isValidCode", () => {
  it("accepts rolled codes", () => {
    expect(isValidCode(rollCode(mulberry32(3)))).toBe(true);
  });

  it("rejects wrong length", () => {
    expect(isValidCode("abc")).toBe(false);
  });

  it("rejects out-of-alphabet chars", () => {
    const code = rollCode(mulberry32(3));
    const bad = `${code.slice(0, -1)}z`;
    expect(isValidCode(bad)).toBe(false);
  });
});

function expectClose(actual: number, expected: number, tol: number): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tol);
}

// Force the SkinSpec type into scope so the file fails loudly if the
// public type ever drifts.
const _typecheck: SkinSpec | null = null;
void _typecheck;
