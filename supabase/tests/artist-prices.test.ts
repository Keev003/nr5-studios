// @vitest-environment node
import { addStudioDays, studioDateTime, studioDayOfWeek, toStudioDate } from '@/lib/time'
import { ARTISTS, as, createTestDb, SERVICES, USERS, type TestDb } from './db'

let db: TestDb
beforeEach(async () => {
  db = await createTestDb()
}, 30_000)

const priceOf = async (artist: string, service: string) =>
  (await db.query<{ price_nok: number }>(`select price_nok from artist_service_prices where artist_id = $1 and service_id = $2`, [artist, service])).rows[0]?.price_nok

/** Books the given artist on their next working Monday/Tuesday and returns the stored price. */
async function bookedPrice(artist: string, dayOfWeek: number) {
  let date = addStudioDays(toStudioDate(new Date()), 7)
  while (studioDayOfWeek(date) !== dayOfWeek) date = addStudioDays(date, 1)
  const res = await as(db, null, () =>
    db.query<{ r: { priceNok: number } }>(
      `select public.create_booking($1,$2,$3,'Kari Nordmann','kari@example.com','+47 400 00 000','1990-01-01','Arm','En liten rose med linjer',null,true,'2026-11-04',null,'nb','Storgata 1','0155','Oslo') as r`,
      [artist, SERVICES.small, studioDateTime(date, '10:00').toISOString()],
    ),
  )
  return res.rows[0]!.r.priceNok
}

describe('per-artist prices', () => {
  it('every artist starts with the studio’s prices', async () => {
    expect(await priceOf(ARTISTS.shmoky, SERVICES.small)).toBe(1500)
    expect(await priceOf(ARTISTS.aj, SERVICES.small)).toBe(1500)
  })

  it('an artist changes only their own prices, and cannot change the services', async () => {
    await as(db, USERS.aj, async () => {
      await db.query(`update artist_service_prices set price_nok = 1800 where artist_id = $1 and service_id = $2`, [ARTISTS.aj, SERVICES.small])
      const other = await db.query(`update artist_service_prices set price_nok = 1 where artist_id = $1`, [ARTISTS.shmoky])
      expect(other.affectedRows).toBe(0)
      await expect(
        db.query(`insert into artist_service_prices (artist_id, service_id, price_nok) values ($1, $2, 1) on conflict (artist_id, service_id) do update set price_nok = 1`, [ARTISTS.shmoky, SERVICES.small]),
      ).rejects.toThrow()
      const services = await db.query(`update services set price_nok = 1 where id = $1`, [SERVICES.small])
      expect(services.affectedRows).toBe(0)
    })
    expect(await priceOf(ARTISTS.aj, SERVICES.small)).toBe(1800)
    expect(await priceOf(ARTISTS.shmoky, SERVICES.small)).toBe(1500)
    // Customers see the prices.
    await as(db, null, async () => expect((await db.query('select * from artist_service_prices')).rows.length).toBeGreaterThan(0))
  })

  it('a booking costs the chosen artist’s own price, or the standard price if they have none', async () => {
    await as(db, USERS.aj, () =>
      db.query(`update artist_service_prices set price_nok = 1800 where artist_id = $1 and service_id = $2`, [ARTISTS.aj, SERVICES.small]),
    )
    expect(await bookedPrice(ARTISTS.aj, 2)).toBe(1800)
    await db.query(`delete from artist_service_prices where artist_id = $1`, [ARTISTS.shmoky])
    expect(await bookedPrice(ARTISTS.shmoky, 1)).toBe(1500)
  })

  it('admins set any artist’s price and edit services', async () => {
    await as(db, USERS.admin, async () => {
      await db.query(`update artist_service_prices set price_nok = 2000 where artist_id = $1 and service_id = $2`, [ARTISTS.aj, SERVICES.small])
      expect((await db.query(`update services set price_nok = 1600 where id = $1`, [SERVICES.small])).affectedRows).toBe(1)
    })
    expect(await priceOf(ARTISTS.aj, SERVICES.small)).toBe(2000)
  })
})
