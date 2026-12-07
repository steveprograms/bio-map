// Plain-language details for each measure, shown in the help panel and in legend tooltips (and, later,
// the measure picker). The words are written here by hand; numbers (counties, years, ranges) come from
// measures.json, so they stay current when the data is rebuilt.
//
// To keep the writing manageable, notes shared by a whole category go in CATEGORY_INFO, and each
// measure's own entry in MEASURE_INFO adds to them. Every measure has an entry (a test checks), and a
// measure without one would still get a card built from measures.json.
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

  // ---------- Health: Chronic conditions ----------
  TEETHLOST: {
    summary: 'Share of adults 65 and older who have lost all their natural teeth.',
    synonyms: ['teeth', 'tooth loss', 'dental', 'oral health', 'dentures'],
    related: ['DENTAL', 'CSMOKING', 'EP_POV150'],
  },
  ARTHRITIS: {
    summary: 'Share of adults ever told by a doctor they have arthritis, gout, lupus or fibromyalgia.',
    synonyms: ['arthritis', 'joints', 'joint pain', 'rheumatoid', 'gout'],
    related: ['MOBILITY', 'OBESITY'],
  },
  CANCER: {
    summary: 'Share of adults ever told they had cancer, other than common skin cancers.',
    about:
      'The share of adults who have ever been told by a doctor that they had cancer (melanoma included, other skin cancers not). It counts people living after a diagnosis at any time, not new cases.',
    caveats: [
      'Reflects survival and how long ago people were diagnosed, as well as how often cancer occurs. For new cases per year, use the Health: Cancer (new cases) measures.',
    ],
    synonyms: ['cancer', 'cancer survivors', 'history of cancer'],
    related: ['CANCER_ALL'],
  },
  COPD: {
    summary: 'Share of adults ever told they have COPD, emphysema or chronic bronchitis.',
    synonyms: ['copd', 'emphysema', 'bronchitis', 'lungs', 'breathing', 'respiratory'],
    related: ['CSMOKING', 'CASTHMA', 'PM25_AVG', 'CANCER_LUNG'],
  },
  CHD: {
    summary: 'Share of adults ever told they have coronary heart disease or angina.',
    synonyms: ['heart disease', 'heart', 'cardiovascular', 'angina', 'coronary'],
    related: ['BPHIGH', 'HIGHCHOL', 'DIABETES', 'PM25_AVG'],
  },
  CASTHMA: {
    summary: 'Share of adults who have asthma now.',
    synonyms: ['asthma', 'breathing', 'wheezing', 'lungs', 'respiratory'],
    related: ['COPD', 'PM25_AVG', 'O3_AVG', 'SMOKE_DAYS'],
  },
  DEPRESSION: {
    summary: 'Share of adults ever told they have a depressive disorder.',
    synonyms: ['depression', 'mental health', 'mood'],
    related: ['MHLTH', 'LONELINESS', 'EMOTIONSPT'],
  },
  DIABETES: {
    summary:
      'Share of adults ever told by a doctor they have diabetes (not counting diabetes only during pregnancy).',
    caveats: [
      'Undiagnosed diabetes isn’t counted, so places with less access to care may look lower than they are.',
    ],
    synonyms: ['diabetes', 'blood sugar', 'sugar'],
    related: ['OBESITY', 'LPA', 'CHD'],
  },
  BPHIGH: {
    summary: 'Share of adults ever told they have high blood pressure.',
    synonyms: ['blood pressure', 'hypertension'],
    related: ['BPMED', 'CHD', 'STROKE'],
  },
  HIGHCHOL: {
    summary: 'Share of adults ever told they have high cholesterol, among those who have been checked.',
    synonyms: ['cholesterol', 'lipids'],
    related: ['CHOLSCREEN', 'CHD'],
  },
  OBESITY: {
    summary:
      'Share of adults with obesity (a body mass index of 30 or more), from height and weight they report.',
    caveats: [
      'People tend to report being taller and lighter than they are, so obesity is somewhat undercounted.',
    ],
    synonyms: ['obesity', 'weight', 'overweight', 'bmi'],
    related: ['DIABETES', 'LPA', 'BPHIGH'],
  },
  STROKE: {
    summary: 'Share of adults ever told they have had a stroke.',
    synonyms: ['stroke', 'brain', 'cardiovascular'],
    related: ['BPHIGH', 'CHD'],
  },

  // ---------- Health: Overall health ----------
  GHLTH: {
    summary: 'Share of adults who say their health in general is fair or poor.',
    synonyms: ['general health', 'poor health', 'self-rated health', 'wellbeing'],
    related: ['PHLTH', 'MHLTH', 'DISABILITY'],
  },
  MHLTH: {
    summary: 'Share of adults whose mental health was not good on 14 or more of the past 30 days.',
    synonyms: ['mental health', 'stress', 'distress', 'anxiety'],
    related: ['DEPRESSION', 'LONELINESS'],
  },
  PHLTH: {
    summary: 'Share of adults whose physical health was not good on 14 or more of the past 30 days.',
    synonyms: ['physical health', 'illness', 'pain'],
    related: ['GHLTH', 'DISABILITY'],
  },

  // ---------- Health: Disability ----------
  DISABILITY: {
    summary:
      'Share of adults with at least one disability: hearing, vision, thinking, walking, self-care or living alone.',
    synonyms: ['disability', 'disabled', 'impairment'],
    related: ['MOBILITY', 'COGNITION', 'EP_DISABL'],
  },
  COGNITION: {
    summary: 'Share of adults with serious difficulty concentrating, remembering or making decisions.',
    synonyms: ['memory', 'cognitive', 'thinking', 'concentration', 'dementia'],
    related: ['DISABILITY', 'MHLTH'],
  },
  HEARING: {
    summary: 'Share of adults who are deaf or have serious difficulty hearing.',
    synonyms: ['hearing', 'deaf', 'hearing loss'],
    related: ['DISABILITY'],
  },
  INDEPLIVE: {
    summary: 'Share of adults with difficulty doing errands alone, such as visiting a doctor or shopping.',
    synonyms: ['independent living', 'errands', 'living alone'],
    related: ['DISABILITY', 'LACKTRPT'],
  },
  MOBILITY: {
    summary: 'Share of adults with serious difficulty walking or climbing stairs.',
    synonyms: ['mobility', 'walking', 'stairs', 'wheelchair'],
    related: ['ARTHRITIS', 'OBESITY', 'DISABILITY'],
  },
  SELFCARE: {
    summary: 'Share of adults with difficulty dressing or bathing.',
    synonyms: ['self-care', 'dressing', 'bathing', 'personal care'],
    related: ['DISABILITY'],
  },
  VISION: {
    summary: 'Share of adults who are blind or have serious difficulty seeing, even with glasses.',
    synonyms: ['vision', 'blind', 'sight', 'eyes'],
    related: ['DISABILITY', 'DIABETES'],
  },

  // ---------- Behaviors ----------
  BINGE: {
    summary:
      'Share of adults who binge drank (5+ drinks for men, 4+ for women, on one occasion) in the past month.',
    caveats: [
      'Binge drinking is often higher in wealthier areas, unlike many other health measures.',
    ],
    synonyms: ['alcohol', 'drinking', 'binge', 'booze'],
    related: ['CSMOKING'],
  },
  CSMOKING: {
    summary: 'Share of adults who smoke cigarettes now.',
    about:
      'The share of adults who have smoked at least 100 cigarettes in their life and smoke now, every day or some days. Vaping isn’t included.',
    caveats: [
      'Smoking is a strong cause of many diseases on this map, so it’s often worth adjusting for when comparing an environmental exposure with a health outcome.',
    ],
    synonyms: ['smoking', 'tobacco', 'cigarettes', 'smokers'],
    related: ['CANCER_LUNG', 'COPD', 'CANCER_BLADDER'],
  },
  LPA: {
    summary: 'Share of adults who did no physical activity or exercise outside of work in the past month.',
    synonyms: ['exercise', 'physical activity', 'inactivity', 'sedentary', 'fitness'],
    related: ['OBESITY', 'DIABETES'],
  },
  SLEEP: {
    summary: 'Share of adults who usually sleep less than 7 hours a night.',
    synonyms: ['sleep', 'insomnia', 'tired', 'rest'],
    related: ['MHLTH', 'OBESITY'],
  },

  // ---------- Prevention and care ----------
  CHECKUP: {
    summary: 'Share of adults who had a routine checkup with a doctor in the past year.',
    synonyms: ['checkup', 'doctor visit', 'physical', 'primary care', 'access to care'],
    related: ['ACCESS2', 'EP_UNINSUR'],
  },
  CHOLSCREEN: {
    summary: 'Share of adults who had their cholesterol checked in the past 5 years.',
    synonyms: ['cholesterol test', 'screening', 'blood test'],
    related: ['HIGHCHOL'],
  },
  COLON_SCREEN: {
    summary: 'Share of adults 45 to 75 who are up to date on colorectal cancer screening.',
    synonyms: ['colonoscopy', 'colon screening', 'stool test', 'cancer screening'],
    related: ['CANCER_COLORECTAL', 'CHECKUP'],
  },
  DENTAL: {
    summary: 'Share of adults who visited a dentist or dental clinic in the past year.',
    synonyms: ['dentist', 'dental', 'teeth', 'oral health'],
    related: ['TEETHLOST'],
  },
  BPMED: {
    summary: 'Share of adults with high blood pressure who take medicine for it.',
    synonyms: ['blood pressure medicine', 'hypertension treatment', 'medication'],
    related: ['BPHIGH'],
  },
  MAMMOUSE: {
    summary: 'Share of women 50 to 74 who had a mammogram in the past 2 years.',
    synonyms: ['mammogram', 'breast screening', 'cancer screening'],
    related: ['CANCER_BREAST', 'CHECKUP'],
  },
  ACCESS2: {
    summary: 'Share of adults 18 to 64 with no health insurance.',
    caveats: [
      'From the health survey, so it differs a little from the Census-based Uninsured (all ages) measure.',
    ],
    synonyms: ['uninsured', 'health insurance', 'coverage', 'access to care'],
    related: ['EP_UNINSUR', 'CHECKUP'],
  },

  // ---------- Social needs ----------
  FOODINSECU: {
    summary:
      'Share of adults whose food often or sometimes ran out before they had money to buy more, in the past year.',
    synonyms: ['food insecurity', 'hunger', 'food access'],
    related: ['FOODSTAMP', 'EP_POV150'],
  },
  FOODSTAMP: {
    summary: 'Share of adults who received food stamps (SNAP) in the past year.',
    synonyms: ['snap', 'food stamps', 'food assistance', 'benefits'],
    related: ['FOODINSECU', 'EP_POV150'],
  },
  HOUSINSECU: {
    summary:
      'Share of adults who were unable to pay their rent, mortgage or utility bills at some point in the past year.',
    synonyms: ['housing insecurity', 'rent', 'mortgage', 'eviction', 'housing'],
    related: ['EP_HBURD', 'SHUTUTILITY'],
  },
  EMOTIONSPT: {
    summary:
      'Share of adults who sometimes, rarely or never get the social and emotional support they need.',
    synonyms: ['social support', 'emotional support', 'isolation'],
    related: ['LONELINESS', 'MHLTH'],
  },
  LONELINESS: {
    summary: 'Share of adults who feel lonely always, usually or sometimes.',
    synonyms: ['loneliness', 'lonely', 'isolation', 'social isolation'],
    related: ['EMOTIONSPT', 'DEPRESSION'],
  },
  LACKTRPT: {
    summary:
      'Share of adults whose lack of reliable transportation kept them from daily needs in the past year.',
    synonyms: ['transportation', 'transit', 'car', 'getting around'],
    related: ['EP_NOVEH', 'INDEPLIVE'],
  },
  SHUTUTILITY: {
    summary: 'Share of adults threatened with having electric, gas, oil or water cut off in the past year.',
    synonyms: ['utilities', 'shut-off', 'electricity', 'power bill', 'energy insecurity'],
    related: ['HOUSINSECU', 'EP_POV150'],
  },

  // ---------- Health: Cancer (new cases) ----------
  CANCER_ALL: {
    summary: 'New cancer cases of all types per 100,000 people per year, age-adjusted, 2019–2023.',
    about:
      'How many people per 100,000 were newly diagnosed with any cancer each year, averaged over 2019–2023 and age-adjusted so counties with older populations can be compared fairly. Counted from state cancer registries.',
    caveats: [
      'The total is driven mostly by the most common cancers (breast, prostate, lung and colorectal), so it mixes very different causes. Single cancer types are usually more informative for comparing with exposures.',
    ],
    synonyms: ['cancer', 'tumor', 'oncology', 'cancer rate', 'incidence'],
    related: ['CANCER_LUNG', 'CANCER_COLORECTAL', 'CANCER_BREAST', 'CANCER_PROSTATE', 'CANCER'],
  },
  CANCER_LUNG: {
    summary: 'New lung and bronchus cancer cases per 100,000 people per year, age-adjusted, 2019–2023.',
    about:
      'How many people per 100,000 were newly diagnosed with lung or bronchus cancer each year, averaged over 2019–2023 and age-adjusted.',
    caveats: [
      'Smoking causes most lung cancer, and smoking rates differ a lot between counties, so adjust for smoking (and look at it directly) before reading much into a link with an environmental exposure.',
      'Radon in homes is the second leading cause and isn’t measured here. Air pollution and some workplace exposures also contribute.',
      'Reflects smoking and exposures from years or decades earlier, not current levels.',
    ],
    synonyms: ['lung', 'lungs', 'bronchus', 'respiratory', 'lung cancer'],
    related: ['CSMOKING', 'PM25_AVG', 'COPD', 'TRI_AIR_LBS'],
  },
  CANCER_COLORECTAL: {
    summary: 'New colon and rectum cancer cases per 100,000 people per year, age-adjusted, 2019–2023.',
    about:
      'How many people per 100,000 were newly diagnosed with colon or rectal cancer each year, averaged over 2019–2023 and age-adjusted.',
    caveats: [
      'Screening works in both directions: colonoscopy removes growths before they become cancer (lowering rates over time), and finds cancers earlier (raising them briefly).',
      'Established risk factors include obesity, physical inactivity, diet (such as red and processed meat), alcohol and smoking.',
    ],
    synonyms: ['colon', 'rectal', 'bowel', 'colorectal', 'digestive'],
    related: ['COLON_SCREEN', 'OBESITY', 'LPA'],
  },
  CANCER_BREAST: {
    summary: 'New breast cancer cases per 100,000 women per year, age-adjusted, 2019–2023.',
    about:
      'How many women per 100,000 were newly diagnosed with invasive breast cancer each year, averaged over 2019–2023 and age-adjusted. Early-stage (in situ) cancers aren’t included.',
    caveats: [
      'More mammography finds more cancers, so counties with more screening can show higher rates.',
      'Established risk factors include age at first birth, number of children, hormone use, alcohol and obesity after menopause, which differ between communities for reasons unrelated to the environment.',
    ],
    synonyms: ['breast', 'women’s cancer', 'mammary'],
    related: ['MAMMOUSE', 'OBESITY', 'BINGE'],
  },
  CANCER_PROSTATE: {
    summary: 'New prostate cancer cases per 100,000 men per year, age-adjusted, 2019–2023.',
    about:
      'How many men per 100,000 were newly diagnosed with prostate cancer each year, averaged over 2019–2023 and age-adjusted.',
    caveats: [
      'Rates depend heavily on how often men get PSA blood tests, which varies by place and has changed with national screening advice. Many cancers found this way are slow-growing.',
      'Rates are higher among Black men, so differences between counties partly reflect who lives there.',
    ],
    synonyms: ['prostate', 'men’s cancer', 'psa'],
    related: ['CHECKUP', 'EP_MINRTY'],
  },
  CANCER_BLADDER: {
    summary: 'New urinary bladder cancer cases per 100,000 people per year, age-adjusted, 2019–2023.',
    about:
      'How many people per 100,000 were newly diagnosed with bladder cancer each year, averaged over 2019–2023 and age-adjusted. Includes early (in situ) bladder cancers, as registries count them.',
    caveats: [
      'Smoking is the largest known cause, so adjust for it.',
      'Other established causes include workplace chemicals (in dye, rubber and leather industries) and arsenic in drinking water.',
      'Missing for about a quarter of counties because small counts are suppressed.',
    ],
    synonyms: ['bladder', 'urinary', 'urothelial'],
    related: ['CSMOKING', 'TRI_AIR_LBS'],
  },
  CANCER_KIDNEY: {
    summary:
      'New kidney and renal pelvis cancer cases per 100,000 people per year, age-adjusted, 2019–2023.',
    about:
      'How many people per 100,000 were newly diagnosed with kidney or renal pelvis cancer each year, averaged over 2019–2023 and age-adjusted.',
    caveats: [
      'Established risk factors include smoking, obesity and high blood pressure. The solvent trichloroethylene is a known cause in workplace and contaminated-water exposures.',
      'More imaging (CT scans done for other reasons) finds more small kidney tumors.',
      'Missing for about a quarter of counties because small counts are suppressed.',
    ],
    synonyms: ['kidney', 'renal'],
    related: ['OBESITY', 'BPHIGH', 'CSMOKING'],
  },
  CANCER_NHL: {
    summary: 'New non-Hodgkin lymphoma cases per 100,000 people per year, age-adjusted, 2019–2023.',
    about:
      'How many people per 100,000 were newly diagnosed with non-Hodgkin lymphoma, a cancer of the immune system’s white blood cells, each year, averaged over 2019–2023 and age-adjusted.',
    caveats: [
      'Studies have looked at links with some pesticides and solvents, with mixed results. Weakened immune systems and some infections are established risk factors.',
      'Missing for about 3 in 10 counties because small counts are suppressed.',
    ],
    synonyms: ['lymphoma', 'nhl', 'blood cancer', 'lymph'],
    related: ['PEST_GLYPHOSATE', 'PEST_TOTAL', 'CANCER_LEUKEMIA'],
  },
  CANCER_LEUKEMIA: {
    summary: 'New leukemia cases per 100,000 people per year, age-adjusted, 2019–2023.',
    about:
      'How many people per 100,000 were newly diagnosed with leukemia (cancers of the blood-forming cells) each year, averaged over 2019–2023 and age-adjusted. All types and ages are combined, including childhood leukemia.',
    caveats: [
      'Different leukemia types have different causes. Benzene and high doses of radiation are established causes of some types.',
      'Missing for more than a third of counties because small counts are suppressed.',
    ],
    synonyms: ['leukemia', 'blood cancer', 'aml', 'cll', 'all'],
    related: ['CANCER_NHL', 'TRI_AIR_LBS'],
  },
  CANCER_MELANOMA: {
    summary: 'New melanoma of the skin cases per 100,000 people per year, age-adjusted, 2019–2023.',
    about:
      'How many people per 100,000 were newly diagnosed with melanoma, the most serious skin cancer, each year, averaged over 2019–2023 and age-adjusted.',
    caveats: [
      'Ultraviolet light from the sun and tanning beds is the main cause, and risk is much higher for people with fair skin, so rates track sunshine and who lives in a county.',
      'More skin checks by dermatologists find more early melanomas.',
    ],
    synonyms: ['melanoma', 'skin cancer', 'skin', 'sun'],
    related: ['EP_MINRTY', 'CHECKUP'],
  },
  CANCER_THYROID: {
    summary: 'New thyroid cancer cases per 100,000 people per year, age-adjusted, 2019–2023.',
    about:
      'How many people per 100,000 were newly diagnosed with thyroid cancer each year, averaged over 2019–2023 and age-adjusted.',
    caveats: [
      'A weak measure for comparing with environmental exposures: thyroid cancer rates depend heavily on how much ultrasound and other imaging a place does, which finds many small cancers that would never cause harm. Differences between counties may reflect medical care more than exposure.',
      'Missing for about half of counties because small counts are suppressed, so results mostly reflect larger counties.',
    ],
    synonyms: ['thyroid', 'endocrine'],
    related: ['CHECKUP', 'CANCER_ALL'],
  },

  // ---------- Environment: Toxic releases (TRI) ----------
  TRI_AIR_LBS: {
    summary:
      'Pounds of toxic chemicals that industrial facilities in the county reported releasing into the air, 2024.',
    about:
      'The total pounds of listed toxic chemicals that facilities in the county reported releasing into the air in 2024, from smokestacks and from leaks and evaporation. Counties without reporting facilities show 0.',
    caveats: [
      'A single large facility can make up most of a county’s total.',
      'Large counties and industrial areas have more facilities simply because they have more industry; Toxic Air Releases per 1,000 Residents adjusts for population.',
    ],
    synonyms: ['industry', 'factories', 'emissions', 'toxic', 'chemicals', 'air pollution', 'pollution'],
    related: ['TRI_AIR_PER_1K', 'TRI_FACILITIES', 'PM25_AVG'],
  },
  TRI_AIR_PER_1K: {
    summary: 'Pounds of reported toxic air releases per 1,000 county residents, 2024.',
    about:
      'The county’s reported toxic air releases in 2024 divided by its population, per 1,000 residents, so places with more people don’t rank high for size alone.',
    caveats: [
      'Small rural counties with one large facility can rank very high, though few people may live near it.',
      'Population is from the 2018–2022 American Community Survey, not 2024.',
    ],
    synonyms: ['industry', 'emissions per person', 'toxic', 'chemicals', 'pollution'],
    related: ['TRI_AIR_LBS', 'TRI_FACILITIES'],
  },
  TRI_FACILITIES: {
    summary: 'Number of facilities in the county that report to EPA’s Toxics Release Inventory, 2024.',
    about:
      'How many industrial facilities in the county reported to the Toxics Release Inventory for 2024. Facility locations are shown on the map with the TRI facilities layer.',
    caveats: [
      'A count of facilities, not of how much they release or how toxic it is: one facility may release almost nothing and another very large amounts.',
    ],
    synonyms: ['factories', 'plants', 'industry', 'industrial sites', 'facilities'],
    related: ['TRI_AIR_LBS', 'TRI_AIR_PER_1K'],
  },

  // ---------- Environment: Air quality ----------
  PM25_AVG: {
    summary: 'Average fine particle pollution (PM2.5), in micrograms per cubic meter, 2020–2022.',
    about:
      'The average level of fine particles (PM2.5) in the air over 2020–2022: particles small enough to reach deep into the lungs and the bloodstream. It’s weighted toward where people live in the county. For scale, the EPA’s annual standard is 9 µg/m³.',
    caveats: [
      'Includes all sources, wildfire smoke among them, so it overlaps with the smoke measures.',
      'PM2.5 is linked to heart and lung disease, so links with those outcomes are expected; most counties fall in a fairly narrow range.',
    ],
    synonyms: ['air pollution', 'particles', 'particulate', 'pm2.5', 'soot', 'air quality'],
    related: ['PM25_HIGH_DAYS', 'SMOKE_PM_AVG', 'CASTHMA', 'COPD', 'CHD'],
  },
  PM25_HIGH_DAYS: {
    summary: 'Days per year with fine particle pollution (PM2.5) above 35 µg/m³, 2020–2022 average.',
    about:
      'The average number of days per year when the day’s fine particle pollution (PM2.5) was above 35 micrograms per cubic meter, the EPA’s daily standard.',
    caveats: [
      'Most counties have very few such days, so many share a value of 0 or close to it; wildfire smoke causes many of the high days in the West.',
    ],
    synonyms: ['bad air days', 'air pollution', 'pm2.5', 'unhealthy air', 'air quality'],
    related: ['PM25_AVG', 'SMOKE_DAYS'],
  },
  O3_AVG: {
    summary: 'Average daily ground-level ozone, in parts per billion, 2020–2022.',
    about:
      'The average daily level of ground-level ozone over 2020–2022. Ozone forms when pollution from vehicles and industry reacts in sunlight; it irritates the lungs and can trigger asthma attacks.',
    caveats: [
      'Ozone is often higher downwind of cities and in sunny places, and lower right in city centers, so its pattern differs from other pollutants.',
    ],
    synonyms: ['ozone', 'smog', 'air pollution', 'air quality'],
    related: ['O3_HIGH_DAYS', 'CASTHMA', 'COPD'],
  },
  O3_HIGH_DAYS: {
    summary: 'Days per year with ozone above 70 parts per billion, 2020–2022 average.',
    about:
      'The average number of days per year when ozone was above 70 parts per billion, the EPA’s standard for ozone.',
    caveats: [
      'Most counties have 0 or very few such days, so this mainly separates a smaller group of high-ozone counties, often in California and near large cities.',
    ],
    synonyms: ['ozone', 'smog days', 'bad air days', 'air quality'],
    related: ['O3_AVG', 'PM25_HIGH_DAYS'],
  },

  // ---------- Environment: Pesticides ----------
  PEST_GLYPHOSATE: {
    summary: 'Estimated glyphosate applied on farms, in kilograms per square mile of county land, 2019.',
    about:
      'Glyphosate (sold as Roundup, among other names) is the most widely used weed killer in the US, applied mainly to corn, soybeans and cotton. This is USGS’s estimate of farm use per square mile of county land.',
    caveats: [
      'Whether glyphosate causes cancer is disputed: an international cancer agency classed it as probably carcinogenic in 2015, while the EPA has concluded it’s not likely to be.',
    ],
    synonyms: ['roundup', 'herbicide', 'weed killer', 'pesticide', 'farm chemicals'],
    related: ['PEST_TOTAL', 'CANCER_NHL'],
  },
  PEST_ATRAZINE: {
    summary: 'Estimated atrazine applied on farms, in kilograms per square mile of county land, 2019.',
    about:
      'Atrazine is a weed killer used mainly on corn, sorghum and sugarcane, so use is highest in the Corn Belt. It’s one of the pesticides most often found in drinking water in farm areas. This is USGS’s estimate of farm use per square mile of county land.',
    caveats: [
      'People are exposed mainly through water, which depends on local water sources and treatment, not only on how much is applied in the county.',
    ],
    synonyms: ['herbicide', 'weed killer', 'corn', 'pesticide', 'farm chemicals'],
    related: ['PEST_METOLACHLOR', 'PEST_TOTAL'],
  },
  PEST_24D: {
    summary: 'Estimated 2,4-D applied on farms, in kilograms per square mile of county land, 2019.',
    about:
      '2,4-D is one of the oldest and most common weed killers, used on grain crops, pasture and hay. This is USGS’s estimate of farm use per square mile of county land.',
    caveats: [
      'It’s also widely used on lawns and roadsides, which isn’t included here.',
    ],
    synonyms: ['herbicide', 'weed killer', 'pesticide', 'farm chemicals', '24d'],
    related: ['PEST_DICAMBA', 'PEST_TOTAL'],
  },
  PEST_DICAMBA: {
    summary: 'Estimated dicamba applied on farms, in kilograms per square mile of county land, 2019.',
    about:
      'Dicamba is a weed killer used on soybeans, cotton and grains. Its use grew quickly after dicamba-tolerant crops were introduced in 2017, and drift onto nearby crops has been a concern. This is USGS’s estimate of farm use per square mile of county land.',
    caveats: [
      'Use changed quickly in the late 2010s, so a single year may not represent typical exposure.',
    ],
    synonyms: ['herbicide', 'weed killer', 'soybeans', 'pesticide', 'farm chemicals', 'drift'],
    related: ['PEST_24D', 'PEST_TOTAL'],
  },
  PEST_METOLACHLOR: {
    summary: 'Estimated metolachlor applied on farms, in kilograms per square mile of county land, 2019.',
    about:
      'Metolachlor (including S-metolachlor) is a weed killer applied mainly to corn and soybeans before weeds come up, so its pattern is similar to atrazine’s. This is USGS’s estimate of farm use per square mile of county land.',
    caveats: [
      'Strongly related to atrazine and other corn-belt pesticides, so separating their effects across counties isn’t possible here.',
    ],
    synonyms: ['herbicide', 'weed killer', 'corn', 'pesticide', 'farm chemicals'],
    related: ['PEST_ATRAZINE', 'PEST_TOTAL'],
  },
  PEST_CHLORPYRIFOS: {
    summary: 'Estimated chlorpyrifos applied on farms, in kilograms per square mile of county land, 2019.',
    about:
      'Chlorpyrifos is an insecticide (an organophosphate) used on crops such as corn, soybeans, fruit and nut trees. Studies have linked exposure during pregnancy to effects on children’s brain development, and its use on food crops has been restricted in recent years. This is USGS’s estimate of farm use per square mile of county land.',
    caveats: [
      'Use has dropped since 2019 as restrictions took effect, so current exposure is likely lower than this shows.',
    ],
    synonyms: ['insecticide', 'bug killer', 'organophosphate', 'pesticide', 'farm chemicals'],
    related: ['PEST_TOTAL'],
  },
  PEST_TOTAL: {
    summary:
      'Estimated pesticides of all kinds USGS tracked, applied on farms, in kilograms per square mile of land, 2019.',
    about:
      'The total of every farm pesticide USGS estimated for 2019 (weed, insect and fungus killers), per square mile of county land. It mostly shows how much of a county is intensively farmed.',
    caveats: [
      'Adds very different chemicals together by weight, though their toxicity differs enormously.',
      'Because it tracks how agricultural a county is, it also tracks rural life in general (income, age, access to care), so adjust for those before reading it as a pesticide effect.',
    ],
    synonyms: ['pesticides', 'herbicides', 'insecticides', 'farm chemicals', 'agriculture', 'farming'],
    related: ['PEST_GLYPHOSATE', 'PEST_ATRAZINE', 'RPL_THEMES'],
  },

  // ---------- Environment: Wildfire smoke ----------
  SMOKE_PM_AVG: {
    summary: 'Average fine particle pollution (PM2.5) added by wildfire smoke, over all days, 2021–2023.',
    about:
      'The average amount of fine particle pollution (PM2.5) in the air that came from wildfire smoke, over every day of 2021–2023, in micrograms per cubic meter. Days without smoke count as zero, so the average is small even where smoke episodes were heavy.',
    caveats: [
      'Doesn’t include everyday pollution from traffic, industry or other sources. For total PM2.5, see PM2.5 (Annual Average).',
    ],
    synonyms: ['smoke', 'wildfire', 'fire', 'haze', 'particles', 'pm2.5', 'air'],
    related: ['SMOKE_DAYS', 'PM25_AVG', 'CASTHMA', 'COPD'],
  },
  SMOKE_DAYS: {
    summary: 'Days per year with wildfire smoke adding at least 5 µg/m³ of PM2.5, 2021–2023 average.',
    about:
      'The average number of days per year when wildfire smoke added at least 5 micrograms per cubic meter of fine particle pollution (PM2.5) to the air. At that level smoke is a noticeable share of the air; for scale, the EPA’s annual PM2.5 standard is 9.',
    caveats: [
      'The 5 µg/m³ cut-off is a choice made for this app; a higher one would count only heavier smoke days.',
    ],
    synonyms: ['smoke', 'wildfire', 'fire', 'haze', 'smoky days', 'air'],
    related: ['SMOKE_PM_AVG', 'NRI_WILDFIRE_FREQ', 'CASTHMA'],
  },

  // ---------- Social vulnerability: Overall ----------
  RPL_THEMES: {
    summary:
      'Overall social vulnerability: a county’s rank on 16 Census factors, from 0 (least) to 1 (most).',
    about:
      'Combines all four SVI themes (socioeconomic status, household characteristics, racial and ethnic minority status, and housing type and transportation) into one percentile rank. CDC uses it to find communities that may need more help before, during and after emergencies.',
    caveats: [
      'A broad mix of factors, so it correlates with many health measures; to see what drives a link, look at the themes and indicators.',
    ],
    synonyms: ['svi', 'vulnerability', 'disadvantage', 'deprivation', 'social vulnerability'],
    related: ['RPL_THEME1', 'RPL_THEME2', 'RPL_THEME3', 'RPL_THEME4'],
  },
  RPL_THEME1: {
    summary:
      'Rank on poverty, unemployment, housing costs, education and health insurance, from 0 (least) to 1 (most).',
    synonyms: ['socioeconomic', 'poverty', 'income', 'ses', 'deprivation'],
    related: ['EP_POV150', 'EP_UNEMP', 'EP_HBURD', 'EP_NOHSDP', 'EP_UNINSUR'],
  },
  RPL_THEME2: {
    summary:
      'Rank on shares of older adults, children, people with disabilities, single parents and limited English.',
    synonyms: ['household', 'age', 'disability', 'single parents', 'language'],
    related: ['EP_AGE65', 'EP_AGE17', 'EP_DISABL', 'EP_SNGPNT', 'EP_LIMENG'],
  },
  RPL_THEME3: {
    summary: 'Rank on the share of residents who are Hispanic or Latino or a race other than White, 0 to 1.',
    caveats: [
      'Not a measure of vulnerability in itself; CDC includes it because of differences in resources and treatment that minority communities face.',
    ],
    synonyms: ['race', 'ethnicity', 'minority', 'diversity'],
    related: ['EP_MINRTY'],
  },
  RPL_THEME4: {
    summary:
      'Rank on multi-unit and mobile homes, crowding, no vehicle and group quarters, from 0 (least) to 1 (most).',
    synonyms: ['housing', 'transportation', 'mobile homes', 'crowding'],
    related: ['EP_MUNIT', 'EP_MOBILE', 'EP_CROWD', 'EP_NOVEH', 'EP_GROUPQ'],
  },

  // ---------- Social vulnerability: Indicators ----------
  EP_POV150: {
    summary: 'Share of people with incomes below 150% of the federal poverty level.',
    synonyms: ['poverty', 'low income', 'poor', 'income'],
    related: ['RPL_THEME1', 'FOODINSECU'],
  },
  EP_UNEMP: {
    summary: 'Share of people 16 and older in the labor force who are unemployed.',
    synonyms: ['unemployment', 'jobs', 'jobless', 'work'],
    related: ['RPL_THEME1', 'EP_POV150'],
  },
  EP_HBURD: {
    summary: 'Share of households earning under $75,000 that spend 30% or more of income on housing.',
    synonyms: ['housing costs', 'rent burden', 'affordability', 'housing'],
    related: ['HOUSINSECU', 'RPL_THEME1'],
  },
  EP_NOHSDP: {
    summary: 'Share of people 25 and older without a high school diploma.',
    synonyms: ['education', 'high school', 'diploma', 'schooling'],
    related: ['RPL_THEME1'],
  },
  EP_UNINSUR: {
    summary: 'Share of people of all ages with no health insurance.',
    synonyms: ['uninsured', 'health insurance', 'coverage'],
    related: ['ACCESS2', 'CHECKUP'],
  },
  EP_AGE65: {
    summary: 'Share of people aged 65 and older.',
    caveats: [
      'Many health measures here are age-adjusted, but a county’s age still shapes its economy and services, so this is often worth checking.',
    ],
    synonyms: ['older adults', 'seniors', 'elderly', 'age', 'retirees'],
    related: ['EP_AGE17', 'RPL_THEME2'],
  },
  EP_AGE17: {
    summary: 'Share of people aged 17 and younger.',
    synonyms: ['children', 'kids', 'youth', 'age'],
    related: ['EP_AGE65', 'EP_SNGPNT'],
  },
  EP_DISABL: {
    summary: 'Share of people (not in the military or institutions) with a disability.',
    caveats: [
      'From the Census survey, so it differs from the PLACES Any Disability measure, which covers adults only and is age-adjusted.',
    ],
    synonyms: ['disability', 'disabled'],
    related: ['DISABILITY', 'RPL_THEME2'],
  },
  EP_SNGPNT: {
    summary: 'Share of households that are single parents with children under 18.',
    synonyms: ['single parent', 'single mother', 'single father', 'family'],
    related: ['RPL_THEME2', 'EP_AGE17'],
  },
  EP_LIMENG: {
    summary: 'Share of people 5 and older who speak English less than well.',
    synonyms: ['language', 'english', 'limited english', 'immigrants', 'translation'],
    related: ['RPL_THEME2', 'EP_MINRTY'],
  },
  EP_MINRTY: {
    summary: 'Share of people who are Hispanic or Latino or a race other than non-Hispanic White.',
    synonyms: ['race', 'ethnicity', 'minority', 'diversity', 'people of color'],
    related: ['RPL_THEME3'],
  },
  EP_MUNIT: {
    summary: 'Share of housing units in buildings with 10 or more units.',
    caveats: [
      'Mostly a sign of how urban a county is.',
    ],
    synonyms: ['apartments', 'multi-unit', 'housing density', 'urban'],
    related: ['RPL_THEME4', 'EP_CROWD'],
  },
  EP_MOBILE: {
    summary: 'Share of housing units that are mobile homes.',
    synonyms: ['mobile homes', 'trailers', 'manufactured housing', 'housing'],
    related: ['RPL_THEME4', 'NRI_TORNADO_FREQ', 'NRI_HURRICANE_FREQ'],
  },
  EP_CROWD: {
    summary: 'Share of occupied homes with more people than rooms.',
    synonyms: ['crowding', 'overcrowding', 'housing'],
    related: ['RPL_THEME4', 'EP_MUNIT'],
  },
  EP_NOVEH: {
    summary: 'Share of households with no vehicle.',
    caveats: [
      'High both in big cities with good transit and in poor rural areas, which mean very different things.',
    ],
    synonyms: ['no car', 'vehicle', 'transportation', 'transit'],
    related: ['LACKTRPT', 'RPL_THEME4'],
  },
  EP_GROUPQ: {
    summary:
      'Share of people living in group quarters, such as prisons, nursing homes, dorms or military barracks.',
    caveats: [
      'A single college, prison or base can make this high in a small county.',
    ],
    synonyms: ['group quarters', 'nursing homes', 'prisons', 'dorms', 'institutions'],
    related: ['RPL_THEME4'],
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
