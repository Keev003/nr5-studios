import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@/contexts/ToastContext'
import type { ServiceRow } from '@/types/dashboard'
import ServicesPage from './ServicesPage'

const services: ServiceRow[] = [
  { id: 's1', slug: 'small', name: 'Small Piece', description: '', priceNok: 1500, durationMinutes: 120, durationLabel: null, sortOrder: 1, active: true },
  { id: 's2', slug: 'consult', name: 'Consultation', description: '', priceNok: 0, durationMinutes: 30, durationLabel: null, sortOrder: 2, active: true },
]

const api = vi.hoisted(() => ({
  listAllServices: vi.fn(),
  saveService: vi.fn(),
  getArtistPrices: vi.fn(),
  saveArtistPrices: vi.fn(),
}))
vi.mock('@/services/dashboardApi', () => api)
const dash = vi.hoisted(() => ({ isAdmin: false }))
vi.mock('@/hooks/useDashboard', () => ({
  useDashboard: () => ({ editArtist: { id: 'a2', slug: 'aj', name: 'AJ' }, isAdmin: dash.isAdmin }),
}))

const renderPage = () => render(<ToastProvider><ServicesPage /></ToastProvider>)

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset())
  api.listAllServices.mockResolvedValue(services)
  api.getArtistPrices.mockResolvedValue({ s1: 1800 })
  api.saveArtistPrices.mockResolvedValue(undefined)
  dash.isAdmin = false
})

describe('Tjenester og priser', () => {
  it('an artist sees and edits only their own prices, starting from the standard price', async () => {
    renderPage()
    const small = await screen.findByLabelText(/Small Piece – kr/)
    expect(api.getArtistPrices).toHaveBeenCalledWith('a2')
    expect(small).toHaveValue('1800')
    expect(screen.getByLabelText(/Consultation – kr/)).toHaveValue('0')
    expect(screen.queryByRole('button', { name: /ny tjeneste/i })).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/standardpris/i)).not.toBeInTheDocument()
  })

  it('the field can be emptied (no 0 stuck in front) and only changed prices are saved', async () => {
    renderPage()
    const small = await screen.findByLabelText(/Small Piece – kr/)
    await userEvent.clear(small)
    expect(small).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Lagre priser' })).toBeDisabled()
    await userEvent.type(small, '2200')
    expect(small).toHaveValue('2200')
    await userEvent.click(screen.getByRole('button', { name: 'Lagre priser' }))
    await waitFor(() => expect(api.saveArtistPrices).toHaveBeenCalledWith('a2', { s1: 2200 }))
  })

  it('admins also edit the services and their standard price', async () => {
    dash.isAdmin = true
    renderPage()
    await screen.findByLabelText(/Small Piece – kr/)
    expect(screen.getByRole('button', { name: /ny tjeneste/i })).toBeInTheDocument()
    const standard = screen.getAllByLabelText(/standardpris/i)[0]!
    await userEvent.clear(standard)
    expect(standard).toHaveValue('')
  })
})
