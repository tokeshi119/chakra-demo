import { Box, Button, Flex, Spinner, Text, useDisclosure } from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookingModal } from '../components/BookingModal'
import { Header } from '../components/Header'
import { RoomSidebar } from '../components/RoomSidebar'
import { Timeline } from '../components/Timeline'
import { useBookings } from '../hooks/useBookings'
import { useAuth } from '../lib/authContext'
import { formatDateYmd } from '../lib/timeline'
import { apiClient } from '../lib/apiClient'
import type { components } from '../types/api'

type Room = components['schemas']['Room']
type Booking = components['schemas']['BookingWithRelations']

export function TimelinePage() {
  const { user, currentLocation, logout, refreshMe, authError, loading: authLoading, token } = useAuth()
  const navigate = useNavigate()
  const [date, setDate] = useState(() => new Date())
  const dateYmd = formatDateYmd(date)
  const { bookings, loading, error, reload } = useBookings(dateYmd)
  const [rooms, setRooms] = useState<Room[]>([])
  const [roomsLoading, setRoomsLoading] = useState(true)
  const [roomsError, setRoomsError] = useState<string | null>(null)
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null)
  const modal = useDisclosure()
  const [modalMode, setModalMode] = useState<
    { type: 'create'; roomId: number; startSlot: number } | { type: 'edit'; booking: Booking } | null
  >(null)

  useEffect(() => {
    void (async () => {
      setRoomsLoading(true)
      setRoomsError(null)
      try {
        const { data, response } = await apiClient.GET('/api/rooms')
        if (response.status === 200 && data?.rooms?.length) {
          setRooms(data.rooms)
          setSelectedRoomId((prev) => prev ?? data.rooms[0]!.id)
        } else if (response.status !== 200) {
          setRoomsError('会議室一覧を取得できませんでした')
        }
      } catch {
        setRoomsError('通信に失敗しました。時間をおいて再度お試しください。')
      } finally {
        setRoomsLoading(false)
      }
    })()
  }, [])

  const dateLabel = useMemo(() => {
    const y = date.getFullYear()
    const m = date.getMonth() + 1
    const d = date.getDate()
    const w = ['日', '月', '火', '水', '木', '金', '土'][date.getDay()]
    return `${y}年${m}月${d}日（${w}）`
  }, [date])

  const onPrevDay = useCallback(() => {
    setDate((prev) => {
      const n = new Date(prev)
      n.setDate(n.getDate() - 1)
      return n
    })
  }, [])

  const onNextDay = useCallback(() => {
    setDate((prev) => {
      const n = new Date(prev)
      n.setDate(n.getDate() + 1)
      return n
    })
  }, [])

  const onToday = useCallback(() => {
    setDate(new Date())
  }, [])

  const handleLogout = useCallback(() => {
    logout()
    navigate('/login', { replace: true })
  }, [logout, navigate])

  const openCreate = (roomId: number, slotIndex: number) => {
    setSelectedRoomId(roomId)
    setModalMode({ type: 'create', roomId, startSlot: slotIndex })
    modal.onOpen()
  }

  const openEdit = (booking: Booking) => {
    setModalMode({ type: 'edit', booking })
    setSelectedRoomId(booking.room_id)
    modal.onOpen()
  }

  const handleModalClose = () => {
    modal.onClose()
    setModalMode(null)
  }

  const afterSave = async () => {
    await reload()
    await refreshMe()
  }

  if (!user) {
    if (authLoading) {
      return (
        <Flex minH="100vh" align="center" justify="center" bg="gray.50">
          <Spinner color="blue.500" />
        </Flex>
      )
    }
    if (token && authError) {
      return (
        <Flex minH="100vh" align="center" justify="center" bg="gray.50" px={4}>
          <Box textAlign="center" maxW="md">
            <Text color="gray.700" mb={4}>
              {authError}
            </Text>
            <Button colorScheme="blue" onClick={() => void refreshMe()}>
              再試行
            </Button>
          </Box>
        </Flex>
      )
    }
    return null
  }

  return (
    <Flex direction="column" h="100vh" bg="white">
      <Header
        dateLabel={dateLabel}
        onPrevDay={onPrevDay}
        onNextDay={onNextDay}
        onToday={onToday}
        userName={`${user.name} さん`}
        locationRoomName={currentLocation?.name ?? null}
        onLogout={handleLogout}
      />
      {authError && (
        <Text fontSize="sm" color="orange.600" px={4} py={2} bg="orange.50">
          {authError}
        </Text>
      )}
      <Flex flex={1} minH={0} direction="row">
        {roomsLoading ? (
          <Spinner m={4} />
        ) : (
          <RoomSidebar
            rooms={rooms}
            selectedRoomId={selectedRoomId}
            onSelectRoom={(id) => setSelectedRoomId(id)}
          />
        )}
        <Flex direction="column" flex={1} minW={0}>
          {roomsError && (
            <Text fontSize="sm" color="red.500" px={4} py={2}>
              {roomsError}
            </Text>
          )}
          {loading && (
            <Text fontSize="sm" color="gray.600" px={4} py={2}>
              読み込み中…
            </Text>
          )}
          {error && (
            <Text fontSize="sm" color="red.500" px={4} py={2}>
              {error}
            </Text>
          )}
          <Timeline
            dateYmd={dateYmd}
            rooms={rooms}
            bookings={bookings}
            currentUserId={user.id}
            onEmptySlotClick={openCreate}
            onBookingClick={openEdit}
          />
        </Flex>
      </Flex>
      <BookingModal
        isOpen={modal.isOpen}
        onClose={handleModalClose}
        dateYmd={dateYmd}
        mode={modalMode}
        currentUserId={user.id}
        onSaved={afterSave}
      />
    </Flex>
  )
}
