<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Wordmark from '../components/Wordmark.vue'
import MicrosoftLoginButton from '../components/auth/MicrosoftLoginButton.vue'
import { login } from '../auth'
import '../styles/login.css'

const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const pending = ref(false)

async function submit() {
  error.value = ''
  pending.value = true
  try {
    const result = await login(email.value, password.value)
    if (!result.ok) {
      error.value = result.error || 'Email or password is incorrect.'
      return
    }
    const next = typeof route.query.next === 'string' ? route.query.next : '/'
    const target = next.startsWith('/') && !next.startsWith('//') ? next : '/'
    await router.replace(target)
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <main class="page-login">
    <form class="card" @submit.prevent="submit">
      <Wordmark />
      <h1>Sign in to continue</h1>
      <p>This site stays locked until you sign in.</p>
      <label>
        Email
        <input v-model="email" type="email" name="email" autocomplete="username" required />
      </label>
      <label>
        Password
        <input v-model="password" type="password" name="password" autocomplete="current-password" required />
      </label>
      <p class="err" role="alert">{{ error }}</p>
      <button type="submit" :disabled="pending">{{ pending ? 'Checking…' : 'Sign in' }}</button>
      <div class="or" role="separator"><span>or</span></div>
      <MicrosoftLoginButton block intent="login" />
      <p class="hint">Work or school Microsoft account. Personal Outlook and Hotmail accounts are turned away by Microsoft.</p>
    </form>
  </main>
</template>
