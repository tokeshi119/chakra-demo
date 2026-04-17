import createClient from 'openapi-fetch'
import type { paths } from '../types/api'

const TOKEN_KEY = 'chakra_demo_jwt'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null): void {
  if (token === null) {
    localStorage.removeItem(TOKEN_KEY)
  } else {
    localStorage.setItem(TOKEN_KEY, token)
  }
}

/** openapi-fetch クライアント（Authorization と 401 時のリダイレクト） */
export function createApiClient() {
  const client = createClient<paths>({ baseUrl: '' })

  client.use({
    onRequest({ request }) {
      const t = getStoredToken()
      if (t) {
        request.headers.set('Authorization', `Bearer ${t}`)
      }
    },
    async onResponse({ response, request }) {
      const path = new URL(request.url).pathname
      if (response.status === 401 && path !== '/api/auth/login' && getStoredToken()) {
        setStoredToken(null)
        if (!window.location.pathname.startsWith('/login')) {
          window.location.assign('/login')
        }
      }
      return response
    },
  })

  return client
}

export const apiClient = createApiClient()
