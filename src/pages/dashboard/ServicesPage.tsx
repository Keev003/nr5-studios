import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Alert, Button, Card, InputField, SelectField, Spinner, TextareaField } from '@/components/ui'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { useDashboard } from '@/hooks/useDashboard'
import { useToast } from '@/hooks/useToast'
import { formatDuration } from '@/lib/time'
import { getArtistPrices, listAllServices, saveArtistPrices, saveService } from '@/services/dashboardApi'
import type { ServiceRow } from '@/types/dashboard'

const DURATIONS = Array.from({ length: 48 }, (_, i) => (i + 1) * 15)
const MAX_PRICE = 1_000_000

const slugify = (s: string) =>
  s.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

/** Whole kroner, 0 or more; anything else (including an empty field) is null. */
const parsePrice = (text: string): number | null => {
  const t = text.trim()
  if (!/^\d+$/.test(t)) return null
  const n = Number(t)
  return n <= MAX_PRICE ? n : null
}

/**
 * Price field kept as text while typing, so it can be emptied – a number
 * field bound to a number would put the 0 straight back.
 */
function PriceInput({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  const invalid = parsePrice(value) === null
  return (
    <InputField
      label={label}
      inputMode="numeric"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
      error={invalid ? 'Skriv en pris i hele kroner (0 = gratis)' : undefined}
      hint={invalid ? undefined : hint}
    />
  )
}

// ---------------------------------------------------------------- own prices

function ArtistPrices({ artistId, artistName, services }: { artistId: string; artistName: string; services: ServiceRow[] }) {
  const toast = useToast()
  const [saved, setSaved] = useState<Record<string, string> | null>(null)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    getArtistPrices(artistId).then(
      (prices) => {
        if (!active) return
        // An artist without a price for a service starts from the studio's standard price.
        const text = Object.fromEntries(services.map((s) => [s.id, String(prices[s.id] ?? s.priceNok)]))
        setSaved(text)
        setDraft(text)
        setError(null)
      },
      () => active && setError('Kunne ikke hente prisene. Prøv å laste siden på nytt.'),
    )
    return () => {
      active = false
    }
  }, [artistId, services])

  if (error) return <Alert tone="error">{error}</Alert>
  if (!saved) return <Spinner />

  const changed = services.filter((s) => draft[s.id] !== saved[s.id])
  const invalid = services.some((s) => parsePrice(draft[s.id] ?? '') === null)

  const save = async () => {
    setSaving(true)
    try {
      await saveArtistPrices(artistId, Object.fromEntries(changed.map((s) => [s.id, parsePrice(draft[s.id]!)!])))
      const normalised = Object.fromEntries(services.map((s) => [s.id, String(parsePrice(draft[s.id]!))]))
      setSaved(normalised)
      setDraft(normalised)
      toast.success('Prisene er lagret.')
    } catch {
      toast.error('Kunne ikke lagre prisene.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-2xl">Priser – {artistName}</h2>
      <p className="mt-1 text-sm text-muted">Kundene ser disse prisene når de booker hos {artistName}. Andre artister har sine egne priser.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <PriceInput
            key={s.id}
            label={`${s.name}${s.active ? '' : ' (skjult)'} – kr`}
            value={draft[s.id] ?? ''}
            onChange={(v) => setDraft((d) => ({ ...d, [s.id]: v }))}
            hint={formatDuration(s.durationMinutes)}
          />
        ))}
      </div>
      <div className="mt-5 flex items-center justify-end gap-3">
        {changed.length > 0 && <span className="text-sm text-warning">Ulagrede endringer</span>}
        <Button variant="ghost" disabled={!changed.length || saving} onClick={() => setDraft(saved)}>Angre</Button>
        <Button onClick={() => void save()} loading={saving} disabled={!changed.length || invalid}>Lagre priser</Button>
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------- services (admin)

