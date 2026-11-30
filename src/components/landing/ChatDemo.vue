<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import site from '../../data/site.json'
import { gchatIcon } from '../../brand/logos'
import { startChatDemo } from '../../landing/chatDemo'
import Icon from '../Icon.vue'

const props = defineProps({ region: { type: String, required: true } })
const root = ref(null)
let demo

onMounted(() => {
  demo = startChatDemo(root.value, { region: props.region, demos: site.demos, gchatIcon })
})

watch(() => props.region, (key) => demo?.setRegion(key), { flush: 'post' })
onBeforeUnmount(() => demo?.stop())
</script>

<template>
  <div ref="root" v-once class="dgrid">
    <div class="dside">
      <div class="ptog" role="group" aria-label="Choose the chat app">
        <button type="button" id="pt-slack" data-p="slack" aria-pressed="true"><Icon name="hash" />Slack</button>
        <button type="button" id="pt-teams" data-p="teams" aria-pressed="false"><Icon name="users" />Microsoft Teams</button>
        <button type="button" id="pt-gchat" data-p="gchat" aria-pressed="false"><Icon name="send" />Google Chat</button>
      </div>
      <ol class="dsteps" id="dsteps"></ol>
      <button type="button" class="dplay" id="dplay"><Icon name="pause" /><span>Pause</span></button>
    </div>
    <div class="win" id="win" data-p="slack">
      <div class="wtop">
        <span class="dot" style="background:#ff5f57"></span>
        <span class="dot" style="background:#febc2e"></span>
        <span class="dot" style="background:#28c840"></span>
        <span class="wname" id="wname">Northwind workspace</span>
      </div>
      <div class="wbody">
        <div class="rail" aria-hidden="true">
          <span class="ri on"><Icon name="users" /></span>
          <span class="ri"><Icon name="bell" /></span>
          <span class="ri"><Icon name="cal" /></span>
          <span class="ri"><Icon name="doc" /></span>
        </div>
        <aside class="side" id="side" aria-hidden="true"></aside>
        <div class="pane">
          <div class="phead"><b id="phead"># general</b><span class="tabs"><span class="on">Posts</span><span>Files</span></span></div>
          <div class="feed" id="feed" aria-live="polite"></div>
          <div class="composer">
            <span id="typing" class="ph">Message #general</span>
            <span class="caret" id="caret"></span>
            <span class="send"><Icon name="send" /></span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
