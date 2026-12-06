import { portfolios as staticPortfolios, type PortfolioImage } from '@/data/portfolio'
import { resizeToJpeg } from '@/lib/resizeImage'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase'

const BUCKET = 'portfolio'
const FULL_SIZE = 1600
const THUMB_SIZE = 800

/** Demo data only on a developer's machine – same rule as the booking repository. */
const useStatic = import.meta.env.DEV && (!isSupabaseConfigured || import.meta.env.VITE_DATA_SOURCE === 'demo')

/** Storage path in the portfolio bucket, or a site path ('/gallery/…') for photos that shipped with the site. */
export const imageUrl = (path: string) =>
  path.startsWith('/') ? path : getSupabase().storage.from(BUCKET).getPublicUrl(path).data.publicUrl

interface Row {
  id: string
  artist_id: string
  image_path: string
  thumb_path: string
  alt_nb: string
  alt_en: string
  sort_order: number
}

const toImage = (r: Pick<Row, 'image_path' | 'thumb_path' | 'alt_nb' | 'alt_en'>): PortfolioImage => ({
  src: imageUrl(r.image_path),
  thumb: imageUrl(r.thumb_path),
  alt: { nb: r.alt_nb, en: r.alt_en || r.alt_nb },
})

/** Every visible artist's gallery, keyed by artist slug, in each artist's own order. */
export async function listPublicGalleries(): Promise<Record<string, PortfolioImage[]>> {
  if (useStatic) return staticPortfolios
  const { data, error } = await getSupabase()
    .from('portfolio_items')
    .select('image_path, thumb_path, alt_nb, alt_en, sort_order, artists!inner(slug, active)')
    .eq('artists.active', true)
    .order('sort_order')
    .order('created_at')
    .returns<(Row & { artists: { slug: string } })[]>()
  if (error) throw new Error(error.message)
  const galleries: Record<string, PortfolioImage[]> = {}
  for (const r of data) (galleries[r.artists.slug] ??= []).push(toImage(r))
  return galleries
}

// ---------------------------------------------------------------- dashboard

export interface GalleryPiece {
  id: string
  artistId: string
  imagePath: string
  thumbPath: string
  src: string
  thumb: string
  altNb: string
  altEn: string
  sortOrder: number
}

const toPiece = (r: Row): GalleryPiece => ({
  id: r.id,
  artistId: r.artist_id,
  imagePath: r.image_path,
  thumbPath: r.thumb_path,
  src: imageUrl(r.image_path),
  thumb: imageUrl(r.thumb_path),
  altNb: r.alt_nb,
  altEn: r.alt_en,
  sortOrder: r.sort_order,
})

const check = <T>({ data, error }: { data: T | null; error: { message: string } | null }): T => {
  if (error) throw new Error(error.message)
  return data as T
}

export async function listGallery(artistId: string): Promise<GalleryPiece[]> {
  const rows = check(
    await getSupabase()
      .from('portfolio_items')
      .select('id, artist_id, image_path, thumb_path, alt_nb, alt_en, sort_order')
      .eq('artist_id', artistId)
      .order('sort_order')
      .order('created_at')
      .returns<Row[]>(),
  )
  return rows.map(toPiece)
}

/**
 * Resizes the photo (large + thumbnail, EXIF stripped), uploads both to the
 * artist's folder and adds the piece at the top of the gallery.
 */
export async function addGalleryPiece(artistId: string, file: File, firstSortOrder: number): Promise<GalleryPiece> {
  const [full, thumb] = await Promise.all([resizeToJpeg(file, FULL_SIZE), resizeToJpeg(file, THUMB_SIZE, 0.78)])
  const id = crypto.randomUUID()
  const imagePath = `${artistId}/${id}.jpg`
  const thumbPath = `${artistId}/${id}-thumb.jpg`
  const storage = getSupabase().storage.from(BUCKET)
  for (const [path, blob] of [[imagePath, full], [thumbPath, thumb]] as const) {
    const { error } = await storage.upload(path, blob, { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' })
    if (error) {
      await storage.remove([imagePath, thumbPath])
      throw new Error(error.message)
    }
  }
  const { data, error } = await getSupabase()
    .from('portfolio_items')
    .insert({ artist_id: artistId, image_path: imagePath, thumb_path: thumbPath, sort_order: firstSortOrder - 1 })
    .select('id, artist_id, image_path, thumb_path, alt_nb, alt_en, sort_order')
    .single<Row>()
  if (error || !data) {
    await storage.remove([imagePath, thumbPath])
    throw new Error(error?.message ?? 'insert_failed')
  }
  return toPiece(data)
}

export async function updateGalleryText(id: string, altNb: string, altEn: string) {
  check(await getSupabase().from('portfolio_items').update({ alt_nb: altNb, alt_en: altEn }).eq('id', id).select('id').single())
}

/** Saves a new order: position in the list becomes sort_order. */
export async function saveGalleryOrder(pieces: GalleryPiece[]) {
  const sb = getSupabase()
  await Promise.all(
    pieces.map((p, i) => (p.sortOrder === i ? null : sb.from('portfolio_items').update({ sort_order: i }).eq('id', p.id).then(check))),
  )
}

export async function deleteGalleryPiece(piece: GalleryPiece) {
  check(await getSupabase().from('portfolio_items').delete().eq('id', piece.id).select('id').single())
  // Uploaded files are removed too; photos that shipped with the website stay in /public.
  const uploaded = [piece.imagePath, piece.thumbPath].filter((p) => !p.startsWith('/'))
  if (uploaded.length) await getSupabase().storage.from(BUCKET).remove(uploaded)
}
