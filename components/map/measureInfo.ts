// Plain-language details for each measure, shown in the help panel and in legend tooltips (and, later,
// the measure picker). The words are written here by hand; numbers (counties, years, ranges) come from
// measures.json, so they stay current when the data is rebuilt.
//
// To keep the writing manageable, notes shared by a whole category go in CATEGORY_INFO, and each
// measure's own entry in MEASURE_INFO adds to them. Categories and measures are being written one at a
// time; a measure without an entry still gets a card built from measures.json.
import type { Measure } from './config';

// Small labels that say how a measure was made or where it applies
export type MeasureTag =
  | 'counted'
  | 'recorded'
  | 'modeled'
  | 'survey'
  | 'census'
  | 'reported'
  | 'lower48'
  | 'manyMissing';

// Tags that say how a measure was made; the others (lower48, manyMissing) are about coverage
export const HOW_MADE_TAGS: MeasureTag[] = ['counted', 'recorded', 'modeled', 'survey', 'census', 'reported'];

export const TAG_LABELS: Record<MeasureTag, string> = {
  counted: 'Counted',
  recorded: 'Historical records',
  modeled: 'Modeled',
  survey: 'Survey estimate',
  census: 'Census survey',
  reported: 'Self-reported by facilities',
  lower48: 'Lower 48 only',
  manyMissing: 'Many missing',
};

export const TAG_DESCRIPTIONS: Record<MeasureTag, string> = {
  counted: 'Counted cases, such as diagnoses reported to cancer registries.',
  recorded: 'Averaged from records of past events.',
  modeled: 'Estimated by a statistical or computer model, not measured directly in each county.',
  survey: 'Based on a health survey of a sample of people, then estimated for each county with a statistical model.',
  census: "Estimated from the Census Bureau's American Community Survey of a sample of households.",
  reported: 'Amounts the facilities report about themselves.',
  lower48: 'Covers the lower 48 states only; Alaska and Hawaii show as no data.',
  manyMissing: 'More than a quarter of counties have no value.',
};

export interface MeasureInfo {
  summary: string; // one line: what the number is, used for tooltips
  about?: string; // a short paragraph in plain language
  howMade?: string; // where the numbers come from
  caveats?: string[]; // things to keep in mind when comparing counties
  sourceUrl?: string; // the source's own page
  tags?: MeasureTag[];
  synonyms?: string[]; // extra words that should find this measure in search
  related?: string[]; // ids of measures worth looking at alongside this one
}

// CDC PLACES: shared by its six categories
const PLACES_INFO: Omit<MeasureInfo, 'summary'> = {
  howMade:
    "From CDC PLACES. CDC asks a sample of adults across the country about their health in a phone survey (BRFSS), then uses a statistical model, based on the age, sex, race and ethnicity, and education of each county's residents and on county poverty, to estimate the share of adults in each county. Values are age-adjusted, so counties with older or younger populations can be compared fairly.",
  caveats: [
    'Modeled estimates, not counts of people in the county. Small counties lean most on the model.',
    'Because the model uses demographics, these measures partly track demographic measures (such as poverty) by construction, so some of a correlation with them is built in.',
    'People report their own health in the survey, so conditions that are often undiagnosed are undercounted.',
    "Some states are missing for some measures because they didn't ask that survey question that year.",
  ],
  sourceUrl: 'https://www.cdc.gov/places/',
  tags: ['survey'],
};

// CDC/ATSDR Social Vulnerability Index: shared by its two categories
const SVI_INFO: Omit<MeasureInfo, 'summary'> = {
  howMade:
    "From the CDC/ATSDR Social Vulnerability Index 2022, built from the Census Bureau's American Community Survey (2018–2022 five-year estimates). Indicators are shares of the county's population. The overall and theme scores are percentile ranks among US counties, from 0 (least vulnerable) to 1 (most vulnerable).",
  caveats: [
    'Survey estimates have margins of error, which are large in small counties.',
    'A rank of 0.9 means more vulnerable than 90% of counties, not that 90% of people are vulnerable.',
  ],
  sourceUrl: 'https://www.atsdr.cdc.gov/place-health/php/svi/',
  tags: ['census'],
};

