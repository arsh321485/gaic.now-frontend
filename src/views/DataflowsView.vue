<script setup>
import '../styles/dataflows.css'
import flows from '../data/flows.html?raw'
import Wordmark from '../components/Wordmark.vue'

const links = [
  ['#signup', 'Sign-up and install'],
  ['#setup', 'Admin setup wizard'],
  ['#register', 'Register an AI system'],
  ['#evidence', 'Record evidence'],
  ['#review', 'Review a high-risk system'],
  ['#report', 'Compliance report'],
  ['#alerts', 'Alerts and weekly digest'],
  ['#policy', 'Free AI policy'],
  ['#iso', 'ISO/IEC 42001 readiness'],
  ['#people', 'People, roles and access'],
]

document.title = 'iso42001ready.com · Data flows'
</script>

<template>
  <div class="page-flows">
    <header>
      <div class="top">
        <router-link class="logo" to="/"><Wordmark /></router-link>
        <div class="links">
          <router-link to="/cards">Every card</router-link>
          <router-link class="sun" to="/prototype">▶ Prototype</router-link>
          <router-link to="/">Website</router-link>
        </div>
      </div>
      <h1>Where your data goes, flow by flow</h1>
      <p>Each diagram shows the people, systems and stores involved, and what data moves at each numbered step. iso42001ready.com keeps ids, settings and the answers you give it. It never reads your channels or messages.</p>
      <nav aria-label="Flows">
        <a v-for="[href, label] in links" :key="href" :href="href">{{ label }}</a>
      </nav>
    </header>
    <main v-html="flows"></main>
    <footer>iso42001ready.com is not legal advice. Hosting region and sub-processors are confirmed in the data processing agreement.</footer>
  </div>
</template>
