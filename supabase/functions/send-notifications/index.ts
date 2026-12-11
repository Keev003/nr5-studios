// Sends queued booking emails (with calendar invitations) via Resend.
//
// The database queues a row in `notifications` whenever a booking is created,
// confirmed, cancelled or moved. This function claims due rows, builds the
// email and .ics file, sends it, and records the result. Failed sends are
// retried with back-off; Resend's Idempotency-Key stops a retry from being
// delivered twice. Anyone may trigger it – it only ever sends what is queued.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY        required
//   EMAIL_FROM            e.g. "NR.5 Studios <booking@nr5studios.no>" (default: Resend test sender)
//   EMAIL_TEST_RECIPIENT  optional: deliver *every* email here instead (Resend test mode)
//   SITE_URL              e.g. https://nr5studios.no (links in emails)
import { createClient } from 'npm:@supabase/supabase-js@2.118.0'

// ----------------------------------------------------------------- studio info
// Mirrors src/lib/config.ts.
export const STUDIO = {
  name: 'NR.5 Studios',
  address: 'Ammerudveien 22, 0958 Oslo',
  email: 'contact@nr5studios.no',
  instagram: 'https://www.instagram.com/nr5studios/',
  timeZone: 'Europe/Oslo',
}

// ----------------------------------------------------------------- types
export type Lang = 'nb' | 'en'
export type Kind = 'booking_received' | 'booking_confirmed' | 'booking_cancelled' | 'booking_changed'
export type Recipient = 'customer' | 'artist'
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show'

export interface Notification {
  id: string
  booking_id: string
  kind: Kind
  recipient: Recipient
  previous_status: BookingStatus | null
  calendar_sequence: number
  attempts: number
}

export interface BookingDetails {
  reference: string
  status: BookingStatus
  language: Lang
  serviceName: string
  priceNok: number
  startsAt: string
  endsAt: string
  customerName: string
  customerEmail: string
  customerPhone: string
  /** Null for bookings made before the address became required. */
  customerAddress: string | null
  customerPostalCode: string | null
  customerCity: string | null
  tattooPlacement: string
  tattooDescription: string
  /** Private storage path of the customer's reference image, if any. */
  referenceImagePath: string | null
  requiresGuardianConsent: boolean
  cancellationReason: string | null
  /** Secret for the customer's «cancel appointment» link (null before the feature existed). */
  cancelToken: string | null
  cancelledByCustomer: boolean
  /** Percent of the price the customer's own cancellation costs. */
  cancellationFeePercent: number | null
  artistName: string
  artistEmail: string | null
}

export interface Settings {
  cancellationDeadlineHours: number
  lateCancellationHours: number
  lateCancellationPercent: number
  guardianConsentFormUrl: string
}

export interface Email {
  to: string
  subject: string
  html: string
  /** Storage path of an image to attach (the customer's own reference image). */
  attachImage?: string | null
  text: string
  ics: { content: string; method: 'REQUEST' | 'CANCEL' } | null
}

// ----------------------------------------------------------------- calendar (.ics)
// Same rules as src/lib/ics.ts, plus METHOD/ATTENDEE so mail clients show it as an invitation.
const pad = (n: number) => String(n).padStart(2, '0')
export const icsDate = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
export const icsEscape = (v: string) => v.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

export function foldLine(line: string): string {
  const enc = new TextEncoder()
  if (enc.encode(line).length <= 75) return line
  const parts: string[] = []
  let current = ''
  let limit = 75
  for (const ch of line) {
    if (enc.encode(current + ch).length > limit) {
      parts.push(current)
      current = ''
      limit = 74
    }
    current += ch
  }
  parts.push(current)
  return parts.join('\r\n ')
}

