import { getSupabase } from '@/lib/supabase'
import { kickNotifications } from './notifications'

/** What the cancel page may show – the token holder only sees non-sensitive details. */
export interface CancellationInfo {
  reference: string
  artistName: string
  serviceName: string
  priceNok: number
  startsAt: string
  endsAt: string
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show'
  cancellable: boolean
  feePercent: number
  feeNok: number
  freeUntilHours: number
  lateHours: number
  cancelledByCustomer: boolean
}

export type CancellationErrorCode = 'not_found' | 'not_cancellable' | 'fee_not_accepted' | 'network'

export class CancellationError extends Error {
  constructor(public code: CancellationErrorCode) {
    super(code)
  }
}

const toError = (error: { message?: string } | null) => {
  const code = (['not_found', 'not_cancellable', 'fee_not_accepted'] as const).find((c) => error?.message === c)
  return new CancellationError(code ?? 'network')
}

/** Rejects early for anything that is not a UUID, so junk links never hit the database. */
const isToken = (token: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)

export async function getCancellationInfo(token: string): Promise<CancellationInfo> {
  if (!isToken(token)) throw new CancellationError('not_found')
  const { data, error } = await getSupabase().rpc('get_booking_for_cancellation', { p_token: token })
  if (error) throw toError(error)
  return data as CancellationInfo
}

export async function cancelBooking(token: string, acceptFee: boolean): Promise<{ feePercent: number; feeNok: number }> {
  if (!isToken(token)) throw new CancellationError('not_found')
  const { data, error } = await getSupabase().rpc('cancel_booking_by_customer', { p_token: token, p_accept_fee: acceptFee })
  if (error) throw toError(error)
  kickNotifications() // send the cancellation emails right away
  return data as { feePercent: number; feeNok: number }
}
