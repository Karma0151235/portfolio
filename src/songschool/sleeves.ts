import type { StaticImageData } from 'next/image'
import londonderry_air from './sleeves/londonderry-air.jpg'
import scarborough_fair from './sleeves/scarborough-fair.jpg'
import veni_emmanuel from './sleeves/veni-emmanuel.jpg'
import stille_nacht from './sleeves/stille-nacht.jpg'
import kings_of_orient from './sleeves/kings-of-orient.jpg'
import rockingham from './sleeves/rockingham.jpg'
import passion_chorale from './sleeves/passion-chorale.jpg'
import lasst_uns_erfreuen from './sleeves/lasst-uns-erfreuen.jpg'
import nun_bitten from './sleeves/nun-bitten.jpg'
import lobe_den_herren from './sleeves/lobe-den-herren.jpg'
import nicaea from './sleeves/nicaea.jpg'
import ode_to_joy from './sleeves/ode-to-joy.jpg'
import auld_lang_syne from './sleeves/auld-lang-syne.jpg'
import wiegenlied from './sleeves/wiegenlied.jpg'
import skye_boat_song from './sleeves/skye-boat-song.jpg'
import korobeiniki from './sleeves/korobeiniki.jpg'
import bring_a_torch from './sleeves/bring-a-torch.jpg'
import in_dulci_jubilo from './sleeves/in-dulci-jubilo.jpg'
import new_britain from './sleeves/new-britain.jpg'
import antioch from './sleeves/antioch.jpg'

export type Sleeve = { img: StaticImageData; alt: string; by: string; page: string }

