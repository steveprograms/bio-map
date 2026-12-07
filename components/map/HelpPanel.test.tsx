import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Measure } from './config';
import HelpPanel, { HELP_SECTION_LABELS, type HelpTopic } from './HelpPanel';
import { MEASURE_INFO } from './measureInfo';
import { sampleMeasures } from './test-fixtures';

const heat: Measure = {
  ...sampleMeasures[0],
  id: 'NRI_HEAT_FREQ',
  name: 'Heat wave frequency',
  short: 'Heat Waves',
  category: 'Environment: Natural hazards',
  role: 'exposure',
  source: 'FEMA National Risk Index (December 2025)',
  valueType: 'Annualized frequency as FEMA defines it for heat waves',
  unit: ' days',
  decimals: 2,
  counties: 3202,
};
const drought: Measure = { ...heat, id: 'NRI_DROUGHT_FREQ', name: 'Drought frequency', short: 'Drought' };
// Every real measure now has written details, so this made-up one tests the fallback card
const unwritten: Measure = { ...sampleMeasures[0], id: 'NOT_YET_WRITTEN', short: 'Unwritten Measure' };
const measures = [...sampleMeasures, heat, drought, unwritten];

function renderHelp(topic: HelpTopic, overrides: Partial<Parameters<typeof HelpPanel>[0]> = {}) {
  const props = {
    topic,
    measures,
    onTopicChange: vi.fn(),
    onClose: vi.fn(),
    onShowOnMap: vi.fn(),
    ...overrides,
  };
  render(<HelpPanel {...props} />);
  return props;
}

describe('HelpPanel', () => {
  it("shows a measure's card: what it is, its numbers, caveats and source", () => {
    renderHelp({ section: 'measures', measureId: 'NRI_HEAT_FREQ' });
    expect(screen.getByRole('heading', { name: 'Heat Waves' })).toBeInTheDocument();
    expect(screen.getByText(MEASURE_INFO.NRI_HEAT_FREQ.about!)).toBeInTheDocument();
    expect(screen.getByText(MEASURE_INFO.NRI_HEAT_FREQ.caveats![0])).toBeInTheDocument();
    expect(screen.getByText('Exposure')).toBeInTheDocument();
    expect(screen.getByText(/Counties with a value: 3,202/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /FEMA National Risk Index/ })).toHaveAttribute(
      'href',
      'https://hazards.fema.gov/nri/'
    );
  });

  it('moves focus to the heading when it opens', () => {
    renderHelp({ section: 'measures', measureId: 'NRI_HEAT_FREQ' });
    expect(screen.getByRole('heading', { name: 'Heat Waves' })).toHaveFocus();
  });

  it('opens a related measure, goes back to the list, and shows a measure on the map', async () => {
    const user = userEvent.setup();
    const props = renderHelp({ section: 'measures', measureId: 'NRI_HEAT_FREQ' });

    await user.click(screen.getByRole('button', { name: 'Drought' }));
    expect(props.onTopicChange).toHaveBeenLastCalledWith({ section: 'measures', measureId: 'NRI_DROUGHT_FREQ' });

    await user.click(screen.getByRole('button', { name: '← All measures' }));
    expect(props.onTopicChange).toHaveBeenLastCalledWith({ section: 'measures' });

    await user.click(screen.getByRole('button', { name: 'Show on map' }));
    expect(props.onShowOnMap).toHaveBeenCalledWith('NRI_HEAT_FREQ');
  });

  it('still shows a card, built from the data, for a measure without written details', () => {
    renderHelp({ section: 'measures', measureId: 'NOT_YET_WRITTEN' });
    expect(screen.getByRole('heading', { name: 'Unwritten Measure' })).toBeInTheDocument();
    expect(screen.getByText('Age-adjusted prevalence')).toBeInTheDocument();
  });

  it('searches measures by name and by synonym', async () => {
    const user = userEvent.setup();
    renderHelp({ section: 'measures' });
    expect(screen.getByRole('button', { name: 'Current Asthma' })).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: 'Search measures' }), 'extreme heat');
    expect(screen.getByRole('button', { name: 'Heat Waves' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Current Asthma' })).not.toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox', { name: 'Search measures' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search measures' }), 'zzz');
    expect(screen.getByText(/No measures match/)).toBeInTheDocument();
  });

  it('switches sections', async () => {
    const user = userEvent.setup();
    const props = renderHelp({ section: 'measures' });
    await user.click(screen.getByRole('button', { name: HELP_SECTION_LABELS.methods }));
    expect(props.onTopicChange).toHaveBeenLastCalledWith({ section: 'methods' });
  });

  it('closes with the × button or Escape', async () => {
    const user = userEvent.setup();
    const props = renderHelp({ section: 'map' });
    await user.click(screen.getByRole('button', { name: 'Close help' }));
    expect(props.onClose).toHaveBeenCalledTimes(1);

    // Focus is inside the panel (on its heading), so Escape reaches it
    await user.keyboard('{Escape}');
    expect(props.onClose).toHaveBeenCalledTimes(2);
  });

  it('opens "Reading a scan" at the part an ⓘ asked for', () => {
    renderHelp({ section: 'scans', anchor: 'q' });
    expect(screen.getByRole('heading', { name: 'Reading a scan' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'q: false discovery rate' })).toHaveFocus();
  });

  it('links from Using the map to Reading a scan', async () => {
    const user = userEvent.setup();
    const props = renderHelp({ section: 'map' });
    await user.click(screen.getByRole('button', { name: 'Reading a scan' }));
    expect(props.onTopicChange).toHaveBeenLastCalledWith({ section: 'scans' });
  });
});
