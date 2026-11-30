/**
 * Helpers shared by regulation definitions.
 *
 * An AI "system profile" (see core/assessment.js) looks like:
 * {
 *   regions: ['EU','US-CO','SA', ...],     // where it is offered / affects people
 *   role: 'provider' | 'deployer' | 'both', // provider = builds/places on market; deployer = uses
 *   orgSize: 'small' | 'medium' | 'large',
 *   publicSector: boolean,
 *   decisionDomains: ['employment','credit','housing','education','healthcare','insurance',
 *                     'legal','essentialServices','lawEnforcement','migration',
 *                     'criticalInfrastructure','biometrics'],
 *   flags: {
 *     personalData, interactsWithPublic, generatesContent, deepfake, biometricId,
 *     emotionRecognition, gpai, frontierModel, publicOpinion, minors, companionChatbot,
 *     socialScoring, manipulative, untargetedFaceScraping, predictivePolicing, safetyComponent,
 *     largePlatform
 *   }
 * }
 */

export const REGION_LABELS = {
  EU: '🇪🇺 European Union',
  UK: '🇬🇧 United Kingdom',
  US: '🇺🇸 United States (federal)',
  'US-CO': '🇺🇸 Colorado',
  'US-CA': '🇺🇸 California',
  'US-NYC': '🇺🇸 New York City',
  'US-TX': '🇺🇸 Texas',
  'US-IL': '🇺🇸 Illinois',
  'US-UT': '🇺🇸 Utah',
  CN: '🇨🇳 China',
  SG: '🇸🇬 Singapore',
  CA: '🇨🇦 Canada',
  IN: '🇮🇳 India',
  JP: '🇯🇵 Japan',
  KR: '🇰🇷 South Korea',
  BR: '🇧🇷 Brazil',
  SA: '🇸🇦 Saudi Arabia',
  AE: '🇦🇪 United Arab Emirates',
};

/** True if the system touches any of the given regions. 'US' matches every US state code. */
export function inRegion(system, codes) {
  const regions = system.regions || [];
  return codes.some((code) =>
    regions.some((r) => r === code || (code === 'US' && r.startsWith('US'))),
  );
}

export const flag = (system, name) => Boolean(system.flags && system.flags[name]);
export const anyFlag = (system, names) => names.some((n) => flag(system, n));
export const inDomain = (system, domains) =>
  (system.decisionDomains || []).some((d) => domains.includes(d));
export const isProvider = (system) => system.role === 'provider' || system.role === 'both';
export const isDeployer = (system) => system.role === 'deployer' || system.role === 'both';

export const CONSEQUENTIAL = [
  'employment', 'credit', 'housing', 'education', 'healthcare', 'insurance', 'legal', 'essentialServices',
];

export const TIER_ORDER = ['prohibited', 'high', 'limited', 'minimal'];
export const TIER_LABEL = {
  prohibited: '⛔ Prohibited',
  high: '🔴 High risk',
  limited: '🟡 Limited / transparency risk',
  minimal: '🟢 Minimal risk',
  framework: '🧭 Framework (opt-in)',
};
