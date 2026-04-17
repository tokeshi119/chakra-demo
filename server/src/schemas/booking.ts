import { z } from '@hono/zod-openapi'
import { parseLocalBookingDatetime } from '../lib/bookingValidation.js'
import { RoomSchema } from './room.js'

/** API 予約の開始・終了（YYYY-MM-DDTHH:mm:ss、実在日時） */
export const LocalBookingDatetimeSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/, {
    message: '日時は YYYY-MM-DDTHH:mm:ss 形式で指定してください',
  })
  .refine((s) => parseLocalBookingDatetime(s) !== null, {
    message: '日時が不正です（存在しない日付や時刻の可能性があります）',
  })

export const BookingSchema = z
  .object({
    id: z.number().int(),
    room_id: z.number().int(),
    user_id: z.number().int(),
    title: z.string(),
    start_at: z.string(),
    end_at: z.string(),
    created_at: z.string(),
  })
  .openapi('Booking')

/** 一覧用: ユーザー・会議室情報を含む */
export const BookingWithRelationsSchema = z
  .object({
    id: z.number().int(),
    room_id: z.number().int(),
    user_id: z.number().int(),
    title: z.string(),
    start_at: z.string(),
    end_at: z.string(),
    created_at: z.string(),
    user: z.object({
      id: z.number().int(),
      login_id: z.string(),
      name: z.string(),
    }),
    room: RoomSchema,
  })
  .openapi('BookingWithRelations')

export const BookingsListResponseSchema = z
  .object({
    bookings: z.array(BookingWithRelationsSchema),
  })
  .openapi('BookingsListResponse')

export const CreateBookingRequestSchema = z
  .object({
    room_id: z.number().int(),
    title: z.string().min(1),
    start_at: LocalBookingDatetimeSchema,
    end_at: LocalBookingDatetimeSchema,
  })
  .openapi('CreateBookingRequest')

export const UpdateBookingRequestSchema = z
  .object({
    room_id: z.number().int(),
    title: z.string().min(1),
    start_at: LocalBookingDatetimeSchema,
    end_at: LocalBookingDatetimeSchema,
  })
  .openapi('UpdateBookingRequest')

export const BookingMutationResponseSchema = z
  .object({
    booking: BookingWithRelationsSchema,
  })
  .openapi('BookingMutationResponse')

export const DeleteBookingResponseSchema = z
  .object({
    ok: z.literal(true),
  })
  .openapi('DeleteBookingResponse')
