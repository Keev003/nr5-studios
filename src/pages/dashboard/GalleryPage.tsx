import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Trash2 } from 'lucide-react'
import { Alert, Button, Card, InputField, Modal, Spinner } from '@/components/ui'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { galleryLinkFor } from '@/data/portfolio'
import { useDashboard } from '@/hooks/useDashboard'
import { useToast } from '@/hooks/useToast'
import {
  addGalleryPiece,
  deleteGalleryPiece,
  listGallery,
  saveGalleryOrder,
  updateGalleryText,
  type GalleryPiece,
} from '@/services/portfolioApi'

const MAX_UPLOAD_BYTES = 30 * 1024 * 1024

export default function GalleryPage() {
  const { editArtist, isAdmin } = useDashboard()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pieces, setPieces] = useState<GalleryPiece[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [toDelete, setToDelete] = useState<GalleryPiece | null>(null)
  const [deleting, setDeleting] = useState(false)
  const artistId = editArtist?.id

  const reload = useCallback(async () => {
    if (!artistId) return
    try {
      setPieces(await listGallery(artistId))
      setError(null)
    } catch {
      setError('Prøv å laste siden på nytt.')
    }
  }, [artistId])

  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- show the spinner while another artist's gallery loads */
    setPieces(null)
    void reload()
  }, [reload])

  if (!editArtist) return <Alert tone="info">Denne kontoen er ikke koblet til en artist.</Alert>

  const upload = async (files: File[]) => {
    if (!files.length || !pieces) return
    const usable = files.filter((f) => f.type.startsWith('image/') && f.size <= MAX_UPLOAD_BYTES)
    if (usable.length < files.length) toast.error('Noen filer ble hoppet over: bare bilder på maks 30 MB.')
    let first = pieces[0]?.sortOrder ?? 0
    let failed = 0
    setProgress({ done: 0, total: usable.length })
    // Newest first: each new photo goes to the top, so the last one chosen ends up first.
    for (const [i, file] of usable.entries()) {
      try {
        const piece = await addGalleryPiece(editArtist.id, file, first)
        first = piece.sortOrder
        setPieces((p) => (p ? [piece, ...p] : [piece]))
      } catch {
        failed++
      }
      setProgress({ done: i + 1, total: usable.length })
    }
    setProgress(null)
    if (failed) toast.error(`${failed} bilde${failed > 1 ? 'r' : ''} kunne ikke lastes opp. Bruk JPG eller PNG.`)
    else if (usable.length) toast.success(usable.length === 1 ? 'Bildet er lagt til i galleriet.' : `${usable.length} bilder er lagt til i galleriet.`)
  }

  const move = async (index: number, delta: number) => {
    if (!pieces) return
    const next = [...pieces]
    const [piece] = next.splice(index, 1)
    next.splice(index + delta, 0, piece!)
    setPieces(next)
    try {
      await saveGalleryOrder(next)
      setPieces(next.map((p, i) => ({ ...p, sortOrder: i })))
    } catch {
      toast.error('Kunne ikke lagre rekkefølgen.')
      void reload()
    }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await deleteGalleryPiece(toDelete)
      setPieces((p) => p?.filter((x) => x.id !== toDelete.id) ?? null)
      toast.success('Bildet er fjernet fra galleriet.')
      setToDelete(null)
    } catch {
      toast.error('Kunne ikke fjerne bildet.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Galleri"
        intro={
          isAdmin
            ? `Du redigerer galleriet til ${editArtist.name}. Bytt artist i menyen.`
            : 'Bildene vises på nettsiden under «Se galleri», i den rekkefølgen du velger.'
        }
        actions={
          <>
            <a
              href={galleryLinkFor(editArtist.slug)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-ink hover:bg-ink/5"
            >
              <ExternalLink className="size-4" aria-hidden /> Se på nettsiden
            </a>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              aria-label="Velg bilder til galleriet"
              onChange={(e) => {
                void upload([...(e.target.files ?? [])])
                e.target.value = ''
              }}
            />
            <Button loading={!!progress} disabled={!pieces} onClick={() => fileRef.current?.click()}>
              <ImagePlus className="size-4" aria-hidden /> Legg til bilder
            </Button>
          </>
        }
      />

      {progress && (
        <Alert tone="info" className="mb-6">
          Laster opp {Math.min(progress.done + 1, progress.total)} av {progress.total} … Bildene gjøres mindre og posisjonsdata fjernes før opplasting.
        </Alert>
      )}
      {error && <Alert tone="error" title="Kunne ikke hente galleriet" className="mb-6">{error}</Alert>}

      {!pieces && !error ? (
        <Spinner />
      ) : pieces && pieces.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-display text-2xl">Galleriet er tomt</p>
          <p className="mt-2 text-muted">Legg til bilder av arbeidet ditt. «Se galleri»-knappen vises på nettsiden så snart det er minst ett bilde.</p>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {pieces?.map((piece, i) => (
            <li key={piece.id}>
              <PieceCard
                piece={piece}
                position={i + 1}
                isFirst={i === 0}
                isLast={i === pieces.length - 1}
                onMove={(delta) => void move(i, delta)}
                onDelete={() => setToDelete(piece)}
                onSaved={(altNb, altEn) => setPieces((p) => p?.map((x) => (x.id === piece.id ? { ...x, altNb, altEn } : x)) ?? null)}
              />
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Fjerne bildet fra galleriet?"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)}>Avbryt</Button>
            <Button variant="danger" loading={deleting} onClick={() => void confirmDelete()}>Fjern bildet</Button>
          </>
        }
      >
        {toDelete && <img src={toDelete.thumb} alt="" className="mx-auto max-h-64 rounded-lg" />}
        <p className="mt-4 text-sm text-muted">Bildet forsvinner fra nettsiden med en gang. Dette kan ikke angres.</p>
      </Modal>
    </>
  )
}

function PieceCard({
  piece,
  position,
  isFirst,
  isLast,
  onMove,
  onDelete,
  onSaved,
}: {
  piece: GalleryPiece
  position: number
  isFirst: boolean
  isLast: boolean
  onMove: (delta: number) => void
  onDelete: () => void
  onSaved: (altNb: string, altEn: string) => void
}) {
  const toast = useToast()
  const [altNb, setAltNb] = useState(piece.altNb)
  const [altEn, setAltEn] = useState(piece.altEn)
  const [saving, setSaving] = useState(false)
  const changed = altNb.trim() !== piece.altNb || altEn.trim() !== piece.altEn

  const save = async () => {
    setSaving(true)
    try {
      await updateGalleryText(piece.id, altNb.trim(), altEn.trim())
      onSaved(altNb.trim(), altEn.trim())
      toast.success('Beskrivelsen er lagret.')
    } catch {
      toast.error('Kunne ikke lagre beskrivelsen.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="relative bg-ink/5">
        <img src={piece.thumb} alt={piece.altNb || `Bilde ${position}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
        <span className="absolute left-3 top-3 rounded-full bg-paper/90 px-2.5 py-0.5 text-xs font-medium">{position}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <InputField
          label="Beskrivelse"
          value={altNb}
          maxLength={200}
          onChange={(e) => setAltNb(e.target.value)}
          hint="Hva bildet viser, f.eks. «Rose i fine line på underarmen». Leses opp for synshemmede."
        />
        <InputField label="English description" value={altEn} maxLength={200} onChange={(e) => setAltEn(e.target.value)} hint="Valgfritt. Tom = norsk tekst brukes." />
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" variant="ghost" disabled={isFirst} onClick={() => onMove(-1)} aria-label={`Flytt bilde ${position} fremover`}>
            <ArrowUp className="size-4" aria-hidden />
          </Button>
          <Button size="sm" variant="ghost" disabled={isLast} onClick={() => onMove(1)} aria-label={`Flytt bilde ${position} bakover`}>
            <ArrowDown className="size-4" aria-hidden />
          </Button>
          <Button size="sm" variant="ghost" onClick={onDelete} aria-label={`Fjern bilde ${position}`} className="text-danger">
            <Trash2 className="size-4" aria-hidden />
          </Button>
          <Button size="sm" className="ml-auto" disabled={!changed} loading={saving} onClick={() => void save()}>Lagre</Button>
        </div>
      </div>
    </Card>
  )
}
