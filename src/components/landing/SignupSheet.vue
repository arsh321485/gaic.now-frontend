<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Icon from '../Icon.vue'
import MicrosoftLoginButton from '../auth/MicrosoftLoginButton.vue'
import { slackIcon, teamsIcon, gchatIcon } from '../../brand/logos'
import { regions } from '../../landing/model'
import { regionState } from '../../landing/region'

const router = useRouter()
const open = ref(false)
const step = ref(1)
const platform = ref(null)
const plan = ref('free')
const picked = ref([])
const email = ref('')
const agreed = ref(false)
const error = ref('')

const names = { slack: 'Slack', teams: 'Microsoft Teams', gchat: 'Google Chat' }
const logos = { slack: slackIcon, teams: teamsIcon, gchat: gchatIcon }
const regionList = computed(() => Object.entries(regions))
const platformName = computed(() => names[platform.value] || 'Slack')
const unit = computed(() => (platform.value === 'gchat' ? 'spaces' : 'channels'))
const channelNames = computed(() => {
  if (platform.value === 'gchat') return 'gaic governance, gaic alerts and gaic reports'
  if (platform.value === 'teams') return 'GAIC Governance, GAIC Alerts and GAIC Reports'
  return 'gaic-governance, gaic-alerts and gaic-reports'
})

watch(open, (value) => {
  document.body.style.overflow = value ? 'hidden' : ''
})

function show(nextPlatform, nextPlan) {
  platform.value = nextPlatform || null
  step.value = nextPlatform ? 2 : 1
  if (nextPlan) plan.value = nextPlan
  const current = regionState.key
  picked.value = current === 'global' ? [] : [current, ...(regions[current].related || [])]
  email.value = ''
  agreed.value = false
  error.value = ''
  open.value = true
}

function close() {
  open.value = false
}

function toggleRegion(key) {
  picked.value = picked.value.includes(key) ? picked.value.filter((item) => item !== key) : [...picked.value, key]
}

function choosePlatform(key) {
  platform.value = key
  setTimeout(() => { step.value = 2 }, 180)
}

function chosenRegions() {
  return [...picked.value]
}

function saveChoices() {
  const chosen = chosenRegions()
  const region = chosen.includes(regionState.key) ? regionState.key : chosen[0]
  try {
    localStorage.setItem('gaic-signup', JSON.stringify({
      platform: platform.value,
      plan: plan.value,
      region,
      regionNames: chosen.map((key) => regions[key].name),
    }))
  } catch { /* private mode */ }
  return { chosen, region }
}

function readyToFinish() {
  error.value = ''
  if (!picked.value.length) {
    error.value = 'Pick at least one region (or Global).'
    return false
  }
  if (!agreed.value) {
    error.value = 'Please accept the terms to continue.'
    return false
  }
  return true
}

function prepareTeams() {
  if (!readyToFinish()) return false
  saveChoices()
  return true
}

function next() {
  error.value = ''
  if (step.value < 3) {
    step.value += 1
    return
  }
  if (!readyToFinish()) return
  if (platform.value === 'teams') return
  const { chosen, region } = saveChoices()
  const regionsQuery = chosen.filter((key) => key !== 'global').join(',') || 'eu'
  close()
  router.push({ path: '/prototype', query: { platform: platform.value, plan: plan.value, regions: regionsQuery, region } })
}

function back() {
  if (step.value === 1) close()
  else step.value = step.value === 2 && platform.value ? 1 : step.value - 1
}

function onKey(event) {
  if (event.key === 'Escape' && open.value) close()
}

defineExpose({ open: show })
</script>

