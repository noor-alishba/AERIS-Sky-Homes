import { picUrl } from './pictures.js'

/*
 * Image references used across the site:
 *  - a number 1–33  → one of the original AERIS photographs (hosted image proxy)
 *  - 'u:<id>'       → illustrative photography from Unsplash (free Unsplash Licence), used only for the two
 *                     developments the AERIS set does not photograph: Hillside Estates and Private Villas.
 *                     These are labelled "Illustrative photography" wherever they appear.
 */
export const STOCK = {
  // Hillside Estates (all landscape)
  hillsideHero: 'u:1614358706930-5dfbb54ee968', // hillside house and cypress above the valley at sunset
  hillsideStepped: 'u:1782720794701-8501db8f2901', // sleek residences stepped into a landscaped hillside
  hillsidePool: 'u:1790535002326-ac8f64a5922b', // infinity pool over a forested hillside
  hillsideSunset: 'u:1739129264492-fc983479b85d', // house on a planted hill at sunset
  hillsideDusk: 'u:1598266509907-592eacbee5ff', // modern house at dusk
  // Private Villas (all landscape)
  villasHero: 'u:1792955104652-9cc26c57468b', // white buildings on a coastal cliff, orange sky
  villasGlass: 'u:1783497607905-2ad168af9b4b', // modern villa over the ocean at sunset
  villasWhite: 'u:1745761320791-5ae142edee8c', // white modern villa among palms
  villasCliff: 'u:1763656259774-cbb145e9b4d3', // cliffside villa above rocky shore
  villasSea: 'u:1595832880577-a84565468640', // villa and palms above the sea at sunset
}

export const isStock = (ref) => typeof ref === 'string' && ref.startsWith('u:')

export function imgUrl(ref, w = 1024) {
  if (typeof ref === 'number') return picUrl(ref, w >= 4096 ? 4096 : w >= 2048 ? 2048 : w >= 1024 ? 1024 : 512)
  if (isStock(ref)) return `https://images.unsplash.com/photo-${ref.slice(2)}?w=${w}&q=${w > 1600 ? 76 : 80}&auto=format&fit=crop`
  return ref
}

export function imgSrcSet(ref) {
  if (typeof ref === 'number') return [512, 1024, 2048].map((w) => `${imgUrl(ref, w)} ${w}w`).join(', ')
  if (isStock(ref)) return [640, 1280, 1920, 2560].map((w) => `${imgUrl(ref, w)} ${w}w`).join(', ')
  return undefined
}
