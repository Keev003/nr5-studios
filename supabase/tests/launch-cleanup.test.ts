// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createTestDb, type TestDb } from './db'

const cleanup = readFileSync('supabase/launch-cleanup.sql', 'utf8')

let db: TestDb
beforeEach(async () => {
  db = await createTestDb()
  // A test booking with a queued email, like the ones on the live database.
  // Try the coming days until one falls on Shmoky's working hours (Mon/Tue/Thu/Fri at 13:00 Oslo time).
  for (let day = 15; day < 22; day++) {
    const ok = await db
      .query(`select public.create_booking('6f1c2c1e-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000001',
        (date_trunc('day', now() at time zone 'Europe/Oslo') + interval '${day} days' + interval '13 hours') at time zone 'Europe/Oslo',
        'Test Testesen','verifisering@example.com','+47 400 00 000','1990-01-01','Arm','En testbeskrivelse her',null,true,'2026-11-04',null,'nb','Storgata 1','0155','Oslo')`)
      .then(() => true, () => false)
    if (ok) break
  }
  // A real staff login that must survive.
  await db.query(`insert into auth.users (id, email, raw_app_meta_data) values ('a0000000-0000-4000-8000-0000000000aa', 'eier@nr5studios.no', '{"studio_role":"admin"}')`)
}, 30_000)

const count = async (sql: string) => Number((await db.query<{ n: number }>(sql)).rows[0]!.n)

describe('launch cleanup script', () => {
  it('removes test bookings, example hours and test logins', async () => {
    await db.exec(cleanup)
    expect(await count(`select count(*)::int as n from bookings`)).toBe(0)
    expect(await count(`select count(*)::int as n from notifications`)).toBe(0)
    expect(await count(`select count(*)::int as n from artist_availability`)).toBe(0)
    expect(await count(`select count(*)::int as n from availability_exceptions`)).toBe(0)
    expect(await count(`select count(*)::int as n from auth.users where email like '%@nr5studios.test'`)).toBe(0)
  })

  it('keeps services, terms, artists and real logins', async () => {
    const before = await count(`select count(*)::int as n from services`)
    await db.exec(cleanup)
    expect(await count(`select count(*)::int as n from services`)).toBe(before)
    expect(await count(`select count(*)::int as n from studio_settings where late_cancellation_percent = 50`)).toBe(1)
    const artists = (await db.query<{ slug: string; profile_id: string | null; specialties: string[] }>(
      `select slug, profile_id, specialties from artists order by sort_order`)).rows
    expect(artists.map((a) => a.slug)).toEqual(['shmoky', 'aj'])
    expect(artists.every((a) => a.profile_id === null)).toBe(true)
    expect(artists[1]!.specialties).toEqual(['Script', 'Lettering', 'Black & grey'])
    expect(await count(`select count(*)::int as n from auth.users where email = 'eier@nr5studios.no'`)).toBe(1)
    expect((await db.query<{ url: string }>(`select guardian_consent_form_url as url from studio_settings`)).rows[0]!.url).toBe('')
  })

  it('actually had test data to remove', async () => {
    expect(await count(`select count(*)::int as n from bookings`)).toBe(1)
    expect(await count(`select count(*)::int as n from notifications`)).toBeGreaterThan(0)
    expect(await count(`select count(*)::int as n from artist_availability`)).toBeGreaterThan(0)
    expect(await count(`select count(*)::int as n from auth.users where email like '%@nr5studios.test'`)).toBe(3)
  })
})
