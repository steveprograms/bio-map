// End-to-end tests: run the real app in a real browser.
// These need an internet connection, since the base map comes from OpenFreeMap.
import { expect, test, type Page } from '@playwright/test';
import {
  COUNTY_MODE_LABELS,
  DATA_SOURCES,
  DEFAULT_PAIR,
  LAYER_GROUPS,
  LAYER_LABELS,
  MEASURE_PICKER_LABEL,
  OPEN_SCAN_LABEL,
  MEASURES_URL,
  PAIR_COLORS,
  WORKER_URL,
  type LayerKey,
} from '../components/map/config';

// Opens the home page and waits until all our layers have been added
async function openLoadedMap(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('map')).toHaveAttribute('data-loaded', 'true', { timeout: 30_000 });
}

// Reads a layer's visibility from the live map (exposed as window.__usMap in development)
function layerVisibility(page: Page, layerId: string) {
  return page.evaluate((id) => window.__usMap?.getLayoutProperty(id, 'visibility'), layerId);
}

test('map loads without worker or page errors', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /worker|measures/i.test(msg.text())) problems.push(msg.text());
  });

  await openLoadedMap(page);

  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  expect(problems).toEqual([]);
});

test('data files and the MapLibre worker are served', async ({ request }) => {
  for (const url of [...Object.values(DATA_SOURCES), MEASURES_URL, WORKER_URL]) {
    const response = await request.get(url);
    expect(response.ok(), `${url} returned ${response.status()}`).toBe(true);
  }
});

for (const key of Object.keys(LAYER_GROUPS) as LayerKey[]) {
  const label = LAYER_LABELS[key];

  test(`"${label}" checkbox shows and hides its map layers`, async ({ page }) => {
    await openLoadedMap(page);
    const checkbox = page.getByLabel(label, { exact: true });

    for (const id of LAYER_GROUPS[key]) expect(await layerVisibility(page, id)).toBe('none');

    await checkbox.check();
    for (const id of LAYER_GROUPS[key]) {
      await expect.poll(() => layerVisibility(page, id)).toBe('visible');
    }

    await checkbox.uncheck();
    for (const id of LAYER_GROUPS[key]) {
      await expect.poll(() => layerVisibility(page, id)).toBe('none');
    }
  });
}

// Clicks the map at a longitude/latitude (converted to a screen position by the live map)
async function clickLngLat(page: Page, lng: number, lat: number) {
  const point = await page.evaluate(([x, y]) => {
    const p = window.__usMap!.project([x, y]);
    return { x: p.x, y: p.y };
  }, [lng, lat]);
  const box = await page.getByTestId('map').boundingBox();
  await page.mouse.click(box!.x + point.x, box!.y + point.y);
}

