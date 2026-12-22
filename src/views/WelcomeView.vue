<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import '../styles/welcome.css'
import Wordmark from '../components/Wordmark.vue'
import Icon from '../components/Icon.vue'
import { authState, logout } from '../auth'

const route = useRoute()
const router = useRouter()
const platform = computed(() => (['teams', 'gchat'].includes(route.query.platform) ? route.query.platform : 'slack'))
const names = { teams: 'Microsoft Teams', gchat: 'Google Chat', slack: 'Slack' }
const platformName = computed(() => names[platform.value])
const titles = {
  installed: 'Almost there',
  teams: 'Add in Teams',
  gchat: 'Add in Google Chat',
  back: 'Welcome back',
  pending: 'Waiting for approval',
  cancelled: 'Nothing installed',
  error: 'Try again',
}
const state = computed(() => {
  const value = route.query.state
  const known = ['installed', 'teams', 'gchat', 'back', 'pending', 'cancelled', 'error']
  if (known.includes(value)) return value
  return platform.value === 'slack' ? 'installed' : platform.value
})
const home = { teams: 'https://teams.microsoft.com/', gchat: 'https://chat.google.com/', slack: 'https://slack.com/' }
const openUrl = computed(() => {
  const open = route.query.open
  const stored = platform.value === 'teams' ? authState.value?.teamsUrl : ''
  const candidate = typeof open === 'string' && open ? open : stored
  return typeof candidate === 'string' && /^https:\/\/(slack\.com|app\.slack\.com|teams\.microsoft\.com|workspace\.google\.com|chat\.google\.com)\//.test(candidate)
    ? candidate
    : home[platform.value]
})
const accountLabel = computed(() => {
  const user = authState.value?.user
  if (!user) return ''
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ').trim()
  return name || user.email || user.username || ''
})
const hasApiSession = computed(() => Boolean(authState.value?.refresh))
const saved = computed(() => {
  try { return JSON.parse(localStorage.getItem('gaic-signup') || '{}') } catch { return {} }
})
const regionText = computed(() => {
  if (saved.value.regionNames?.length) return saved.value.regionNames.join(', ')
  return platform.value === 'teams' ? 'set during Teams setup' : 'picked on the website'
})
const retry = computed(() => ({ path: '/', query: { signup: platform.value }, hash: saved.value.region ? `#${saved.value.region}` : '' }))
const steps = computed(() => ({
  teams: ['Open the Teams admin center, then Teams apps, then Manage apps', 'Find iso42001ready.com and set it to Allowed', 'Optional: grant permissions so iso42001ready.com can create its three channels'],
  gchat: ['Open the Google Admin console, then Apps, then Google Workspace Marketplace apps', 'Find iso42001ready.com and install it for the organisation (or allow users to install it)', 'Approve iso42001ready.com creating spaces, so it can make its three spaces'],
  slack: ['Open Slack, then Tools and settings, then Manage apps', 'Find the request for iso42001ready.com and press Approve', 'Slack lets the requester finish the install'],
}[platform.value]))
const message = computed(() => {
  const where = saved.value.regionNames?.length ? ` for ${saved.value.regionNames.join(', ')}` : ''
  const unit = platform.value === 'gchat' ? 'spaces' : 'channels'
  return `Hi,\n\nCould you approve iso42001ready.com (AI compliance, certification-ready) in ${platformName.value}? We want to use it to track our AI systems against AI laws${where} and produce compliance reports, all inside ${platformName.value}.\n\nWhat it needs:\n- Create 3 ${unit}: gaic-governance, gaic-alerts, gaic-reports\n- Post messages and cards in those channels and in direct messages\n- See who is in those ${unit} so we can assign roles\n\nIt does not read our other messages. Steps:\n${steps.value.map((item, index) => `${index + 1}. ${item}`).join('\n')}\n\nThanks!`
})
const mail = computed(() => `mailto:?subject=${encodeURIComponent(`Please approve iso42001ready.com in ${platformName.value}`)}&body=${encodeURIComponent(message.value)}`)
const copied = ref(false)

document.title = `iso42001ready.com · ${titles[state.value]}`

async function copy() {
  try { await navigator.clipboard.writeText(message.value) } catch { /* clipboard blocked */ }
  copied.value = true
}

