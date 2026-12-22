<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import '../styles/cards.css'
import '../cards/gv.js'
import cards from '../data/cards.json'
import Wordmark from '../components/Wordmark.vue'
import Icon from '../components/Icon.vue'

const route = useRoute()
const plat = ref('slack')
const aud = ref('admin')
const region = ref(cards.regions[route.hash.slice(1)] ? route.hash.slice(1) : 'sa')
const regionKeys = computed(() => Object.keys(cards.regions))
const current = computed(() => cards.regions[region.value])
const list = computed(() => current.value?.[aud.value] || [])

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]))
const nm = (id) => cards.names[id] || 'teammate'

function md(text) {
  let html = esc(text)
  html = html.replace(/&lt;@([^&|]+)(?:\|[^&]*)?&gt;/g, (_, id) => `<span class="mn">@${esc(nm(id))}</span>`)
  html = html.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/(^|\s)_([^_]+)_(?=\s|$)/g, '$1<i>$2</i>')
  return html.split('\n').map((line) => (line.startsWith('&gt; ') ? `<blockquote>${line.slice(5)}</blockquote>` : line)).join('<br>').replace(/<br><blockquote>/g, '<blockquote>').replace(/<\/blockquote><br>/g, '</blockquote>')
}

function blocks(res) {
  return (res.blocks || []).map((block) => {
    if (block.type === 'header') return `<div class="h">${md(block.text)}</div>`
    if (block.type === 'section') return `<div class="sec">${md(block.text)}</div>${block.fields ? `<div class="flds">${block.fields.map((field) => `<div>${md(field)}</div>`).join('')}</div>` : ''}`
    if (block.type === 'facts') return `<dl class="facts">${block.items.map(([key, value]) => `<dt>${md(key)}</dt><dd>${md(value)}</dd>`).join('')}</dl>`
    if (block.type === 'divider') return '<hr>'
    if (block.type === 'context') return `<div class="ctx">${md(block.text)}</div>`
    if (block.type === 'image') return `<figure class="gimg" title="${esc(block.alt)}"><div class="gvz">${window.GV.visualMarkup(block.visual, { names: cards.names })}</div><figcaption>Image</figcaption></figure>`
    if (block.type === 'actions') {
      const limit = plat.value === 'slack' ? 5 : 6
      return `<div class="acts">${block.buttons.slice(0, limit).map((button) => `<button type="button" class="bt${button.style === 'primary' ? ' pri' : ''}">${esc(button.label)}</button>`).join('')}</div>`
    }
    return ''
  }).join('')
}

function field(question) {
  const value = question.default
  const options = Object.fromEntries((question.options || []).map((option) => [String(option.value), option.label]))
  const listValues = Array.isArray(value) ? value : (value == null || value === '' ? [] : String(value).split(','))
  if (question.type === 'text' || question.type === 'textarea') {
    return `<div class="fl"><label>${esc(question.label)}</label>${value ? `<div class="box">${esc(value)}</div>` : `<div class="box ph">${esc(question.placeholder || '')}</div>`}</div>`
  }
  if (question.type === 'select') return `<div class="fl"><label>${esc(question.label)}</label><div class="box sel${value ? '' : ' ph'}">${value ? esc(options[value] || value) : 'Choose an option'}</div></div>`
  if (question.type === 'multiselect') return `<div class="fl"><label>${esc(question.label)}</label><div class="box sel${listValues.length ? '' : ' ph'}">${listValues.length ? listValues.map((item) => `<span class="chip">${esc(options[item] || item)}</span>`).join('') : 'Choose options'}</div></div>`
  if (question.type === 'user' || question.type === 'users') {
    return `<div class="fl"><label>${esc(question.label)}</label><div class="box${listValues.length ? '' : ' ph'}">${listValues.length ? listValues.map((item) => `<span class="chip u">@${esc(nm(item))}</span>`).join('') : (plat.value === 'slack' ? 'Select people' : 'Search people in your organisation')}</div></div>`
  }
  if (question.type === 'checkbox') {
    const on = value === true || value === 'true'
    return `<div class="chk"><i class="${on ? 'on' : ''}">${on ? '✓' : ''}</i>${esc(question.label)}</div>`
  }
  return ''
}

function formHtml(form) {
  const title = plat.value === 'slack' ? esc(form.title) : esc(form.title.replace(/^gaic(\.now)? · /i, ''))
  return `<div class="form"><div class="ft">${title}${plat.value === 'slack' ? '<small>✕</small>' : ''}</div><div class="fi">${form.intro ? `<div class="intro">${md(form.intro)}</div>` : ''}${form.questions.map(field).join('')}</div><div class="fa">${plat.value === 'slack' ? '<button type="button" class="bt">Cancel</button>' : ''}<button type="button" class="bt pri">${esc(form.submit)}</button></div></div>`
}

