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

/**
 * Gallery per artist slug. An artist without an entry here gets no
 * "Se galleri" link. To add photos: put NN.jpg (1600px high) and NN-thumb.jpg
 * (800px high) in public/gallery/<slug>/ and list them below.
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
}

export const galleryLinkFor = (slug: string) => `/galleri/${encodeURIComponent(slug)}`