// Notes shared by every measure in a category. A measure's own caveats are listed before these.
// Every category in measures.json needs an entry (a test checks), so each measure gets a tag and a
// "how it was made" note even before its own text is written.
export const CATEGORY_INFO: Record<string, Omit<MeasureInfo, 'summary'>> = {
  'Health: Chronic conditions': PLACES_INFO,
  'Health: Overall health': PLACES_INFO,
  'Health: Disability': PLACES_INFO,
  Behaviors: PLACES_INFO,
  'Prevention and care': PLACES_INFO,
  'Social needs': {
    ...PLACES_INFO,
    caveats: [
      'These questions are newer to the survey and fewer states asked them, so many counties have no value.',
      ...PLACES_INFO.caveats!,
    ],
  },
  'Health: Cancer (new cases)': {
    howMade:
      "From CDC and the National Cancer Institute's U.S. Cancer Statistics: new cancer cases reported to state cancer registries, averaged over five years and age-adjusted, per 100,000 people per year. These are counted diagnoses, not survey estimates.",
    caveats: [
      'CDC hides counties with too few cases, to protect privacy and avoid unreliable rates. Those show as no data, not zero, and are mostly small rural counties, so rare cancers are missing for many counties.',
      'Counts people where they lived when diagnosed, not where they may have been exposed, and many cancers take years or decades to develop.',
      'More screening finds more cancers, so differences between counties can reflect screening as well as how common cancer is.',
    ],
    sourceUrl: 'https://www.cdc.gov/cancer/uscs/',
    tags: ['counted'],
  },
  'Environment: Air quality': {
    howMade:
      "From the CDC Environmental Public Health Tracking Network: an EPA model that combines air quality monitors with computer simulations of air pollution, giving an estimate for every county, including those without a monitor. Averaged over three years.",
    caveats: [
      'Modeled: least certain far from monitors, which is often in rural areas.',
      'A county average hides differences within the county, such as near busy roads or industry.',
    ],
    sourceUrl: 'https://ephtracking.cdc.gov/',
    tags: ['modeled'],
  },
  'Environment: Wildfire smoke': {
    howMade:
      'From the Stanford ECHO lab (Childs et al., 2022): a model that estimates the fine particle pollution (PM2.5) added by wildfire smoke each day, from ground monitors, satellite images of smoke and weather. Averaged here over three years. Please cite the paper when sharing results.',
    caveats: [
      'Covers 2021–2023, which includes the 2023 Canadian wildfire smoke that spread over much of the Midwest and East, so eastern counties score higher than they would in a typical decade.',
      'Only the part of PM2.5 that comes from wildfire smoke, on top of everyday pollution.',
      'The authors mark this version as preliminary.',
    ],
    sourceUrl: 'https://www.stanfordecholab.com/wildfire_smoke',
    tags: ['modeled'],
  },
  'Environment: Toxic releases (TRI)': {
    howMade:
      "From EPA's Toxics Release Inventory: the amounts of listed chemicals that facilities report releasing into the air, added up for each county.",
    caveats: [
      'Only facilities in certain industries that use more than set amounts of listed chemicals must report. Vehicles, small businesses and farms are not included.',
      "Pounds don't reflect how toxic each chemical is, or where the wind carries it, including into neighboring counties.",
    ],
    sourceUrl: 'https://www.epa.gov/toxics-release-inventory-tri-program',
    tags: ['reported'],
  },
  'Environment: Pesticides': {
    howMade:
      "From the USGS Pesticide National Synthesis Project: estimates of pesticides used on farms, built from crop acreage and farm surveys, shown as kilograms applied per square mile of county land.",
    caveats: [
      "Estimates of farm use, not measurements of what people breathe, eat or drink. Home, lawn and public use aren't included.",
      'The 2019 estimates cover about 70 compounds (USGS shortened its list that year), so "all pesticides" means all compounds estimated, not every pesticide used.',
    ],
    sourceUrl: 'https://water.usgs.gov/nawqa/pnsp/usage/maps/',
    tags: ['modeled'],
  },
  'Social vulnerability: Overall': SVI_INFO,
  'Social vulnerability: Indicators': SVI_INFO,
  'Environment: Natural hazards': {
    howMade:
      "From FEMA's National Risk Index. For most hazards, FEMA counts how often the hazard happened in the county over its historical record and divides by the number of years, so the value is an average per year. Hazards that last a while, like heat waves and drought, are counted in days; short ones, like tornadoes, are counted as events. Wildfire is different: it comes from a model of how likely burning is each year. The length of the record differs by hazard.",
    caveats: [
      "Shows how often a hazard happens, not how much harm it causes. FEMA's own risk scores also weigh property values, social vulnerability and community resilience; only the frequency is used here, so it can be compared with health measures directly.",
      'Based on the past record. It does not project how hazards may change with the climate.',
      'One value covers the whole county, and conditions can differ a lot within large counties.',
    ],
    sourceUrl: 'https://hazards.fema.gov/nri/',
    tags: ['recorded'],
  },
};

