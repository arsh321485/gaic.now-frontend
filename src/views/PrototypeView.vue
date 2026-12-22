<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import '../styles/prototype.css'
import Wordmark from '../components/Wordmark.vue'
import Icon from '../components/Icon.vue'
import { mountPrototype } from '../prototype/mount.js'

const route = useRoute()
const root = ref(null)
let stop

onMounted(() => {
  document.title = 'iso42001ready.com · Clickable prototype'
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') params.set(key, value)
  }
  stop = mountPrototype(root.value, params.toString() ? `?${params}` : '')
})

onBeforeUnmount(() => stop?.())
</script>

<template>
  <div ref="root" class="page-prototype">
    <div class="bar">
      <router-link class="logo" to="/"><Wordmark /></router-link>
      <span class="tag">Prototype</span>
      <div id="ctl" class="ctl" hidden>
        <div class="seg" role="group" aria-label="Platform">
          <button type="button" data-p="slack"><Icon name="hash" />Slack</button>
          <button type="button" data-p="teams"><Icon name="users" />Teams</button>
          <button type="button" data-p="gchat"><Icon name="chat" />Google Chat</button>
        </div>
        <div class="who"><label for="persona">Viewing as</label><select id="persona"></select></div>
        <span class="plan" id="plan"></span>
        <button type="button" class="tb sun" id="seed" title="Upgrade to the Pro trial, finish setup with a team, register two systems and record evidence"><Icon name="play" /><span>Load a sample team</span></button>
        <button type="button" class="tb" id="alertBtn" title="What the scheduler posts before a legal deadline"><Icon name="bell" /><span>Deadline alert</span></button>
        <button type="button" class="tb" id="digestBtn" title="The weekly digest in the governance channel"><Icon name="news" /><span>Weekly digest</span></button>
        <button type="button" class="tb" id="reset" title="Start again from sign-up"><Icon name="reset" /><span>Restart</span></button>
      </div>
      <router-link id="back" class="tb" to="/" style="margin-left:auto"><Icon name="back" /><span>Website</span></router-link>
    </div>
    <div id="stage"></div>
    <div class="modal" id="modal" hidden></div>
    <div class="doc" id="doc" hidden>
      <div class="dh"><b id="docTitle"></b><button type="button" class="tb" id="docClose">Close</button></div>
      <div id="docBody" style="flex:1;display:flex;min-height:0"></div>
    </div>
    <div class="toast" id="toast" role="status" hidden></div>
  </div>
</template>

<style>
.page-prototype { height: 100vh; min-height: 100vh; overflow: hidden; }
</style>