function chrome(inner) {
  const app = plat.value === 'slack' ? '<span class="app">APP</span>' : plat.value === 'gchat' ? '<span class="app">App</span>' : ''
  return `<div class="m"><img class="av avm" src="/favicon.svg?v=green" alt=""><div class="body"><div class="who">iso42001ready.com${app}<small>9:41</small></div><div class="cardwrap">${inner}</div></div></div>`
}

function cardHtml(card) {
  return card.kind === 'form' ? formHtml(card.res) : chrome(blocks(card.res))
}

function fitImages() {
  document.querySelectorAll('.page-cards .gimg').forEach((figure) => {
    const width = figure.clientWidth
    const visual = figure.querySelector('.gvz')
    if (width && visual) visual.style.zoom = String(width / 1000)
  })
}

function chooseRegion(key) {
  region.value = key
  history.replaceState(null, '', `#${key}`)
  document.title = `iso42001ready.com cards · ${cards.meta[key].name}`
}

watch([plat, aud, region, list], async () => {
  await nextTick()
  fitImages()
})

function onHash() {
  const hash = location.hash.slice(1)
  if (cards.regions[hash]) chooseRegion(hash)
}

onMounted(() => {
  document.title = `iso42001ready.com cards · ${cards.meta[region.value].name}`
  window.addEventListener('resize', fitImages)
  window.addEventListener('hashchange', onHash)
  fitImages()
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', fitImages)
  window.removeEventListener('hashchange', onHash)
})
</script>

<template>
  <div class="page-cards">
    <header>
      <div class="top">
        <router-link class="logo" to="/"><Wordmark /></router-link>
        <router-link class="back" to="/"><Icon name="back" /><span>Back to the website</span></router-link>
      </div>
      <h1>Every card iso42001ready.com sends, on the free plan, for admins and for everyone else</h1>
      <p>These are the real cards, produced by the product for a sample organisation in each region. People press buttons and fill short forms. Nobody types a command or opens another portal.</p>
      <p class="principle"><b>Information arrives as an image.</b> Anything that needs no input (scores, reports, briefings, alerts, digests) is sent as a designed image, so it is not limited by what Slack, Teams or Google Chat cards can show. Buttons and forms stay as native cards underneath.</p>
      <div class="ctl">
        <div class="seg" role="group" aria-label="Platform">
          <button type="button" :aria-pressed="plat === 'slack'" @click="plat = 'slack'"><Icon name="hash" />Slack</button>
          <button type="button" :aria-pressed="plat === 'teams'" @click="plat = 'teams'"><Icon name="users" />Microsoft Teams</button>
          <button type="button" :aria-pressed="plat === 'gchat'" @click="plat = 'gchat'"><Icon name="chat" />Google Chat</button>
        </div>
        <div class="seg" role="group" aria-label="Audience">
          <button type="button" :aria-pressed="aud === 'free'" @click="aud = 'free'">Free plan</button>
          <button type="button" :aria-pressed="aud === 'admin'" @click="aud = 'admin'"><Icon name="key" />Admins and compliance</button>
          <button type="button" :aria-pressed="aud === 'user'" @click="aud = 'user'"><Icon name="users" />Everyone else</button>
        </div>
        <router-link class="tryit" to="/prototype">▶ Try them in the clickable prototype</router-link>
      </div>
      <div class="regions" role="group" aria-label="Region">
        <button v-for="key in regionKeys" :key="key" type="button" :aria-pressed="region === key" @click="chooseRegion(key)"><b>{{ cards.meta[key].code }}</b>{{ cards.meta[key].name }}</button>
      </div>
    </header>
    <main>
      <div v-if="current?.note" class="note">{{ current.note }}</div>
      <div class="grid">
        <article v-for="(card, index) in list" :key="card.id || index" class="frame" :class="`p-${plat}`">
          <div class="fh">
            <span class="n">{{ String(index + 1).padStart(2, '0') }}</span>
            <div><b>{{ card.who }}</b><small>{{ card.when }}</small></div>
            <router-link v-if="card.flow" class="dfl" :to="{ path: '/dataflows', hash: `#${card.flow}` }">Data flow ›</router-link>
          </div>
          <div class="fb" v-html="cardHtml(card)"></div>
        </article>
      </div>
    </main>
    <footer>Sample data. iso42001ready.com is not legal advice.</footer>
  </div>
</template>
