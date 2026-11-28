// Checks the hand-written measure details against the real built data file, public/data/measures.json,
// so a renamed or removed measure can't leave stale help text behind.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Measure } from './config';
import { CATEGORY_INFO, MEASURE_INFO, infoFor, searchText } from './measureInfo';
import { sampleMeasures } from './test-fixtures';

const measures = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/measures.json'), 'utf8')
) as Measure[];
const ids = new Set(measures.map((m) => m.id));
const categories = new Set(measures.map((m) => m.category));

describe('measure details (measureInfo.ts)', () => {
  it('only describes measures that exist', () => {
    for (const id of Object.keys(MEASURE_INFO)) expect(ids, `MEASURE_INFO has ${id}`).toContain(id);
  });

  it('only describes categories that exist', () => {
    for (const category of Object.keys(CATEGORY_INFO)) expect(categories, category).toContain(category);
  });

  it('only links to related measures that exist', () => {
    for (const [id, info] of Object.entries(MEASURE_INFO)) {
      for (const related of info.related ?? []) expect(ids, `${id} links to ${related}`).toContain(related);
    }
  });

  it('gives every described measure a one-line summary that ends with a period', () => {
    for (const [id, info] of Object.entries(MEASURE_INFO)) {
      expect(info.summary.trim(), id).toMatch(/\.$/);
      expect(info.summary.length, `${id} summary should fit a tooltip`).toBeLessThanOrEqual(120);
    }
  });

  it('describes every natural hazard measure', () => {
    const hazards = measures.filter((m) => m.category === 'Environment: Natural Hazards');
    expect(hazards.length).toBeGreaterThan(0);
    for (const m of hazards) expect(MEASURE_INFO, m.id).toHaveProperty(m.id);
  });
});

describe('infoFor', () => {
  const heat: Measure = {
    ...sampleMeasures[0],
    id: 'NRI_HEAT_FREQ',
    short: 'Heat Waves',
    category: 'Environment: Natural Hazards',
    role: 'exposure',
    counties: 3202,
  };

  it("lists the measure's own caveats before its category's", () => {
    const info = infoFor(heat, 3222);
    expect(info.written).toBe(true);
    expect(info.caveats[0]).toBe(MEASURE_INFO.NRI_HEAT_FREQ.caveats![0]);
    expect(info.caveats).toEqual(expect.arrayContaining(CATEGORY_INFO['Environment: Natural Hazards'].caveats!));
    expect(info.sourceUrl).toBe(CATEGORY_INFO['Environment: Natural Hazards'].sourceUrl);
  });

  it("uses the measure's own tags in place of its category's", () => {
    const wildfire = { ...heat, id: 'NRI_WILDFIRE_FREQ' };
    expect(infoFor(heat, 3222).tags).toEqual(['recorded']);
    expect(infoFor(wildfire, 3222).tags).toEqual(['modeled']);
  });

  it('adds "Many missing" when more than a quarter of counties have no value', () => {
    expect(infoFor({ ...heat, counties: 2500 }, 3222).tags).not.toContain('manyMissing');
    expect(infoFor({ ...heat, counties: 1600 }, 3222).tags).toContain('manyMissing');
  });

  it('builds a summary from measures.json for a measure without its own entry', () => {
    const info = infoFor(sampleMeasures[0], 3222);
    expect(info.written).toBe(false);
    expect(info.summary).toBe('Current asthma among adults. Age-adjusted prevalence.');
  });

  it('lets search find a measure by a synonym', () => {
    expect(searchText(heat)).toContain('extreme heat');
  });
});
