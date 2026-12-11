// Run with: deno test supabase/functions/send-notifications
import { assert, assertEquals, assertMatch, assertStringIncludes } from 'jsr:@std/assert@1'

// Importing the module would start a server; stub it out for unit tests.
Deno.serve = (() => ({})) as unknown as typeof Deno.serve
const m = await import('./index.ts')

const booking: import('./index.ts').BookingDetails = {
  reference: 'NR5-ABC234',
  status: 'confirmed',
  language: 'nb',
  serviceName: 'Small Piece',
  priceNok: 1500,
  startsAt: '2026-11-09T09:00:00Z', // 10:00 Oslo
  endsAt: '2026-11-09T11:00:00Z',
  customerName: 'Kari Nordmann',
  customerEmail: 'kari@example.com',
  customerPhone: '+47 911 22 333',
  customerAddress: 'Storgata 1',
  customerPostalCode: '0155',
  customerCity: 'Oslo',
  tattooPlacement: 'Venstre underarm',
  tattooDescription: 'En liten botanisk kvist',
  referenceImagePath: 'uploads/1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed.jpg',
  requiresGuardianConsent: false,
  cancellationReason: null,
  cancelToken: '7d1f0a9e-1111-4222-8333-944455556666',
  cancelledByCustomer: false,
  cancellationFeePercent: null,
  artistName: 'Shmoky',
  artistEmail: 'shmoky@nr5studios.test',
}
const settings = { cancellationDeadlineHours: 48, lateCancellationHours: 24, lateCancellationPercent: 50, guardianConsentFormUrl: '/samtykke.pdf' }
const opts = { siteUrl: 'https://nr5.example', fromAddress: 'booking@nr5.example', now: new Date('2026-11-02T12:00:00Z') }
const note = (kind: import('./index.ts').Kind, recipient: import('./index.ts').Recipient, extra = {}) =>
  ({ id: 'n1', booking_id: 'b1', kind, recipient, previous_status: null, calendar_sequence: 0, attempts: 1, ...extra })

Deno.test('confirmed booking: customer gets Norwegian confirmation with calendar invite in Oslo time', () => {
  const email = m.buildEmail(note('booking_received', 'customer'), booking, settings, opts)!
  assertEquals(email.to, 'kari@example.com')
  assertMatch(email.subject, /^Bekreftet: Small Piece hos Shmoky/)
  assertStringIncludes(email.text, '10:00–12:00')
  assertStringIncludes(email.text, 'gratis frem til 48 timer før')
  assertStringIncludes(email.text, '50 % av avtalt beløp')
  assertEquals(email.ics?.method, 'REQUEST')
  assertStringIncludes(email.ics!.content, 'METHOD:REQUEST')
  assertStringIncludes(email.ics!.content, 'DTSTART:20261109T090000Z')
  assertStringIncludes(email.ics!.content, 'UID:NR5-ABC234@nr5studios')
})

Deno.test('booking receipt: customer sees everything they sent, and gets their image back', () => {
  const email = m.buildEmail(note('booking_received', 'customer'), booking, settings, opts)!
  for (const part of ['Dette sendte du oss', 'Kari Nordmann', '+47 911 22 333', 'Storgata 1, 0155 Oslo', 'Venstre underarm', 'En liten botanisk kvist', 'Vedlagt denne e-posten']) {
    assertStringIncludes(email.text, part)
    assertStringIncludes(email.html, part)
  }
  assertEquals(email.attachImage, 'uploads/1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed.jpg')
  // Under-age requests get the same receipt.
  const pending = m.buildEmail(note('booking_received', 'customer'), { ...booking, status: 'pending' as const }, settings, opts)!
  assertStringIncludes(pending.text, 'Dette sendte du oss')
})

Deno.test('receipt without an image or address says so, and only the first email carries it', () => {
  const email = m.buildEmail(note('booking_received', 'customer'), { ...booking, referenceImagePath: null, customerAddress: null, customerPostalCode: null, customerCity: null }, settings, opts)!
  assertStringIncludes(email.text, 'Referansebilde: Ingen')
  assert(!email.text.includes('Adresse: Storgata'))
  assertEquals(email.attachImage, null)
  const later = m.buildEmail(note('booking_cancelled', 'customer'), { ...booking, status: 'cancelled' }, settings, opts)!
  assertEquals(later.attachImage, null)
  assert(!later.text.includes('Dette sendte du oss'))
  // The artist's later emails do not repeat the image either.
  assertEquals(m.buildEmail(note('booking_changed', 'artist'), booking, settings, opts)!.attachImage, null)
})

