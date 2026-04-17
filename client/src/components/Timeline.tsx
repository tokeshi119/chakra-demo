import { Box, Grid } from '@chakra-ui/react'
import type { components } from '../types/api'
import { BookingBlock } from './BookingBlock'
import { SLOT_COUNT, bookingSlotRange, slotLabel } from '../lib/timeline'

type Room = components['schemas']['Room']
type Booking = components['schemas']['BookingWithRelations']

type Props = {
  dateYmd: string
  rooms: Room[]
  bookings: Booking[]
  currentUserId: number
  onEmptySlotClick: (roomId: number, slotIndex: number) => void
  onBookingClick: (booking: Booking) => void
}

function bookingCoversSlot(b: Booking, dateYmd: string, slotIndex: number): boolean {
  const range = bookingSlotRange(dateYmd, b.start_at, b.end_at)
  if (!range) {
    return false
  }
  return slotIndex >= range.start && slotIndex < range.end
}

export function Timeline({
  dateYmd,
  rooms,
  bookings,
  currentUserId,
  onEmptySlotClick,
  onBookingClick,
}: Props) {
  const slotTemplate = `repeat(${SLOT_COUNT}, minmax(24px, 1fr))`

  return (
    <Box overflow="auto" flex={1}>
      {/* 時刻ヘッダー */}
      <Grid templateColumns={`120px 1fr`} borderBottomWidth="1px" borderColor="gray.200" bg="white" position="sticky" top={0} zIndex={2}>
        <Box px={2} py={2} borderRightWidth="1px" borderColor="gray.200" />
        <Grid templateColumns={slotTemplate}>
          {Array.from({ length: SLOT_COUNT }).map((_, i) => (
            <Box
              key={i}
              fontSize="10px"
              color="gray.600"
              textAlign="center"
              py={1}
              borderRightWidth="1px"
              borderColor="gray.100"
            >
              {slotLabel(i)}
            </Box>
          ))}
        </Grid>
      </Grid>

      {rooms.map((room) => {
        const roomBookings = bookings.filter((b) => b.room_id === room.id)
        return (
          <Grid key={room.id} templateColumns={`120px 1fr`} borderBottomWidth="1px" borderColor="gray.200" minH="52px">
            <Box
              px={2}
              py={2}
              borderRightWidth="1px"
              borderColor="gray.200"
              bg="gray.50"
              fontSize="sm"
              color="gray.800"
            >
              {room.name}
            </Box>
            <Box position="relative">
              <Grid templateColumns={slotTemplate} h="100%" minH="52px">
                {Array.from({ length: SLOT_COUNT }).map((_, slotIndex) => {
                  const occupied = roomBookings.some((b) => bookingCoversSlot(b, dateYmd, slotIndex))
                  return (
                    <Box
                      key={slotIndex}
                      borderRightWidth="1px"
                      borderColor="gray.100"
                      bg={occupied ? 'transparent' : 'white'}
                      _hover={{ bg: occupied ? undefined : 'blue.50' }}
                      cursor={occupied ? 'default' : 'pointer'}
                      onClick={() => {
                        if (!occupied) {
                          onEmptySlotClick(room.id, slotIndex)
                        }
                      }}
                    />
                  )
                })}
              </Grid>
              {roomBookings.map((b) => {
                const range = bookingSlotRange(dateYmd, b.start_at, b.end_at)
                if (!range) {
                  return null
                }
                const leftPct = (range.start / SLOT_COUNT) * 100
                const widthPct = ((range.end - range.start) / SLOT_COUNT) * 100
                return (
                  <Box
                    key={b.id}
                    position="absolute"
                    left={`${leftPct}%`}
                    width={`${widthPct}%`}
                    top="4px"
                    bottom="4px"
                    px="2px"
                    zIndex={1}
                  >
                    <BookingBlock
                      booking={b}
                      isMine={b.user_id === currentUserId}
                      onClick={() => onBookingClick(b)}
                    />
                  </Box>
                )
              })}
            </Box>
          </Grid>
        )
      })}
    </Box>
  )
}
