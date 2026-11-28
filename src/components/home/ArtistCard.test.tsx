import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { artists } from '@/data/artists'
import { ArtistCard } from './ArtistCard'

describe('ArtistCard', () => {
  it.each(artists)('links "Book med $name" to the booking flow with the artist preselected', (artist) => {
    render(
      <MemoryRouter>
        <ArtistCard artist={artist} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: `Book med ${artist.name}` })).toHaveAttribute(
      'href',
      `/booking?artist=${artist.slug}`,
    )
  })
})

describe('ArtistCard gallery link', () => {
  it('links "Se galleri" to the artist gallery when the artist has photos', () => {
    render(
      <MemoryRouter>
        <ArtistCard artist={artists.find((a) => a.slug === 'shmoky')!} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Se galleri' })).toHaveAttribute('href', '/galleri/shmoky')
  })

  it('hides the link for an artist without a gallery yet', () => {
    render(
      <MemoryRouter>
        <ArtistCard artist={artists.find((a) => a.slug === 'aj')!} />
      </MemoryRouter>,
    )
    expect(screen.queryByRole('link', { name: 'Se galleri' })).not.toBeInTheDocument()
  })
})