test('clicking counties selects them, and they can be compared and removed', async ({ page }) => {
  await openLoadedMap(page);

  await clickLngLat(page, -87.75, 41.84); // Cook County, IL
  const panel = page.getByRole('region', { name: 'Selected counties' });
  await expect(panel.getByRole('article', { name: 'Cook, IL' })).toBeVisible();

  await clickLngLat(page, -95.4, 29.85); // Harris County, TX
  await expect(panel.getByRole('article')).toHaveCount(2);

  // The map outlines exactly the selected counties
  const outlined = () =>
    page.evaluate(() => JSON.stringify(window.__usMap?.getFilter('county-selected')));
  await expect.poll(outlined).toContain('17031');
  await expect.poll(outlined).toContain('48201');

  await panel.getByRole('button', { name: 'Compare' }).click();
  const dialog = page.getByRole('dialog', { name: 'Compare counties' });
  await expect(dialog.getByRole('columnheader', { name: 'Harris, TX' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();

  await panel.getByRole('button', { name: 'Remove Cook, IL' }).click();
  await expect(panel.getByRole('article')).toHaveCount(1);

  // Clicking a selected county again unselects it
  await clickLngLat(page, -95.4, 29.85);
  await expect(panel).toBeHidden();
});

test('facility popups close with their × or a map click, without selecting a county', async ({ page }) => {
  await openLoadedMap(page);
  await page.getByLabel(LAYER_LABELS.tri, { exact: true }).check();

  // Zoom in on the Houston Ship Channel, where there are many facilities, and wait for it to draw
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const map = window.__usMap!;
        map.jumpTo({ center: [-95.1, 29.73], zoom: 10 });
        map.once('idle', () => resolve(null));
      })
  );

  // Screen positions: one facility, and one spot with no facility under it. Both must be
  // spots where the map itself is on top (not under the layer panel or near an edge).
  const spots = await page.evaluate(() => {
    const map = window.__usMap!;
    const canvas = map.getCanvas();
    const rect = canvas.getBoundingClientRect();
    const mapIsOnTop = (x: number, y: number) =>
      x > 20 && y > 20 && x < rect.width - 20 && y < rect.height - 20 &&
      document.elementFromPoint(rect.left + x, rect.top + y) === canvas;
    const facilityAt = (x: number, y: number) =>
      map.queryRenderedFeatures([x, y], { layers: ['tri-points'] }).length > 0;

    const facility = map
      .queryRenderedFeatures({ layers: ['tri-points'] })
      .map((f) => map.project((f.geometry as unknown as { coordinates: [number, number] }).coordinates))
      .find((p) => mapIsOnTop(p.x, p.y) && facilityAt(p.x, p.y))!;

    const grid = [0.5, 0.4, 0.6, 0.3, 0.7, 0.8].flatMap((fx) =>
      [0.75, 0.85, 0.65, 0.5].map((fy) => [fx * rect.width, fy * rect.height])
    );
    const empty = grid.find(([x, y]) => mapIsOnTop(x, y) && !facilityAt(x, y))!;

    return { facility: { x: facility.x, y: facility.y }, empty: { x: empty[0], y: empty[1] } };
  });
  const box = (await page.getByTestId('map').boundingBox())!;
  const click = (p: { x: number; y: number }) => page.mouse.click(box.x + p.x, box.y + p.y);
  const popup = page.locator('.maplibregl-popup');

  // Close with the × button
  await click(spots.facility);
  await expect(popup).toBeVisible();
  await popup.getByRole('button', { name: 'Close popup' }).click();
  await expect(popup).toBeHidden();

  // Close by clicking elsewhere: that click only closes the popup
  await click(spots.facility);
  await expect(popup).toBeVisible();
  await click(spots.empty);
  await expect(popup).toBeHidden();
  await expect(page.getByRole('region', { name: 'Selected counties' })).toBeHidden();

  // With no popup open, a click selects a county as usual
  await click(spots.empty);
  await expect(page.getByRole('region', { name: 'Selected counties' })).toBeVisible();
});

test('picking a different health measure recolors the map', async ({ page }) => {
  await openLoadedMap(page);
  await page.getByLabel(LAYER_LABELS.health, { exact: true }).check();

  const picker = page.getByLabel(MEASURE_PICKER_LABEL, { exact: true });
  const current = await picker.inputValue();
  const other = await picker.locator(`option:not([value="${current}"])`).first().getAttribute('value');
  expect(other, 'the picker should offer more than one measure').toBeTruthy();

  await picker.selectOption(other!);

  const fillColor = () =>
    page.evaluate(() => JSON.stringify(window.__usMap?.getPaintProperty('health-fill', 'fill-color')));
  await expect.poll(fillColor).toContain(`"${other}"`);
});

test('the ⓘ beside the measure picker opens its help card, which can be closed', async ({ page }) => {
  await openLoadedMap(page);
  await page.getByLabel(LAYER_LABELS.health, { exact: true }).check();
  await page.getByLabel(MEASURE_PICKER_LABEL, { exact: true }).selectOption('NRI_HEAT_FREQ');

  await page.getByRole('button', { name: 'About Heat Waves' }).click();
  const help = page.getByRole('complementary', { name: 'Help' });
  await expect(help.getByRole('heading', { name: 'Heat Waves' })).toBeVisible();
  await expect(help.getByText('Keep in mind')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(help).toHaveCount(0);
});

test('two-measure mode colors counties by both measures and can show one legend square alone', async ({ page }) => {
  await openLoadedMap(page);
  await page.getByLabel(LAYER_LABELS.health, { exact: true }).check();
  await page.getByRole('button', { name: COUNTY_MODE_LABELS.pair }).click();

  const paint = (property: 'fill-color' | 'fill-opacity') =>
    page.evaluate((p) => JSON.stringify(window.__usMap?.getPaintProperty('health-fill', p)), property);

  // The fill now uses both default measures and the 3×3 colors
  await expect.poll(() => paint('fill-color')).toContain(`"${DEFAULT_PAIR.xId}"`);
  const color = await paint('fill-color');
  expect(color).toContain(`"${DEFAULT_PAIR.yId}"`);
  expect(color).toContain(PAIR_COLORS[2][2]);
  await expect(page.getByText(/counties have both values/)).toBeVisible();

  // Clicking the top-right legend square fades every other square's counties
  await page.getByRole('group', { name: 'Legend squares' }).getByRole('button').nth(2).click();
  await expect.poll(() => paint('fill-opacity')).toContain('0.12');
  await page.getByRole('button', { name: 'Show all squares' }).click();
  await expect.poll(() => paint('fill-opacity')).toBe('0.85');

  // Back to one measure
  await page.getByRole('button', { name: COUNTY_MODE_LABELS.single }).click();
  await expect.poll(() => paint('fill-color')).not.toContain(PAIR_COLORS[2][2]);
});

test('a scan lists results, and clicking one shows that pair on the two-measure map', async ({ page }) => {
  await openLoadedMap(page);
  await page.getByRole('button', { name: `${OPEN_SCAN_LABEL}…` }).click();

  const dialog = page.getByRole('dialog', { name: 'Scan for associations' });
  await expect(dialog).toBeVisible();
  const rows = dialog.getByRole('table', { name: 'Scan results' }).getByRole('row');
  await expect.poll(() => rows.count()).toBeGreaterThan(10); // header + many measures
  await expect(dialog.getByRole('group', { name: 'Volcano plot' }).getByRole('button').first()).toBeVisible();

  // The spatial correction is on by default and fills in effective county counts
  await expect(dialog.getByLabel('Correct for spatial autocorrelation')).toBeChecked();
  await expect(dialog.getByText(/^eff\. /).first()).toBeVisible({ timeout: 30_000 });
  await expect(dialog.getByRole('status')).toHaveCount(0);

  // Adjusting for the suggested covariates adds an unadjusted-r column for comparison
  await dialog.getByRole('button', { name: /^Suggested:/ }).click();
  await expect(dialog.getByRole('columnheader', { name: /Unadjusted r/ })).toBeVisible();

  // Map the top result: the dialog closes and the map shows both measures
  const top = rows.nth(1).getByRole('button');
  const topName = await top.textContent();
  await top.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: COUNTY_MODE_LABELS.pair })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/counties have both values/)).toBeVisible();
  const fillColor = await page.evaluate(() => JSON.stringify(window.__usMap?.getPaintProperty('health-fill', 'fill-color')));
  expect(fillColor).toContain('"CASTHMA"');
  expect(topName).toBeTruthy();
});

