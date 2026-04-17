import {
  Button,
  FormControl,
  FormLabel,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  Text,
  useToast,
} from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import type { components } from '../types/api'
import { apiClient } from '../lib/apiClient'
import {
  DAY_START_HOUR,
  SLOT_COUNT,
  SLOT_MINUTES,
  endExclusiveSlotFromIso,
  slotIndexFromIso,
  slotLabel,
  toLocalIso,
} from '../lib/timeline'

type Booking = components['schemas']['BookingWithRelations']

type Mode = { type: 'create'; roomId: number; startSlot: number } | { type: 'edit'; booking: Booking }

type Props = {
  isOpen: boolean
  onClose: () => void
  dateYmd: string
  mode: Mode | null
  currentUserId: number
  onSaved: () => void
}

/** スロット開始から ISO 文字列（そのスロットの開始時刻） */
function slotStartIso(ymd: string, slotIndex: number): string {
  const baseMin = DAY_START_HOUR * 60 + slotIndex * SLOT_MINUTES
  const h = Math.floor(baseMin / 60)
  const m = baseMin % 60
  return toLocalIso(ymd, h, m)
}

export function BookingModal({
  isOpen,
  onClose,
  dateYmd,
  mode,
  currentUserId,
  onSaved,
}: Props) {
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [startSlot, setStartSlot] = useState(0)
  const [endSlotExclusive, setEndSlotExclusive] = useState(1)
  const [roomId, setRoomId] = useState<number | null>(null)
  const [rooms, setRooms] = useState<components['schemas']['Room'][]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      return
    }
    void (async () => {
      const { data } = await apiClient.GET('/api/rooms')
      if (data?.rooms) {
        setRooms(data.rooms)
      }
    })()
  }, [isOpen])

  useEffect(() => {
    if (!mode) {
      return
    }
    if (mode.type === 'create') {
      setTitle('')
      setRoomId(mode.roomId)
      setStartSlot(mode.startSlot)
      setEndSlotExclusive(Math.min(mode.startSlot + 1, SLOT_COUNT))
      return
    }
    const b = mode.booking
    setTitle(b.title)
    setRoomId(b.room_id)
    setStartSlot(slotIndexFromIso(b.start_at))
    setEndSlotExclusive(endExclusiveSlotFromIso(b.end_at))
  }, [mode])

  const isOwner = mode?.type === 'edit' && mode.booking.user_id === currentUserId

  const handleSubmit = async () => {
    if (!mode || roomId === null) {
      return
    }
    if (endSlotExclusive <= startSlot || endSlotExclusive > SLOT_COUNT) {
      toast({ title: '終了時刻は開始より後にしてください', status: 'warning' })
      return
    }
    const startAt = slotStartIso(dateYmd, startSlot)
    const endAt = slotStartIso(dateYmd, endSlotExclusive)
    setSaving(true)
    try {
      if (mode.type === 'create') {
        const { error, response } = await apiClient.POST('/api/bookings', {
          body: {
            room_id: roomId,
            title: title.trim() || '（無題）',
            start_at: startAt,
            end_at: endAt,
          },
        })
        if (error || response.status !== 201) {
          toast({
            title: '作成に失敗しました',
            description: (error as { error?: string })?.error ?? '時間帯が重複している可能性があります',
            status: 'error',
          })
          return
        }
      } else {
        const b = mode.booking
        const { error, response } = await apiClient.PUT('/api/bookings/{id}', {
          params: { path: { id: b.id } },
          body: {
            room_id: roomId,
            title: title.trim() || '（無題）',
            start_at: startAt,
            end_at: endAt,
          },
        })
        if (error || response.status !== 200) {
          toast({
            title: '更新に失敗しました',
            description: (error as { error?: string })?.error ?? '',
            status: 'error',
          })
          return
        }
      }
      toast({ title: '保存しました', status: 'success' })
      onSaved()
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (mode?.type !== 'edit' || !isOwner) {
      return
    }
    setSaving(true)
    try {
      const { response } = await apiClient.DELETE('/api/bookings/{id}', {
        params: { path: { id: mode.booking.id } },
      })
      if (response.status !== 200) {
        toast({ title: '削除に失敗しました', status: 'error' })
        return
      }
      toast({ title: '削除しました', status: 'success' })
      onSaved()
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const startOptions = Array.from({ length: SLOT_COUNT }, (_, i) => i)
  const endOptions = Array.from({ length: SLOT_COUNT }, (_, i) => i + 1).filter((e) => e > startSlot)

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{mode?.type === 'edit' ? '予約の詳細' : '予約を作成'}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          {mode?.type === 'edit' && !isOwner && (
            <Text fontSize="sm" color="gray.600" mb={3}>
              他ユーザーの予約です（閲覧のみ）
            </Text>
          )}
          <FormControl mb={3}>
            <FormLabel>タイトル</FormLabel>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              isReadOnly={mode?.type === 'edit' && !isOwner}
              placeholder="ミーティング名"
            />
          </FormControl>
          <FormControl mb={3}>
            <FormLabel>会議室</FormLabel>
            <Select
              value={roomId ?? ''}
              onChange={(e) => setRoomId(Number(e.target.value))}
              isDisabled={mode?.type === 'edit' && !isOwner}
            >
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </FormControl>
          <FormControl mb={3}>
            <FormLabel>開始</FormLabel>
            <Select
              value={startSlot}
              onChange={(e) => {
                const v = Number(e.target.value)
                setStartSlot(v)
                if (endSlotExclusive <= v) {
                  setEndSlotExclusive(Math.min(v + 1, SLOT_COUNT))
                }
              }}
              isDisabled={mode?.type === 'edit' && !isOwner}
            >
              {startOptions.map((s) => (
                <option key={s} value={s}>
                  {slotLabel(s)}
                </option>
              ))}
            </Select>
          </FormControl>
          <FormControl mb={3}>
            <FormLabel>終了</FormLabel>
            <Select
              value={endSlotExclusive}
              onChange={(e) => setEndSlotExclusive(Number(e.target.value))}
              isDisabled={mode?.type === 'edit' && !isOwner}
            >
              {endOptions.map((e) => (
                <option key={e} value={e}>
                  {slotLabel(e)}
                </option>
              ))}
            </Select>
          </FormControl>
        </ModalBody>
        <ModalFooter gap={2}>
          {mode?.type === 'edit' && isOwner && (
            <Button colorScheme="red" variant="outline" onClick={handleDelete} isLoading={saving}>
              削除
            </Button>
          )}
          <Button onClick={onClose} variant="ghost">
            閉じる
          </Button>
          {(mode?.type === 'create' || isOwner) && (
            <Button colorScheme="blue" onClick={handleSubmit} isLoading={saving}>
              保存
            </Button>
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
