<script setup>
import { computed, ref, watch } from 'vue'
import Icon from '../Icon.vue'
import { FILTERS, RCOL, ST, fmt, regionOfReg, regions, regs } from '../../landing/model'
import { goRegion } from '../../landing/region'

const open = defineModel({ type: Boolean, default: false })
const filter = ref('all')

const items = computed(() => Object.values(regs).filter((item) => filter.value === 'all' || item.status === filter.value))

watch(open, (value) => {
  document.body.style.overflow = value ? 'hidden' : ''
})

function close() {
  open.value = false
}

function pick(id) {
  close()
  goRegion(regionOfReg(id), true)
}

function onKey(event) {
  if (event.key === 'Escape' && open.value) close()
}
</script>

<template>
  <div v-if="open" class="libpanel" role="dialog" aria-modal="true" aria-labelledby="libH" @keydown="onKey">
    <div class="band">
      <div class="wrap">
        <div class="libtop">
          <h2 id="libH">Regulation library</h2>
          <button type="button" aria-label="Close the regulation library" @click="close"><Icon name="x" />Close</button>
        </div>
        <p class="libp">Binding laws, drafts, proposals and voluntary frameworks across every region iso42001ready.com covers. Select a card to open that country's page.</p>
        <div class="filters" role="group" aria-label="Filter by status">
          <button v-for="item in FILTERS" :key="item[0]" type="button" :aria-pressed="filter === item[0]" @click="filter = item[0]">
            <Icon :name="item[2]" />{{ item[1] }}
          </button>
        </div>
        <div class="regs">
          <a v-for="law in items" :key="law.id" class="reg" href="#" @click.prevent="pick(law.id)">
            <div class="reg-top">
              <span class="code" :style="{ background: RCOL[regionOfReg(law.id)] }">{{ regions[regionOfReg(law.id)].code }}</span>
              <div>
                <div class="meta">{{ regionOfReg(law.id) === 'global' ? 'Global framework' : regions[regionOfReg(law.id)].name }}</div>
                <span class="st" :style="{ background: ST[law.status][2], color: ST[law.status][3] }">
                  <Icon :name="ST[law.status][1]" />{{ ST[law.status][0] }}
                </span>
              </div>
            </div>
            <h3>{{ law.short }}</h3>
            <div class="dt"><Icon name="cal" />{{ law.dates.filter((date) => date[0]).slice(-1)[0] ? `${fmt(law.dates.filter((date) => date[0]).slice(-1)[0][0])}: ${law.dates.filter((date) => date[0]).slice(-1)[0][1]}` : 'Dates to be confirmed' }}</div>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>
