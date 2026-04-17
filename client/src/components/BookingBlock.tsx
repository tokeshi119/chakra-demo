import { Box, Text } from '@chakra-ui/react'
import type { components } from '../types/api'

type Booking = components['schemas']['BookingWithRelations']

const USER_COLORS = ['blue', 'teal', 'orange', 'purple', 'pink'] as const

function colorSchemeForUser(userId: number): (typeof USER_COLORS)[number] {
  const i = ((userId - 1) % USER_COLORS.length + USER_COLORS.length) % USER_COLORS.length
  return USER_COLORS[i]!
}

type Props = {
  booking: Booking
  isMine: boolean
  onClick: () => void
}

/** 予約ブロック（ユーザーごとにテーマ色を割り当て） */
export function BookingBlock({ booking, isMine, onClick }: Props) {
  const scheme = colorSchemeForUser(booking.user_id)
  return (
    <Box
      px={1}
      py={0.5}
      borderRadius="sm"
      bg={`${scheme}.500`}
      color="white"
      fontSize="xs"
      lineHeight="short"
      overflow="hidden"
      cursor="pointer"
      borderWidth={isMine ? '2px' : '0'}
      borderColor="white"
      boxShadow="sm"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      title={`${booking.title}（${booking.user.name}）`}
    >
      <Text fontWeight="semibold" noOfLines={2}>
        {booking.title}
      </Text>
      <Text fontSize="10px" opacity={0.95} noOfLines={1}>
        {booking.user.name}
      </Text>
    </Box>
  )
}