Deno.test('new booking: the artist gets the reference image attached and is told so', () => {
  const artist = m.buildEmail(note('booking_received', 'artist'), booking, settings, opts)!
  assertEquals(artist.attachImage, 'uploads/1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed.jpg')
  assertStringIncludes(artist.text, 'Referansebilde: Vedlagt denne e-posten')
  const withoutImage = m.buildEmail(note('booking_received', 'artist'), { ...booking, referenceImagePath: null }, settings, opts)!
  assertEquals(withoutImage.attachImage, null)
  assertStringIncludes(withoutImage.text, 'Referansebilde: Ingen')
})

Deno.test('customer emails carry their own cancel link; artist emails never do', () => {
  const link = 'https://nr5.example/avbestill/7d1f0a9e-1111-4222-8333-944455556666'
  for (const kind of ['booking_received', 'booking_confirmed', 'booking_changed'] as const) {
    const email = m.buildEmail(note(kind, 'customer'), booking, settings, opts)!
    assertStringIncludes(email.html, link)
    assertStringIncludes(email.text, `Avbestill timen: ${link}`)
  }
  assert(!m.buildEmail(note('booking_received', 'artist'), booking, settings, opts)!.html.includes('/avbestill/'))
  assert(!m.buildEmail(note('booking_received', 'customer'), { ...booking, cancelToken: null }, settings, opts)!.html.includes('/avbestill/'))
  assert(!m.buildEmail(note('booking_cancelled', 'customer'), { ...booking, status: 'cancelled' }, settings, opts)!.html.includes('/avbestill/'))
})

Deno.test('customer cancelled late: both are told the fee', () => {
  const late = { ...booking, status: 'cancelled' as const, cancelledByCustomer: true, cancellationFeePercent: 50 }
  const customer = m.buildEmail(note('booking_cancelled', 'customer', { previous_status: 'confirmed' }), late, settings, opts)!
  assertMatch(customer.subject, /^Du har avbestilt timen/)
  assertStringIncludes(customer.text, '50 % av avtalt beløp')
  assertStringIncludes(customer.text, '750')
  assertEquals(customer.ics?.method, 'CANCEL')
  const artist = m.buildEmail(note('booking_cancelled', 'artist', { previous_status: 'confirmed' }), late, settings, opts)!
  assertMatch(artist.subject, /^Kunden har avbestilt/)
  assertStringIncludes(artist.text, 'skal faktureres kunden')
  const free = m.buildEmail(note('booking_cancelled', 'customer'), { ...late, cancellationFeePercent: 0 }, settings, opts)!
  assertStringIncludes(free.text, 'Avbestillingen er gratis')
})

Deno.test('base64 of large files does not overflow the stack', () => {
  const bytes = new Uint8Array(3 * 1024 * 1024).fill(65)
  assertEquals(m.toBase64(bytes).slice(0, 8), 'QUFBQUFB')
  assertEquals(m.toBase64(new TextEncoder().encode('Hei')), btoa('Hei'))
})

Deno.test('customer who booked in English gets English emails', () => {
  const email = m.buildEmail(note('booking_received', 'customer'), { ...booking, language: 'en' }, settings, opts)!
  assertMatch(email.subject, /^Confirmed: Small Piece with Shmoky/)
  assertStringIncludes(email.text, 'NOK 1,500')
})

Deno.test('under-age request: no calendar invite, consent form link, artist told to approve', () => {
  const pending = { ...booking, status: 'pending' as const, requiresGuardianConsent: true }
  const customer = m.buildEmail(note('booking_received', 'customer'), pending, settings, opts)!
  assertEquals(customer.ics, null)
  assertStringIncludes(customer.text, 'https://nr5.example/samtykke.pdf')
  const artist = m.buildEmail(note('booking_received', 'artist'), pending, settings, opts)!
  assertEquals(artist.ics, null)
  assertMatch(artist.subject, /^Ny forespørsel/)
  assertStringIncludes(customer.text, 'under aldersgrensen')
})

Deno.test('every new booking is a request: held, not confirmed, artist asked to accept or decline', () => {
  const pending = { ...booking, status: 'pending' as const }
  const customer = m.buildEmail(note('booking_received', 'customer'), pending, settings, opts)!
  assertEquals(customer.ics, null)
  assertMatch(customer.subject, /^Booking mottatt – venter på bekreftelse/)
  assertStringIncludes(customer.text, 'Venter på bekreftelse fra Shmoky')
  assertStringIncludes(customer.text, 'Dette sendte du oss')
  assert(!customer.text.includes('aldersgrensen'), 'adult got the under-age text')
  assert(!customer.text.includes('samtykke.pdf'), 'adult got the consent form')
  const artist = m.buildEmail(note('booking_received', 'artist'), pending, settings, opts)!
  assertStringIncludes(artist.text, 'Godta eller avslå i dashbordet')
})

