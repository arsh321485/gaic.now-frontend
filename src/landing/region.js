import { computed, reactive } from 'vue'
import { regions } from './model'

export const regionState = reactive({
  key: 'global',
  how: 'none',
  mapOpen: true,
})

function storage() {
  try { return window.localStorage } catch { return null }
}

export function detectRegion() {
  const hash = location.hash.slice(1)
  if (regions[hash]) return [hash, 'link']
  const meta = document.querySelector('meta[name="gaic-country"]')
  if (meta) {
    const iso = meta.content.toUpperCase()
    const match = Object.keys(regions).find((key) => regions[key].iso2.includes(iso))
    if (match) return [match, 'location']
  }
  const saved = storage()?.getItem('gaic-region')
  if (saved && regions[saved]) return [saved, 'saved']
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  const byTz = Object.keys(regions).find((key) => regions[key].tz.includes(tz))
  if (byTz) return [byTz, 'timezone']
  for (const lang of navigator.languages || [navigator.language || '']) {
    if (/^en\b/i.test(lang)) continue
    const cc = (lang.split('-')[1] || '').toUpperCase()
    const match = Object.keys(regions).find((key) => regions[key].iso2.includes(cc))
    if (match) return [match, 'language']
  }
  return ['global', 'none']
}

export function initRegion() {
  const [key, how] = detectRegion()
  regionState.key = key
  regionState.how = how
  regionState.mapOpen = key === 'global'
}

export function goRegion(key, user) {
  const next = regions[key] ? key : 'global'
  regionState.key = next
  if (!user) return
  regionState.how = 'chosen'
  storage()?.setItem('gaic-region', next)
  if (location.hash.slice(1) !== next) history.replaceState(null, '', `#${next}`)
  regionState.mapOpen = false
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

export function onRegionHash() {
  const hash = location.hash.slice(1)
  if (!regions[hash] || hash === regionState.key) return
  regionState.how = 'link'
  storage()?.setItem('gaic-region', hash)
  regionState.key = hash
  regionState.mapOpen = false
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

export function useRegion() {
  const current = computed(() => regions[regionState.key] || regions.global)
  return { regionState, current, goRegion }
}