<template>
  <div v-if="open" class="sheet" role="dialog" aria-modal="true" aria-labelledby="suH" @click.self="close" @keydown="onKey">
    <div class="sbox">
      <button class="sclose" type="button" aria-label="Close" @click="close"><Icon name="x" /></button>
      <div class="sdots" aria-hidden="true"><i :class="{ on: step >= 1 }"></i><i :class="{ on: step >= 2 }"></i><i :class="{ on: step >= 3 }"></i></div>

      <section v-show="step === 1">
        <h2 id="suH">Where does your team work?</h2>
        <p class="sp">iso42001ready.com lives inside the chat app you already use. Nobody needs a new login.</p>
        <div class="plats">
          <button v-for="(label, key) in names" :key="key" type="button" class="plat" :aria-pressed="platform === key" @click="choosePlatform(key)">
            <b><span class="pi" style="background:#fff;border:1px solid #dadce0" v-html="logos[key]"></span>{{ label }}</b>
            <small v-if="key === 'slack'">You approve iso42001ready.com on Slack's own screen. Setup continues in a Slack message.</small>
            <small v-else-if="key === 'teams'">Sign in with your work or school Microsoft account. Teams opens next, and setup continues in a Teams chat.</small>
            <small v-else>Your Google Workspace admin approves iso42001ready.com once. Setup continues in a Google Chat message.</small>
          </button>
        </div>
      </section>

      <section v-show="step === 2">
        <h2>What iso42001ready.com will be able to do</h2>
        <p class="sp">In plain words, before {{ platformName }} asks you to approve.</p>
        <ul class="perm">
          <li><span class="ic"><Icon name="layers" /></span><span><b>Create 3 {{ unit }}</b><small>{{ channelNames }}</small></span></li>
          <li><span class="ic"><Icon name="send" /></span><span><b>Post cards and reminders</b><small>In those {{ unit }} and in direct messages to people you invite</small></span></li>
          <li><span class="ic"><Icon name="users" /></span><span><b>See who is in your workspace</b><small>So you can pick your compliance team and AI system owners</small></span></li>
          <li class="no"><span class="ic"><Icon name="ban" /></span><span><b>Never reads your other messages</b><small>Only what is sent to iso42001ready.com or pressed on its cards</small></span></li>
        </ul>
      </section>

      <section v-show="step === 3">
        <h2>Where do you build, sell or use AI?</h2>
        <p class="sp">iso42001ready.com tracks the laws for every region you pick. You can change this later.</p>
        <div class="chips">
          <button v-for="[key, region] in regionList" :key="key" type="button" :aria-pressed="picked.includes(key)" @click="toggleRegion(key)">
            <b>{{ region.code }}</b>{{ region.name }}
          </button>
        </div>
        <div class="f" id="suPlanL">Plan</div>
        <div class="suplans" role="group" aria-labelledby="suPlanL">
          <button type="button" :aria-pressed="plan === 'free'" @click="plan = 'free'"><b>Free</b><small>Your AI policy</small></button>
          <button type="button" :aria-pressed="plan === 'pro'" @click="plan = 'pro'"><b>Pro trial</b><small>Everything, free for 14 days</small></button>
        </div>
        <label class="f" for="suEmail">Work email <span style="font-weight:400;color:var(--mute)">(optional, for your setup receipt)</span></label>
        <input id="suEmail" v-model="email" type="email" autocomplete="email" placeholder="you@company.com">
        <label class="agree"><input v-model="agreed" type="checkbox"><span>I agree to the terms and privacy notice, and I understand iso42001ready.com is not legal advice.</span></label>
        <div class="serr" role="alert">{{ error }}</div>
      </section>

      <div class="snav">
        <button type="button" class="ghost" @click="back"><Icon v-if="step === 1" name="x" />{{ step === 1 ? 'Cancel' : '← Back' }}</button>
        <MicrosoftLoginButton
          v-show="step === 3 && platform === 'teams'"
          intent="signup"
          :prepare="prepareTeams"
        />
        <button v-show="!(step === 3 && platform === 'teams')" type="button" class="btn" :disabled="step === 1 && !platform" @click="next">{{ step === 3 ? `Continue to ${platformName}` : step === 2 ? 'Looks good' : 'Continue' }}</button>
      </div>
      <p class="snote">Your organisation only lets admins add apps? <router-link :to="{ path: '/welcome', query: { state: 'pending', platform: platform || 'slack' } }">Get a ready-made request for them</router-link>.</p>
    </div>
  </div>
</template>
