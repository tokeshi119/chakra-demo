import { Box, Button, Text, VStack } from '@chakra-ui/react'
import type { components } from '../types/api'

type Room = components['schemas']['Room']

type Props = {
  rooms: Room[]
  selectedRoomId: number | null
  onSelectRoom: (roomId: number) => void
}

export function RoomSidebar({ rooms, selectedRoomId, onSelectRoom }: Props) {
  const byFloor = rooms.reduce<Record<string, Room[]>>((acc, r) => {
    acc[r.floor] = acc[r.floor] ?? []
    acc[r.floor]!.push(r)
    return acc
  }, {})

  const floors = Object.keys(byFloor).sort((a, b) => b.localeCompare(a))

  return (
    <VStack align="stretch" spacing={0} minW="140px" borderRightWidth="1px" borderColor="gray.200" bg="gray.50">
      {floors.map((floor) => (
        <Box key={floor}>
          <Text fontSize="xs" fontWeight="bold" color="gray.500" px={3} py={2}>
            {floor}
          </Text>
          {byFloor[floor]!.map((r) => (
            <Button
              key={r.id}
              size="sm"
              width="100%"
              justifyContent="flex-start"
              borderRadius={0}
              variant={selectedRoomId === r.id ? 'solid' : 'ghost'}
              colorScheme={selectedRoomId === r.id ? 'blue' : 'gray'}
              fontWeight="normal"
              onClick={() => onSelectRoom(r.id)}
            >
              {r.name}
            </Button>
          ))}
        </Box>
      ))}
    </VStack>
  )
}
