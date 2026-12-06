import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import * as api from '@/services/cancellationApi'
import CancelBookingPage from './CancelBookingPage'

const TOKEN = '7d1f0a9e-1111-4222-8333-944455556666'
const base: api.CancellationInfo = {
  reference: 'NR5-ABC234',
  artistName: 'Shmoky',
  serviceName: 'Half Day',
  priceNok: 4000,
  startsAt: '2027-01-15T10:00:00Z',
  endsAt: '2027-01-15T14:00:00Z',
  status: 'confirmed',
  cancellable: true,
  feePercent: 0,
  feeNok: 0,
  freeUntilHours: 48,
  lateHours: 24,
  cancelledByCustomer: false,
}

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={[`/avbestill/${TOKEN}`]}>
      <Routes>
        <Route path="/avbestill/:token" element={<CancelBookingPage />} />
      </Routes>
    </MemoryRouter>,
  )

afterEach(() => vi.restoreAllMocks())

describe('CancelBookingPage', () => {
  it('cancels for free in good time', async () => {
    vi.spyOn(api, 'getCancellationInfo').mockResolvedValue(base)
    const cancel = vi.spyOn(api, 'cancelBooking').mockResolvedValue({ feePercent: 0, feeNok: 0 })
    renderPage()
    expect(await screen.findByText(/Avbestillingen er gratis/)).toBeInTheDocument()
    expect(screen.getByText('NR5-ABC234')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Avbestill timen' }))
    expect(cancel).toHaveBeenCalledWith(TOKEN, false)
    expect(await screen.findByRole('heading', { name: 'Timen er avbestilt' })).toBeInTheDocument()
  })

  it('under 24 hours: warns about the 100 % fee and requires it to be accepted', async () => {
    vi.spyOn(api, 'getCancellationInfo').mockResolvedValue({ ...base, feePercent: 100, feeNok: 4000 })
    const cancel = vi.spyOn(api, 'cancelBooking').mockResolvedValue({ feePercent: 100, feeNok: 4000 })
    renderPage()
    expect(await screen.findByText(/mindre enn 24 timer til timen/)).toBeInTheDocument()
    expect(screen.getByText(/100 % av avtalt beløp, ca\. 4\s000 kr/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Avbestill timen' }))
    expect(cancel).not.toHaveBeenCalled()
    expect(screen.getByText('Du må bekrefte gebyret for å avbestille.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('checkbox', { name: /fakturert 100 %/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Avbestill timen' }))
    expect(cancel).toHaveBeenCalledWith(TOKEN, true)
    expect(await screen.findByText(/sender faktura for avbestillingsgebyret \(100 %/)).toBeInTheDocument()
  })

  it('between 48 and 24 hours: the 50 % fee', async () => {
    vi.spyOn(api, 'getCancellationInfo').mockResolvedValue({ ...base, feePercent: 50, feeNok: 2000 })
    renderPage()
    expect(await screen.findByText(/mindre enn 48 timer til timen.*50 %/)).toBeInTheDocument()
  })

  it('explains when the appointment is already cancelled or the link is wrong', async () => {
    vi.spyOn(api, 'getCancellationInfo').mockResolvedValueOnce({ ...base, status: 'cancelled', cancellable: false })
    const { unmount } = renderPage()
    expect(await screen.findByText('Denne timen er allerede avbestilt.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Avbestill timen' })).not.toBeInTheDocument()
    unmount()

    vi.spyOn(api, 'getCancellationInfo').mockRejectedValueOnce(new api.CancellationError('not_found'))
    renderPage()
    expect(await screen.findByText(/Lenken er ugyldig/)).toBeInTheDocument()
  })
})