export function buildInvite(opts: {
  method: 'REQUEST' | 'CANCEL'
  uid: string
  sequence: number
  title: string
  description: string
  startsAt: Date
  endsAt: Date
  organizerEmail: string
  attendeeEmail: string
  now?: Date
}): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nr5 Studios//Booking//NO',
    'CALSCALE:GREGORIAN',
    `METHOD:${opts.method}`,
    'BEGIN:VEVENT',
    `UID:${opts.uid}`,
    `SEQUENCE:${opts.sequence}`,
    `DTSTAMP:${icsDate(opts.now ?? new Date())}`,
    `DTSTART:${icsDate(opts.startsAt)}`,
    `DTEND:${icsDate(opts.endsAt)}`,
    `SUMMARY:${icsEscape(opts.title)}`,
    `DESCRIPTION:${icsEscape(opts.description)}`,
    `LOCATION:${icsEscape(`${STUDIO.name}, ${STUDIO.address}`)}`,
    `STATUS:${opts.method === 'CANCEL' ? 'CANCELLED' : 'CONFIRMED'}`,
    `ORGANIZER;CN=${icsEscape(STUDIO.name)}:mailto:${opts.organizerEmail}`,
    `ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=FALSE:mailto:${opts.attendeeEmail}`,
    ...(opts.method === 'REQUEST'
      ? ['BEGIN:VALARM', 'TRIGGER:-PT24H', 'ACTION:DISPLAY', 'DESCRIPTION:Påminnelse', 'END:VALARM']
      : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(foldLine).join('\r\n') + '\r\n'
}

// ----------------------------------------------------------------- email content
const fmtDate = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'nb-NO', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: STUDIO.timeZone,
  }).format(new Date(iso))
const fmtTime = (iso: string) =>
  new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: STUDIO.timeZone }).format(new Date(iso))
const fmtPrice = (nok: number, lang: Lang) =>
  nok === 0 ? (lang === 'en' ? 'Free' : 'Gratis') : lang === 'en' ? `NOK ${nok.toLocaleString('en-GB')}` : `${nok.toLocaleString('nb-NO')} kr`
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

interface Content {
  subject: string
  heading: string
  intro: string[]
  rows: [string, string][]
  /** A second table, e.g. «what you sent us» in the customer's receipt. */
  details?: { heading: string; rows: [string, string][] } | null
  notes: string[]
  link?: { label: string; href: string } | null
  /** The customer's own «cancel appointment» button, shown under the main one. */
  cancelLink?: { label: string; href: string } | null
  ics: 'REQUEST' | 'CANCEL' | null
}

