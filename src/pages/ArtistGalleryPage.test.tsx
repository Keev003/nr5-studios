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
  it.each([['shmoky', 'Shmoky'], ['aj', 'AJ']])('shows every piece in %s’s gallery as an enlargeable thumbnail', (slug, name) => {
    renderAt(`/galleri/${slug}`)
    expect(screen.getByRole('heading', { level: 1, name })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Vis større:/ })).toHaveLength(portfolios[slug]!.length)
    expect(screen.getByRole('link', { name: `Book med ${name}` })).toHaveAttribute('href', `/booking?artist=${slug}`)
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
