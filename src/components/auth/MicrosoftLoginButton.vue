<script setup>
import { useRoute, useRouter } from 'vue-router'
import { applyMicrosoftLogin, microsoftDestination } from '../../auth'
import { useMicrosoftLogin } from '../../composables/useMicrosoftLogin'

const props = defineProps({
  intent: { type: String, default: 'login' },
  prepare: { type: Function, default: null },
  block: { type: Boolean, default: false },
})

const route = useRoute()
const router = useRouter()
const { signIn, loading, error } = useMicrosoftLogin()

async function onClick() {
  if (props.prepare && props.prepare() === false) return
  const data = await signIn()
  if (!data || !applyMicrosoftLogin(data)) return
  const next = typeof route.query.next === 'string' ? route.query.next : ''
  await router.push(microsoftDestination(data, { intent: props.intent, next }))
}
</script>

<template>
  <div class="ms-login" :class="{ block }">
    <button type="button" class="ms-btn" :disabled="loading" @click="onClick">
      <svg width="20" height="20" viewBox="0 0 21 21" aria-hidden="true">
        <rect x="1" y="1" width="9" height="9" fill="#f25022" />
        <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
        <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
        <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
      </svg>
      <span>{{ loading ? 'Waiting for Microsoft…' : 'Sign in with Microsoft' }}</span>
    </button>
    <p v-if="error" class="ms-error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.ms-login { display: flex; flex-direction: column; align-items: stretch; gap: 8px; }
.ms-login.block { width: 100%; }
.ms-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 16px;
  border: 1px solid #dfe3f5;
  border-radius: 12px;
  background: #fff;
  color: #1f1f1f;
  font: 600 15px "Segoe UI", Inter, sans-serif;
  cursor: pointer;
}
.ms-login.block .ms-btn { width: 100%; }
.ms-btn:hover { background: #f6f7fb; }
.ms-btn:disabled { opacity: .65; cursor: wait; }
.ms-btn:focus-visible { outline: 3px solid #ffc531; outline-offset: 2px; }
.ms-error { margin: 0; color: #ff4f6e; font: 600 14px/1.4 Inter, sans-serif; }
</style>
