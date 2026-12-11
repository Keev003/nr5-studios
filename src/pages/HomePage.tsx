import { About } from '@/components/home/About'
import { ArtistsSection } from '@/components/home/ArtistsSection'
import { Contact, CtaBand } from '@/components/home/Contact'
import { Gallery } from '@/components/home/Gallery'
import { Hero } from '@/components/home/Hero'
import { HowItWorks } from '@/components/home/HowItWorks'
import { Marquee } from '@/components/home/Marquee'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function HomePage() {
  usePageTitle()
  return (
    <>
      <Hero />
      <Marquee />
      <About />
      <ArtistsSection />
      <Gallery />
      <HowItWorks />
      <Contact />
      <CtaBand />
    </>
  )
}
