// The /methods page: the full, user-facing explanation of the data and statistics. The help panel gives
// the short version and links here. The data table is built from measures.json and the category notes in
// measureInfo.ts, so it stays current when the data is rebuilt; everything else is written by hand and
// should match stats.ts, spatial.ts and the GitHub wiki's (developer-facing) Statistical Methods page.
// No hooks or browser code, so it renders on the server and is easy to unit test.
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { SCAN_FDR, SUGGESTED_ADJUSTMENT, groupMeasures, type Measure } from '../map/config';
import { CATEGORY_INFO, TAG_DESCRIPTIONS, TAG_LABELS, HOW_MADE_TAGS } from '../map/measureInfo';
import { DISTANCE_BREAKS_KM } from '../map/spatial';

// Sections, in page order. The ids are link targets (/methods#spatial), so keep them stable.
export const METHODS_SECTIONS = [
  { id: 'overview', title: 'What this tool does' },
  { id: 'data', title: 'The data' },
  { id: 'maps', title: 'Reading the maps' },
  { id: 'correlation', title: 'Correlation (r)' },
  { id: 'tests', title: 'p-values and confidence intervals' },
  { id: 'fdr', title: 'Many tests at once (q)' },
  { id: 'adjust', title: 'Adjusting for covariates' },
  { id: 'spatial', title: 'Spatial autocorrelation' },
  { id: 'limits', title: 'Limitations' },
  { id: 'reading', title: 'Further reading' },
] as const;
export type MethodsSectionId = (typeof METHODS_SECTIONS)[number]['id'];

// Tailwind's base styles remove list bullets and paragraph spacing, and the page background turns dark in
// dark mode; these put back ordinary reading styles, for this page only
const PAGE_CSS = `
.methods-page { background: white; color: #1e293b; min-height: 100vh; }
.methods-page p { margin: 8px 0; }
.methods-page ul { list-style: disc; padding-left: 22px; margin: 8px 0; }
.methods-page ol { list-style: decimal; }
.methods-page li { margin: 3px 0; }
.methods-page a { color: #1d4ed8; text-decoration: underline; }
.methods-page sub { font-size: 0.75em; }
`;

const page: CSSProperties = {
  maxWidth: 760,
  margin: '0 auto',
  padding: '24px 20px 64px',
  fontFamily: 'system-ui, sans-serif',
  fontSize: 15,
  lineHeight: 1.6,
  color: '#1e293b',
};
const h2: CSSProperties = { fontSize: 20, fontWeight: 600, margin: '36px 0 8px', scrollMarginTop: 16 };
const h3: CSSProperties = { fontSize: 16, fontWeight: 600, margin: '20px 0 4px' };
const muted: CSSProperties = { color: '#64748b' };
const formula: CSSProperties = {
  fontFamily: 'ui-monospace, monospace',
  fontSize: 14,
  background: '#f1f5f9',
  borderRadius: 4,
  padding: '6px 10px',
  margin: '6px 0',
  overflowX: 'auto',
};
const cell: CSSProperties = {
  borderBottom: '1px solid #e2e8f0',
  padding: '6px 8px',
  textAlign: 'left',
  verticalAlign: 'top',
};

function Section({ id, children }: { id: MethodsSectionId; children: ReactNode }) {
  const title = METHODS_SECTIONS.find((s) => s.id === id)!.title;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} style={h2}>
        {title}
      </h2>
      {children}
    </section>
  );
}

const Formula = ({ children }: { children: ReactNode }) => <div style={formula}>{children}</div>;