export const MEASURE_INFO: Record<string, MeasureInfo> = {
  // ---------- Environment: Natural hazards (FEMA National Risk Index) ----------
  NRI_HEAT_FREQ: {
    summary: 'How often heat waves happen, in days per year.',
    about:
      'The average number of heat wave days per year. FEMA counts a heat wave as a stretch of unusually hot, often humid weather, usually two or more days, with temperatures well above what is normal for that place. Because it is judged against local norms, a heat wave in Maine is cooler than one in Arizona.',
    caveats: [
      'Does not account for air conditioning, housing or who lives there, all of which shape how much heat harms health.',
      'Heat wave days come from NOAA storm reports, which depend partly on how consistently each local weather office reports them.',
    ],
    synonyms: ['heat', 'hot', 'temperature', 'extreme heat', 'heatwave'],
    related: ['NRI_DROUGHT_FREQ', 'NRI_WILDFIRE_FREQ'],
  },
  NRI_COLD_FREQ: {
    summary: 'How often cold waves happen, in days per year.',
    about:
      'The average number of cold wave days per year. FEMA counts a cold wave as a quick drop in temperature followed by extreme cold for a while, judged against what is normal for the area.',
    caveats: [
      'Cold wave days come from NOAA storm reports, which depend partly on how consistently each local weather office reports them.',
    ],
    synonyms: ['cold', 'freezing', 'temperature', 'extreme cold'],
    related: ['NRI_WINTER_FREQ'],
  },
  NRI_DROUGHT_FREQ: {
    summary: 'How often drought happens, in days per year.',
    about:
      'The average number of days per year a county is in drought: a long stretch with too little rain or snow, leading to water shortages. FEMA builds this from the weekly U.S. Drought Monitor maps.',
    caveats: [
      'Drought usually affects health indirectly (dust, wildfire smoke, water supply, farm income), so links with health outcomes may run through other measures.',
    ],
    synonyms: ['dry', 'water shortage', 'rainfall'],
    related: ['NRI_HEAT_FREQ', 'NRI_WILDFIRE_FREQ'],
  },
  NRI_WILDFIRE_FREQ: {
    summary: 'The chance that a given spot in the county burns in a year, in percent.',
    about:
      'The modeled average yearly chance that any given point in the county burns in a wildfire. For example, 0.1% means about a 1-in-1,000 chance each year.',
    howMade:
      "From FEMA's National Risk Index, which uses a U.S. Forest Service model of wildfire likelihood rather than a count of past fires.",
    caveats: [
      'Fire burning in a county is not the same as breathing its smoke: smoke travels hundreds of miles. For smoke exposure, use the wildfire smoke measures.',
    ],
    tags: ['modeled'],
    synonyms: ['fire', 'wildfire', 'burn', 'forest fire'],
    related: ['SMOKE_DAYS', 'SMOKE_PM_AVG', 'NRI_DROUGHT_FREQ'],
  },
  NRI_FLOOD_FREQ: {
    summary: 'How often inland floods happen, in events per year.',
    about:
      "The average number of inland flood events per year: floods from rivers, streams and heavy rain, not coastal flooding from the sea. In FEMA's December 2025 release this replaced the older riverine flooding measure.",
    caveats: [
      'Flood records depend on reports and local monitoring. A flood over empty land and one through a town count the same.',
    ],
    synonyms: ['flood', 'flooding', 'river', 'rain'],
    related: ['NRI_HURRICANE_FREQ'],
  },
  NRI_HURRICANE_FREQ: {
    summary: 'How often hurricanes reach the county, in events per year.',
    about:
      "The average number of hurricanes and tropical storms per year whose winds reach the county. For example, 0.1 means about once every 10 years. Counties hurricanes don't reach show as 0.",
    caveats: ['Counts wind only. Storm surge is part of coastal flooding, which is not included here.'],
    synonyms: ['hurricane', 'tropical storm', 'storm', 'wind'],
    related: ['NRI_FLOOD_FREQ', 'NRI_TORNADO_FREQ'],
  },
  NRI_TORNADO_FREQ: {
    summary: 'How often tornadoes happen, in events per year.',
    about: 'The average number of tornadoes per year affecting the county, from records of past tornado paths.',
    caveats: [
      'Tornado records improved over time with radar, so earlier years undercount, especially weak tornadoes in rural areas.',
    ],
    synonyms: ['tornado', 'twister', 'storm', 'wind'],
    related: ['NRI_HURRICANE_FREQ'],
  },
  NRI_WINTER_FREQ: {
    summary: 'How often winter storms happen, in days per year.',
    about:
      'The average number of winter weather days per year: snowstorms, blizzards and other winter storms. Ice storms are a separate FEMA hazard, not included here.',
    caveats: [
      'How much winter weather harms people depends a lot on how prepared a place is: snow is routine in Minnesota but disruptive in Georgia.',
    ],
    synonyms: ['snow', 'blizzard', 'winter storm', 'ice', 'cold'],
    related: ['NRI_COLD_FREQ'],
  },
};

