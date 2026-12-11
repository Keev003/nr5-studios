import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { Alert, Button, ButtonLink, Card, Checkbox, Container, Spinner } from '@/components/ui'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useI18n } from '@/i18n/useI18n'
import { studio } from '@/lib/config'
import { formatPrice, formatStudioDateLong, formatStudioTime } from '@/lib/time'
import { cancelBooking, CancellationError, getCancellationInfo, type CancellationInfo } from '@/services/cancellationApi'

type State =
  | { kind: 'loading' }
  | { kind: 'invalid' }
  | { kind: 'ready'; info: CancellationInfo }
  | { kind: 'done'; info: CancellationInfo; feePercent: number; feeNok: number }

/** Page behind the «Avbestill timen» link in the customer's emails: /avbestill/:token */
export default function CancelBookingPage() {
  const { token = '' } = useParams()
  const { t, lang } = useI18n()
  const c = t.cancelPage
  usePageTitle(c.title)

  const [state, setState] = useState<State>({ kind: 'loading' })
  const [acceptFee, setAcceptFee] = useState(false)
  const [showFeeError, setShowFeeError] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(
    () =>
      getCancellationInfo(token).then(
        (info) => setState({ kind: 'ready', info }),
        () => setState({ kind: 'invalid' }),
      ),
    [token],
  )
  useEffect(() => {
    void load()
  }, [load])

  if (state.kind === 'loading') {
    return (
      <Container className="flex max-w-2xl justify-center py-24" role="status">
        <Spinner />
        <span className="sr-only">{c.loading}</span>
      </Container>
    )
  }

  if (state.kind === 'invalid') {
    return (
      <Container className="max-w-2xl py-16 sm:py-24">
        <h1 className="text-4xl font-bold uppercase leading-[0.95] sm:text-5xl">{c.title}</h1>
        <Alert tone="error" className="mt-8">{c.invalid}</Alert>
      </Container>
    )
  }

  const { info } = state
  const when = `${formatStudioDateLong(info.startsAt, lang)}, ${formatStudioTime(info.startsAt)}–${formatStudioTime(info.endsAt)}`
  const hasFee = info.feePercent > 0
  const feeAmount = formatPrice(info.feeNok, lang)

  const summary = (
    <Card className="mt-8">
      <dl className="grid gap-4 p-6 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted">{t.success.artist}</dt>
          <dd className="font-medium">{info.artistName}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{t.success.service}</dt>
          <dd className="font-medium" lang="en">{info.serviceName}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-muted">{t.success.dateTime}</dt>
          <dd className="font-medium first-letter:uppercase">{when}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{c.reference}</dt>
          <dd className="font-mono font-semibold tracking-wider">{info.reference}</dd>
        </div>
      </dl>
    </Card>
  )

  if (state.kind === 'done') {
    return (
      <Container className="max-w-2xl py-16 sm:py-24">
        <div className="text-center">
          <CheckCircle2 className="mx-auto size-16 text-olive" strokeWidth={1.5} aria-hidden />
          <h1 className="mt-6 text-4xl font-bold uppercase leading-[0.95] sm:text-5xl">{c.doneTitle}</h1>
          <p className="mt-4 text-muted">{c.doneText}</p>
        </div>
        {summary}
        {state.feePercent > 0 && (
          <Alert tone="warning" className="mt-6">{c.doneFee(state.feePercent, formatPrice(state.feeNok, lang))}</Alert>
        )}
        <div className="mt-8 flex justify-center">
          <ButtonLink to="/booking" size="lg">{c.bookAgain}</ButtonLink>
        </div>
      </Container>
    )
  }

  const submit = async () => {
    if (hasFee && !acceptFee) {
      setShowFeeError(true)
      return
    }
    setSubmitting(true)
    setNotice(null)
    try {
      const result = await cancelBooking(token, hasFee && acceptFee)
      setState({ kind: 'done', info, ...result })
    } catch (e) {
      const code = e instanceof CancellationError ? e.code : 'network'
      if (code === 'fee_not_accepted') {
        // A deadline passed while the page was open: show the new fee and ask again.
        setAcceptFee(false)
        setNotice(c.feeChanged)
        await load()
      } else if (code === 'not_cancellable' || code === 'not_found') {
        await load()
      } else {
        setNotice(c.error)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Container className="max-w-2xl py-16 sm:py-24">
      <h1 className="text-4xl font-bold uppercase leading-[0.95] sm:text-5xl">{c.title}</h1>
      {summary}

      {!info.cancellable ? (
        <Alert tone="info" className="mt-6">
          {info.status === 'cancelled' ? c.alreadyCancelled : c.notCancellable(studio.email)}
        </Alert>
      ) : (
        <>
          {notice && <Alert tone="warning" className="mt-6">{notice}</Alert>}
          {hasFee ? (
            <Alert tone="warning" title={c.feeTitle} className="mt-6">
              <p>{c.feeText(info.feePercent, feeAmount, info.feePercent === 100 ? info.lateHours : info.freeUntilHours)}</p>
              <Checkbox
                className="mt-4"
                checked={acceptFee}
                onChange={(e) => {
                  setAcceptFee(e.target.checked)
                  if (e.target.checked) setShowFeeError(false)
                }}
                error={showFeeError ? c.feeRequired : undefined}
                label={<span className="font-medium text-ink">{c.feeAccept(info.feePercent)}</span>}
              />
            </Alert>
          ) : (
            <Alert tone="info" className="mt-6">{c.free(info.freeUntilHours)}</Alert>
          )}
          <p className="mt-4 text-sm">
            <Link to="/vilkar" target="_blank" className="font-medium text-olive underline underline-offset-4">
              {t.booking.readTerms}
            </Link>
          </p>
          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <ButtonLink to="/" variant="outline" size="lg">{c.keep}</ButtonLink>
            <Button variant="danger" size="lg" loading={submitting} onClick={submit}>{c.confirm}</Button>
          </div>
        </>
      )}
    </Container>
  )
}
