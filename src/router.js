import { createRouter, createWebHistory } from 'vue-router'
import LandingView from './views/LandingView.vue'
import { isAuthed } from './auth'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.hash) return { el: to.hash, top: 72 }
    return { top: 0 }
  },
  routes: [
    { path: '/login', name: 'login', component: () => import('./views/LoginView.vue') },
    { path: '/', name: 'home', component: LandingView },
    { path: '/welcome', name: 'welcome', component: () => import('./views/WelcomeView.vue') },
    { path: '/cards', name: 'cards', component: () => import('./views/CardsView.vue') },
    { path: '/dataflows', name: 'dataflows', component: () => import('./views/DataflowsView.vue') },
    { path: '/prototype', name: 'prototype', component: () => import('./views/PrototypeView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  if (to.name === 'login') {
    if (isAuthed()) return { path: '/' }
    return true
  }
  if (!isAuthed()) {
    const next = to.fullPath && to.fullPath !== '/' ? to.fullPath : ''
    return next ? { name: 'login', query: { next } } : { name: 'login' }
  }
  return true
})

export default router