/** a public-domain picture for each record, from its song's Wikipedia page or Wikimedia Commons */
export const SLEEVES: Record<string, Sleeve> = {
  'londonderry-air': { img: londonderry_air, alt: "George Petrie's 1855 printing of the Londonderry Air, a page of engraved music", by: "George Petrie", page: "https://commons.wikimedia.org/wiki/File:Londonderry_Air,_first_print_1855,_sheet_music_edited_by_George_Petrie.jpg" },
  'scarborough-fair': { img: scarborough_fair, alt: "Grimshaw, a pale beach at Scarborough with small figures on the sand", by: "John Atkinson Grimshaw", page: "https://commons.wikimedia.org/wiki/File:Grimshaw_Scarborough_Beach_121087.jpg" },
  'veni-emmanuel': { img: veni_emmanuel, alt: "a printed hymnal page of Veni, veni, Emmanuel", by: "unknown", page: "https://commons.wikimedia.org/wiki/File:Veni,_veni,_Emmanuel.jpg" },
  'stille-nacht': { img: stille_nacht, alt: "Joseph Mohr's handwritten score of Stille Nacht", by: "Joseph Mohr", page: "https://commons.wikimedia.org/wiki/File:Autograph_Mohr_Stille_Nacht.png" },
  'kings-of-orient': { img: kings_of_orient, alt: "Murillo, the Magi kneeling before the Virgin and Child", by: "Bartolomé Esteban Murillo", page: "https://commons.wikimedia.org/wiki/File:Bartolom%C3%A9_Esteban_Murillo_-_Adoration_of_the_Magi_-_Google_Art_Project.jpg" },
  'rockingham': { img: rockingham, alt: "workshop of Botticelli, Christ carrying the cross", by: "Workshop of Sandro Botticelli", page: "https://commons.wikimedia.org/wiki/File:Sandro_Botticelli_-_Christ_Carrying_the_Cross._1490-1.jpg" },
  'passion-chorale': { img: passion_chorale, alt: "Van Dyck, the crowning with thorns", by: "Anthony van Dyck", page: "https://commons.wikimedia.org/wiki/File:Anthonis_van_Dyck_004.jpg" },
  'lasst-uns-erfreuen': { img: lasst_uns_erfreuen, alt: "the oldest printing of Lasst uns erfreuen (1625), music and blackletter text", by: "unknown", page: "https://commons.wikimedia.org/wiki/File:LasstUnsErfreuen1625.jpg" },
  'nun-bitten': { img: nun_bitten, alt: "a 1653 printing of Nun bitten wir den Heiligen Geist, music and blackletter text", by: "unknown", page: "https://commons.wikimedia.org/wiki/File:Nun_bitten_wir_den_Heiligen_Geist_(1653).jpg" },
  'lobe-den-herren': { img: lobe_den_herren, alt: "Neander's 1686 printing of Lobe den Herren, blackletter text", by: "Joachim Neander", page: "https://commons.wikimedia.org/wiki/File:Lobe_den_Herren.jpg" },
  'nicaea': { img: nicaea, alt: "Thomas Phillips, portrait of Reginald Heber, who wrote the words", by: "Thomas Phillips", page: "https://commons.wikimedia.org/wiki/File:Reginald_Heber.jpg" },
  'ode-to-joy': { img: ode_to_joy, alt: "Schiller's handwritten Ode an die Freude", by: "Friedrich Schiller", page: "https://commons.wikimedia.org/wiki/File:Schiller_an_die_freude_manuskript_2.jpg" },
  'auld-lang-syne': { img: auld_lang_syne, alt: "an engraving of friends drinking together at a table, for Burns's Auld Lang Syne", by: "J. M. Wright and Edward Scriven", page: "https://commons.wikimedia.org/wiki/File:John_Masey_Wright_-_John_Rogers_-_Robert_Burns_-_Auld_Lang_Syne_crop.jpg" },
  'wiegenlied': { img: wiegenlied, alt: "Brahms's Wiegenlied, a printed page of music", by: "Johannes Brahms", page: "https://commons.wikimedia.org/wiki/File:Guten_Abend,_gut_Nacht_(Brahms).jpg" },
  'skye-boat-song': { img: skye_boat_song, alt: "Allan Ramsay, portrait of Flora MacDonald, who rowed with the prince to Skye", by: "Allan Ramsay", page: "https://commons.wikimedia.org/wiki/File:Allan_Ramsay_(1713-1784)_-_Flora_Macdonald_-_WA1960.76_-_Ashmolean_Museum.jpg" },
  'korobeiniki': { img: korobeiniki, alt: "the cover of a Russian songbook: a pedlar and a young woman", by: "unknown", page: "https://commons.wikimedia.org/wiki/File:%D0%9A%D0%BE%D1%80%D0%BE%D0%B1%D0%B5%D0%B9%D0%BD%D0%B8%D0%BA%D0%B8._%D0%A1%D0%B1%D0%BE%D1%80%D0%BD%D0%B8%D0%BA_%D1%80%D1%83%D1%81%D1%81%D0%BA%D0%B8%D1%85_%D0%BF%D0%B5%D1%81%D0%B5%D0%BD_%D0%B8_%D1%80%D0%BE%D0%BC%D0%B0%D0%BD%D1%81%D0%BE%D0%B2.jpg" },
  'bring-a-torch': { img: bring_a_torch, alt: "Georges de La Tour, a candle lighting a newborn in its mother's arms", by: "Georges de La Tour", page: "https://commons.wikimedia.org/wiki/File:Georges_de_La_Tour_-_The_New-born_-_WGA12349.jpg" },
  'in-dulci-jubilo': { img: in_dulci_jubilo, alt: "the first printing of In dulci jubilo in Piae Cantiones (1582)", by: "Henricus Theodoricus Nylandensis", page: "https://commons.wikimedia.org/wiki/File:In_dulci_jubilo.jpg" },
  'new-britain': { img: new_britain, alt: "the tune New Britain in Southern Harmony (1847)", by: "William Walker", page: "https://commons.wikimedia.org/wiki/File:New_Britain_Southern_Harmony_Amazing_Grace.jpg" },
  'antioch': { img: antioch, alt: "portrait of Isaac Watts, who wrote the words", by: "unknown", page: "https://commons.wikimedia.org/wiki/File:Isaac_Watts_from_NPG.jpg" },
}
