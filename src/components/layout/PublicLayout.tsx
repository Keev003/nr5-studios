import { Outlet } from 'react-router-dom'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { Footer } from './Footer'
import { Header } from './Header'
import { MobileBookBar } from './MobileBookBar'
import { ScrollToHash } from './ScrollToHash'

/** The public website: dark brand theme (brand book v2.0), header, footer and scroll reveals. */
export function PublicLayout() {
  useScrollReveal()
  return (
    <div className="theme-brand flex min-h-dvh flex-col bg-cream text-ink">
      <ScrollToHash />
      <Header />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileBookBar />
    </div>
  )
}
