// Checks the Methods page against the real built data file, so its data table stays in step with the data.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { Measure } from '../map/config';
import { SUGGESTED_ADJUSTMENT } from '../map/config';
import MethodsContent, { METHODS_SECTIONS, dataSourceRows } from './MethodsContent';

const measures = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/measures.json'), 'utf8')
) as Measure[];

describe('Methods page', () => {
  it('has a title, a way back to the map, and every section listed in "On this page"', () => {
    render(<MethodsContent measures={measures} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Methods' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Back to the map' })).toHaveAttribute('href', '/');

    const nav = screen.getByRole('navigation', { name: 'On this page' });
    for (const section of METHODS_SECTIONS) {
      expect(within(nav).getByRole('link', { name: section.title })).toHaveAttribute('href', `#${section.id}`);
      expect(screen.getByRole('heading', { level: 2, name: section.title })).toHaveAttribute('id', section.id);
    }
  });

  it('lists every category in the data table, with its measures, years and source', () => {
    const rows = dataSourceRows(measures);
    expect(new Set(rows.map((r) => r.category))).toEqual(new Set(measures.map((m) => m.category)));
    expect(rows.reduce((sum, r) => sum + r.count, 0)).toBe(measures.length);
    for (const row of rows) {
      expect(row.years, row.category).toBeTruthy();
      expect(row.howMade, row.category).toBeTruthy();
      expect(row.sourceUrl, row.category).toMatch(/^https:\/\//);
    }

    render(<MethodsContent measures={measures} />);
    const table = screen.getByRole('table', { name: 'Data sources' });
    expect(within(table).getAllByRole('row')).toHaveLength(rows.length + 1); // plus the header row
  });

  it('names the suggested covariates and the total number of measures', () => {
    render(<MethodsContent measures={measures} />);
    for (const id of SUGGESTED_ADJUSTMENT) {
      const short = measures.find((m) => m.id === id)!.short;
      expect(screen.getByText(new RegExp(short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeInTheDocument();
    }
    expect(screen.getByText(new RegExp(`brings ${measures.length} county measures`))).toBeInTheDocument();
  });
});
