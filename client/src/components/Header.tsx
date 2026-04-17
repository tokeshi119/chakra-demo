import { Button, Flex, Heading, IconButton, Text } from '@chakra-ui/react'
import { Link as RouterLink } from 'react-router-dom'
import { CurrentLocationBadge } from './CurrentLocationBadge'

type Props = {
  dateLabel: string
  onPrevDay: () => void
  onNextDay: () => void
  onToday: () => void
  userName: string
  locationRoomName: string | null
  onLogout: () => void
}

export function Header({
  dateLabel,
  onPrevDay,
  onNextDay,
  onToday,
  userName,
  locationRoomName,
  onLogout,
}: Props) {
  return (
    <Flex
      as="header"
      align="center"
      justify="space-between"
      wrap="wrap"
      gap={3}
      px={4}
      py={3}
      borderBottomWidth="1px"
      borderColor="gray.200"
      bg="white"
    >
      <Flex align="center" gap={3}>
        <Heading size="md" color="gray.800">
          会議室予約
        </Heading>
        <Flex align="center" gap={1}>
          <IconButton
            aria-label="前日"
            size="sm"
            variant="outline"
            onClick={onPrevDay}
          >
            ◀
          </IconButton>
          <Button size="sm" variant="ghost" onClick={onToday} px={2}>
            今日
          </Button>
          <Text fontSize="sm" color="gray.700" minW="9rem" textAlign="center">
            {dateLabel}
          </Text>
          <IconButton
            aria-label="翌日"
            size="sm"
            variant="outline"
            onClick={onNextDay}
          >
            ▶
          </IconButton>
        </Flex>
      </Flex>

      <Flex align="center" gap={4} wrap="wrap">
        <Flex align="center" gap={2}>
          <Text fontSize="sm" color="gray.700">
            {userName}
          </Text>
          <CurrentLocationBadge roomName={locationRoomName} />
        </Flex>
        <Button as={RouterLink} to="/profile" size="sm" variant="outline" colorScheme="blue">
          設定
        </Button>
        <Button size="sm" variant="ghost" onClick={onLogout}>
          ログアウト
        </Button>
      </Flex>
    </Flex>
  )
}
