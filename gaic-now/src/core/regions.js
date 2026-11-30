/**
 * Landing-page regions: which countries belong to which gaic.now region page, which regulations
 * that page shows, and how a visitor is matched to a region (IP country, time zone, language).
 * Shared by the server (IP-based detection) and scripts/build-landing.js (page data).
 */

const EU_ISO2 = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];
const EEA_EXTRA = ['NO', 'IS', 'LI'];

// ISO 3166 numeric codes (as used by world-atlas) for the map
const EU_NUM = ['040', '056', '100', '191', '196', '203', '208', '233', '246', '250', '276', '300', '348', '372', '380', '428', '440', '442', '470', '528', '616', '620', '642', '703', '705', '724', '752'];

export const REGIONS = {
  sa: {
    name: 'Saudi Arabia', code: 'KSA', iso2: ['SA'], numeric: ['682'],
    regs: ['sa-rai-policy'],
    headline: 'Get ready for Saudi Arabia\'s Responsible AI Policy, right inside your team chat',
    lead: 'SDAIA\'s draft policy turns the AI Ethics Principles into binding rules, with risk tiers, safety reports, ethics badges, audits and a regulatory sandbox. gaic.now maps every AI system you run in the Kingdom to them and shows how ready you are.',
    timezones: ['Asia/Riyadh'],
  },
  ae: {
    name: 'United Arab Emirates', code: 'UAE', iso2: ['AE'], numeric: ['784'],
    regs: ['ae-ai-framework'],
    headline: 'AI governance for the UAE, right inside your team chat',
    lead: 'Follow the UAE AI Charter and DIFC Regulation 10 for autonomous systems, and see how your AI systems stack up against neighbouring regimes such as Saudi Arabia\'s draft policy.',
    timezones: ['Asia/Dubai'],
    related: ['sa'],
  },
  eu: {
    name: 'European Union', code: 'EU', iso2: [...EU_ISO2, ...EEA_EXTRA], numeric: [...EU_NUM, '578', '352', '438'],
    regs: ['eu-ai-act'],
    headline: 'Comply with the EU AI Act, right inside your team chat',
    lead: 'Prohibited practices and AI literacy already apply, GPAI duties started in August 2025 and the high-risk rules are next. gaic.now classifies each system, tracks Articles 9 to 73 and shows your readiness.',
    timezones: ['Europe/Amsterdam', 'Europe/Athens', 'Europe/Berlin', 'Europe/Bratislava', 'Europe/Brussels', 'Europe/Bucharest', 'Europe/Budapest', 'Europe/Copenhagen', 'Europe/Dublin', 'Europe/Helsinki', 'Europe/Lisbon', 'Europe/Ljubljana', 'Europe/Luxembourg', 'Europe/Madrid', 'Europe/Malta', 'Europe/Paris', 'Europe/Prague', 'Europe/Riga', 'Europe/Rome', 'Europe/Sofia', 'Europe/Stockholm', 'Europe/Tallinn', 'Europe/Vienna', 'Europe/Vilnius', 'Europe/Warsaw', 'Europe/Zagreb', 'Asia/Nicosia', 'Europe/Nicosia', 'Atlantic/Canary', 'Atlantic/Madeira', 'Atlantic/Azores', 'Europe/Oslo', 'Atlantic/Reykjavik', 'Europe/Vaduz'],
  },
  uk: {
    name: 'United Kingdom', code: 'UK', iso2: ['GB', 'UK'], numeric: ['826'],
    regs: ['uk-ai-framework'],
    headline: 'AI governance for the UK, right inside your team chat',
    lead: 'The UK relies on five cross-sector principles applied by the ICO, FCA, CMA and others, plus new automated-decision rules from the Data (Use and Access) Act 2025. Selling into Europe too? gaic.now covers the EU AI Act in the same report.',
    timezones: ['Europe/London', 'Europe/Belfast'],
    related: ['eu'],
  },
  us: {
    name: 'United States', code: 'US', iso2: ['US'], numeric: ['840'],
    regs: ['us-federal', 'us-co-ai-act', 'us-ca-ai-laws', 'us-nyc-ll144', 'us-tx-traiga', 'us-il-ai-employment', 'us-ut-aipa', 'nist-ai-rmf'],
    headline: 'Keep up with US federal and state AI laws, right inside your team chat',
    lead: 'No single federal AI law, but a fast-growing patchwork: Colorado, California, Texas, Illinois, Utah and New York City all have AI rules, and the FTC enforces against deceptive AI. gaic.now maps each system to the states it reaches.',
    timezones: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Phoenix', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu', 'America/Detroit', 'America/Boise', 'America/Indiana/Indianapolis', 'America/Kentucky/Louisville'],
  },
  ca: {
    name: 'Canada', code: 'CAN', iso2: ['CA'], numeric: ['124'],
    regs: ['ca-ai-framework'],
    headline: 'AI governance for Canada, right inside your team chat',
    lead: 'With AIDA gone, the binding pieces are Quebec\'s Law 25, Ontario\'s AI disclosure in job postings and the federal Directive on Automated Decision-Making. gaic.now tracks them alongside the voluntary generative AI code.',
    timezones: ['America/Toronto', 'America/Vancouver', 'America/Edmonton', 'America/Winnipeg', 'America/Halifax', 'America/St_Johns', 'America/Regina', 'America/Montreal'],
    related: ['us'],
  },
  br: {
    name: 'Brazil', code: 'BR', iso2: ['BR'], numeric: ['076'],
    regs: ['br-ai-bill'],
    headline: 'Prepare for Brazil\'s AI Bill, right inside your team chat',
    lead: 'PL 2338/2023 passed the Senate and is in the Chamber of Deputies. LGPD already gives people the right to review automated decisions. gaic.now tracks both and shows the gap before the bill becomes law.',
    timezones: ['America/Sao_Paulo', 'America/Manaus', 'America/Bahia', 'America/Fortaleza', 'America/Recife', 'America/Belem'],
  },
  cn: {
    name: 'China', code: 'CN', iso2: ['CN'], numeric: ['156'],
    regs: ['cn-genai-measures'],
    headline: 'Stay compliant with China\'s AI rules, right inside your team chat',
    lead: 'Generative AI measures, algorithm filing, deep synthesis rules and mandatory AI content labelling since September 2025. gaic.now tracks filings, labels and PIPL duties for every system you offer in mainland China.',
    timezones: ['Asia/Shanghai', 'Asia/Urumqi', 'Asia/Chongqing', 'Asia/Harbin'],
  },
  sg: {
    name: 'Singapore', code: 'SG', iso2: ['SG'], numeric: ['702'],
    regs: ['sg-model-framework'],
    headline: 'Put Singapore\'s Model AI Governance Frameworks to work, right inside your team chat',
    lead: 'Voluntary but expected: the Model AI Governance Frameworks for traditional, generative and agentic AI, AI Verify testing and PDPC guidance on personal data in AI. gaic.now turns them into trackable controls.',
    timezones: ['Asia/Singapore'],
    marker: [103.82, 1.35],
  },
  in: {
    name: 'India', code: 'IN', iso2: ['IN'], numeric: ['356'],
    regs: ['in-ai-framework'],
    headline: 'AI governance for India, right inside your team chat',
    lead: 'India\'s AI Governance Guidelines set the principles, the DPDP Rules are phasing in and synthetic content must be labelled. gaic.now tracks each obligation and its commencement date.',
    timezones: ['Asia/Kolkata', 'Asia/Calcutta'],
  },
  jp: {
    name: 'Japan', code: 'JP', iso2: ['JP'], numeric: ['392'],
    regs: ['jp-ai-promotion-act'],
    headline: 'Align with Japan\'s AI Promotion Act, right inside your team chat',
    lead: 'A light-touch law plus the METI and MIC AI Guidelines for Business. gaic.now turns the guidelines into controls and keeps the evidence ready if regulators ask.',
    timezones: ['Asia/Tokyo'],
  },
  kr: {
    name: 'South Korea', code: 'KR', iso2: ['KR'], numeric: ['410'],
    regs: ['kr-ai-basic-act'],
    headline: 'Comply with Korea\'s AI Basic Act, right inside your team chat',
    lead: 'In force since 22 January 2026: high-impact AI needs risk management, explanations and human oversight, and generative AI must be labelled. gaic.now maps each system and tracks the grace period.',
    timezones: ['Asia/Seoul'],
  },
  global: {
    name: 'Global', code: 'GLOBAL', iso2: [], numeric: [],
    regs: ['nist-ai-rmf', 'iso-42001', 'eu-ai-act'],
    headline: 'Your AI compliance hub, running inside your team chat',
    lead: 'gaic.now maps every AI system you build or use to the AI laws that apply to it, in 18 jurisdictions, and gives your compliance team a ready report whenever they ask. Pick your country on the map to see your local rules.',
    timezones: [],
  },
};

export const REGION_KEYS = Object.keys(REGIONS);

/** ISO 3166-1 alpha-2 country code -> region key (or 'global'). */
export function regionForCountry(iso2) {
  const c = String(iso2 || '').toUpperCase();
  return REGION_KEYS.find((k) => REGIONS[k].iso2.includes(c)) || 'global';
}

/** IANA time zone -> region key (or null). */
export function regionForTimezone(tz) {
  return REGION_KEYS.find((k) => REGIONS[k].timezones.includes(tz)) || null;
}

/** Country headers set by common CDNs / hosts, in priority order. */
export const COUNTRY_HEADERS = ['cf-ipcountry', 'x-vercel-ip-country', 'cloudfront-viewer-country', 'x-appengine-country', 'fastly-geo-country', 'x-country-code'];

export function countryFromHeaders(headers = {}) {
  for (const h of COUNTRY_HEADERS) {
    const v = headers[h];
    if (v && /^[A-Za-z]{2}$/.test(v) && v.toUpperCase() !== 'XX') return v.toUpperCase();
  }
  return null;
}
