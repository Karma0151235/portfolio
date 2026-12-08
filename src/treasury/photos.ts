import type { StaticImageData } from 'next/image'
import accenture from './photos/accenture.jpg'
import figma from './photos/figma.jpg'
import hacklab from './photos/hacklab.jpg'
import oliverWyman from './photos/oliver-wyman.jpg'

/** Photos from the day, by award slug. Awards without one show their logos alone. */
export const AWARD_PHOTOS: Record<string, { src: StaticImageData; alt: string }> = {
  hacklab: { src: hacklab, alt: 'The team on stage at AmBank Group HackLab 2.0, holding the 3rd place board, with the hosts.' },
  figma: { src: figma, alt: 'The team beside the Figma Kuala Lumpur banner at MST Golf Arena, on the day of the Make-a-thon.' },
  accenture: { src: accenture, alt: 'The team in front of the Accenture AI Workshop & Case Day screen, October 2026.' },
  'oliver-wyman': { src: oliverWyman, alt: 'Participants at the Marsh McLennan and Oliver Wyman office for Ace the Case.' },
}
