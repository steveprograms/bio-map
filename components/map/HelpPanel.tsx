'use client';

// The help panel: opens on the right, beside the map (the map stays usable). Four sections:
// measures (a searchable list, and a card for each measure), using the map, reading a scan, and methods.
// Pure React (no map code), so it's easy to unit test.
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { ROLE_COLORS, ROLE_LABELS, formatValue, groupMeasures, type Measure } from './config';
import { TAG_DESCRIPTIONS, TAG_LABELS, infoFor, searchText } from './measureInfo';
import type { MethodsSectionId } from '../methods/MethodsContent';

export type HelpSection = 'measures' | 'map' | 'scans' | 'methods';

// Places in the scans section that an ⓘ can open the panel at
export type ScanHelpAnchor = 'plot' | 'r' | 'ci' | 'rawR' | 'counties' | 'q' | 'adjust' | 'spatial' | 'cautions';

export interface HelpTopic {
  section: HelpSection;
  measureId?: string; // in the measures section: the measure whose card is open
  anchor?: ScanHelpAnchor; // in the scans section: the part to jump to
}

export const HELP_SECTION_LABELS: Record<HelpSection, string> = {
  measures: 'Measures',
  map: 'Using the map',
  scans: 'Scans',
  methods: 'Methods',
};

const anchorId = (anchor: ScanHelpAnchor) => `help-scan-${anchor}`;

interface HelpPanelProps {
  topic: HelpTopic;
  measures: Measure[];
  onTopicChange: (topic: HelpTopic) => void;
  onClose: () => void;
  onShowOnMap?: (measureId: string) => void;
}

const panelStyle: CSSProperties = {
  position: 'absolute',
  top: 12,
  right: 52, // same spot as the selection panel, leaving room for the zoom buttons
  zIndex: 3,
  width: 330,
  maxHeight: 'calc(100% - 24px)',
  overflowY: 'auto',
  background: 'white',
  borderRadius: 8,
  boxShadow: '0 1px 6px rgba(0,0,0,0.25)',
  padding: '10px 14px 14px',
  fontFamily: 'system-ui, sans-serif',
  fontSize: 13,
  lineHeight: 1.5,
  color: '#1e293b',
};
const smallButton: CSSProperties = {
  fontSize: 12,
  padding: '2px 8px',
  borderRadius: 4,
  border: '1px solid #cbd5e1',
  background: 'white',
  cursor: 'pointer',
};
const linkButton: CSSProperties = {
  border: 'none',
  background: 'none',
  padding: 0,
  color: '#1d4ed8',
  cursor: 'pointer',
  fontSize: 'inherit',
  textAlign: 'left',
};
const chip: CSSProperties = {
  display: 'inline-block',
  fontSize: 11,
  padding: '0 6px',
  borderRadius: 4,
  background: '#f1f5f9',
  color: '#475569',
  marginRight: 4,
  marginBottom: 4,
};
const sectionHeading: CSSProperties = { fontSize: 12, fontWeight: 600, color: '#475569', margin: '12px 0 2px' };
const muted: CSSProperties = { color: '#64748b', fontSize: 12 };

