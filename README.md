# Kuki Song’s interstellar portfolio

[Live site](https://kuk1song.com/) · [Architecture](docs/technical-architecture.md) · [Design studies](docs/design-studies.md) · [License](LICENSE)

Visitors follow a rocket past a forest world and a mushroom world, then land on Project Planet. The header and the first screen also link directly to the work. The original English greeting, email, LinkedIn and optional Minibot are retained.

The site uses React, TypeScript, Vite and plain CSS. The dioramas are rendered offline in Blender. The browser handles the SVG flight path, astronaut gestures, depth, stars and optional synthesised sound.

## Run locally

Use Node 24 (see `.nvmrc`) and npm.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. The default development port is 8080.

## Verify

```sh
npm run typecheck
npm run lint
npm audit
npx playwright install chromium webkit
npm test
```

The Playwright suite builds the production app and starts a temporary local preview on port 4197. For manual checks use `npm run build` and `npm run preview`. Check iOS Safari and Android Chrome on hardware before publishing, including toolbar collapse, rotation, motion preferences, battery saver and the audio toggle.

## Edit content

- Change shared project records in [projects.ts](src/projects.ts) and the main site’s illustrated covers in [ProductsSection](src/components/ProductsSection.tsx).
- Edit the introduction, biography, stops and route in [InterstellarJourney](src/components/InterstellarJourney.tsx).
- The site supports `#home`, `#about`, `#station`, `#projects` and the earlier `#products` fragment.
- Refresh the sharing image at `public/og-image.png` with a 1200 × 630 capture when the design changes.

## Rebuild the artwork

The checked-in WebP files are ready to use. Blender and cwebp are only needed when the artwork changes. Run these commands from the repository root with Blender 5.3 and libwebp available.

```sh
blender -b -t 6 -P scripts/worlds.py -- 1440 18 grove dusk port
for planet in grove dusk port
do
  cwebp -q 87 -m 6 "renders/$planet.png" -o "src/assets/$planet.webp"
  cwebp -q 83 -m 6 -resize 800 800 "renders/$planet.png" -o "src/assets/$planet-sm.webp"
done
node scripts/nebula.mjs
```

Outfit is self-hosted under the [SIL Open Font License](src/assets/outfit-license.txt).