// One row per category: how many measures, which years, how they were made, and the source
export function dataSourceRows(measures: Measure[]) {
  const categories: string[] = [];
  for (const group of groupMeasures(measures))
    if (!categories.includes(group.category)) categories.push(group.category);
  return categories.map((category) => {
    const inCategory = measures.filter((m) => m.category === category);
    const info = CATEGORY_INFO[category];
    return {
      category,
      count: inCategory.length,
      years: [...new Set(inCategory.map((m) => m.period))].sort().join(', '),
      howMade: (info?.tags ?? [])
        .filter((t) => HOW_MADE_TAGS.includes(t))
        .map((t) => TAG_LABELS[t])
        .join(', '),
      sourceUrl: info?.sourceUrl,
    };
  });
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');
const labelOf = (id: string, measures: Measure[]) => measures.find((m) => m.id === id)?.short ?? id;

export default function MethodsContent({ measures }: { measures: Measure[] }) {
  const rows = dataSourceRows(measures);
  const suggested = SUGGESTED_ADJUSTMENT.map((id) => labelOf(id, measures)).join(', ');
  const breaks = DISTANCE_BREAKS_KM.filter(Number.isFinite).join(', ');

  return (
    <div className="methods-page">
      <style>{PAGE_CSS}</style>
      <main style={page}>
        <p style={{ margin: 0 }}>
          <Link href="/">← Back to the map</Link>
        </p>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: '12px 0 4px' }}>Methods</h1>
        <p style={{ ...muted, marginTop: 0 }}>
          How the data were put together, how the statistics work, and what they can and can’t tell you.
        </p>

        <nav aria-label="On this page" style={{ background: '#f8fafc', borderRadius: 6, padding: '10px 16px' }}>
          <div style={{ fontWeight: 600, marginBottom: 2 }}>On this page</div>
          <ol style={{ margin: 0, paddingLeft: 20 }}>
            {METHODS_SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>

        <Section id="overview">
          <p>
            This map compares US counties. It brings {measures.length} county measures (health outcomes, environmental
            exposures, and social and behavioral factors) onto the same county map, so they can be looked at side by
            side and tested for patterns. The scans test one measure against many others at once and list the strongest
            associations.
          </p>
          <p>
            The aim is to find patterns worth investigating further. Every result here is an association between
            counties. None of them shows that one thing causes another, or that a pattern between counties holds for the
            people living in them. The <a href="#limits">Limitations</a> section explains why.
          </p>
        </Section>

        <Section id="data">
          <p>
            Each measure has one value per county. Counties use the 2024 Census boundaries, including Connecticut’s nine
            planning regions, which replaced its eight counties in 2022. Data still published for the old Connecticut
            counties are converted to planning regions using town populations.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 14 }}>
              <caption style={{ textAlign: 'left', fontWeight: 600, marginBottom: 4 }}>Data sources</caption>
              <thead>
                <tr>
                  <th style={cell}>Category</th>
                  <th style={cell}>Measures</th>
                  <th style={cell}>Years</th>
                  <th style={cell}>How it was made</th>
                  <th style={cell}>Source</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.category}>
                    <td style={cell}>{row.category}</td>
                    <td style={cell}>{row.count}</td>
                    <td style={cell}>{row.years}</td>
                    <td style={cell}>{row.howMade}</td>
                    <td style={cell}>{row.sourceUrl && <a href={row.sourceUrl}>{hostOf(row.sourceUrl)}</a>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ ...muted, fontSize: 14 }}>
            Each measure’s own card in the help panel (Help → Measures) says more about what it measures and what to
            keep in mind.
          </p>

          <h3 style={h3}>How the numbers were made</h3>
          <p>The measures are made in very different ways, which matters for how much weight a result can bear:</p>
          <ul>
            {HOW_MADE_TAGS.map((tag) => (
              <li key={tag}>
                <strong>{TAG_LABELS[tag]}:</strong> {TAG_DESCRIPTIONS[tag]}
              </li>
            ))}
          </ul>
          <p>
            The CDC PLACES health measures deserve a special note. They are not counts of people in each county: CDC
            asks a national sample of adults about their health (the BRFSS phone survey), then estimates each county’s
            rate with a statistical model that uses the age, sex, race and ethnicity, and education of the county’s
            residents and the county’s poverty level. Two consequences follow. Small counties lean heavily on the model.
            And because the model uses demographics, these measures partly track demographic measures by construction,
            so some of any correlation between them is built in.
          </p>

          <h3 style={h3}>Missing values</h3>
          <ul>
            <li>
              Counties without a value show as striped on the map and are left out of any test that uses that measure.
              They are never treated as zero.
            </li>
            <li>
              Cancer rates are hidden for counties with too few cases, so rare cancers are missing for many, mostly
              rural, counties.
            </li>
            <li>
              Some PLACES measures are missing for whole states that didn’t ask that survey question that year,
              especially the social needs questions.
            </li>
            <li>Air quality, pesticide and wildfire smoke data cover the lower 48 states only.</li>
          </ul>
          <p>
            Missing values are not random: they cluster in small counties and particular states. A result based on a
            measure with many missing counties describes the counties that have data, which may differ from the rest.
          </p>

          <h3 style={h3}>Different years</h3>
          <p>
            Measures come from different years, from 2019 to 2024, and most are averaged over several years. Comparing
            them assumes county differences change slowly, which is usually reasonable for broad patterns but not for
            fast-changing ones (pesticide use, for example, or a single unusual wildfire season).
          </p>
        </Section>

        <Section id="maps">
          <h3 style={h3}>One measure</h3>
          <p>
            Darker counties have higher values. The color scale runs from the 5th to the 95th percentile across
            counties, so a few extreme counties don’t wash out the rest; counties beyond those values get the end
            colors. Very skewed measures, such as pounds of toxic releases, use a log scale (of the value plus 1, so
            zeros still show).
          </p>
          <h3 style={h3}>Two measures</h3>
          <p>
            Each measure is split into thirds (low, middle, high) among counties that have values for both, giving a 3 ×
            3 grid of colors. Each county is colored by its cell. The legend shows how many counties fall in each cell;
            if the two measures were unrelated, each cell would hold about a ninth of them.
          </p>
          <h3 style={h3}>Scatter plot</h3>
          <p>
            Each dot is a county, colored like the map. The dashed lines are the boundaries between thirds. The trend
            line is a running median: counties are sorted by the horizontal measure and split into groups of about the
            same size, and each group is drawn at its median of both measures. Like the rank correlation, medians aren’t
            pulled around by a few extreme counties. The trend line describes the shape of the pattern; it isn’t a
            fitted model.
          </p>
        </Section>

        <Section id="correlation">
          <p>
            The pair view and the scans use the same correlation: Spearman’s rank correlation, r. Counties are ranked on
            each measure (tied values share the average of their ranks), and r is the ordinary (Pearson) correlation of
            the ranks. It runs from −1 to 1. A positive r means counties ranking high on one measure tend to rank high
            on the other; a negative r means they tend to rank low.
          </p>
          <p>
            Ranks are used because many measures are very skewed (pounds released, high-pollution days, pesticide use),
            and an ordinary correlation would be dominated by a handful of extreme counties. Ranks also pick up patterns
            that rise steadily but not in a straight line.
          </p>
          <p>
            As a rough guide, an r of about 0.1 is small, 0.3 moderate and 0.5 large. r measures how consistent a
            pattern is, not how big a difference is in real units: a strong r can go with a small difference in rates,
            and the reverse. The scatter plot shows the actual values.
          </p>
        </Section>

        <Section id="tests">
          <p>
            The p-value asks how surprising an r this far from 0 would be if the two measures were unrelated. It comes
            from the usual t approximation for a correlation:
          </p>
          <Formula>t = r × √(df ∕ (1 − r²)), &nbsp; df = n − 2 − k</Formula>
          <p>
            where n is the number of counties with values for every measure in the test and k is the number of
            covariates adjusted for. With the spatial correction on, the effective number of counties replaces n (see{' '}
            <a href="#spatial">Spatial autocorrelation</a>). p-values are computed in logs, so very small ones, common
            with 3,000 counties, are shown accurately instead of as 0.
          </p>
          <p>
            The 95% confidence interval uses the Fisher z transformation with the Bonett–Wright standard error for
            Spearman correlations:
          </p>
          <Formula>z = atanh(r), &nbsp; SE = √((1 + r²∕2) ∕ (df − 1)), &nbsp; CI = tanh(z ± 1.96 × SE)</Formula>
          <p>
            A narrow interval means r is pinned down well. An interval that crosses 0 means the direction of the pattern
            isn’t certain.
          </p>
        </Section>

        <Section id="fdr">
          <p>
            A scan runs dozens of tests at once, so some will look strong by chance alone. The q-value adjusts for that,
            using the Benjamini–Hochberg false discovery rate. Among all results with q below {SCAN_FDR}, about{' '}
            {SCAN_FDR * 100}% are expected to be false alarms. The dashed line on the scan plot marks q = {SCAN_FDR}.
          </p>
          <p>
            q only adjusts for the tests in that one scan. Running many scans, or trying many sets of covariates, and
            reporting the best result brings the problem back. With thousands of counties, even very small correlations
            can get very small q, so always look at r and its interval as well.
          </p>
        </Section>

        <Section id="adjust">
          <p>
            A scan can adjust for covariates: other measures that might drive both sides of a pair, such as poverty or
            smoking. Adjusted results are partial Spearman correlations. Every measure is ranked, the ranks of each of
            the two measures are regressed on the ranks of the covariates, and r is the correlation of what’s left over
            (the residuals). Each covariate uses up one degree of freedom. The map and scatter plot of a pair always
            show the unadjusted values.
          </p>
          <h3 style={h3}>Choosing covariates</h3>
          <ul>
            <li>
              <strong>Do adjust for confounders:</strong> things that plausibly affect both the exposure and the
              outcome. Poverty, for example, affects where pollution sources are sited and also affects health through
              many other routes. The suggested set ({suggested}) covers common drivers of health differences between
              counties.
            </li>
            <li>
              <strong>Don’t adjust for steps along the way:</strong> if the exposure causes something that in turn
              causes the outcome (a mediator), adjusting for it removes part of the very effect being looked for.
            </li>
            <li>
              <strong>Don’t adjust for consequences of both:</strong> a measure that both the exposure and the outcome
              affect (a collider) can create a pattern that isn’t really there when adjusted for.
            </li>
            <li>
              <strong>Keep it short:</strong> covariates that overlap heavily (such as the overall social vulnerability
              index and its own themes) add little and make results harder to read. If one covariate is a combination of
              others, the adjustment can’t be computed.
            </li>
            <li>
              <strong>Remember how PLACES is made:</strong> because the PLACES estimates are partly built from county
              demographics, adjusting a PLACES measure for poverty or age removes some of what the model put in as well
              as real confounding.
            </li>
          </ul>
          <p>
            Comparing r with the unadjusted r is informative. If r shrinks a lot, much of the pattern is explained by
            the covariates. If it holds up, it isn’t explained by them, though it could still be explained by something
            that wasn’t included.
          </p>
        </Section>

        <Section id="spatial">
          <p>
            Nearby counties tend to resemble each other, in exposures and in health. Standard tests assume every county
            is independent evidence, so with spatially patterned data they treat 3,000 counties as far more information
            than they really are, and p and q come out much too small. This is often the single biggest source of
            overconfidence in county maps.
          </p>
          <p>
            The scans correct for this with Dutilleul’s modified t-test. It measures how strongly each of the two
            measures resembles itself at a range of distances (a correlogram), and from that works out an effective
            number of counties, n<sub>eff</sub>:
          </p>
          <Formula>
            n<sub>eff</sub> = 1 + n² ∕ trace(R<sub>x</sub>R<sub>y</sub>)
          </Formula>
          <p>
            where R<sub>x</sub> and R<sub>y</sub> describe how alike counties are at each distance for the two measures.
            When both measures are strongly clustered, n<sub>eff</sub> can be a small fraction of n. The test, p, q and
            the confidence interval then use n<sub>eff</sub> instead of n. The correlation r itself doesn’t change.
          </p>
          <p>
            Distances are measured between county centers, in distance classes with boundaries at {breaks} km. The
            correction uses the same values the correlation uses (ranks, or ranks with covariates removed). The
            effective number is never more than n, and never less than 3.
          </p>
          <p>
            The correction is on by default. It’s approximate, and it can only allow for the clustering it can see in
            the two measures, so treat q near the {SCAN_FDR} line with care.
          </p>
        </Section>

        <Section id="limits">
          <ul>
            <li>
              <strong>Association is not causation.</strong> Counties differ in many ways at once. Any pattern here may
              come from something else that differs between counties, including things no measure here captures.
            </li>
            <li>
              <strong>The ecological fallacy.</strong> A pattern between counties may not hold for individual people.
              Counties with more of an exposure and more of a disease don’t show that the people exposed are the people
              who got sick.
            </li>
            <li>
              <strong>Counties are uneven units.</strong> Each county counts equally, whether it has 100 residents or 10
              million, so rural counties make up most of the data. Small counties have noisier values. Large western
              counties average over very different places, and results can change with how areas are drawn (the
              modifiable areal unit problem).
            </li>
            <li>
              <strong>Time lags.</strong> Some effects take years to appear (cancers can take decades), while exposures
              here are recent. People also move, so a county’s residents today aren’t the people exposed there in the
              past.
            </li>
            <li>
              <strong>Measures are estimates.</strong> Many are modeled, surveyed or self-reported, each with its own
              errors, and some share inputs (such as census demographics), which can make them correlate by
              construction.
            </li>
            <li>
              <strong>Exposure is not dose.</strong> Amounts released, applied or estimated in the air are not what any
              person breathed, drank or ate.
            </li>
          </ul>
          <p>
            The right use of a result here is as a lead: a pattern to check against other data, other places and other
            study designs that can look at individuals and timing.
          </p>
        </Section>

        <Section id="reading">
          <ul style={{ paddingLeft: 20 }}>
            <li>
              Dutilleul P. (1993). Modifying the t test for assessing the correlation between two spatial processes.{' '}
              <em>Biometrics</em> 49(1): 305–314.
            </li>
            <li>
              Clifford P., Richardson S., Hémon D. (1989). Assessing the significance of the correlation between two
              spatial processes. <em>Biometrics</em> 45(1): 123–134.
            </li>
            <li>
              Benjamini Y., Hochberg Y. (1995). Controlling the false discovery rate: a practical and powerful approach
              to multiple testing. <em>Journal of the Royal Statistical Society, Series B</em> 57(1): 289–300.
            </li>
            <li>
              Bonett D.G., Wright T.A. (2000). Sample size requirements for estimating Pearson, Kendall and Spearman
              correlations. <em>Psychometrika</em> 65(1): 23–28.
            </li>
            <li>
              Robinson W.S. (1950). Ecological correlations and the behavior of individuals.{' '}
              <em>American Sociological Review</em> 15(3): 351–357.
            </li>
            <li>
              Greenland S., Pearl J., Robins J.M. (1999). Causal diagrams for epidemiologic research.{' '}
              <em>Epidemiology</em> 10(1): 37–48.
            </li>
            <li>
              Zhang X. et al. (2014). Multilevel regression and poststratification for small-area estimation of
              population health outcomes: a case study of chronic obstructive pulmonary disease prevalence using the
              Behavioral Risk Factor Surveillance System. <em>American Journal of Epidemiology</em> 179(8): 1025–1033.
            </li>
            <li>
              Childs M.L. et al. (2022). Daily local-level estimates of ambient wildfire smoke PM2.5 for the contiguous
              US. <em>Environmental Science &amp; Technology</em> 56(19): 13607–13621.
            </li>
          </ul>
        </Section>
      </main>
    </div>
  );
}
