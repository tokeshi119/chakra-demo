import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { components } from '../types/api'
import { apiClient, getStoredToken, setStoredToken } from './apiClient'

type UserPublic = components['schemas']['UserPublic']
type CurrentLocation = components['schemas']['CurrentLocation']

type AuthContextValue = {
  token: string | null
  user: UserPublic | null
  currentLocation: CurrentLocation | null
  loading: boolean
  /** /api/auth/me 以外の一時的な失敗（ネットワーク・5xx など）。401 時はクリアされる */
  authError: string | null
  login: (loginId: string, password: string) => Promise<void>
  logout: () => void
  refreshMe: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken())
  const [user, setUser] = useState<UserPublic | null>(null)
  const [currentLocation, setCurrentLocation] = useState<CurrentLocation | null>(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  const refreshMe = useCallback(async () => {
    const t = getStoredToken()
    if (!t) {
      setUser(null)
      setCurrentLocation(null)
      setAuthError(null)
      return
    }
    setAuthError(null)
    try {
      const { data, error, response } = await apiClient.GET('/api/auth/me')
      if (response.status === 401) {
        setStoredToken(null)
        setToken(null)
        setUser(null)
        setCurrentLocation(null)
        setAuthError(null)
        return
      }
      if (error || response.status !== 200 || !data) {
        if (response.status >= 500) {
          setAuthError('サーバーに接続できませんでした。しばらくしてから再度お試しください。')
        } else {
          setAuthError('ユーザー情報を取得できませんでした。')
        }
        return
      }
      setUser(data.user)
      setCurrentLocation(data.current_location)
      setAuthError(null)
    } catch {
      setAuthError('ネットワークエラーが発生しました。接続を確認してください。')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        if (!getStoredToken()) {
          setUser(null)
          setCurrentLocation(null)
          setAuthError(null)
          return
        }
        await refreshMe()
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [refreshMe])

  const login = useCallback(
    async (loginId: string, password: string) => {
      setAuthError(null)
      try {
        const { data, error, response } = await apiClient.POST('/api/auth/login', {
          body: { login_id: loginId, password },
        })
        if (response.status === 401) {
          throw new Error('ログイン ID またはパスワードが正しくありません')
        }
        if (error || response.status !== 200 || !data) {
          throw new Error('ログインに失敗しました')
        }
        setStoredToken(data.token)
        setToken(data.token)
        setUser(data.user)
        setCurrentLocation(null)
        await refreshMe()
      } catch (e) {
        if (e instanceof Error && e.message === 'ログイン ID またはパスワードが正しくありません') {
          throw e
        }
        if (e instanceof Error && e.message === 'ログインに失敗しました') {
          throw e
        }
        throw new Error('ネットワークエラーが発生しました。接続を確認してください。')
      }
    },
    [refreshMe]
  )

  const logout = useCallback(() => {
    setStoredToken(null)
    setToken(null)
    setUser(null)
    setCurrentLocation(null)
    setAuthError(null)
  }, [])

  const value = useMemo(
    () => ({
      token,
      user,
      currentLocation,
      loading,
      authError,
      login,
      logout,
      refreshMe,
    }),
    [token, user, currentLocation, loading, authError, login, logout, refreshMe]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth は AuthProvider 内で使ってください')
  }
  return ctx
}
