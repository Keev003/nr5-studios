// @vitest-environment node
import { ARTISTS, as, createTestDb, USERS, type TestDb } from './db'

let db: TestDb
beforeEach(async () => {
  db = await createTestDb()
}, 30_000)

const add = (artistId: string, n = 1) =>
  db.query(
    `insert into portfolio_items (artist_id, image_path, thumb_path, alt_nb, sort_order) values ($1, $2, $3, 'Ny tatovering', 100) returning id`,
    [artistId, `${artistId}/${n}.jpg`, `${artistId}/${n}-thumb.jpg`],
  )
const count = async (artistId: string) =>
  Number((await db.query<{ n: string }>(`select count(*) as n from portfolio_items where artist_id = $1`, [artistId])).rows[0]!.n)

describe('artist galleries', () => {
  it('the photos that were on the website are already in the galleries', async () => {
    expect(await count(ARTISTS.shmoky)).toBe(20)
    expect(await count(ARTISTS.aj)).toBe(17)
    const first = (await db.query(`select image_path, alt_nb from portfolio_items where artist_id = $1 order by sort_order limit 1`, [ARTISTS.shmoky])).rows[0]
    expect(first).toMatchObject({ image_path: '/gallery/shmoky/01.jpg' })
  })

  it('visitors see galleries of visible artists only, and cannot change them', async () => {
    await as(db, null, async () => {
      expect((await db.query('select id from portfolio_items')).rows).toHaveLength(37)
      await expect(add(ARTISTS.shmoky)).rejects.toThrow()
    })
    await db.exec(`update artists set active = false where id = '${ARTISTS.aj}'`)
    await as(db, null, async () => expect((await db.query('select id from portfolio_items')).rows).toHaveLength(20))
    // The hidden artist still sees and edits their own gallery.
    await as(db, USERS.aj, async () => expect(Number((await db.query<{ n: string }>('select count(*) as n from portfolio_items')).rows[0]!.n)).toBe(37))
  })

  it('an artist edits only their own gallery', async () => {
    await as(db, USERS.aj, async () => {
      await add(ARTISTS.aj)
      await expect(add(ARTISTS.shmoky)).rejects.toThrow()
      await db.query(`update portfolio_items set alt_nb = 'Endret' where artist_id = $1`, [ARTISTS.shmoky])
      await db.query(`delete from portfolio_items where artist_id = $1`, [ARTISTS.shmoky])
      // Cannot move a piece to another artist.
      await expect(db.query(`update portfolio_items set artist_id = $1 where artist_id = $2`, [ARTISTS.shmoky, ARTISTS.aj])).rejects.toThrow()
    })
    expect(await count(ARTISTS.aj)).toBe(18)
    expect(await count(ARTISTS.shmoky)).toBe(20)
    expect((await db.query(`select count(*)::int as n from portfolio_items where alt_nb = 'Endret'`)).rows[0]).toEqual({ n: 0 })

    await as(db, USERS.aj, () => db.query(`delete from portfolio_items where artist_id = $1`, [ARTISTS.aj]))
    expect(await count(ARTISTS.aj)).toBe(0)
  })

  it('admins edit every gallery', async () => {
    await as(db, USERS.admin, async () => {
      await add(ARTISTS.shmoky)
      await db.query(`update portfolio_items set sort_order = 0 where artist_id = $1 and sort_order = 100`, [ARTISTS.shmoky])
    })
    expect(await count(ARTISTS.shmoky)).toBe(21)
  })

  it('gallery photos go in the artist’s own folder of the public bucket', async () => {
    const upload = (name: string) => db.query(`insert into storage.objects (bucket_id, name) values ('portfolio', $1)`, [name])
    await as(db, USERS.aj, async () => {
      await upload(`${ARTISTS.aj}/a.jpg`)
      await expect(upload(`${ARTISTS.shmoky}/a.jpg`)).rejects.toThrow()
    })
    await as(db, null, async () => expect(upload(`${ARTISTS.aj}/b.jpg`)).rejects.toThrow())
    const bucket = (await db.query(`select public from storage.buckets where id = 'portfolio'`)).rows[0]
    expect(bucket).toEqual({ public: true })
  })
})
