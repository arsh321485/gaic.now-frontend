import { computed, watch } from 'vue'
import {
  C, DOMAIN_ROWS, fmt, hashScore, regions, regs, scoreColor, siteData, today,
} from './model'
import { regionState } from './region'

const STAMP_LABEL = {
  KSA: 'SDAIA', EU: 'AI ACT', KR: 'AI BASIC', CN: 'CAC', US: 'STATES', UK: 'DUAA',
  UAE: 'DIFC', CAN: 'LAW 25', BR: 'PL 2338', SG: 'AI VERIFY', IN: 'DPDP', JP: 'AI ACT', GLOBAL: 'ISO 42001',
}

function rows(pairs) {
  return pairs.map(([name, score]) => ({ name, score, color: scoreColor(score) }))
}

export function useLandingPage() {
  const view = computed(() => {
    const key = regionState.key
    const region = regions[key]
    const list = region.regs.map((id) => regs[id]).filter(Boolean)
    const obligations = list.reduce((sum, item) => sum + item.obligations.length, 0)
    const next = list
      .flatMap((item) => item.dates.filter((date) => date[0] && date[0] >= today))
      .sort((a, b) => a[0].localeCompare(b[0]))[0]
    const heroPool = [...list, ...region.related.flatMap((id) => regions[id].regs.map((regId) => regs[regId]))]
      .filter(Boolean)
      .slice(0, 4)
    const fill = ['eu-ai-act', 'kr-ai-basic-act', 'cn-genai-measures', 'us-co-ai-act']
      .map((id) => regs[id])
      .filter((item) => item && !heroPool.includes(item))
    const hero = [...heroPool, ...fill].slice(0, 4)
    const score = hero.length
      ? Math.round(hero.reduce((sum, item) => sum + hashScore(item.id + key), 0) / hero.length)
      : 0
    const stampCodes = [region.code, ...region.related.map((id) => regions[id].code), 'EU', 'KR', 'CN', 'US']
      .filter((code, index, all) => all.indexOf(code) === index)
      .slice(0, 3)
    const messages = {
      location: `Showing ${region.name}, based on your location.`,
      timezone: `Showing ${region.name}, based on your time zone.`,
      language: `Showing ${region.name}, based on your browser language.`,
      saved: `Showing ${region.name}, your last choice.`,
      link: `Showing ${region.name}.`,
      chosen: `Showing ${region.name}.`,
    }
    const lead = list[0] || regs['eu-ai-act']
    const also = [...region.related, ...(key === 'eu' ? [] : ['eu']), ...(key === 'global' ? ['sa', 'us', 'cn'] : ['global'])]
      .filter((id, index, all) => id !== key && all.indexOf(id) === index)
    return {
      key,
      region,
      list,
      score,
      heroSub: `${key === 'global' ? 'Sample organisation' : `Sample organisation in ${region.name}`} · 7 AI systems`,
      heroRows: rows(hero.map((item) => [item.short, hashScore(item.id + key)])),
      stamps: stampCodes.map((code) => ({ code, lab: STAMP_LABEL[code] || '' })),
      stats: [
        ['scale', list.length, key === 'global' ? 'core frameworks' : (list.length === 1 ? 'law tracked here' : 'laws tracked here')],
        ['clip', obligations, 'obligations mapped'],
        ['cal', next ? fmt(next[0]).replace(/ \d{4}$/, '') : (list.some((item) => item.dates.some((date) => !date[0])) ? 'TBC' : 'Live'), 'next milestone'],
        ['globe', siteData.jurisdictions, 'jurisdictions covered'],
      ],
      detectMsg: key === 'global'
        ? 'Showing the global view. Pick your country for local AI rules.'
        : (messages[regionState.how] || `Showing ${region.name}.`),
      rulesH: key === 'global' ? 'Frameworks that work everywhere' : `AI rules in ${region.name}`,
      rulesP: key === 'global'
        ? 'Wherever you are, these give your AI governance a recognised backbone, and the EU AI Act reaches anyone serving EU users.'
        : `Every law iso42001ready.com tracks for ${region.name}, with its status, regulator, deadlines and each obligation mapped to a control.`,
      also,
      regRows: rows([
        ...list.map((item) => [item.short, hashScore(`${item.id}r`)]),
        ...['eu-ai-act', 'kr-ai-basic-act', 'cn-genai-measures', 'uk-ai-framework']
          .filter((id) => !region.regs.includes(id))
          .map((id) => [regs[id].short, hashScore(`${id}r`)]),
      ].slice(0, 7)),
      acts: [
        ['flask', 'Complete the safety and testing report for the CV screening assistant', `Closes obligations across ${lead.short} and 2 other laws`, C.cor],
        ['stamp', 'Register the credit model with the regulator', `Needed under ${lead.short} where high-risk systems must be filed`, C.org],
        ['scale', 'Finish the impact assessment for credit decisioning', 'Counts towards every law that asks for one', C.cob],
      ],
      finalH: key === 'global' ? 'Open your AI compliance hub today' : `Open your AI compliance hub for ${region.name}`,
      domains: DOMAIN_ROWS,
    }
  })

  watch(() => regionState.key, (key) => {
    const region = regions[key]
    document.title = key === 'global' ? 'iso42001ready.com · AI compliance, certification-ready' : `iso42001ready.com · ${region.name}`
  }, { immediate: true })

  return { view }
}