// Counties with no value above this share earn the "Many missing" tag
const MANY_MISSING_SHARE = 0.25;

export interface ResolvedMeasureInfo extends MeasureInfo {
  written: boolean; // false when the measure has no hand-written entry yet
  tags: MeasureTag[];
  caveats: string[];
}

// A measure's details: its own entry plus its category's notes. totalCounties is the largest county count
// among all measures (the number of counties with any data), used for the "Many missing" tag.
export function infoFor(measure: Measure, totalCounties: number): ResolvedMeasureInfo {
  const own = MEASURE_INFO[measure.id];
  const shared = CATEGORY_INFO[measure.category] ?? {};
  const tags = new Set<MeasureTag>([...(own?.tags ?? shared.tags ?? [])]);
  if (measure.lower48) tags.add('lower48');
  if (totalCounties > 0 && measure.counties < totalCounties * (1 - MANY_MISSING_SHARE)) tags.add('manyMissing');
  return {
    ...shared,
    ...own,
    summary: own?.summary ?? `${measure.name}. ${measure.valueType}.`,
    howMade: own?.howMade ?? shared.howMade,
    caveats: [...(own?.caveats ?? []), ...(shared.caveats ?? [])],
    tags: [...tags],
    written: Boolean(own),
  };
}

// Lowercase text a search should match for a measure: names, category and synonyms
export function searchText(measure: Measure): string {
  const own = MEASURE_INFO[measure.id];
  return [measure.short, measure.name, measure.category, ...(own?.synonyms ?? [])].join(' ').toLowerCase();
}
