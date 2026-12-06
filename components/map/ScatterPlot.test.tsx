import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildCountyIndex } from './countyStats';
import ScatterPlot, { SCATTER_TITLE } from './ScatterPlot';
import { summarizePair } from './stats';
import { sampleCountyFeatures, sampleMeasures } from './test-fixtures';

const index = buildCountyIndex(sampleCountyFeatures, sampleMeasures);
const byId = (id: string) => sampleMeasures.find((m) => m.id === id)!;
const x = byId('CSMOKING');
const y = byId('CASTHMA');
const summary = summarizePair(index, x.id, y.id);

function renderPlot(overrides: Partial<Parameters<typeof ScatterPlot>[0]> = {}) {
  const props = {
    index,
    x,
    y,
    summary,
    pairCell: null,
    selected: [],
    onToggleCounty: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  };
  render(<ScatterPlot {...props} />);
  return props;
}

const dots = () => [...screen.getByTestId('scatter-dots').querySelectorAll('circle')];

// The SVG has no layout in jsdom, so give it the size of its viewBox (1 pixel = 1 unit)
function sizeSvg() {
  const svg = screen.getByRole('img', { name: /Scatter plot of/ });
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 420, height: 290, right: 420, bottom: 290, x: 0, y: 0, toJSON: () => ({}) });
  return svg;
}

describe('ScatterPlot', () => {
  it('draws one dot per county with both values', () => {
    renderPlot();
    expect(screen.getByRole('region', { name: SCATTER_TITLE })).toBeInTheDocument();
    // Two sample counties have both asthma and smoking; the Kentucky county has neither
    expect(dots()).toHaveLength(2);
    expect(screen.getByRole('img', { name: /Scatter plot of 2 counties/ })).toBeInTheDocument();
    expect(screen.getByText(/Each dot is a county \(2\)/)).toBeInTheDocument();
  });

  it('fades dots outside the legend square chosen on the map', () => {
    // With two counties, Autauga is in the low/low square (cell 0) and Boone in the middle/middle one (cell 4)
    renderPlot({ pairCell: 4 });
    const opacities = dots().map((d) => Number(d.getAttribute('opacity')));
    expect(opacities.filter((o) => o > 0.5)).toHaveLength(1);
    expect(opacities.filter((o) => o < 0.1)).toHaveLength(1);
  });

  it('names the county under the pointer and selects it on click', () => {
    const props = renderPlot();
    const svg = sizeSvg();
    const boone = dots().find((d) => Number(d.getAttribute('cx')) > 200)!; // the higher smoking rate, to the right
    const at = { clientX: Number(boone.getAttribute('cx')), clientY: Number(boone.getAttribute('cy')) };

    fireEvent.mouseMove(svg, at);
    expect(screen.getByText(/^Boone, WV: Current Asthma 12\.6%/)).toBeInTheDocument();

    fireEvent.click(svg, at);
    expect(props.onToggleCounty).toHaveBeenCalledWith('54005');
  });

  it('does nothing when clicking empty space', () => {
    const props = renderPlot();
    fireEvent.click(sizeSvg(), { clientX: 200, clientY: 140 });
    expect(props.onToggleCounty).not.toHaveBeenCalled();
  });

  it('rings selected counties', () => {
    renderPlot({ selected: ['01001'] });
    const rings = [...document.querySelectorAll('circle[r="5"]')];
    expect(rings).toHaveLength(1);
  });

  it('closes', async () => {
    const user = userEvent.setup();
    const props = renderPlot();
    await user.click(screen.getByRole('button', { name: 'Close scatter plot' }));
    expect(props.onClose).toHaveBeenCalled();
  });
});
