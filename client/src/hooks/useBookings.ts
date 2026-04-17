import { useCallback, useEffect, useState } from 'react'
import { apiClient } from '../lib/apiClient'
import type { components } from '../types/api'

export type BookingWithRelations = components['schemas']['BookingWithRelations']

export function useBookings(dateYmd: string) {
  const [bookings, setBookings] = useState<BookingWithRelations[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data, error: err, response } = await apiClient.GET('/api/bookings', {
        params: { query: { date: dateYmd } },
      })
      if (err || response.status !== 200 || !data) {
        setError('予約一覧の取得に失敗しました')
        setBookings([])
        return
      }
      setBookings(data.bookings)
    } catch {
      setError('通信に失敗しました。時間をおいて再度お試しください。')
      setBookings([])
    } finally {
      setLoading(false)
    }
  }, [dateYmd])

  useEffect(() => {
    void reload()
  }, [reload])

  return { bookings, loading, error, reload }
}