function signOut() {
  logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="page-welcome">
    <router-link class="top" to="/"><Wordmark /></router-link>
    <main>
      <div class="card">
        <section v-if="state === 'installed'">
          <span class="badge ok">✓ {{ platformName }} connected</span>
          <h1>Your AI compliance hub is almost open</h1>
          <p>iso42001ready.com has sent you a message in {{ platformName }}. Press <b>Start setup</b> there: four short forms, every answer pre-filled, about two minutes.</p>
          <ol class="steps">
            <li class="done"><span class="dot">✓</span><span><b>Signed up</b><small>Regions: {{ regionText }}</small></span></li>
            <li class="done"><span class="dot">✓</span><span><b>iso42001ready.com installed</b><small>Approved in {{ platformName }}</small></span></li>
            <li class="now"><span class="dot">3</span><span><b>Finish setup in chat</b><small>Organisation, people and roles, alerts</small></span></li>
            <li><span class="dot">4</span><span><b>Channels created and team invited</b><small>iso42001ready.com does this when you press Finish setup</small></span></li>
          </ol>
          <div class="btns"><a class="btn" :href="openUrl"><Icon name="chat" />Open {{ platformName }}</a></div>
          <p class="note"><Icon name="info" /><span>Nothing else to install and no new login. Everything from here happens in {{ platformName }}.</span></p>
        </section>

        <section v-else-if="state === 'teams'">
          <span class="badge">Microsoft Teams</span>
          <h1>Finish adding iso42001ready.com in Teams</h1>
          <p>Teams should have opened with iso42001ready.com's install screen. If it didn't, use the button below.</p>
          <ol class="steps">
            <li class="done"><span class="dot">✓</span><span><b>Signed up</b><small>Regions: {{ regionText }}</small></span></li>
            <li class="now"><span class="dot">2</span><span><b>Press Add in Teams</b><small>Choose <b>Add to a team</b> so iso42001ready.com can create its channels there</small></span></li>
            <li><span class="dot">3</span><span><b>Finish setup in chat</b><small>iso42001ready.com sends you a setup card in a personal chat</small></span></li>
            <li><span class="dot">4</span><span><b>Channels created and team invited</b></span></li>
          </ol>
          <div class="btns"><a class="btn" :href="openUrl"><Icon name="chat" />Open Teams</a><router-link class="btn alt" :to="{ path: '/welcome', query: { state: 'pending', platform: 'teams' } }">Teams says I can't add apps</router-link></div>
        </section>

        <section v-else-if="state === 'gchat'">
          <span class="badge">Google Workspace</span>
          <h1>Finish adding iso42001ready.com to Google Chat</h1>
          <p>The Google Workspace Marketplace should have opened on iso42001ready.com. If it didn't, use the button below.</p>
          <ol class="steps">
            <li class="done"><span class="dot">✓</span><span><b>Signed up</b><small>Regions: {{ regionText }}</small></span></li>
            <li class="now"><span class="dot">2</span><span><b>Press Install</b><small>Install for yourself, or your Workspace admin installs it for everyone</small></span></li>
            <li><span class="dot">3</span><span><b>Finish setup in chat</b><small>iso42001ready.com sends you a setup card in a Google Chat message</small></span></li>
            <li><span class="dot">4</span><span><b>Spaces created and team added</b><small>Your admin approves iso42001ready.com creating spaces once</small></span></li>
          </ol>
          <div class="btns"><a class="btn" :href="openUrl"><Icon name="chat" />Open the Marketplace</a><router-link class="btn alt" :to="{ path: '/welcome', query: { state: 'pending', platform: 'gchat' } }">Google says I can't install apps</router-link></div>
        </section>

        <section v-else-if="state === 'back'">
          <span class="badge ok">✓ Welcome back</span>
          <h1>iso42001ready.com is reconnected</h1>
          <p>Your AI systems, evidence, people and settings are exactly as you left them. Your home card is waiting in {{ platformName }}.</p>
          <div class="btns"><a class="btn" :href="openUrl"><Icon name="chat" />Open {{ platformName }}</a></div>
        </section>

        <section v-else-if="state === 'pending'">
          <span class="badge warn">Waiting for approval</span>
          <h1>{{ platform === 'slack' ? 'Your Slack admin needs to approve iso42001ready.com' : 'Your IT team needs to allow iso42001ready.com' }}</h1>
          <p>{{ platform === 'slack' ? 'Slack has sent them your request. Send this message too, so they know what iso42001ready.com is and why you need it.' : 'Your organisation only lets admins add apps. Send them this message. When they approve, you will get iso42001ready.com\'s setup card in chat and nothing is lost.' }}</p>
          <ol class="how"><li v-for="item in steps" :key="item">{{ item }}</li></ol>
          <textarea :value="message" aria-label="Message to send to your admin" readonly></textarea>
          <div class="btns">
            <button class="btn" type="button" @click="copy"><Icon name="copy" /><span>{{ copied ? 'Copied ✓' : 'Copy message' }}</span></button>
            <a class="btn alt" :href="mail">Email it</a>
          </div>
          <p class="note"><Icon name="info" /><span>iso42001ready.com asks only for what it uses: create 3 channels, post cards, and see who is in them so you can assign roles. It never reads your other messages.</span></p>
        </section>

        <section v-else-if="state === 'cancelled'">
          <span class="badge">No problem</span>
          <h1>Nothing was installed</h1>
          <p>You left the {{ platformName }} approval screen, so iso42001ready.com has no access to anything. If something there worried you, here is what each permission is for:</p>
          <ol class="how">
            <li><b>Create channels</b>: the three iso42001ready.com channels for governance, alerts and reports</li>
            <li><b>Post messages</b>: cards, reminders and the compliance report</li>
            <li><b>See people</b>: so you can pick your compliance team and AI system owners</li>
          </ol>
          <div class="btns">
            <router-link class="btn" :to="retry">Try again</router-link>
            <router-link class="btn alt" :to="{ path: '/welcome', query: { state: 'pending', platform } }">I need my admin's approval</router-link>
          </div>
        </section>

        <section v-else>
          <span class="badge bad">Something went wrong</span>
          <h1>We couldn't finish connecting iso42001ready.com</h1>
          <p>This is usually a short-lived problem with the approval screen. Try once more. If it happens again, your workspace may need an admin to approve iso42001ready.com.</p>
          <div class="btns">
            <router-link class="btn" :to="retry">Try again</router-link>
            <router-link class="btn alt" :to="{ path: '/welcome', query: { state: 'pending', platform } }">Ask my admin</router-link>
          </div>
        </section>
        <p v-if="accountLabel" class="note"><Icon name="info" /><span>Signed in as {{ accountLabel }}{{ authState.user?.login_provider === 'microsoft' ? ' · Microsoft' : '' }}</span></p>
        <div v-if="hasApiSession" class="btns"><button class="btn alt" type="button" @click="signOut">Sign out</button></div>
      </div>
    </main>
  </div>
</template>
