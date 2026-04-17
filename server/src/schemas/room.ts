import { z } from '@hono/zod-openapi'

export const RoomSchema = z
  .object({
    id: z.number().int(),
    floor: z.string(),
    name: z.string(),
  })
  .openapi('Room')

export const RoomsListResponseSchema = z
  .object({
    rooms: z.array(RoomSchema),
  })
  .openapi('RoomsListResponse')