Deno.test('a declined request tells the customer the artist’s reason', () => {
  const declined = { ...booking, status: 'cancelled' as const, cancellationReason: 'Jeg tar ikke portretter i farger.' }
  const customer = m.buildEmail(note('booking_cancelled', 'customer', { previous_status: 'pending' }), declined, settings, opts)!
  assertMatch(customer.subject, /^Forespørselen din ble avslått/)
  assertStringIncludes(customer.text, 'Begrunnelse fra Shmoky: Jeg tar ikke portretter i farger.')
  assertEquals(customer.ics, null)
  const en = m.buildEmail(note('booking_cancelled', 'customer', { previous_status: 'pending' }), { ...declined, language: 'en' as const }, settings, opts)!
  assertStringIncludes(en.text, 'Reason from Shmoky:')
  const artist = m.buildEmail(note('booking_cancelled', 'artist', { previous_status: 'pending' }), declined, settings, opts)!
  assertMatch(artist.subject, /^Avslått:/)
})

Deno.test('cancellation of a confirmed booking sends a calendar CANCEL with a higher sequence', () => {
  const cancelled = { ...booking, status: 'cancelled' as const, cancellationReason: 'Artisten er syk' }
  const email = m.buildEmail(note('booking_cancelled', 'customer', { previous_status: 'confirmed', calendar_sequence: 1 }), cancelled, settings, opts)!
  assertEquals(email.ics?.method, 'CANCEL')
  assertStringIncludes(email.ics!.content, 'STATUS:CANCELLED')
  assertStringIncludes(email.ics!.content, 'SEQUENCE:1')
  assertStringIncludes(email.text, 'Artisten er syk')
})

Deno.test('cancelling a request that was never confirmed sends no calendar file', () => {
  const email = m.buildEmail(note('booking_cancelled', 'customer', { previous_status: 'pending' }), { ...booking, status: 'cancelled' }, settings, opts)!
  assertEquals(email.ics, null)
})

Deno.test('calendar entries contain no unnecessary personal data', () => {
  const customer = m.buildEmail(note('booking_received', 'customer'), booking, settings, opts)!
  const artist = m.buildEmail(note('booking_received', 'artist'), booking, settings, opts)!
  for (const ics of [customer.ics!.content, artist.ics!.content]) {
    assert(!ics.includes('Nordmann'), 'surname leaked')
    assert(!ics.includes('911 22 333'), 'phone leaked')
    assert(!ics.includes('botanisk'), 'tattoo description leaked')
    assert(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75), 'line too long')
  }
  // The artist email itself does include what they need to prepare.
  assertStringIncludes(artist.text, 'Venstre underarm')
})

Deno.test('artist without an email address is skipped', () => {
  assertEquals(m.buildEmail(note('booking_received', 'artist'), { ...booking, artistEmail: null }, settings, opts), null)
})

Deno.test('user-provided text is HTML-escaped', () => {
  const email = m.buildEmail(note('booking_received', 'artist'), { ...booking, tattooDescription: '<script>alert(1)</script>' }, settings, opts)!
  assert(!email.html.includes('<script>'))
  assertStringIncludes(email.html, '&lt;script&gt;')
})

Deno.test('helpers: back-off grows and sender address is parsed', () => {
  assertEquals([1, 2, 3, 4, 5].map(m.backoffMinutes), [1, 5, 15, 60, 240])
  assertEquals(m.addressOf('Nr5 Studios <booking@x.no>'), 'booking@x.no')
})

Deno.test('handler refuses GET and waits when no API key is configured', async () => {
  assertEquals((await m.handler(new Request('http://x', { method: 'GET' }))).status, 405)
  Deno.env.delete('RESEND_API_KEY')
  const res = await m.handler(new Request('http://x', { method: 'POST' }))
  assertEquals(res.status, 503)
  assertEquals((await res.json()).error, 'email_not_configured')
})

Deno.test('emails use the brand look: black page, gold logo from the website, tagline', () => {
  const email = m.buildEmail(note('booking_received', 'customer'), booking, settings, opts)!
  assertStringIncludes(email.html, 'bgcolor="#0b0b0b"')
  assertStringIncludes(email.html, 'src="https://nr5.example/brand/nr5-email-logo.png"')
  assertStringIncludes(email.html, 'alt="NR.5 STUDIOS"')
  assertStringIncludes(email.html, 'Tattoo &#8212; Art &#8212; Culture')
  assert(!email.html.includes('Georgia'), 'old serif layout left behind')
})
