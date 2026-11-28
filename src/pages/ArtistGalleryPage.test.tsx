import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { portfolios } from '@/data/portfolio'
import ArtistGalleryPage from './ArtistGalleryPage'

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/galleri/:slug" element={<ArtistGalleryPage />} />
      </Routes>
    </MemoryRouter>,
  )

describe('ArtistGalleryPage', () => {
  it('shows every piece in the artist gallery as an enlargeable thumbnail', () => {
    renderAt('/galleri/shmoky')
    expect(screen.getByRole('heading', { level: 1, name: 'Shmoky' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Vis større:/ })).toHaveLength(portfolios.shmoky!.length)
    expect(screen.getByRole('link', { name: 'Book med Shmoky' })).toHaveAttribute('href', '/booking?artist=shmoky')
  })

  it('shows the not-found page for an unknown artist', () => {
    renderAt('/galleri/ukjent')
    expect(screen.getByRole('heading', { name: 'Siden finnes ikke' })).toBeInTheDocument()
  })

  it('has an image file on disk for every gallery entry', () => {
    // Keys look like "../../public/gallery/shmoky/01.jpg"; the files are never loaded.
    const onDisk = new Set(Object.keys(import.meta.glob('../../public/gallery/**/*.jpg')).map((k) => k.replace('../../public', '')))
    for (const piece of Object.values(portfolios).flat()) {
      expect(onDisk).toContain(piece.src)
      expect(onDisk).toContain(piece.thumb)
    }
  })
})
