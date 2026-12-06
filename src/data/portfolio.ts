import type { Localized } from '@/i18n/localized'

/** One finished piece in an artist's gallery (files live in public/gallery/<slug>/). */
export interface PortfolioImage {
  src: string
  thumb: string
  alt: Localized
}

const piece = (slug: string, n: number, alt: Localized): PortfolioImage => {
  const file = String(n).padStart(2, '0')
  return { src: `/gallery/${slug}/${file}.jpg`, thumb: `/gallery/${slug}/${file}-thumb.jpg`, alt }
}

const shmoky = (n: number, nb: string, en: string) => piece('shmoky', n, { nb, en })
const aj = (n: number, nb: string, en: string) => piece('aj', n, { nb, en })

/**
 * The photos that shipped with the website. Since migration 012 the galleries
 * live in the database and artists edit them in Dashbord → Galleri; this list
 * seeded those rows and is the fallback while loading, in tests and in demo mode.
 * The homepage's «Utvalgte tatoveringer» still picks from here (src/data/images.ts).
 */
export const portfolios: Record<string, PortfolioImage[]> = {
  shmoky: [
    shmoky(1, 'Haier, surfebrett med bølge og hibiskus på underarmen', 'Sharks, a surfboard with a wave and hibiscus on the forearm'),
    shmoky(2, 'Hannya-maske i sort med røde detaljer på leggen', 'Black hannya mask with red details on the calf'),
    shmoky(3, 'Bevinget engel med anatomiske detaljer på baksiden av overarmen', 'Winged angel with anatomical detail on the back of the upper arm'),
    shmoky(4, 'Røde sommerfugler og svarte ranker langs armen', 'Red butterflies and black vines along the arm'),
    shmoky(5, 'Rose og kors i realisme på hånden', 'Realistic rose and cross on the hand'),
    shmoky(6, 'Hodeskalle med peoner på låret', 'Skull with peonies on the thigh'),
    shmoky(7, 'Script: «Preserve your Humanity» på armen', 'Script: "Preserve your Humanity" on the arm'),
    shmoky(8, 'Fine line-tall «11:11» på håndleddet', 'Fine-line numbers "11:11" on the wrist'),
    shmoky(9, 'Rev i røyk og skyer på leggen', 'Fox in smoke and clouds on the calf'),
    shmoky(10, 'Navn i script, sommerfugl og stjerner på hånden', 'Name in script, a butterfly and stars on the hand'),
    shmoky(11, 'Smilende halvmåne med røde dråper', 'Grinning crescent moon with red drips'),
    shmoky(12, 'Fine line-blomster og ranker på underarmen', 'Fine-line flowers and vines on the forearm'),
    shmoky(13, 'Script: «Carti» på armen', 'Script: "Carti" on the arm'),
    shmoky(14, 'Script: «Godspeed» på underarmen', 'Script: "Godspeed" on the forearm'),
    shmoky(15, 'Kors med rosenkrans i sort og grått på underarmen', 'Black-and-grey cross with rosary on the forearm'),
    shmoky(16, 'Tegneseriefigur med pengesekk i realisme på underarmen', 'Realistic cartoon character with a money bag on the forearm'),
    shmoky(17, 'Liljer og datoer i fine line på underarmen', 'Fine-line lilies and dates on the forearm'),
    shmoky(18, 'Tegneseriefigur med pengesekk, sett fra siden', 'Cartoon character with a money bag, side view'),
    shmoky(19, 'Ornamentale torner og script på armene', 'Ornamental thorns and script on the arms'),
    shmoky(20, 'Script: «Worldwide» på overarmen', 'Script: "Worldwide" on the upper arm'),
  ],
  aj: [
    aj(1, 'Dato i romertall rundt underarmen', 'Date in Roman numerals around the forearm'),
    aj(2, '«Godspeed» i rød outline med svart script over, på underarmen', '"Godspeed" in red outline with black script on top, on the forearm'),
    aj(3, 'Ornamentale initialer i lettering på låret, rett etter timen', 'Ornamental lettered initials on the thigh, fresh after the session'),
    aj(4, 'Familietatovering med tekst, årstall og kirsebærblomster på underarmen', 'Family tattoo with text, years and cherry blossoms on the forearm'),
    aj(5, 'Liten fine line-rose bak øret', 'Small fine-line rose behind the ear'),
    aj(6, 'Fallende engel med vinger over skulderbladet', 'Falling angel with wings across the shoulder blade'),
    aj(7, 'Script: «That’s life» langs underarmen', 'Script: "That’s life" along the forearm'),
    aj(8, 'Script: «Love Life» over øvre del av ryggen', 'Script: "Love Life" across the upper back'),
    aj(9, 'Stor blackletter-lettering på underarmen', 'Large blackletter lettering on the forearm'),
    aj(10, 'Sol med spiral i dotwork mellom skulderbladene', 'Dotwork sun with a spiral between the shoulder blades'),
    aj(11, 'Delt portrett i sort og grått på armen', 'Split portrait in black and grey on the arm'),
    aj(12, 'Script: «Resilience» i rødt og svart på underarmen', 'Script: "Resilience" in red and black on the forearm'),
    aj(13, 'Håndskrevet «Yes you can.» på håndleddet, kopiert fra en lapp', 'Handwritten "Yes you can." on the wrist, copied from a note'),
    aj(14, 'Script langs ryggraden: «live a life you will remember»', 'Script along the spine: "live a life you will remember"'),
    aj(15, 'Pengesekk i sort og grått med rød tekst på underarmen', 'Black-and-grey money bag with red lettering on the forearm'),
    aj(16, 'Fallende engel over skulderbladet, sett fra en annen vinkel', 'Falling angel across the shoulder blade, another angle'),
    aj(17, 'Script: «Nemini crede» på ankelen', 'Script: "Nemini crede" on the ankle'),
  ],
}

export const galleryLinkFor = (slug: string) => `/galleri/${encodeURIComponent(slug)}`
