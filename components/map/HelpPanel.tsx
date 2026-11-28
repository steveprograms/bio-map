'use client';

// The help panel: opens on the right, beside the map (the map stays usable). Three sections:
// measures (a searchable list, and a card for each measure), using the map, and methods.
// Pure React (no map code), so it's easy to unit test.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { ROLE_COLORS, ROLE_LABELS, formatValue, type Measure } from './config';
import { TAG_DESCRIPTIONS, TAG_LABELS, infoFor, searchText } from './measureInfo';

export type HelpSection = 'measures' | 'map' | 'methods';
export interface HelpTopic {
  section: HelpSection;
  measureId?: string; // in the measures section: the measure whose card is open
}

export const HELP_SECTION_LABELS: Record<HelpSection, string> = {
  measures: 'Measures',
  map: 'Using the map',
  methods: 'Methods',
};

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
  const measure = topic.measureId ? measures.find((m) => m.id === topic.measureId) : undefined;

  // Move focus to the heading whenever the panel opens or changes topic, so keyboard and screen reader
  // users land on the new content
  useEffect(() => {
    headingRef.current?.focus();
  }, [topic.section, topic.measureId]);

  return (
    <aside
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
      {topic.section === 'map' && <MapHelp headingRef={headingRef} />}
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
  const categories = [...new Set(matches.map((m) => m.category))];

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
      {categories.map((category) => (
        <div key={category}>
          <div style={sectionHeading}>{category}</div>
          {matches
            .filter((m) => m.category === category)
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

function MapHelp({ headingRef }: { headingRef: HeadingRef }) {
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
        It’s a way to find pairs worth a closer look, not proof of a link.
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
    </div>
  );
}
