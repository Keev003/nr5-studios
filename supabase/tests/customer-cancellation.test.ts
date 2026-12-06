// @vitest-environment node
import { addStudioDays, studioDateTime, studioDayOfWeek, toStudioDate } from '@/lib/time'
import { ARTISTS, as, createTestDb, SERVICES, type TestDb } from './db'

let db: TestDb
beforeEach(async () => {
  db = await createTestDb()
}, 30_000)

/** Books Shmoky on a Monday a week ahead and returns the booking's id and secret token. */
async function bookOne(service = SERVICES.halfDay) {
  let date = addStudioDays(toStudioDate(new Date()), 7)
  while (studioDayOfWeek(date) !== 1) date = addStudioDays(date, 1)
  const startsAt = studioDateTime(date, '10:00').toISOString()
  const res = await as(db, null, () =>
    db.query<{ r: { reference: string } }>(
      `select public.create_booking($1,$2,$3,'Kari Nordmann','kari@example.com','+47 400 00 000','1990-01-01','Arm','En liten rose med linjer',null,true,'2026-11-04',null,'nb','Storgata 1','0155','Oslo') as r`,
      [ARTISTS.shmoky, service, startsAt],
    ),
  )
  const row = (await db.query<{ id: string; cancel_token: string }>(`select id, cancel_token from bookings where booking_reference = $1`, [res.rows[0]!.r.reference])).rows[0]!
  return row
}

/** Moves the appointment so it starts the given number of hours from now. */
const startsIn = (id: string, hours: number) =>
  db.query(`update bookings set starts_at = now() + make_interval(hours => $2::int), ends_at = now() + make_interval(hours => $2::int + 4) where id = $1`, [id, hours])

const info = (token: string) =>
  as(db, null, async () => (await db.query<{ r: Record<string, unknown> }>(`select public.get_booking_for_cancellation($1) as r`, [token])).rows[0]!.r)
const cancel = (token: string, acceptFee = false) =>
  as(db, null, async () => (await db.query<{ r: Record<string, unknown> }>(`select public.cancel_booking_by_customer($1, $2) as r`, [token, acceptFee])).rows[0]!.r)

describe('customer cancellation link', () => {
  it('every booking gets its own secret token, and anonymous visitors still cannot read bookings', async () => {
    const a = await bookOne()
    expect(a.cancel_token).toMatch(/^[0-9a-f-]{36}$/)
    await expect(as(db, null, () => db.query('select cancel_token from bookings'))).rejects.toThrow()
  })

  it('more than 48 h before: free, cancelled at once, emails queued to both', async () => {
    const b = await bookOne()
    const before = await info(b.cancel_token)
    expect(before).toMatchObject({ cancellable: true, feePercent: 0, feeNok: 0, serviceName: 'Half Day', artistName: 'Shmoky' })
    expect(before).not.toHaveProperty('customerEmail')

    expect(await cancel(b.cancel_token)).toEqual({ feePercent: 0, feeNok: 0 })
    const row = (await db.query(`select status, cancelled_by_customer, cancellation_fee_percent from bookings where id = $1`, [b.id])).rows[0]
    expect(row).toEqual({ status: 'cancelled', cancelled_by_customer: true, cancellation_fee_percent: 0 })
    const mails = (await db.query(`select recipient from notifications where booking_id = $1 and kind = 'booking_cancelled' order by recipient`, [b.id])).rows
    expect(mails).toEqual([{ recipient: 'customer' }, { recipient: 'artist' }])
  })

  it.each([
    [30, 50, 2000],
    [10, 100, 4000],
  ])('%i h before: %i %% fee must be accepted first', async (hours, pct, nok) => {
    const b = await bookOne()
    await db.query(`update bookings set status = 'confirmed' where id = $1`, [b.id])
    await startsIn(b.id, hours)
    expect(await info(b.cancel_token)).toMatchObject({ cancellable: true, feePercent: pct, feeNok: nok })
    await expect(cancel(b.cancel_token, false)).rejects.toThrow('fee_not_accepted')
    expect((await db.query(`select status from bookings where id = $1`, [b.id])).rows[0]).toEqual({ status: 'confirmed' })

    expect(await cancel(b.cancel_token, true)).toEqual({ feePercent: pct, feeNok: nok })
    expect((await db.query(`select cancellation_fee_percent from bookings where id = $1`, [b.id])).rows[0]).toEqual({ cancellation_fee_percent: pct })
  })

  it('a request the artist has not accepted yet is always free to withdraw', async () => {
    const b = await bookOne()
    await startsIn(b.id, 5)
    expect(await info(b.cancel_token)).toMatchObject({ status: 'pending', feePercent: 0, feeNok: 0 })
    expect(await cancel(b.cancel_token)).toEqual({ feePercent: 0, feeNok: 0 })
  })

  it('a free consultation never has a fee', async () => {
    const b = await bookOne(SERVICES.consultation)
    await startsIn(b.id, 2)
    expect(await info(b.cancel_token)).toMatchObject({ feePercent: 0, feeNok: 0 })
    expect(await cancel(b.cancel_token)).toEqual({ feePercent: 0, feeNok: 0 })
  })

  it('cannot cancel twice, after the start, or with a wrong token', async () => {
    const b = await bookOne()
    await cancel(b.cancel_token)
    expect(await info(b.cancel_token)).toMatchObject({ cancellable: false, status: 'cancelled', cancelledByCustomer: true })
    await expect(cancel(b.cancel_token)).rejects.toThrow('not_cancellable')

    const c = await bookOne()
    await startsIn(c.id, -1)
    await expect(cancel(c.cancel_token, true)).rejects.toThrow('not_cancellable')

    await expect(info('00000000-0000-4000-8000-000000000000')).rejects.toThrow('not_found')
    await expect(cancel('00000000-0000-4000-8000-000000000000')).rejects.toThrow('not_found')
  })
})
