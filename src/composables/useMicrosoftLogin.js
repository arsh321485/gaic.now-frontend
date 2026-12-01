import { onBeforeUnmount, ref } from 'vue'
import { apiBase } from '../auth'

let inflight = null
let currentPopup = null

function popupStillOpen() {
  if (!currentPopup) return false
  try { return !currentPopup.closed } catch { return true }
}

export function useMicrosoftLogin() {
  const loading = ref(false)
  const error = ref('')
  let active = true

  function setLoading(value) {
    if (active) loading.value = value
  }

  function setError(value) {
    if (active) error.value = value
  }

  function signIn() {
    if (inflight && popupStillOpen()) return inflight

    const run = new Promise((resolve) => {
      let settled = false
      setError('')
      const api = apiBase()
      const url = `${api}/api/v1/auth/microsoft/login/?redirect_uri=${encodeURIComponent(window.location.origin)}`
      const width = 520
      const height = 680
      const left = window.screenX + (window.outerWidth - width) / 2
      const top = window.screenY + (window.outerHeight - height) / 2
      const popup = window.open(
        url,
        'gaic-microsoft-login',
        `popup=yes,width=${width},height=${height},left=${Math.round(left)},top=${Math.round(top)}`,
      )
      if (!popup) {
        setError('Popup blocked — please allow popups for this site and try again.')
        resolve(null)
        return
      }
      currentPopup = popup

      setLoading(true)
      let apiOrigin = ''
      try {
        apiOrigin = new URL(api).origin
      } catch {
        setError('Microsoft sign-in is not configured.')
        setLoading(false)
        if (currentPopup === popup) currentPopup = null
        popup.close()
        resolve(null)
        return
      }

      const finish = (value) => {
        if (settled) return
        settled = true
        if (currentPopup === popup) currentPopup = null
        window.removeEventListener('message', onMessage)
        clearInterval(timer)
        setLoading(false)
        resolve(value)
      }

      function onMessage(event) {
        if (event.origin !== apiOrigin) return
        if (event.source != null && event.source !== popup) return
        const data = event.data
        if (!data || typeof data !== 'object' || data.type !== 'MICROSOFT_LOGIN') return
        if (data.success && data.tokens?.access && data.tokens?.refresh) {
          finish(data)
          return
        }
        setError(typeof data.error === 'string' && data.error
          ? data.error
          : 'Microsoft sign-in failed. Please try again.')
        finish(null)
      }

      const timer = setInterval(() => {
        try {
          if (popup.closed) finish(null)
        } catch {
          // A strict opener policy can hide popup.closed. The login message still arrives.
        }
      }, 500)

      window.addEventListener('message', onMessage)
    })

    const tracked = run.finally(() => {
      if (inflight === tracked) inflight = null
    })
    inflight = tracked
    return tracked
  }

  onBeforeUnmount(() => { active = false })

  return { signIn, loading, error }
}
