import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import type { GalleryPiece } from '@/services/portfolioApi'
import GalleryPage from './GalleryPage'

const piece = (n: number, alt = ''): GalleryPiece => ({
  id: `p${n}`,
  artistId: 'a1',
  imagePath: `a1/${n}.jpg`,
  thumbPath: `a1/${n}-thumb.jpg`,
  src: `https://cdn/${n}.jpg`,
  thumb: `https://cdn/${n}-thumb.jpg`,
  altNb: alt,
  altEn: '',
  sortOrder: n - 1,
})

const api = vi.hoisted(() => ({
  listGallery: vi.fn(),
  addGalleryPiece: vi.fn(),
  updateGalleryText: vi.fn(),
  saveGalleryOrder: vi.fn(),
  deleteGalleryPiece: vi.fn(),
}))
vi.mock('@/services/portfolioApi', () => api)
vi.mock('@/hooks/useDashboard', () => ({
  useDashboard: () => ({ editArtist: { id: 'a1', slug: 'shmoky', name: 'Shmoky' }, isAdmin: false }),
}))

beforeAll(() => {
  // jsdom lacks <dialog> methods.
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
})

const renderPage = () => render(<MemoryRouter><GalleryPage /></MemoryRouter>)

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset())
  api.listGallery.mockResolvedValue([piece(1, 'Rose'), piece(2, 'Hodeskalle'), piece(3)])
  api.saveGalleryOrder.mockResolvedValue(undefined)
  api.updateGalleryText.mockResolvedValue(undefined)
  api.deleteGalleryPiece.mockResolvedValue(undefined)
})

describe('Dashboard gallery', () => {
  it('lists the artist’s own pieces in order, with a link to the public gallery', async () => {
    renderPage()
    expect(await screen.findByAltText('Rose')).toBeInTheDocument()
    expect(api.listGallery).toHaveBeenCalledWith('a1')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('link', { name: /Se på nettsiden/ })).toHaveAttribute('href', '/galleri/shmoky')
  })

  it('moves a piece and saves the new order', async () => {
    renderPage()
    await screen.findByAltText('Rose')
    await userEvent.click(screen.getByRole('button', { name: 'Flytt bilde 2 fremover' }))
    expect(api.saveGalleryOrder).toHaveBeenCalledWith([expect.objectContaining({ id: 'p2' }), expect.objectContaining({ id: 'p1' }), expect.objectContaining({ id: 'p3' })])
    expect(screen.getByRole('button', { name: 'Flytt bilde 1 fremover' })).toBeDisabled()
  })

  it('saves a description', async () => {
    renderPage()
    await screen.findByAltText('Rose')
    const third = screen.getAllByRole('listitem')[2]!
    await userEvent.type(within(third).getByLabelText('Beskrivelse'), 'Sommerfugl')
    await userEvent.click(within(third).getByRole('button', { name: 'Lagre' }))
    expect(api.updateGalleryText).toHaveBeenCalledWith('p3', 'Sommerfugl', '')
  })

  it('asks before removing a piece', async () => {
    renderPage()
    await screen.findByAltText('Rose')
    await userEvent.click(screen.getByRole('button', { name: 'Fjern bilde 1' }))
    expect(api.deleteGalleryPiece).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Fjern bildet' }))
    expect(api.deleteGalleryPiece).toHaveBeenCalledWith(expect.objectContaining({ id: 'p1' }))
    await waitFor(() => expect(screen.queryByAltText('Rose')).not.toBeInTheDocument())
  })

  it('uploads chosen photos to the top of the gallery', async () => {
    api.addGalleryPiece.mockResolvedValue(piece(9, 'Ny'))
    renderPage()
    await screen.findByAltText('Rose')
    const file = new File(['x'], 'ny.jpg', { type: 'image/jpeg' })
    await userEvent.upload(screen.getByLabelText('Velg bilder til galleriet'), file)
    expect(api.addGalleryPiece).toHaveBeenCalledWith('a1', file, 0)
    await waitFor(() => expect(screen.getAllByRole('listitem')[0]).toContainElement(screen.getByAltText('Ny')))
  })
})
