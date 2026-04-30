import { createGameScale } from './game-scale';

describe('createGameScale', () => {
  it('uses the smaller landscape ratio to avoid overflowing the 844x390 design', () => {
    const scale = createGameScale(844, 390);

    expect(scale.baseScale).toBe(1);
    expect(scale.s(50)).toBe(50);
    expect(scale.sx(100)).toBe(100);
    expect(scale.sy(100)).toBe(100);
    expect(scale.fs(10)).toBe(10);
  });

  it('shrinks uniformly when height is the limiting dimension', () => {
    const scale = createGameScale(900, 360);

    expect(scale.baseScale).toBeCloseTo(360 / 390);
    expect(scale.s(54)).toBeLessThanOrEqual(50);
    expect(scale.fs(8)).toBeGreaterThanOrEqual(7);
  });
});
