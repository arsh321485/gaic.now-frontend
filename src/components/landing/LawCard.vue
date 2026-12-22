<script setup>
import Icon from '../Icon.vue'
import { DOMICO, RCOL, ST, TCOL, fmt, regionOfReg, regions, today } from '../../landing/model'

defineProps({
  law: { type: Object, required: true },
  open: { type: Boolean, default: false },
})
</script>

<template>
  <article class="law" :id="`law-${law.id}`">
    <div class="law-top">
      <span class="code" :style="{ background: RCOL[regionOfReg(law.id)] }">{{ regions[regionOfReg(law.id)].code }}</span>
      <div style="flex:1">
        <h3>{{ law.short }}</h3>
        <p class="sub">{{ law.name }}</p>
      </div>
      <span class="st" :style="{ background: ST[law.status][2], color: ST[law.status][3] }">
        <Icon :name="ST[law.status][1]" />{{ ST[law.status][0] }}
      </span>
    </div>
    <div class="law-grid">
      <div>
        <p>{{ law.summary }}</p>
        <div v-if="law.tiers.length" class="tiers">
          <span v-for="(tier, index) in law.tiers" :key="tier" class="tchip" :style="{ background: TCOL[index % TCOL.length] }">{{ tier }}</span>
        </div>
        <div class="facts">
          <div class="fact"><Icon name="bank" /><div><b>Regulator</b>{{ law.regulator }}</div></div>
          <div class="fact"><Icon name="money" /><div><b>Penalties</b>{{ law.penalties }}</div></div>
        </div>
      </div>
      <div>
        <h3 style="font-size:16px;margin-bottom:6px">Key dates</h3>
        <ul class="tl">
          <li v-for="(date, index) in law.dates" :key="index" :class="{ future: !date[0] || date[0] >= today }">
            <time>{{ fmt(date[0]) }}</time><span>{{ date[1] }}</span>
          </li>
        </ul>
        <small v-if="law.datesNote" style="color:var(--mute);display:block;margin-top:8px;font-size:13px">{{ law.datesNote }}</small>
      </div>
    </div>
    <details class="obs" :open="open">
      <summary><Icon name="clip" />{{ law.obligations.length }} obligations iso42001ready.com tracks</summary>
      <div class="oblist">
        <div v-for="item in law.obligations" :key="item[0]" class="ob" style="color:var(--ink)">
          <span style="color:var(--cobd)"><Icon :name="DOMICO[item[2]] || 'check'" /></span>
          <div><code>{{ item[0] }}</code>{{ item[1] }}</div>
        </div>
      </div>
    </details>
    <p v-if="law.open.length" class="open"><Icon name="alert" /><span>Open items: {{ law.open.join(' · ') }}</span></p>
  </article>
</template>