export default function HelpPanel({ topic, measures, onTopicChange, onClose, onShowOnMap }: HelpPanelProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const measure = topic.measureId ? measures.find((m) => m.id === topic.measureId) : undefined;

  // Move focus to the heading (or the part asked for) whenever the panel opens or changes topic, so
  // keyboard and screen reader users land on the new content
  useEffect(() => {
    const target = topic.anchor
      ? panelRef.current?.querySelector<HTMLElement>(`#${anchorId(topic.anchor)}`)
      : headingRef.current;
    target?.focus();
    target?.scrollIntoView?.({ block: 'start' });
  }, [topic.section, topic.measureId, topic.anchor]);

  return (
    <aside
      ref={panelRef}
      role="complementary"
      aria-label="Help"
      style={panelStyle}
      onKeyDown={(e) => {
        // Escape closes help only (not a scan or comparison that's also open)
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        {measure && (
          <button type="button" style={smallButton} onClick={() => onTopicChange({ section: 'measures' })}>
            ← All measures
          </button>
        )}
        <span style={{ fontWeight: 600 }}>Help</span>
        <button type="button" aria-label="Close help" onClick={onClose} style={{ ...smallButton, marginLeft: 'auto' }}>
          ×
        </button>
      </div>

      <div role="group" aria-label="Help sections" style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
        {(Object.keys(HELP_SECTION_LABELS) as HelpSection[]).map((section) => (
          <button
            key={section}
            type="button"
            aria-pressed={topic.section === section}
            onClick={() => onTopicChange({ section })}
            style={{
              ...smallButton,
              background: topic.section === section ? '#1e293b' : 'white',
              color: topic.section === section ? 'white' : '#1e293b',
            }}
          >
            {HELP_SECTION_LABELS[section]}
          </button>
        ))}
      </div>

      {topic.section === 'measures' && measure && (
        <MeasureCard
          measure={measure}
          measures={measures}
          headingRef={headingRef}
          onOpenMeasure={(id) => onTopicChange({ section: 'measures', measureId: id })}
          onShowOnMap={onShowOnMap}
        />
      )}
      {topic.section === 'measures' && !measure && (
        <MeasureList
          measures={measures}
          headingRef={headingRef}
          onOpenMeasure={(id) => onTopicChange({ section: 'measures', measureId: id })}
        />
      )}
      {topic.section === 'map' && (
        <MapHelp headingRef={headingRef} onOpenScans={() => onTopicChange({ section: 'scans' })} />
      )}
      {topic.section === 'scans' && <ScanHelp headingRef={headingRef} />}
      {topic.section === 'methods' && <MethodsHelp headingRef={headingRef} />}
    </aside>
  );
}

type HeadingRef = RefObject<HTMLHeadingElement | null>;

function Heading({ headingRef, children }: { headingRef: HeadingRef; children: ReactNode }) {
  return (
    <h2 ref={headingRef} tabIndex={-1} style={{ fontSize: 16, fontWeight: 600, margin: '0 0 6px', outline: 'none' }}>
      {children}
    </h2>
  );
}

// The largest county count among the measures: the number of counties with any data
const totalCountiesOf = (measures: Measure[]) => Math.max(0, ...measures.map((m) => m.counties));

function MeasureCard({
  measure,
  measures,
  headingRef,
  onOpenMeasure,
  onShowOnMap,
}: {
  measure: Measure;
  measures: Measure[];
  headingRef: HeadingRef;
  onOpenMeasure: (id: string) => void;
  onShowOnMap?: (id: string) => void;
}) {
  const info = infoFor(measure, totalCountiesOf(measures));
  const related = (info.related ?? [])
    .map((id) => measures.find((m) => m.id === id))
    .filter((m): m is Measure => Boolean(m));

  return (
    <div>
      <Heading headingRef={headingRef}>{measure.short}</Heading>
      <div style={{ marginBottom: 4 }}>
        <span style={{ ...chip, background: ROLE_COLORS[measure.role], color: 'white' }}>{ROLE_LABELS[measure.role]}</span>
        {info.tags.map((tag) => (
          <span key={tag} style={chip} title={TAG_DESCRIPTIONS[tag]}>
            {TAG_LABELS[tag]}
          </span>
        ))}
      </div>

      <p style={{ margin: '4px 0' }}>{info.about ?? info.summary}</p>

      <div style={sectionHeading}>The numbers</div>
      <div>{measure.valueType}</div>
      <div style={muted}>
        Years: {measure.period}. Counties with a value: {measure.counties.toLocaleString('en-US')}. Most counties
        (middle 90%) fall between {formatValue(measure.p05, measure)} and {formatValue(measure.p95, measure)}.
      </div>

      {info.howMade && (
        <>
          <div style={sectionHeading}>How it was made</div>
          <div>{info.howMade}</div>
        </>
      )}

      {info.caveats.length > 0 && (
        <div style={{ background: '#fffbeb', color: '#78350f', borderRadius: 6, padding: '6px 10px', marginTop: 12 }}>
          <div style={{ fontWeight: 600, fontSize: 12, marginBottom: 2 }}>Keep in mind</div>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {info.caveats.map((caveat) => (
              <li key={caveat} style={{ marginBottom: 2 }}>
                {caveat}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div style={sectionHeading}>Source</div>
      <div>
        {info.sourceUrl ? (
          <a href={info.sourceUrl} target="_blank" rel="noreferrer" style={{ color: '#1d4ed8' }}>
            {measure.source} ↗
          </a>
        ) : (
          measure.source
        )}
      </div>

      {related.length > 0 && (
        <>
          <div style={sectionHeading}>Related measures</div>
          <div>
            {related.map((m, i) => (
              <span key={m.id}>
                {i > 0 && ', '}
                <button type="button" style={linkButton} onClick={() => onOpenMeasure(m.id)}>
                  {m.short}
                </button>
              </span>
            ))}
          </div>
        </>
      )}

      {onShowOnMap && (
        <button type="button" style={{ ...smallButton, marginTop: 12 }} onClick={() => onShowOnMap(measure.id)}>
          Show on map
        </button>
      )}
    </div>
  );
}

function MeasureList({
  measures,
  headingRef,
  onOpenMeasure,
}: {
  measures: Measure[];
  headingRef: HeadingRef;
  onOpenMeasure: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = measures.filter((m) => words.every((word) => searchText(m).includes(word)));
  const groups = groupMeasures(matches);

  return (
    <div>
      <Heading headingRef={headingRef}>Measures</Heading>
      <input
        type="search"
        aria-label="Search measures"
        placeholder="Search, for example smoke or asthma"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ width: '100%', fontSize: 13, padding: '4px 6px', boxSizing: 'border-box', marginBottom: 6, border: '1px solid #94a3b8', borderRadius: 4, background: 'white' }}      />
      {matches.length === 0 && <div style={muted}>No measures match “{query}”.</div>}
      {groups.map((group) => (
        <div key={group.label}>
          <div style={sectionHeading}>{group.label}</div>
          {group.measures
            .map((m) => (
              <div key={m.id}>
                <button type="button" style={{ ...linkButton, padding: '1px 0' }} onClick={() => onOpenMeasure(m.id)}>
                  {m.short}
                </button>
              </div>
            ))}
        </div>
      ))}
    </div>
  );
}

function MapHelp({ headingRef, onOpenScans }: { headingRef: HeadingRef; onOpenScans: () => void }) {
  return (
    <div>
      <Heading headingRef={headingRef}>Using the map</Heading>
      <div style={sectionHeading}>One measure</div>
      <p style={{ margin: '2px 0' }}>
        Turn on County data and pick a measure. Darker counties have higher values. Colors span the middle 90% of
        counties, so a few extreme counties don’t wash out the rest. Striped counties have no data.
      </p>
      <div style={sectionHeading}>Two measures</div>
      <p style={{ margin: '2px 0' }}>
        Colors each county by two measures at once, splitting each into thirds (low, middle, high). Dark blue
        counties are high on both. Click a legend square to show only those counties. Overlap shows where measures
        go together, not that one causes the other.
      </p>
      <div style={sectionHeading}>Selecting and comparing counties</div>
      <p style={{ margin: '2px 0' }}>
        Click counties to select up to six, then compare them side by side. Click a selected county again to remove
        it.
      </p>
      <div style={sectionHeading}>Scans</div>
      <p style={{ margin: '2px 0' }}>
        A scan tests one outcome or exposure against many measures at once and lists the strongest associations.
        It’s a way to find pairs worth a closer look, not proof of a link.{' '}
        <button type="button" style={linkButton} onClick={onOpenScans}>
          Reading a scan
        </button>
      </p>
    </div>
  );
}

// A heading an ⓘ can jump to
function ScanHeading({ anchor, children }: { anchor: ScanHelpAnchor; children: ReactNode }) {
  return (
    <h3 id={anchorId(anchor)} tabIndex={-1} style={{ ...sectionHeading, fontSize: 13, color: '#1e293b', outline: 'none' }}>
      {children}
    </h3>
  );
}
const para: CSSProperties = { margin: '2px 0' };

export const METHODS_PAGE_URL = '/methods';

// A link to the full Methods page (or one of its sections), in a new tab so the map and any scan stay as they are
function MethodsLink({ section, children }: { section?: MethodsSectionId; children: ReactNode }) {
  return (
    <Link
      href={section ? `${METHODS_PAGE_URL}#${section}` : METHODS_PAGE_URL}
      target="_blank"
      rel="noopener"
      style={{ color: '#1d4ed8', textDecoration: 'underline' }}
    >
      {children}
      {/* The space sits outside the hidden text: accessible names trim each element's text */}{' '}
      <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        (opens in a new tab)
      </span>
    </Link>
  );
}

function ScanHelp({ headingRef }: { headingRef: HeadingRef }) {
  return (
    <div>
      <Heading headingRef={headingRef}>Reading a scan</Heading>
      <p style={para}>
        A scan takes one measure (an outcome such as asthma, or an exposure such as wildfire smoke) and tests it
        against many others at once, across all counties with data for both. It finds pairs worth a closer look; it
        doesn’t show that one thing causes another.
      </p>

      <ScanHeading anchor="plot">The plot</ScanHeading>
      <p style={para}>
        Each point is one measure. Left to right is the correlation (r): points to the right go up together with
        the chosen measure, points to the left go the opposite way. Higher points have stronger evidence (smaller
        q). Points above the dashed line have q below 0.05; faded points are below it. Colors show each
        measure’s role. A triangle at the top means the evidence is too strong to fit on the chart. Click a point
        to see that pair on the map.
      </p>

      <ScanHeading anchor="r">r: correlation</ScanHeading>
      <p style={para}>
        How consistently two measures rise and fall together across counties, from −1 to 1. It’s a Spearman
        correlation: counties are ranked on each measure and the ranks are compared, so a few extreme counties
        can’t dominate. As a rough guide, about 0.1 is small, 0.3 moderate and 0.5 large. A negative r means one
        is higher where the other is lower. r shows how consistent a pattern is, not how big the difference is in
        real units.
      </p>

      <ScanHeading anchor="ci">95% CI: confidence interval</ScanHeading>
      <p style={para}>
        The range of r values the data are consistent with. A narrow range means r is pinned down well; a range
        that crosses 0 means the direction isn’t certain. With the spatial correction on, it uses the effective
        number of counties, so it’s wider.
      </p>

      <ScanHeading anchor="rawR">Unadjusted r</ScanHeading>
      <p style={para}>
        Shown when you adjust for covariates: the correlation before adjusting. If r shrinks a lot after
        adjusting, much of the pattern was explained by the covariates. If it holds up, it isn’t explained by them
        (though it could still be explained by something not included).
      </p>

      <ScanHeading anchor="counties">Counties and eff.</ScanHeading>
      <p style={para}>
        Counties is how many counties have a value for every measure in that test. Measures covering fewer
        counties (for example, rare cancers or lower-48-only data) give less certain results. With the spatial
        correction on, eff. is the effective number of counties: nearby counties resemble each other, so they
        carry less independent information than their count suggests.
      </p>

      <ScanHeading anchor="q">q: false discovery rate</ScanHeading>
      <p style={para}>
        A scan runs many tests at once, so some will look strong by chance. q accounts for that (the
        Benjamini–Hochberg method): among all results with q below 0.05, about 5% are expected to be false
        alarms. Smaller is stronger evidence, but with thousands of counties even tiny correlations can get very
        small q, so look at r too. <MethodsLink section="fdr">More on q</MethodsLink>
      </p>

      <ScanHeading anchor="adjust">Adjust for</ScanHeading>
      <p style={para}>
        Adjusting removes what chosen covariates explain before comparing (a partial correlation). It helps when
        something else, such as poverty or smoking, drives both measures. The suggested set (poverty, smoking, age
        65 and older) covers common drivers of health differences between counties. Don’t adjust for something
        the exposure itself causes (a step on the way to the outcome): that can hide a real effect.{' '}
        <MethodsLink section="adjust">Choosing covariates</MethodsLink>
      </p>

      <ScanHeading anchor="spatial">Correct for spatial autocorrelation</ScanHeading>
      <p style={para}>
        Nearby counties tend to be alike, in both exposures and health. Without a correction, the scan treats every
        county as independent evidence, which makes q far too small. The correction (Dutilleul’s modified t-test)
        works out an effective number of counties from how alike neighbors are, and uses it for p, q and the
        confidence interval. It’s on by default; it takes a moment to finish, and until then uncorrected results
        are shown. It’s approximate, so treat q near 0.05 with care.{' '}
        <MethodsLink section="spatial">How the correction works</MethodsLink>
      </p>

      <ScanHeading anchor="cautions">Cautions</ScanHeading>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        <li>Going together is not the same as causing. Other differences between counties can explain a pattern.</li>
        <li>A county-level pattern may not hold for individual people living there (the ecological fallacy).</li>
        <li>
          Many health measures (CDC PLACES) are modeled partly from demographics, so some correlate with
          demographic measures by construction.
        </li>
        <li>
          Measures come from different years (2019 to 2024), and some health effects, such as cancer, take years to
          develop.
        </li>
        <li>The map of a pair always shows the unadjusted values, even when the scan was adjusted.</li>
      </ul>
      <p style={{ ...para, marginTop: 8 }}>
        <MethodsLink>Full methods</MethodsLink>: the data, the statistics and their limitations in detail.
      </p>
    </div>
  );
}

function MethodsHelp({ headingRef }: { headingRef: HeadingRef }) {
  return (
    <div>
      <Heading headingRef={headingRef}>Methods</Heading>
      <p style={{ margin: '2px 0' }}>
        Associations here compare counties, not people. Measures are ranked across counties, and the ranks are
        correlated (Spearman correlation), which keeps a few extreme counties from dominating.
      </p>
      <div style={sectionHeading}>Things to keep in mind</div>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        <li>Going together is not the same as causing. Other differences between counties can explain a pattern.</li>
        <li>
          A county-level pattern may not hold for individual people living there (the ecological fallacy).
        </li>
        <li>
          Many measures are modeled estimates, not direct counts, and some are partly built from the same census
          data, which can make them correlate by construction.
        </li>
        <li>Measures come from different years, from 2019 to 2024.</li>
      </ul>
      <p style={{ ...para, marginTop: 8 }}>
        The <MethodsLink>Methods page</MethodsLink> explains the data sources, the statistics (correlation, p-values,
        q, adjusting and the spatial correction) and their limitations in full.
      </p>
    </div>
  );
}
