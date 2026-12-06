'use client';

// The scatter plot for the two-measure view: every county with both values as a dot, at its actual
// values (the map and the correlation use thirds and ranks). Dots use the map's 3×3 colors, the dashed
// lines are the thirds' boundaries, and the dark line is a running-median trend. Hovering a dot names the
// county; clicking it selects the county, as clicking the map does. Pure React and SVG, no map code.
import { useMemo, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react';
import { PAIR_COLORS, formatValue, type Measure } from './config';
import { countyLabel, type CountyIndex } from './countyStats';
import { binOf, cellOf, pairedValues, type PairSummary } from './stats';
import { compactNumber, makeAxis, nearestPoint, runningMedian } from './scatter';

export const SCATTER_TITLE = 'Scatter plot';

interface ScatterPlotProps {
  index: CountyIndex;
  x: Measure; // across
  y: Measure; // up
  summary: PairSummary;
  pairCell: number | null; // a legend square chosen on the map: other dots fade
  selected: string[]; // selected counties' FIPS codes: drawn with a ring
  onToggleCounty: (fips: string) => void;
  onClose: () => void;
}

const W = 420;
const H = 290;
const M = { left: 54, right: 14, top: 10, bottom: 42 };

const panelStyle: CSSProperties = {
  position: 'absolute',
  bottom: 30, // above the map attribution
  right: 12,
  zIndex: 2,
  width: W + 24,
  background: 'white',
  borderRadius: 8,
  boxShadow: '0 1px 6px rgba(0,0,0,0.25)',
  padding: '8px 12px 10px',
  fontFamily: 'system-ui, sans-serif',
  fontSize: 12,
  color: '#1e293b',
};
const axisText = { fontSize: 10, fill: '#475569' };

export default function ScatterPlot({ index, x, y, summary, pairCell, selected, onToggleCounty, onClose }: ScatterPlotProps) {
  const [hovered, setHovered] = useState<number | null>(null);

  const data = useMemo(() => {
    const values = pairedValues(index, x.id, y.id);
    const xAxis = makeAxis(values.x, M.left, W - M.right, x.scale === 'log');
    const yAxis = makeAxis(values.y, H - M.bottom, M.top, y.scale === 'log');
    const points = values.fips.map((fips, i) => ({
      fips,
      xv: values.x[i],
      yv: values.y[i],
      px: xAxis.toPx(values.x[i]),
      py: yAxis.toPx(values.y[i]),
      cell: cellOf(binOf(values.x[i], summary.xCuts), binOf(values.y[i], summary.yCuts)),
    }));
    const trend = runningMedian(values.x, values.y).map((p) => `${xAxis.toPx(p.x).toFixed(1)},${yAxis.toPx(p.y).toFixed(1)}`);
    return { points, xAxis, yAxis, trend: trend.join(' ') };
  }, [index, x, y, summary]);

  const { points, xAxis, yAxis } = data;
  const hoveredPoint = hovered !== null ? points[hovered] : null;
  const selectedPoints = points.filter((p) => selected.includes(p.fips));
  const colorOf = (cell: number) => PAIR_COLORS[Math.floor(cell / 3)][cell % 3];

  // Mouse position in the SVG's own coordinates (it scales with the panel)
  const toSvg = (e: ReactMouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - box.left) / (box.width || W)) * W, ((e.clientY - box.top) / (box.height || H)) * H];
  };

  return (
    <section aria-label={SCATTER_TITLE} style={panelStyle}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontWeight: 600 }}>
          {y.short} vs. {x.short}
        </span>
        <button
          type="button"
          aria-label="Close scatter plot"
          onClick={onClose}
          style={{ marginLeft: 'auto', fontSize: 12, padding: '0 6px', border: '1px solid #cbd5e1', borderRadius: 4, background: 'white', cursor: 'pointer' }}
        >
          ×
        </button>
      </div>

      <svg
        role="img"
        aria-label={`Scatter plot of ${points.length.toLocaleString('en-US')} counties: ${y.short} going up, ${x.short} going across`}
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        style={{ display: 'block', cursor: hoveredPoint ? 'pointer' : 'default' }}
        onMouseMove={(e) => {
          const [px, py] = toSvg(e);
          setHovered(nearestPoint(points, px, py));
        }}
        onMouseLeave={() => setHovered(null)}
        onClick={(e) => {
          const [px, py] = toSvg(e);
          const i = nearestPoint(points, px, py);
          if (i !== null) onToggleCounty(points[i].fips);
        }}
      >
        {/* Axes and tick labels */}
        <line x1={M.left} y1={H - M.bottom} x2={W - M.right} y2={H - M.bottom} stroke="#94a3b8" />
        <line x1={M.left} y1={M.top} x2={M.left} y2={H - M.bottom} stroke="#94a3b8" />
        {xAxis.ticks.map((t) => (
          <g key={`x${t}`}>
            <line x1={xAxis.toPx(t)} y1={H - M.bottom} x2={xAxis.toPx(t)} y2={H - M.bottom + 4} stroke="#94a3b8" />
            <text x={xAxis.toPx(t)} y={H - M.bottom + 14} textAnchor="middle" {...axisText}>
              {compactNumber(t)}
            </text>
          </g>
        ))}
        {yAxis.ticks.map((t) => (
          <g key={`y${t}`}>
            <line x1={M.left - 4} y1={yAxis.toPx(t)} x2={M.left} y2={yAxis.toPx(t)} stroke="#94a3b8" />
            <text x={M.left - 6} y={yAxis.toPx(t) + 3} textAnchor="end" {...axisText}>
              {compactNumber(t)}
            </text>
          </g>
        ))}
        <text x={(M.left + W - M.right) / 2} y={H - 6} textAnchor="middle" {...axisText} fontSize={11}>
          {x.short}
          {x.unit.trim() ? ` (${x.unit.trim()})` : ''}
          {xAxis.log ? ', log scale' : ''}
        </text>
        <text
          transform={`translate(12 ${(M.top + H - M.bottom) / 2}) rotate(-90)`}
          textAnchor="middle"
          {...axisText}
          fontSize={11}
        >
          {y.short}
          {y.unit.trim() ? ` (${y.unit.trim()})` : ''}
          {yAxis.log ? ', log scale' : ''}
        </text>

        {/* Where the map's thirds split */}
        {summary.xCuts.map((c, i) => (
          <line key={`xc${i}`} x1={xAxis.toPx(c)} y1={M.top} x2={xAxis.toPx(c)} y2={H - M.bottom} stroke="#cbd5e1" strokeDasharray="3 3" />
        ))}
        {summary.yCuts.map((c, i) => (
          <line key={`yc${i}`} x1={M.left} y1={yAxis.toPx(c)} x2={W - M.right} y2={yAxis.toPx(c)} stroke="#cbd5e1" strokeDasharray="3 3" />
        ))}

        {/* One dot per county */}
        <g data-testid="scatter-dots">
          {points.map((p) => (
            <circle
              key={p.fips}
              cx={p.px}
              cy={p.py}
              r={2.2}
              fill={colorOf(p.cell)}
              opacity={pairCell === null || pairCell === p.cell ? 0.75 : 0.08}
            />
          ))}
        </g>

        {/* Trend: running median */}
        {data.trend && <polyline points={data.trend} fill="none" stroke="#0f172a" strokeWidth={2} data-testid="scatter-trend" />}

        {/* Selected counties, then the hovered one, drawn on top */}
        {selectedPoints.map((p) => (
          <circle key={`s${p.fips}`} cx={p.px} cy={p.py} r={5} fill="none" stroke="#0f172a" strokeWidth={1.5} />
        ))}
        {hoveredPoint && <circle cx={hoveredPoint.px} cy={hoveredPoint.py} r={5} fill="none" stroke="#1d4ed8" strokeWidth={2} />}
      </svg>

      <div aria-live="polite" style={{ minHeight: 16, color: '#1e293b' }}>
        {hoveredPoint
          ? `${countyLabel(index.byFips.get(hoveredPoint.fips))}: ${y.short} ${formatValue(hoveredPoint.yv, y)}, ${x.short} ${formatValue(hoveredPoint.xv, x)}`
          : ''}
      </div>
      <div style={{ color: '#64748b', fontSize: 11, lineHeight: 1.45 }}>
        Each dot is a county ({points.length.toLocaleString('en-US')}), at its actual values, in the map&apos;s colors.
        Dashed lines split the thirds; the dark line is the running median trend. Click a dot to select its county.
      </div>
    </section>
  );
}
