import { describe, expect, it } from 'vitest';
import { compactNumber, makeAxis, nearestPoint, niceTicks, runningMedian } from './scatter';

describe('niceTicks', () => {
  it('picks round steps that cover the range', () => {
    expect(niceTicks(0, 10)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(niceTicks(3.2, 9.7)).toEqual([4, 6, 8]);
    expect(niceTicks(0.1, 0.35)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3, 0.35]);
  });

  it('handles a single value', () => {
    expect(niceTicks(5, 5)).toEqual([5]);
  });
});

describe('makeAxis', () => {
  it('maps the data range onto the pixel range (and can run upward, for y)', () => {
    const axis = makeAxis([10, 20, 30], 100, 0);
    expect(axis.toPx(10)).toBe(100);
    expect(axis.toPx(30)).toBe(0);
    expect(axis.toPx(20)).toBe(50);
  });

  it('places zeros on a log axis and ticks at powers of ten', () => {
    const axis = makeAxis([0, 5, 999], 0, 300, true);
    expect(axis.log).toBe(true);
    expect(axis.toPx(0)).toBe(0);
    expect(axis.toPx(999)).toBeCloseTo(300);
    expect(axis.toPx(9)).toBeCloseTo(100); // log10(10) is a third of log10(1000)
    expect(axis.ticks).toEqual([0, 1, 10, 100]);
  });
});

describe('runningMedian', () => {
  it('follows a straight line through medians', () => {
    const x = Array.from({ length: 100 }, (_, i) => i);
    const y = x.map((v) => 2 * v);
    const trend = runningMedian(x, y, 10);
    expect(trend).toHaveLength(10);
    for (const p of trend) expect(p.y).toBeCloseTo(2 * p.x);
  });

  it('is not pulled by one extreme county', () => {
    const x = Array.from({ length: 50 }, (_, i) => i);
    const y = x.map(() => 1);
    y[25] = 1_000_000;
    expect(runningMedian(x, y, 5).every((p) => p.y === 1)).toBe(true);
  });

  it('merges groups that share the same x, such as many counties at 0', () => {
    const x = [...Array(60).fill(0), ...Array.from({ length: 40 }, (_, i) => i + 1)];
    const y = x.map((v) => v);
    const trend = runningMedian(x, y, 10);
    expect(trend.filter((p) => p.x === 0)).toHaveLength(1);
    expect(trend.map((p) => p.x)).toEqual([...trend.map((p) => p.x)].sort((a, b) => a - b));
  });

  it('returns nothing for fewer than 2 counties', () => {
    expect(runningMedian([1], [1])).toEqual([]);
  });
});

describe('nearestPoint', () => {
  const points = [
    { px: 10, py: 10 },
    { px: 50, py: 50 },
  ];
  it('finds the closest point within the radius', () => {
    expect(nearestPoint(points, 12, 9)).toBe(0);
    expect(nearestPoint(points, 47, 52)).toBe(1);
  });
  it('finds nothing when no point is close', () => {
    expect(nearestPoint(points, 30, 30)).toBeNull();
  });
});

describe('compactNumber', () => {
  it('shortens large numbers', () => {
    expect(compactNumber(1200)).toBe('1.2K');
    expect(compactNumber(3_400_000)).toBe('3.4M');
    expect(compactNumber(0.25)).toBe('0.25');
    expect(compactNumber(12.5)).toBe('12.5');
  });
});
