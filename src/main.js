import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { hydrateSession, isAuthed } from './auth'
import './styles/base.css'

createApp(App).use(router).mount('#app')

hydrateSession().then(() => {
  const current = router.currentRoute.value
  if (!isAuthed() && current.name !== 'login') {
    const next = current.fullPath && current.fullPath !== '/' ? current.fullPath : ''
    router.replace(next ? { name: 'login', query: { next } } : { name: 'login' })
  }
})
