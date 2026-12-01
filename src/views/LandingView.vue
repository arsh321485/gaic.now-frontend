<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import '../styles/landing.css'
import mapSvg from '../data/world-map.svg?raw'
import Wordmark from '../components/Wordmark.vue'
import Icon from '../components/Icon.vue'
import LawCard from '../components/landing/LawCard.vue'
import ChatDemo from '../components/landing/ChatDemo.vue'
import LibraryDialog from '../components/landing/LibraryDialog.vue'
import SignupSheet from '../components/landing/SignupSheet.vue'
import { gchatIcon, slackIcon, slackWordmark, teamsIcon, workspaceWordmark } from '../brand/logos'
import { DUTIES, FAQS, FEATURES, LADDER, TRUST, regions, siteData } from '../landing/model'
import { goRegion, initRegion, onRegionHash, regionState } from '../landing/region'
import { useLandingPage } from '../landing/page'
import { applyMicrosoftLogin, authState, logout, microsoftDestination } from '../auth'
import { useMicrosoftLogin } from '../composables/useMicrosoftLogin'

initRegion()
const router = useRouter()
const { view } = useLandingPage()
const { signIn, loading: teamsLoading, error: teamsError } = useMicrosoftLogin()
const hasApiSession = computed(() => Boolean(authState.value?.refresh))
const teamsNotice = computed(() => teamsError.value || (teamsLoading.value ? 'Waiting for Microsoft…' : ''))
const signup = ref(null)
const libraryOpen = ref(false)
const menuOpen = ref(false)
const mapbox = ref(null)
const tip = ref({ show: false, title: '', detail: '', x: 0, y: 0 })
const regionEntries = computed(() => Object.entries(regions))

function mark(cls, key) {
  mapbox.value?.querySelectorAll('[data-r]').forEach((el) => {
    el.classList.toggle(cls, Boolean(key) && el.dataset.r === key && key !== 'global')
  })
}

function setMap(open) {
  regionState.mapOpen = open
  if (open) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function onMapMove(event) {
  const target = event.target.closest?.('[data-r]')
  if (!target || !mapbox.value) {
    tip.value.show = false
    mark('hot', '')
    return
  }
  const key = target.dataset.r
  const region = regions[key]
  const title = target.querySelector('title')?.textContent || ''
  mark('hot', key)
  const box = mapbox.value.getBoundingClientRect()
  tip.value = {
    show: true,
    title: key === 'global' ? title : region.name,
    detail: key === 'global' ? 'Global frameworks apply' : `${region.regs.length} law${region.regs.length > 1 ? 's' : ''} tracked · click to open`,
    x: event.clientX - box.left + 14,
    y: event.clientY - box.top + 14,
  }
}

function onMapLeave() {
  tip.value.show = false
  mark('hot', '')
}

function onMapClick(event) {
  const target = event.target.closest?.('[data-r]')
  if (target) goRegion(target.dataset.r, true)
}

function openInstall(event) {
  const link = event.target.closest('a.install')
  if (!link) return
  event.preventDefault()
  menuOpen.value = false
  if (link.dataset.platform === 'teams') {
    beginTeamsLogin()
    return
  }
  signup.value?.open(link.dataset.platform)
}

async function beginTeamsLogin() {
  const data = await signIn()
  if (!data || !applyMicrosoftLogin(data)) return
  await router.push(microsoftDestination(data, { intent: 'signup' }))
}

function signOut() {
  logout()
  router.push({ name: 'login' })
}

function onDocClick(event) {
  if (!event.target.closest?.('.su')) menuOpen.value = false
}

function onDocKey(event) {
  if (event.key === 'Escape') menuOpen.value = false
}

watch(() => regionState.key, async (key) => {
  await nextTick()
  mark('sel', key)
}, { immediate: true })

onMounted(() => {
  window.addEventListener('hashchange', onRegionHash)
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onDocKey)
  const want = new URLSearchParams(location.search).get('signup')
  if (['slack', 'teams', 'gchat'].includes(want)) signup.value?.open(want)
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', onRegionHash)
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onDocKey)
  document.body.style.overflow = ''
})
</script>