test('the scan opens help beside it, at the part an ⓘ points to', async ({ page }) => {
  await openLoadedMap(page);
  await page.getByRole('button', { name: `${OPEN_SCAN_LABEL}…` }).click();
  const dialog = page.getByRole('dialog', { name: 'Scan for associations' });
  await expect(dialog.getByRole('table', { name: 'Scan results' })).toBeVisible();

  await dialog.getByRole('button', { name: 'About q' }).click();
  const help = page.getByRole('complementary', { name: 'Help' });
  await expect(help.getByRole('heading', { name: 'q: false discovery rate' })).toBeFocused();

  // The scan stays open beside the help panel, not underneath it
  await expect(dialog).toBeVisible();
  const helpBox = await help.boundingBox();
  const dialogBox = await dialog.boundingBox();
  expect(dialogBox!.x + dialogBox!.width).toBeLessThanOrEqual(helpBox!.x + 1);

  // Escape closes help first, then the scan
  await page.keyboard.press('Escape');
  await expect(help).toHaveCount(0);
  await expect(dialog).toBeVisible();
});

test('the two-measure view shows a scatter plot, and clicking a dot selects its county', async ({ page }) => {
  await openLoadedMap(page);
  await page.getByLabel(LAYER_LABELS.health, { exact: true }).check();
  await page.getByRole('button', { name: COUNTY_MODE_LABELS.pair }).click();
  await expect(page.getByText(/counties have both values/)).toBeVisible();

  await page.getByRole('button', { name: 'Show scatter plot' }).click();
  const plot = page.getByRole('region', { name: 'Scatter plot' });
  await expect(plot).toBeVisible();
  const dots = plot.getByTestId('scatter-dots').locator('circle');
  expect(await dots.count()).toBeGreaterThan(2000);
  await expect(plot.getByTestId('scatter-trend')).toBeVisible();

  // Click the first dot: its county is selected
  await dots.first().click({ force: true });
  await expect(page.getByRole('region', { name: 'Selected counties' })).toContainText('1 of')

  await plot.getByRole('button', { name: 'Close scatter plot' }).click();
  await expect(plot).toHaveCount(0);
});

test('the Methods page loads, its contents jump to sections, and it links back to the map', async ({ page }) => {
  await page.goto('/methods');
  await expect(page).toHaveTitle(/Methods/);
  await expect(page.getByRole('heading', { level: 1, name: 'Methods' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Data sources' })).toBeVisible();

  await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Spatial autocorrelation' }).click();
  await expect(page).toHaveURL(/\/methods#spatial$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Spatial autocorrelation' })).toBeInViewport();

  await page.getByRole('link', { name: '← Back to the map' }).click();
  await expect(page.getByTestId('map')).toHaveAttribute('data-loaded', 'true', { timeout: 30_000 });
});