/** Decides what each recipient is told for each event. Pure, so it can be unit-tested. */
export function composeContent(n: Notification, b: BookingDetails, s: Settings, siteUrl: string): Content {
  const lang: Lang = n.recipient === 'customer' ? b.language : 'nb'
  const en = lang === 'en'
  const when = `${capitalize(fmtDate(b.startsAt, lang))}, ${fmtTime(b.startsAt)}–${fmtTime(b.endsAt)}`
  const shortWhen = `${fmtDate(b.startsAt, lang)} ${fmtTime(b.startsAt)}`
  const pending = b.status === 'pending'
  const wasConfirmed = n.previous_status === 'confirmed'
  // Every booking starts as a request; turning one down before it was accepted is a decline.
  const declined = n.kind === 'booking_cancelled' && n.previous_status === 'pending' && !b.cancelledByCustomer

  if (n.recipient === 'customer') {
    const rows: [string, string][] = [
      [en ? 'Reference' : 'Referanse', b.reference],
      [en ? 'Artist' : 'Artist', b.artistName],
      [en ? 'Service' : 'Tjeneste', b.serviceName],
      [en ? 'Time' : 'Tid', when],
      [en ? 'Estimated price' : 'Estimert pris', fmtPrice(b.priceNok, lang)],
      [en ? 'Address' : 'Adresse', `${STUDIO.name}, ${STUDIO.address}`],
    ]
    const terms = en
      ? `Cancellation: free until ${s.cancellationDeadlineHours} hours before. Between ${s.cancellationDeadlineHours} and ${s.lateCancellationHours} hours before, ${s.lateCancellationPercent}% of the agreed amount is invoiced; less than ${s.lateCancellationHours} hours before or no-show, 100%.`
      : `Avbestilling: gratis frem til ${s.cancellationDeadlineHours} timer før. Mellom ${s.cancellationDeadlineHours} og ${s.lateCancellationHours} timer før faktureres ${s.lateCancellationPercent} % av avtalt beløp; under ${s.lateCancellationHours} timer før eller ved manglende oppmøte 100 %.`
    const contact = en ? `Questions? Email us at ${STUDIO.email}.` : `Spørsmål? Send en e-post til ${STUDIO.email}.`
    const firstName = b.customerName.split(' ')[0]
    const cancelLink = b.cancelToken
      ? { label: en ? 'Cancel appointment' : 'Avbestill timen', href: `${siteUrl}/avbestill/${b.cancelToken}` }
      : null
    const feeNok = Math.round((b.priceNok * (b.cancellationFeePercent ?? 0)) / 100)
    // A receipt of everything the customer filled in, so they can check it.
    const address = [b.customerAddress, [b.customerPostalCode, b.customerCity].filter(Boolean).join(' ')].filter(Boolean).join(', ')
    const yourDetails = {
      heading: en ? 'What you sent us' : 'Dette sendte du oss',
      rows: [
        [en ? 'Name' : 'Navn', b.customerName],
        [en ? 'Email' : 'E-post', b.customerEmail],
        [en ? 'Phone' : 'Telefon', b.customerPhone],
        ...(address ? [[en ? 'Address' : 'Adresse', address]] : []),
        [en ? 'Placement' : 'Plassering', b.tattooPlacement],
        [en ? 'Your idea' : 'Idéen din', b.tattooDescription],
        [en ? 'Reference image' : 'Referansebilde', b.referenceImagePath ? (en ? 'Attached to this email' : 'Vedlagt denne e-posten') : (en ? 'None' : 'Ingen')],
      ] as [string, string][],
    }

    switch (n.kind) {
      case 'booking_received':
        if (pending) {
          return {
            subject: en
              ? `Booking received – awaiting confirmation (${b.reference})`
              : `Booking mottatt – venter på bekreftelse (${b.reference})`,
            heading: en ? 'Booking received – awaiting confirmation' : 'Booking mottatt – venter på bekreftelse',
            intro: [
              en ? `Hi ${firstName}, thank you for your booking. We have received it.` : `Hei ${firstName}, takk for bookingen. Vi har mottatt den.`,
              en
                ? `Your booking is awaiting confirmation from ${b.artistName}. The time is held for you in the meantime. You will receive a new email with a calendar invitation once it is confirmed – or a reason if ${b.artistName} cannot take it.`
                : `Bookingen din venter på bekreftelse fra ${b.artistName}. Tiden er holdt av til deg så lenge. Du får en ny e-post med kalenderinvitasjon når den er bekreftet – eller en begrunnelse hvis ${b.artistName} ikke kan ta den.`,
              ...(b.requiresGuardianConsent
                ? [en
                    ? 'Because you are under the age limit, the studio also needs signed consent from a parent or guardian.'
                    : 'Fordi du er under aldersgrensen, trenger studioet også signert samtykke fra foresatte.']
                : []),
            ],
            rows: [[en ? 'Status' : 'Status', en ? `Awaiting confirmation from ${b.artistName}` : `Venter på bekreftelse fra ${b.artistName}`], ...rows],
            details: yourDetails,
            cancelLink,
            notes: !b.requiresGuardianConsent || s.guardianConsentFormUrl
              ? [contact]
              : [en ? 'The studio will email you the consent form.' : 'Studioet sender deg samtykkeskjemaet på e-post.', contact],
            link: b.requiresGuardianConsent && s.guardianConsentFormUrl
              ? { label: en ? 'Download consent form' : 'Last ned samtykkeskjema', href: absolute(s.guardianConsentFormUrl, siteUrl) }
              : null,
            ics: null,
          }
        }
        return {
          subject: en ? `Confirmed: ${b.serviceName} with ${b.artistName}, ${shortWhen}` : `Bekreftet: ${b.serviceName} hos ${b.artistName}, ${shortWhen}`,
          heading: en ? 'Your booking is confirmed' : 'Bookingen din er bekreftet',
          intro: [en ? `Hi ${firstName}, we look forward to seeing you!` : `Hei ${firstName}, vi gleder oss til å se deg!`,
            en ? 'The calendar invitation is attached.' : 'Kalenderinvitasjonen ligger vedlagt.'],
          rows,
          details: yourDetails,
          notes: [terms, contact],
          link: { label: en ? 'Booking terms' : 'Bookingvilkår', href: `${siteUrl}/vilkar` },
          cancelLink,
          ics: 'REQUEST',
        }
      case 'booking_confirmed':
        return {
          subject: en ? `Your appointment is confirmed – ${shortWhen}` : `Timen din er bekreftet – ${shortWhen}`,
          heading: en ? 'Your appointment is confirmed' : 'Timen din er bekreftet',
          intro: [en ? `Hi ${firstName}, ${b.artistName} has accepted your request – your appointment is booked.` : `Hei ${firstName}, ${b.artistName} har godtatt forespørselen din – timen er booket.`,
            en ? 'The calendar invitation is attached.' : 'Kalenderinvitasjonen ligger vedlagt.'],
          rows,
          notes: [terms, contact],
          cancelLink,
          ics: 'REQUEST',
        }
      case 'booking_cancelled':
        if (b.cancelledByCustomer) {
          const fee = b.cancellationFeePercent ?? 0
          return {
            subject: en ? `You have cancelled your appointment – ${b.reference}` : `Du har avbestilt timen – ${b.reference}`,
            heading: en ? 'Appointment cancelled' : 'Timen er avbestilt',
            intro: [
              en ? `Hi ${firstName}, we have registered that you cancelled your appointment on ${shortWhen}.` : `Hei ${firstName}, vi har registrert at du har avbestilt timen din ${shortWhen}.`,
              fee > 0
                ? en
                  ? `Because the cancellation was made late, ${fee}% of the agreed amount (about ${fmtPrice(feeNok, lang)}) will be invoiced under the cancellation terms. The studio will send the invoice separately.`
                  : `Fordi avbestillingen kom sent, faktureres ${fee} % av avtalt beløp (ca. ${fmtPrice(feeNok, lang)}) etter avbestillingsvilkårene. Studioet sender faktura separat.`
                : en ? 'The cancellation is free of charge.' : 'Avbestillingen er gratis.',
              en ? 'You are welcome to book a new time on our website.' : 'Du er velkommen til å booke en ny time på nettsiden.',
            ],
            rows: rows.slice(0, 4),
            notes: [contact],
            link: { label: en ? 'Book a new time' : 'Book ny time', href: `${siteUrl}/booking` },
            ics: wasConfirmed ? 'CANCEL' : null,
          }
        }
        if (declined) {
          return {
            subject: en ? `Your request was declined – ${b.reference}` : `Forespørselen din ble avslått – ${b.reference}`,
            heading: en ? 'Request declined' : 'Forespørselen ble avslått',
            intro: [
              en
                ? `Hi ${firstName}, unfortunately ${b.artistName} cannot take your request for ${shortWhen}.`
                : `Hei ${firstName}, dessverre kan ikke ${b.artistName} ta forespørselen din ${shortWhen}.`,
              ...(b.cancellationReason ? [(en ? `Reason from ${b.artistName}: ` : `Begrunnelse fra ${b.artistName}: `) + b.cancellationReason] : []),
              en ? 'You have not been charged. You are welcome to send a new request.' : 'Du blir ikke belastet noe. Du er velkommen til å sende en ny forespørsel.',
            ],
            rows: rows.slice(0, 4),
            notes: [contact],
            link: { label: en ? 'Book again' : 'Book på nytt', href: `${siteUrl}/booking` },
            ics: null,
          }
        }
        return {
          subject: en ? `Your appointment has been cancelled – ${b.reference}` : `Timen din er avlyst – ${b.reference}`,
          heading: en ? 'Appointment cancelled' : 'Timen er avlyst',
          intro: [
            en ? `Hi ${firstName}, your appointment on ${shortWhen} has been cancelled.` : `Hei ${firstName}, timen din ${shortWhen} er avlyst.`,
            ...(b.cancellationReason ? [(en ? 'Message from the studio: ' : 'Melding fra studioet: ') + b.cancellationReason] : []),
            en ? 'You are welcome to book a new time on our website.' : 'Du er velkommen til å booke en ny time på nettsiden.',
          ],
          rows: rows.slice(0, 4),
          notes: [contact],
          link: { label: en ? 'Book a new time' : 'Book ny time', href: `${siteUrl}/booking` },
          ics: wasConfirmed ? 'CANCEL' : null,
        }
      case 'booking_changed':
        return {
          subject: en ? `New time for your appointment – ${shortWhen}` : `Ny tid for timen din – ${shortWhen}`,
          heading: en ? 'Your appointment has moved' : 'Timen din er flyttet',
          intro: [en ? `Hi ${firstName}, your appointment has a new time. The updated calendar invitation is attached.` : `Hei ${firstName}, timen din har fått ny tid. Oppdatert kalenderinvitasjon ligger vedlagt.`],
          rows,
          notes: [terms, contact],
          cancelLink,
          ics: pending ? null : 'REQUEST',
        }
    }
  }

  // Artist emails: Norwegian, with what they need to prepare – but only as much as needed.
  const rows: [string, string][] = [
    ['Kunde', b.customerName],
    ['Tjeneste', b.serviceName],
    ['Tid', when],
    ['Kontakt', `${b.customerEmail} · ${b.customerPhone}`],
    ['Plassering', b.tattooPlacement],
    ['Idé', b.tattooDescription],
    ['Referansebilde', b.referenceImagePath ? 'Vedlagt denne e-posten' : 'Ingen'],
    ['Referanse', b.reference],
  ]
  const dashboard = { label: 'Åpne i dashbordet', href: `${siteUrl}/dashboard/avtaler` }
  switch (n.kind) {
    case 'booking_received':
      return pending
        ? {
            subject: `Ny forespørsel: ${b.serviceName} ${shortWhen}`,
            heading: 'Ny forespørsel',
            intro: [
              'Du har fått en ny forespørsel. Tiden er holdt av, men kunden får ikke bekreftelse før du godtar den.',
              'Godta eller avslå i dashbordet. Avslår du, må du skrive en begrunnelse – den sendes til kunden.',
              ...(b.requiresGuardianConsent ? ['Kunden er under aldersgrensen: kontroller samtykke fra foresatte før du godtar.'] : []),
            ],
            rows, notes: [], link: dashboard, ics: null,
          }
        : {
            subject: `Ny booking: ${b.serviceName} ${shortWhen}`,
            heading: 'Ny booking',
            intro: ['Du har fått en ny booking. Kalenderinvitasjonen ligger vedlagt.'],
            rows, notes: [], link: dashboard, ics: 'REQUEST',
          }
    case 'booking_confirmed':
      return { subject: `Bekreftet: ${b.serviceName} ${shortWhen}`, heading: 'Avtale bekreftet', intro: ['Du har godtatt forespørselen, og kunden har fått bekreftelse. Kalenderinvitasjonen ligger vedlagt.'], rows, notes: [], link: dashboard, ics: 'REQUEST' }
    case 'booking_cancelled':
      return {
        subject: b.cancelledByCustomer
          ? `Kunden har avbestilt: ${b.serviceName} ${shortWhen}`
          : declined ? `Avslått: ${b.serviceName} ${shortWhen}` : `Avlyst: ${b.serviceName} ${shortWhen}`,
        heading: declined ? 'Forespørsel avslått' : 'Avtale avlyst',
        intro: b.cancelledByCustomer
          ? [
              'Kunden har avbestilt timen selv, og tiden er ledig igjen.',
              (b.cancellationFeePercent ?? 0) > 0
                ? `Avbestillingen kom sent: ${b.cancellationFeePercent} % av avtalt beløp (ca. ${fmtPrice(Math.round((b.priceNok * (b.cancellationFeePercent ?? 0)) / 100), 'nb')}) skal faktureres kunden.`
                : 'Avbestillingen kom i god tid, så det er ikke noe gebyr.',
            ]
          : [declined ? 'Forespørselen er avslått, og kunden har fått begrunnelsen på e-post. Tiden er ledig igjen.' : 'Avtalen er avlyst og tiden er ledig igjen.', ...(b.cancellationReason ? [`Begrunnelse: ${b.cancellationReason}`] : [])],
        rows: rows.slice(0, 3), notes: [], link: dashboard, ics: wasConfirmed ? 'CANCEL' : null,
      }
    case 'booking_changed':
      return { subject: `Flyttet: ${b.serviceName} ${shortWhen}`, heading: 'Avtale flyttet', intro: ['Avtalen har fått ny tid.'], rows, notes: [], link: dashboard, ics: pending ? null : 'REQUEST' }
  }
}