function ServiceEditor({ service, onSaved }: { service: ServiceRow | Omit<ServiceRow, 'id'>; onSaved: () => void }) {
  const toast = useToast()
  const [draft, setDraft] = useState(service)
  const [priceText, setPriceText] = useState(String(service.priceNok))
  const [saving, setSaving] = useState(false)
  const price = parsePrice(priceText)
  const dirty = JSON.stringify(draft) !== JSON.stringify(service) || price !== service.priceNok
  const isNew = !('id' in service)
  const invalid = !draft.name.trim() || price === null
  const set = <K extends keyof ServiceRow>(key: K, value: ServiceRow[K]) => setDraft((d) => ({ ...d, [key]: value }))

  const save = async () => {
    if (price === null) return
    setSaving(true)
    try {
      await saveService({ ...draft, priceNok: price, slug: isNew ? slugify(draft.name) : draft.slug })
      toast.success(`«${draft.name}» er lagret.`)
      onSaved()
    } catch {
      toast.error('Kunne ikke lagre tjenesten. Finnes navnet allerede?')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField label="Navn (vises på engelsk)" value={draft.name} onChange={(e) => set('name', e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <PriceInput label="Standardpris (kr)" value={priceText} onChange={setPriceText} hint="Startpris for nye artister" />
          <SelectField label="Varighet" value={draft.durationMinutes} onChange={(e) => set('durationMinutes', Number(e.target.value))}>
            {DURATIONS.map((m) => <option key={m} value={m}>{formatDuration(m)}</option>)}
          </SelectField>
        </div>
        <TextareaField label="Beskrivelse (vises på engelsk)" rows={2} className="sm:col-span-2" value={draft.description} onChange={(e) => set('description', e.target.value)} />
        <InputField label="Visningstekst for varighet (valgfritt)" placeholder="F.eks. 1–2 timer" value={draft.durationLabel ?? ''} onChange={(e) => set('durationLabel', e.target.value || null)} hint="Erstatter den beregnede varigheten på nettsiden" />
        <label className="flex items-center gap-3 self-end pb-3">
          <input type="checkbox" className="size-5 accent-olive" checked={draft.active} onChange={(e) => set('active', e.target.checked)} />
          <span className="text-sm font-medium">Kan bookes på nettsiden</span>
        </label>
      </div>
      <div className="mt-4 flex items-center justify-end gap-3">
        {dirty && !isNew && <span className="text-sm text-warning">Ulagrede endringer</span>}
        {!isNew && (
          <Button variant="ghost" disabled={!dirty || saving} onClick={() => { setDraft(service); setPriceText(String(service.priceNok)) }}>
            Angre
          </Button>
        )}
        <Button onClick={() => void save()} loading={saving} disabled={(!dirty && !isNew) || invalid}>{isNew ? 'Opprett tjeneste' : 'Lagre'}</Button>
      </div>
    </Card>
  )
}

export default function ServicesPage() {
  const { editArtist, isAdmin } = useDashboard()
  const [services, setServices] = useState<ServiceRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    listAllServices().then(
      (rows) => active && setServices(rows),
      (e: unknown) => active && setError(e instanceof Error ? e.message : String(e)),
    )
    return () => {
      active = false
    }
  }, [version])

  const reload = () => {
    setAdding(false)
    setVersion((v) => v + 1)
  }

  return (
    <>
      <PageHeader
        title="Tjenester og priser"
        intro={
          isAdmin && editArtist
            ? `Du ser prisene til ${editArtist.name}. Bytt artist i menyen. Bookinger som allerede er gjort, beholder prisen de ble booket med.`
            : 'Her setter du dine egne priser. Endringer vises på nettsiden med en gang; bookinger som allerede er gjort, beholder prisen de ble booket med.'
        }
      />
      {error && <Alert tone="error">{error}</Alert>}
      {!services && !error && <Spinner />}
      {services && (
        <div className="space-y-10">
          {editArtist ? (
            <ArtistPrices artistId={editArtist.id} artistName={editArtist.name} services={services} />
          ) : (
            <Alert tone="info">Denne kontoen er ikke koblet til en artist.</Alert>
          )}

          {isAdmin && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl">Tjenester</h2>
                  <p className="mt-1 text-sm text-muted">
                    Navn, varighet og hva som kan bookes gjelder alle artister. Standardprisen er startprisen nye artister får; den endrer ikke prisene artistene allerede har.
                  </p>
                </div>
                {!adding && <Button onClick={() => setAdding(true)}><Plus className="size-4" aria-hidden /> Ny tjeneste</Button>}
              </div>
              {adding && (
                <ServiceEditor
                  service={{ slug: '', name: '', description: '', priceNok: 0, durationMinutes: 60, durationLabel: null, sortOrder: services.length + 1, active: true }}
                  onSaved={reload}
                />
              )}
              {services.map((s) => <ServiceEditor key={`${s.id}-${version}`} service={s} onSaved={reload} />)}
            </section>
          )}
        </div>
      )}
    </>
  )
}
