# AERIS Sky Homes — multi-page luxury real estate website

React 18 + Vite 5, React Router 6, Three.js (3D worlds), GSAP + ScrollTrigger (motion), WebGL 2 (the infinite dive).

## Run
```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the build
```

## Routes
| Route | Page |
|---|---|
| `/` | Home — 3D flight up the valley to Villa Aeris, development explorer, horizontal portfolio, vision, crown-to-penthouse scroll flight, residences, dive teaser, map, enquiry |
| `/developments` | Portfolio — filterable index with cursor previews + six feature blocks |
| `/developments/sky-tower` · `villa-aeris` · `waterfront` · `hillside` · `private-villas` · `sky-penthouses` | Project pages (own hero flight and atmosphere, scroll story, look-around scene with hotspots, features, residences, amenities, gallery + lightbox, location, next world, enquiry) |
| `/architecture` | Philosophy, pinned horizontal principles, 3D compositions, structure, materials, process |
| `/lifestyle` | Eight amenity chapters with a scroll-synced index |
| `/gallery` | 42 images, filters, zoom lightbox (keys / swipe) |
| `/about` | Brand story, values, timeline |
| `/contact` | 7-step enquiry form with validation and submission states (`?development=slug` preselects) |
| `/experience` | "The Dive" — the original 33-photograph infinite zoom, WebGL 2 |

## What needs to be supplied before launch
Copy `.env.example` to `.env`:
- `VITE_ENQUIRY_ENDPOINT` — where enquiries are POSTed as JSON. Without it the form says plainly that online enquiries are not connected and offers to copy the enquiry; nothing is reported as sent.
- `VITE_SALES_EMAIL`, `VITE_SALES_PHONE`, `VITE_SALES_ADDRESS` — shown as "to be supplied" until set.
- `VITE_NEWSLETTER_ENDPOINT` — footer sign-up. Without it the field says sign-up is not connected.

## Images and 3D
- `src/data/pictures.js` — the 33 original AERIS photographs (hosted image proxy, 512/1024/2048/4096 px). Used only for the developments they show: Sky Tower (1–6), its penthouse interiors (7–17), Villa Aeris (18–29), Waterfront (29–33, 1).
- `src/data/images.js` — illustrative photography from Unsplash (free Unsplash Licence, hot-linked from images.unsplash.com) for the two developments the AERIS set does not photograph: Hillside Estates and Private Villas. These are labelled "Illustrative photography" wherever they appear. Replace them with your own renders/photos when available.
- `src/three/PhotoScene.js` — the 3D engine. Photographs are placed in 3D space and seen through a perspective camera:
  nested AERIS pictures are stacked at slightly different depths (seamless zoom + real parallax), single photographs get depth relief, with sun rays, drifting dust, fog and colour grading.
- `src/components/Photo3D.jsx` — `HeroFlight` (hero camera flights), `ScrollFlight` (scroll-controlled 3D story sections), `DevExplorer` (camera travels between the six developments, drag to look, hotspots).

## Notes
- 3D scenes pause when off-screen, load light textures first and sharpen as the camera approaches, use lighter settings on phones, and fall back to still photographs without WebGL.
- Obsolete files from the first version (no longer imported, safe to delete): `src/three/Stage.js`, `src/three/worlds.js`, `src/three/common.js`, `src/components/WorldCanvas.jsx`, `tools/render.html`, `public/images/renders/`.
- `prefers-reduced-motion` disables drift, parallax, reveals and camera motion.
- `vercel.json` only adds the SPA rewrite so deep links like `/developments/villa-aeris` work on refresh. Remove it if you configure routing yourself.