const absolute = (url: string, siteUrl: string) => (/^https?:\/\//.test(url) ? url : `${siteUrl}${url.startsWith('/') ? '' : '/'}${url}`)

// Brand book v2.0 colours and fonts. Web fonts load in Apple Mail and iOS; elsewhere the fallbacks apply.
const BRAND = {
  black: '#0b0b0b',
  surface: '#161613',
  gold: '#c9ae6a',
  offwhite: '#f3efe6',
  muted: '#aaa597',
  line: '#2c2b25',
  orange: '#e56a1e',
  display: "'Space Grotesk',Helvetica,Arial,sans-serif",
  body: "Inter,Helvetica,Arial,sans-serif",
}

export function renderEmail(c: Content, lang: Lang, siteUrl = 'https://www.nr5studios.no'): { html: string; text: string } {
  const B = BRAND
  const label = (k: string) =>
    `<td width="132" style="width:132px;padding:9px 16px 9px 0;font-family:${B.display};font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:${B.muted};vertical-align:top">${esc(k)}</td>`
  const tableRows = (rows: [string, string][]) =>
    rows
      // The status line is the one thing to notice: burnt orange, the brand's small energy point.
      .map(([k, v]) => `<tr>${label(k)}<td style="padding:8px 0;font-size:14px;line-height:1.5;color:${k === 'Status' ? B.orange : B.offwhite};${k === 'Status' ? 'font-weight:600;' : ''}border-bottom:1px solid ${B.line}">${esc(v).replace(/\n/g, '<br>')}</td></tr>`)
      .join('')
  const table = (rows: [string, string][]) =>
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;margin:24px 0 8px;border-top:1px solid ${B.line}">${tableRows(rows)}</table>`
  const eyebrow = (t: string) =>
    `<p style="margin:0 0 12px;font-family:${B.display};font-size:11px;font-weight:600;letter-spacing:2.6px;text-transform:uppercase;color:${B.gold}"><span style="color:${B.orange}">&#8212;&#8212;</span>&nbsp;&nbsp;${esc(t)}</p>`
  const button = (href: string, text: string) =>
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 4px"><tr><td bgcolor="${B.gold}" style="border-radius:999px;background:${B.gold}"><a href="${esc(href)}" style="display:inline-block;padding:14px 28px;font-family:${B.display};font-size:14px;font-weight:600;letter-spacing:0.4px;color:${B.black};text-decoration:none;border-radius:999px">${esc(text)} &rarr;</a></td></tr></table>`
  const ghostButton = (href: string, text: string) =>
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:10px 0 0"><tr><td style="border:1px solid ${B.muted};border-radius:999px"><a href="${esc(href)}" style="display:inline-block;padding:11px 24px;font-family:${B.display};font-size:13px;font-weight:600;color:${B.offwhite};text-decoration:none;border-radius:999px">${esc(text)}</a></td></tr></table>`

  const detailsHtml = c.details
    ? `<div style="height:20px;line-height:20px">&nbsp;</div>${eyebrow(c.details.heading)}${table(c.details.rows).replace('margin:24px 0 8px', 'margin:4px 0 8px')}`
    : ''
  const cancelHtml = c.cancelLink
    ? `<p style="margin:32px 0 0;padding-top:24px;border-top:1px solid ${B.line};font-size:13px;line-height:1.6;color:${B.muted}">${esc(lang === 'en' ? 'Can’t make it?' : 'Kan du ikke komme?')}</p>${ghostButton(c.cancelLink.href, c.cancelLink.label)}`
    : ''
  const tagline = 'Tattoo &#8212; Art &#8212; Culture'

  // Deep black page, logo on top, a centred column with room on both sides (brand book: info/booking = black with off-white text).
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500&display=swap" rel="stylesheet">
<title>${esc(c.heading)}</title></head>
<body bgcolor="${B.black}" style="margin:0;padding:0;background:${B.black};color:${B.offwhite};font-family:${B.body};-webkit-font-smoothing:antialiased">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${B.black}" style="background:${B.black}"><tr><td align="center" style="padding:40px 24px 48px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;text-align:left">
<tr><td style="padding:0 0 32px"><a href="${esc(siteUrl)}" style="text-decoration:none"><img src="${esc(siteUrl)}/brand/nr5-email-logo.png" width="120" height="53" alt="NR.5 STUDIOS" style="display:block;width:120px;height:auto;border:0;color:${B.gold};font-family:${B.display};font-size:18px;font-weight:700;letter-spacing:2px"></a></td></tr>
<tr><td style="padding:0">
${eyebrow('NR.5 Studios')}
<h1 style="margin:0 0 20px;font-family:${B.display};font-size:30px;line-height:1.05;font-weight:700;letter-spacing:-0.5px;text-transform:uppercase;color:${B.offwhite}">${esc(c.heading)}</h1>
${c.intro.map((p) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.65;color:${B.offwhite}">${esc(p)}</p>`).join('')}
${table(c.rows)}
${detailsHtml}
${c.link ? button(c.link.href, c.link.label) : ''}
<div style="height:16px;line-height:16px">&nbsp;</div>
${c.notes.map((p) => `<p style="margin:0 0 10px;font-size:13px;line-height:1.6;color:${B.muted}">${esc(p)}</p>`).join('')}
${cancelHtml}
</td></tr>
<tr><td style="padding:40px 0 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${B.line}"><tr><td style="padding:20px 0 0;font-size:12px;line-height:1.7;color:${B.muted}">
<span style="font-family:${B.display};font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:${B.gold}">${tagline}</span><br>
${esc(STUDIO.name)} &middot; ${esc(STUDIO.address)}<br>
<a href="mailto:${esc(STUDIO.email)}" style="color:${B.muted};text-decoration:underline">${esc(STUDIO.email)}</a> &middot; <a href="${esc(STUDIO.instagram)}" style="color:${B.muted};text-decoration:underline">Instagram</a>
</td></tr></table>
</td></tr>
</table></td></tr></table></body></html>`
  const text = [
    c.heading,
    '',
    ...c.intro,
    '',
    ...c.rows.map(([k, v]) => `${k}: ${v}`),
    ...(c.details ? ['', c.details.heading, ...c.details.rows.map(([k, v]) => `${k}: ${v}`)] : []),
    '',
    ...(c.link ? [`${c.link.label}: ${c.link.href}`, ''] : []),
    ...c.notes,
    ...(c.cancelLink ? ['', `${c.cancelLink.label}: ${c.cancelLink.href}`] : []),
  ].join('\n')
  return { html, text }
}

/** Full email for one queued notification, or null if there is nobody to send to. */
export function buildEmail(n: Notification, b: BookingDetails, s: Settings, opts: { siteUrl: string; fromAddress: string; now?: Date }): Email | null {
  const to = n.recipient === 'customer' ? b.customerEmail : b.artistEmail
  if (!to) return null
  const content = composeContent(n, b, s, opts.siteUrl)
  const lang: Lang = n.recipient === 'customer' ? b.language : 'nb'
  const { html, text } = renderEmail(content, lang, opts.siteUrl)
  const ics = content.ics
    ? {
        method: content.ics,
        content: buildInvite({
          method: content.ics,
          uid: `${b.reference}@nr5studios`,
          sequence: n.calendar_sequence,
          // Keep calendar entries free of unnecessary personal data.
          title: n.recipient === 'customer' ? `${b.serviceName} – ${STUDIO.name}` : `${b.serviceName} – ${b.customerName.split(' ')[0]}`,
          description:
            n.recipient === 'customer'
              ? `${lang === 'en' ? 'Booking reference' : 'Bookingreferanse'}: ${b.reference}\nArtist: ${b.artistName}\n${STUDIO.email}`
              : `Referanse: ${b.reference}\nSe detaljer i dashbordet.`,
          startsAt: new Date(b.startsAt),
          endsAt: new Date(b.endsAt),
          organizerEmail: opts.fromAddress,
          attendeeEmail: to,
          now: opts.now,
        }),
      }
    : null
  // The first email about a booking carries the reference image: the artist needs it to prepare,
  // and the customer gets their own image back with the receipt.
  const attachImage = n.kind === 'booking_received' ? b.referenceImagePath : null
  return { to, subject: content.subject, html, text, ics, attachImage }
}

/** Minutes to wait before the next attempt: 1, 5, 15, 60 … */
export const backoffMinutes = (attempts: number) => [1, 5, 15, 60, 240][Math.min(attempts, 5) - 1] ?? 240

/** Extracts the bare address from "Name <addr@x>". */
export const addressOf = (from: string) => from.match(/<([^>]+)>/)?.[1] ?? from

// ----------------------------------------------------------------- sending
/** Base64 without spreading a large byte array onto the call stack. */
export function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

type Attachment = { filename: string; content: string; content_type?: string }

async function sendWithResend(email: Email, opts: { apiKey: string; from: string; idempotencyKey: string; testRecipient?: string; extraAttachments?: Attachment[] }) {
  const redirected = opts.testRecipient && opts.testRecipient !== email.to
  const body: Record<string, unknown> = {
    from: opts.from,
    to: [redirected ? opts.testRecipient : email.to],
    subject: redirected ? `[TEST → ${email.to}] ${email.subject}` : email.subject,
    html: email.html,
    text: email.text,
    reply_to: STUDIO.email,
  }
  const attachments: Attachment[] = [...(opts.extraAttachments ?? [])]
  if (email.ics) {
    attachments.unshift({
      filename: email.ics.method === 'CANCEL' ? 'avlyst.ics' : 'invitasjon.ics',
      content: toBase64(new TextEncoder().encode(email.ics.content)),
      content_type: `text/calendar; charset=utf-8; method=${email.ics.method}`,
    })
  }
  if (attachments.length) body.attachments = attachments
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${opts.apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': opts.idempotencyKey },
    body: JSON.stringify(body),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`Resend ${res.status}: ${json?.message ?? json?.name ?? 'unknown error'}`)
  return json.id as string
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const apiKey = Deno.env.get('RESEND_API_KEY')
  // Without a key nothing is claimed, so queued emails wait until it is configured.
  if (!apiKey) return json({ error: 'email_not_configured' }, 503)
  const from = Deno.env.get('EMAIL_FROM') || 'NR.5 Studios <onboarding@resend.dev>'
  const testRecipient = Deno.env.get('EMAIL_TEST_RECIPIENT') || undefined
  const siteUrl = (Deno.env.get('SITE_URL') || 'http://localhost:5173').replace(/\/$/, '')

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

  const { data: claimed, error: claimError } = await db.rpc('claim_notifications', { p_limit: 20 })
  if (claimError) return json({ error: claimError.message }, 500)
  const queue = (claimed ?? []) as Notification[]
  if (!queue.length) return json({ sent: 0, failed: 0 })

  const ids = [...new Set(queue.map((n) => n.booking_id))]
  const [{ data: bookings }, { data: settingsRow }] = await Promise.all([
    db.from('bookings').select('*, artists(name, profiles(email))').in('id', ids),
    db.from('studio_settings').select('cancellation_deadline_hours, late_cancellation_hours, late_cancellation_percent, guardian_consent_form_url').single(),
  ])
  const settings: Settings = {
    cancellationDeadlineHours: settingsRow?.cancellation_deadline_hours ?? 48,
    lateCancellationHours: settingsRow?.late_cancellation_hours ?? 24,
    lateCancellationPercent: settingsRow?.late_cancellation_percent ?? 50,
    guardianConsentFormUrl: settingsRow?.guardian_consent_form_url ?? '',
  }

  let sent = 0
  let failed = 0
  for (const n of queue) {
    const r: any = bookings?.find((b: any) => b.id === n.booking_id)
    try {
      if (!r) throw new Error('booking_not_found')
      const details: BookingDetails = {
        reference: r.booking_reference,
        status: r.status,
        language: r.language === 'en' ? 'en' : 'nb',
        serviceName: r.service_name,
        priceNok: r.price_nok,
        startsAt: r.starts_at,
        endsAt: r.ends_at,
        customerName: r.customer_name,
        customerEmail: r.customer_email,
        customerPhone: r.customer_phone,
        customerAddress: r.customer_address ?? null,
        customerPostalCode: r.customer_postal_code ?? null,
        customerCity: r.customer_city ?? null,
        tattooPlacement: r.tattoo_placement,
        tattooDescription: r.tattoo_description,
        referenceImagePath: r.reference_image_path ?? null,
        requiresGuardianConsent: r.requires_guardian_consent,
        cancellationReason: r.cancellation_reason,
        cancelToken: r.cancel_token ?? null,
        cancelledByCustomer: r.cancelled_by_customer ?? false,
        cancellationFeePercent: r.cancellation_fee_percent ?? null,
        artistName: r.artists?.name ?? '',
        artistEmail: r.artists?.profiles?.email ?? null,
      }
      const email = buildEmail(n, details, settings, { siteUrl, fromAddress: addressOf(from) })
      if (!email) throw new Error('no_recipient')
      const extraAttachments: Attachment[] = []
      if (email.attachImage) {
        // A missing or unreadable image must not stop the receipt itself.
        const { data: file } = await db.storage.from('reference-images').download(email.attachImage)
        if (file) {
          const ext = email.attachImage.split('.').pop() ?? 'jpg'
          extraAttachments.push({ filename: `referansebilde.${ext}`, content: toBase64(new Uint8Array(await file.arrayBuffer())) })
        }
      }
      const messageId = await sendWithResend(email, { apiKey, from, idempotencyKey: n.id, testRecipient, extraAttachments })
      await db.from('notifications').update({ status: 'sent', sent_at: new Date().toISOString(), provider_message_id: messageId, last_error: null }).eq('id', n.id)
      sent++
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      await db
        .from('notifications')
        .update({
          status: 'failed',
          last_error: message.slice(0, 500),
          next_attempt_at: new Date(Date.now() + backoffMinutes(n.attempts) * 60_000).toISOString(),
        })
        .eq('id', n.id)
      failed++
    }
  }
  return json({ sent, failed })
}
/* eslint-enable @typescript-eslint/no-explicit-any */

Deno.serve(handler)
