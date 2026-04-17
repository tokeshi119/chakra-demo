import { Badge, Text } from '@chakra-ui/react'

type Props = {
  roomName: string | null
}

/** 現在地（会議室名）を緑バッジで表示 */
export function CurrentLocationBadge({ roomName }: Props) {
  if (!roomName) {
    return (
      <Text fontSize="sm" color="gray.600">
        オフィス内
      </Text>
    )
  }
  return (
    <Badge colorScheme="green" fontSize="0.85em" px={2} py={0.5}>
      {roomName} 滞在中
    </Badge>
  )
}
