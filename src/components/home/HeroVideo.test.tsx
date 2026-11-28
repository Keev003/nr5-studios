import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HeroVideo } from './HeroVideo'

function mockMotionPreference(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

beforeAll(() => {
  // jsdom has neither media playback nor IntersectionObserver.
  window.IntersectionObserver = class {
    observe = vi.fn()
    disconnect = vi.fn()
  } as unknown as typeof IntersectionObserver
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
  HTMLMediaElement.prototype.pause = vi.fn()
})

describe('HeroVideo', () => {
  it('plays a muted, looping video with a pause control (WCAG 2.2.2)', async () => {
    mockMotionPreference(false)
    const { container } = render(<HeroVideo />)
    const video = container.querySelector('video')!
    expect(video).toBeInTheDocument()
    expect(video.muted).toBe(true)
    expect(video.loop).toBe(true)
    expect(container.querySelectorAll('source')).toHaveLength(2)

    // jsdom never actually plays media; report "playing" like a real browser would after autoplay.
    Object.defineProperty(video, 'paused', { configurable: true, get: () => false })
    await userEvent.click(screen.getByRole('button', { name: 'Sett videoen på pause' }))
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Spill av videoen' })).toBeInTheDocument()
  })

  it('shows only the still image when the visitor prefers reduced motion', () => {
    mockMotionPreference(true)
    const { container } = render(<HeroVideo />)
    expect(container.querySelector('video')).not.toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute('src', '/videos/hero-poster.jpg')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