<template>
  <div class="page-landing" @click="openInstall">
    <nav>
      <div class="wrap">
        <a class="logo" href="#top"><Wordmark /></a>
        <div class="links">
          <a href="#rules">Local rules</a>
          <a href="#how">How it works</a>
          <a href="#iso">ISO 42001</a>
          <a href="#pricing">Pricing</a>
          <router-link to="/prototype">Prototype</router-link>
        </div>
        <button type="button" class="libbtn" aria-haspopup="dialog" @click="libraryOpen = true"><Icon name="scale" /><span>Regulation library</span></button>
        <a class="where" href="#world" @click.prevent="setMap(true)"><Icon name="pin" /><b>{{ view.region.code }}</b><span>{{ view.key === 'global' ? 'Choose country' : view.region.name }}</span></a>
        <button v-if="hasApiSession" type="button" class="signout" @click="signOut">Sign out</button>
        <div class="su" :data-open="menuOpen ? '' : null">
          <button type="button" class="subtn" :aria-expanded="menuOpen" @click.stop="menuOpen = !menuOpen">Sign up<Icon name="down" /></button>
          <div class="sumenu">
            <small>Choose your chat app</small>
            <a class="install" data-platform="slack" href="#"><span v-html="slackIcon"></span>Add to Slack</a>
            <a class="install" data-platform="teams" href="#"><span v-html="teamsIcon"></span>Add to Microsoft Teams</a>
            <a class="install" data-platform="gchat" href="#"><span v-html="gchatIcon"></span>Add to Google Chat</a>
          </div>
        </div>
      </div>
    </nav>

    <section class="mapband" id="world" :class="{ collapsed: !regionState.mapOpen }">
      <div class="mapbar"><div class="wrap">
        <Icon name="pin" /><b class="barcode">{{ view.region.code }}</b><span>{{ view.detectMsg }}</span>
        <button type="button" :aria-expanded="regionState.mapOpen" @click="setMap(!regionState.mapOpen)"><Icon name="map" /><span>{{ regionState.mapOpen ? 'Hide map' : 'Change region' }}</span></button>
      </div></div>
      <div class="mappanel"><div class="mapinner"><div class="wrap">
        <div class="maphead">
          <div>
            <h2 style="font-size:clamp(26px,3vw,36px)">Where does your AI operate?</h2>
            <p style="margin-top:8px">Click a highlighted country, or use the buttons below, to open its AI rules.</p>
          </div>
          <div class="legend"><span><i style="background:#8ea2ff"></i>Covered by gaic.now</span><span><i style="background:var(--cor)"></i>Selected</span><span><i style="background:#ffffff26"></i>Global frameworks apply</span></div>
        </div>
        <div ref="mapbox" class="mapbox" @mousemove="onMapMove" @mouseleave="onMapLeave" @click="onMapClick">
          <div v-html="mapSvg"></div>
          <div class="tip" :style="{ display: tip.show ? 'block' : 'none', left: `${tip.x}px`, top: `${tip.y}px` }"><b>{{ tip.title }}</b><br>{{ tip.detail }}</div>
        </div>
        <div class="picks" role="group" aria-label="Choose a country or region">
          <button v-for="[key, region] in regionEntries" :id="`pick-${key}`" :key="key" type="button" :aria-pressed="regionState.key === key" @click="goRegion(key, true)"><b>{{ region.code }}</b>{{ region.name }}</button>
        </div>
      </div></div></div>
    </section>

    <header class="band" id="top">
      <div class="wrap hero">
        <div>
          <h1>{{ view.region.headline }}</h1>
          <p class="lead">{{ view.region.lead }}</p>
          <div class="plstrip" aria-label="Works in Slack, Microsoft Teams and Google Workspace">
            <small>Works in</small>
            <span v-html="slackWordmark"></span>
            <span class="pt"><span v-html="teamsIcon"></span>Microsoft Teams</span>
            <span class="gw"><span v-html="workspaceWordmark"></span></span>
          </div>
          <p class="tryline">
            <router-link to="/dataflows">See where your data goes</router-link>
          </p>
          <div class="stats">
            <div v-for="item in view.stats" :key="item[2]" class="stat"><Icon :name="item[0]" /><div><b>{{ item[1] }}</b><span>{{ item[2] }}</span></div></div>
          </div>
        </div>
        <div class="stage" aria-label="Example of the gaic.now compliance report inside a chat channel">
          <a class="isob" href="#iso" aria-label="Meets ISO/IEC 42001 requirements, ready for certification"><span class="isom">ISO<br>42001</span><span><b>Meets ISO/IEC 42001 requirements</b><small>Ready for certification</small></span></a>
          <div class="stamp" style="color:var(--sun);top:-16px;left:44%;--r:-12deg;--d:.2s">{{ view.stamps[0]?.code }}<small>{{ view.stamps[0]?.lab }}</small></div>
          <div class="stamp st1" style="color:#7ff0c8;top:-6px;right:-12px;--r:10deg;--d:.4s">{{ view.stamps[1]?.code }}<small>{{ view.stamps[1]?.lab }}</small></div>
          <div class="stamp st2" style="color:#ffb3c0;bottom:18px;left:-30px;--r:-8deg;--d:.6s">{{ view.stamps[2]?.code }}<small>{{ view.stamps[2]?.lab }}</small></div>
          <div class="chat">
            <div class="chat-top"><span class="dot" style="background:#ff5f57"></span><span class="dot" style="background:#febc2e"></span><span class="dot" style="background:#28c840"></span><span class="ch"><Icon name="hash" />gaic-reports</span></div>
            <div class="msg"><div class="av" style="background:var(--cor)">PS</div><div><b>Priya S.</b> <small>Head of Compliance · 09:02</small><p style="margin-top:4px;color:#6b7394;font-size:14px">pressed <span class="cmd">📊 Compliance report</span></p></div></div>
            <div class="msg">
              <img class="av" src="/favicon.svg" alt="" style="padding:0;object-fit:cover">
              <div style="flex:1">
                <b>gaic.now</b> <small>app · 09:02</small>
                <div class="rep">
                  <div class="rep-h"><div class="gauge" :style="{ '--p': view.score }"><b>{{ view.score }}%</b></div><div><b style="font:700 18px Outfit,sans-serif">Compliance level: needs attention</b><br><small>{{ view.heroSub }}</small></div></div>
                  <div class="rows">
                    <div v-for="row in view.heroRows" :key="row.name" class="row"><span>{{ row.name }}</span><span class="bar"><i :style="{ width: row.score + '%', background: row.color }"></i></span><em>{{ row.score }}%</em></div>
                  </div>
                  <div class="chips"><span class="chip"><Icon name="alert" style="color:var(--cor)" />3 high-risk systems</span><span class="chip"><Icon name="doc" style="color:var(--cob)" />Full report attached</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>

    <section class="band chats" id="chats">
      <div class="wrap">
        <div class="sec-h"><h2>Runs where your team already chats</h2><p>Pick the app your company uses. gaic.now looks and works the same in all three: cards with buttons, short forms, and alerts in your own governance channels or spaces.</p></div>
        <div class="pgrid">
          <div class="pcard"><div class="lg" v-html="slackWordmark"></div><h3>Slack</h3><p>Approve on Slack's own screen. Setup continues in a Slack message.</p><ul><li>3 governance channels created for you</li><li>Forms open as Slack pop-ups</li></ul><a class="btn install" data-platform="slack" href="#"><span v-html="slackIcon"></span>Add to Slack</a></div>
          <div class="pcard"><div class="lg"><span v-html="teamsIcon"></span><b>Microsoft Teams</b></div><h3>Microsoft Teams</h3><p>Add the app to a team. Setup continues in a Teams chat.</p><ul><li>3 governance channels in your team</li><li>Forms fill in right inside the card</li></ul><a class="btn install" data-platform="teams" href="#"><span v-html="teamsIcon"></span>Add to Microsoft Teams</a></div>
          <div class="pcard"><div class="lg" v-html="workspaceWordmark"></div><h3>Google Chat</h3><p>Install from the Google Workspace Marketplace. Setup continues in a Google Chat message.</p><ul><li>3 governance spaces created for you</li><li>Forms fill in right inside the card</li></ul><a class="btn install" data-platform="gchat" href="#"><span v-html="gchatIcon"></span>Add to Google Chat</a></div>
        </div>
        <p class="pnote">Slack, Microsoft Teams, Google Workspace and Google Chat are trademarks of their owners. gaic.now is an independent app that works with them.</p>
      </div>
    </section>

    <section class="band demo" id="how">
      <div class="wrap">
        <div class="sec-h">
          <h2>No new portal. gaic.now runs entirely in Slack, Microsoft Teams and Google Chat.</h2>
          <p>Watch one AI system go from install to compliance report without anyone leaving chat or typing a single command. These are the real cards gaic.now posts, generated by the product for the country you picked.</p>
          <p style="margin-top:12px"><router-link class="seeall" :to="{ path: '/cards', hash: `#${view.key}` }">See every card for admins and users in your region <span aria-hidden="true">→</span></router-link></p>
        </div>
        <div class="np">
          <span><Icon name="ban" />No extra portal or logins</span>
          <span><Icon name="users" />Works where your teams already talk</span>
          <span><Icon name="bolt" />Set up in about a minute</span>
          <span><Icon name="hand" />Buttons and forms, nothing to learn</span>
        </div>
        <ChatDemo :region="regionState.key" />
        <div class="vs">
          <div><h3>Without gaic.now</h3><ul><li><Icon name="x" />Another governance portal, more logins and licences</li><li><Icon name="x" />Spreadsheets of AI systems that go stale</li><li><Icon name="x" />Chasing evidence and sign-offs by email</li><li><Icon name="x" />Reports assembled by hand before every audit</li></ul></div>
          <div class="good"><h3>With gaic.now</h3><ul><li><Icon name="check" />One button to install in the workspace you already use</li><li><Icon name="check" />A short form per AI system, right in the channel</li><li><Icon name="check" />Evidence attached from a button and a link</li><li><Icon name="check" />A compliance report whenever anyone presses one button</li></ul></div>
        </div>
      </div>
    </section>

    <section class="band rules" id="rules">
      <div class="wrap">
        <div class="sec-h"><h2>{{ view.rulesH }}</h2><p>{{ view.rulesP }}</p></div>
        <div><LawCard v-for="law in view.list" :key="law.id" :law="law" :open="view.list.length === 1" /></div>
        <div class="ksa" :class="{ on: view.key === 'sa' }">
          <h3>AI Ethics Badges</h3>
          <p style="color:var(--mute);font-size:15px;margin-top:4px">High-risk systems need at least Assured; limited-risk at least Confirmative.</p>
          <div class="ladder">
            <div v-for="[name, height, color] in LADDER" :key="name" class="rung" :style="{ height: `${height}px`, background: color }"><Icon name="badge" />{{ name }}</div>
          </div>
          <h3 style="margin-top:22px">What organisations in the Kingdom will need to show</h3>
          <div class="duties">
            <div v-for="[icon, label, color] in DUTIES" :key="label" class="duty"><span class="ic" :style="{ background: `${color}1f`, color }"><Icon :name="icon" /></span><b>{{ label }}</b></div>
          </div>
        </div>
        <h3 style="margin-top:26px">Also relevant if you operate across borders</h3>
        <div class="also">
          <a v-for="key in view.also" :id="`also-${key}`" :key="key" href="#" @click.prevent="goRegion(key, true)"><Icon :name="key === 'global' ? 'globe' : 'map'" />{{ key === 'eu' && view.key !== 'global' ? 'EU AI Act if you serve EU users' : regions[key].name }}</a>
        </div>
      </div>
    </section>

    <section class="band" id="features" style="padding-top:0">
      <div class="wrap">
        <div class="sec-h"><h2>Test once, comply in every jurisdiction</h2><p>Each law's obligations map onto one catalogue of controls, so a single bias audit or impact assessment counts everywhere it applies.</p></div>
        <div class="feats">
          <div v-for="[icon, title, text, color] in FEATURES" :key="title" class="feat"><span class="ic" :style="{ background: `${color}1f`, color }"><Icon :name="icon" /></span><h3>{{ title }}</h3><p>{{ text }}</p></div>
        </div>
      </div>
    </section>

    <section class="band" id="report">
      <div class="wrap">
        <div class="sec-h"><h2>A compliance-level report, ready when anyone asks</h2><p>Press <b>Compliance report</b> on any gaic.now message and the answer appears in the channel as a summary card and a full report: score by regulation, by control domain, by AI system, and the next actions ranked by how many obligations they close.</p></div>
        <div class="report">
          <div class="panel">
            <div class="big"><div class="gauge" style="--p:72"><b>72%</b></div><div><h3>Northwind Retail Group</h3><p style="color:var(--mute);font-size:15px">Needs attention. Up 9 points since last month.</p></div></div>
            <div class="kpis">
              <div class="kpi"><Icon name="bot" style="color:var(--cob)" /><div><b>7</b><span>AI systems</span></div></div>
              <div class="kpi"><Icon name="alert" style="color:var(--cor)" /><div><b>3</b><span>high-risk</span></div></div>
              <div class="kpi"><Icon name="scale" style="color:var(--mint)" /><div><b>14</b><span>laws in scope</span></div></div>
              <div class="kpi"><Icon name="clip" style="color:#f59f00" /><div><b>23</b><span>open gaps</span></div></div>
            </div>
            <h3 style="margin-top:22px">By control domain</h3>
            <div class="rows">
              <div v-for="row in view.domains" :key="row.name" class="row"><span>{{ row.name }}</span><span class="bar"><i :style="{ width: row.score + '%', background: row.color }"></i></span><em>{{ row.score }}%</em></div>
            </div>
          </div>
          <div class="panel">
            <h3>By regulation</h3>
            <div class="rows">
              <div v-for="row in view.regRows" :key="row.name" class="row"><span>{{ row.name }}</span><span class="bar"><i :style="{ width: row.score + '%', background: row.color }"></i></span><em>{{ row.score }}%</em></div>
            </div>
            <h3 style="margin-top:22px">Top next actions</h3>
            <ul class="acts">
              <li v-for="[icon, title, detail, color] in view.acts" :key="title"><span class="ic" :style="{ background: `${color}1f`, color }"><Icon :name="icon" /></span><div><b>{{ title }}</b><small>{{ detail }}</small></div></li>
            </ul>
            <p class="sample">Sample organisation and figures, for illustration.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="band iso" id="iso">
      <div class="wrap">
        <div class="sec-h"><h2>Comply with the law and get ISO/IEC 42001 certified with the same work</h2><p>Every obligation in every AI law gaic.now tracks is mapped to the ISO/IEC 42001 management-system clauses (4 to 10) and Annex A controls. The evidence you record for the law counts towards certification, and your Statement of Applicability is one button away.</p></div>
        <div class="isogrid">
          <div class="isoc"><b>Clauses 4 to 10</b><span>Context, leadership, planning, support, operation, performance evaluation and improvement, each with its own checklist.</span></div>
          <div class="isoc"><b>Annex A, A.2 to A.10</b><span>Policies, internal organisation, resources, impact assessment, life cycle, data, information for interested parties, use and third parties.</span></div>
          <div class="isoc"><b>Statement of Applicability</b><span>Generated from your evidence, with a readiness score by clause, ready for your certification body.</span></div>
        </div>
        <p class="isonote">Certification itself is granted by an accredited certification body. gaic.now gets you ready for the audit.</p>
      </div>
    </section>

    <section class="band pricing" id="pricing">
      <div class="wrap">
        <div class="sec-h"><h2>Start free with your AI policy</h2><p>The free plan writes a complete AI governance policy for your sector and the regions you operate in, aligned to ISO/IEC 42001. Upgrade from any card in chat when you are ready to track compliance.</p></div>
        <div class="plans">
          <div class="plan">
            <div class="pt"><b>Free</b><span class="pp">No card needed</span></div>
            <p>A complete AI governance policy: roles, risk tiers, acceptable use, data protection, vendors and incidents, written for your regions and sector.</p>
            <ul><li>Two short, prefilled forms in your chat app</li><li>Policy covering every region you pick</li><li>Each section mapped to ISO/IEC 42001</li><li>Regenerate it whenever the law changes</li></ul>
            <button type="button" class="btn b-ghost" @click="signup?.open(null, 'free')">Get my free AI policy</button>
          </div>
          <div class="plan pro">
            <div class="pt"><b>Pro</b><span class="pp">14-day free trial</span></div>
            <p>Everything your compliance team needs, across every region.</p>
            <ul><li>AI system register mapped to every applicable law</li><li>Evidence, reviews, reminders and the weekly digest</li><li>Compliance report by law, by region and by system</li><li>ISO/IEC 42001 readiness and Statement of Applicability</li><li>Multi-region: a lead, an alerts channel and a report per region</li><li>Roles for admins, compliance, AI owners and viewers</li></ul>
            <button type="button" class="btn b-pro" @click="signup?.open(null, 'pro')">Start the Pro trial</button>
          </div>
        </div>
      </div>
    </section>

    <section class="band trust">
      <div class="wrap">
        <div class="sec-h"><h2>Built for the people who sign off</h2><p>Compliance, risk, legal and audit get the controls they expect from a governance tool.</p></div>
        <div class="tgrid">
          <div v-for="[icon, title, text, color] in TRUST" :key="title" class="feat"><span class="ic" :style="{ background: `${color}1f`, color }"><Icon :name="icon" /></span><h3>{{ title }}</h3><p>{{ text }}</p></div>
        </div>
      </div>
    </section>

    <section class="band" id="faq">
      <div class="wrap">
        <div class="sec-h"><h2>Questions</h2><p>Short answers to what compliance leads ask first.</p></div>
        <div class="faq">
          <details v-for="(item, index) in FAQS" :id="`faq-${index}`" :key="item[0]"><summary><Icon name="plus" />{{ item[0] }}</summary><p>{{ item[1] }}</p></details>
        </div>
      </div>
    </section>

    <section class="band final">
      <div class="wrap">
        <div><h2>{{ view.finalH }}</h2><p>Install takes about a minute. Your three governance channels are ready as soon as you approve.</p></div>
        <div class="cta">
          <a class="btn b-slack install" data-platform="slack" href="#"><span v-html="slackIcon"></span>Add to Slack</a>
          <a class="btn b-teams install" data-platform="teams" href="#"><span v-html="teamsIcon"></span>Add to Microsoft Teams</a>
          <a class="btn b-gchat install" data-platform="gchat" href="#"><span v-html="gchatIcon"></span>Add to Google Chat</a>
        </div>
      </div>
    </section>

    <footer>
      <div class="wrap">
        <a class="logo" href="#top" style="color:#fff"><Wordmark /></a>
        <span>gaic.now maps public regulatory texts to controls to support your compliance work. It is not legal advice.</span>
        <span>Library reviewed {{ siteData.reviewed }}</span>
      </div>
    </footer>

    <LibraryDialog v-model="libraryOpen" />
    <SignupSheet ref="signup" />
    <p v-if="teamsNotice" class="toast on" role="alert">{{ teamsNotice }}</p>
  </div>
</template>
