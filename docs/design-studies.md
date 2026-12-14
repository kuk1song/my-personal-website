# Portfolio design studies

The public entry at `/` is Little Orbit. The separate Vite entry at `/studies/` hosts a noindex comparison page. Anyone with its URL can access it if the build is published. Each study uses [the same project records](../src/projects.ts) and loads its own code and artwork on demand.

| Direction | Local route | Primary interaction |
| --- | --- | --- |
| A · Little Orbit | `/` | Follow the rocket past two miniature worlds. Land on the final world or jump to projects. |
| D · Deep Field | `/studies/?view=flight` | Scroll past sunrise and a ring system. Land at `#station` or skip to `#work`. |
| E · Form Index | `/studies/?view=folio` | Change the sculpture by clicking it or either arrow. Expand an entry at `#work`. |
| F · Afterglow | `/studies/?view=dusk` | Use touch or arrow keys and Enter. Open `#projects`, `#profile` or `#contact`. |

## Deep Field

Deep Field is the current design direction as of 2026-12-14. Compare all three flights at [the route gallery](/studies/?view=paths). The selector changes the route in place. Use native scrolling to fly through the typography, wave to the visitor at `#about`, approach the ring system at `#station` or jump directly to the project links at `#work`. The project illustrations are custom SVG interpretations.

| Route | Address | Camera and visitor |
| --- | --- | --- |
| D1 · Dawn | `/studies/?view=flight&route=dawn` | Daybreak over the Mediterranean, a gentle arc and a robot |
| D2 · Eclipse | `/studies/?view=flight&route=eclipse` | A backlit moon, a turn in the opposite direction and a suited astronaut |
| D3 · Aurora | `/studies/?view=flight&route=polar` | A steeper bank over auroral light, an ice giant and a robot |

The [shader](../studies/flight/space.frag) traces rays through a fictional planetary system. Lighting, atmosphere, distances, orbits and the rings are artistic choices. The [renderer](../studies/flight/renderer.ts) uses smaller phone textures, a [limited pixel budget](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices), a slower clock when idle and [page visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) to stop hidden rendering. The text uses [transform and opacity](https://web.dev/articles/animations-guide). Camera stills cover initial load, [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) and unavailable WebGL2. Audio starts on request. The soundtrack picker creates a browser object URL for the selected file. The file stays local and resets on reload.

### Image and audio credits

- [Milky Way](../studies/flight/maps/way.webp) adapted from [The Milky Way panorama](https://www.eso.org/public/images/eso0932a/) by ESO/S. Brunier, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Cropped, resized, encoded as WebP and color graded in the shader.
- [Coastal lights](../studies/flight/maps/coast.webp) use a regional grayscale crop of NASA Earth Observatory's 2016 [Black Marble](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/). The [cloud layer](../studies/flight/maps/cloud.webp) uses the [Blue Marble cloud composite](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/), Reto Stöckli, NASA Earth Observatory.
- [Lunar surface](../studies/flight/maps/moon.webp) adapted from the [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/), NASA's Scientific Visualization Studio, LROC. The [giant's bands](../studies/flight/maps/bands.webp) adapt a [2015 Hubble Jupiter map](https://svs.gsfc.nasa.gov/12021/), NASA's Goddard Space Flight Center / Space Telescope Science Institute.
- [Daylight](../studies/assets/earth.webp) uses the August 2004 topography and bathymetry map from [Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/), Reto Stöckli, NASA Earth Observatory, NASA Goddard Space Flight Center. Resized to 3072 × 1536 and encoded as WebP.
- [Night lights](../studies/assets/night.webp) use the 2016 3 km map from [Black Marble](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), NASA Earth Observatory. Resized to 3072 × 1536 and encoded as WebP.
- [Storms](../studies/assets/storms.webp) uses procedural noise. [Far Beacon](../studies/assets/beacon.mp3) is an original 16-bar loop synthesized with [score.py](../scripts/studies/score.py). No film recordings are included.

## Rebuilding the previews

The committed assets are ready for Vite. Run only the commands needed for changed art from the repo root. The optional authoring tools are Blender, cwebp, Python with NumPy and SciPy, FFmpeg and Playwright's Chromium and WebKit browsers.

```sh
# Rebuild the two 12-frame greeting atlases if the models change.
for character in robot eva
do
  blender -b -t 5 -P scripts/studies/courier.py -- "$character"
  ffmpeg -y -i "renders/$character/%02d.png" -vf tile=4x3 -frames:v 1 "renders/$character.png"
  cwebp -q 88 "renders/$character.png" -o "studies/flight/maps/$character.webp"
done

node scripts/studies/storms.mjs
python3 scripts/studies/score.py
blender -b -t 6 -P scripts/studies/sculptures.py -- 1440 18
for id in 0 1 2
do
  cwebp -q 90 -m 6 "renders/figure-$id.png" -o "studies/assets/figure-$id.webp"
done

# Start npm run dev in a second terminal. Set STUDIO_URL if the port differs.
node scripts/studies/posters.mjs
node scripts/studies/gallery.mjs
npm test
```

The first capture script updates the 18 Deep Field camera stills. The second saves full PNGs to `renders/studies/` and optimized thumbnails to `studies/preview/`. The gallery shows screenshots taken at 1440 × 900 in Chromium and 390 × 844 at 2× in mobile WebKit. Verify scrolling, device rotation, audio and thermal performance on physical devices before deployment.

## Typography

Self-hosted under SIL OFL 1.1 with the following licenses included in the gallery and source tree. [Outfit](../src/assets/outfit-license.txt), [Space Grotesk](../studies/assets/spacegrotesk.txt), [Bodoni Moda](../studies/assets/bodonimoda.txt) and [Press Start 2P](../studies/assets/pressstart2p.txt).

## Afterglow artwork

The illustration was generated with the built-in ImageGen tool and encoded as [studies/assets/observatory.webp](../studies/assets/observatory.webp) using cwebp at quality 92. Typography, controls, dialog content and star effects are rendered separately by the site.

### Final generation prompt

Create one beautiful original production pixel-art landscape for a personal website's full-bleed illustration. Wide 16:9 horizontal composition. A quiet summer evening looking out from a hillside observatory at the coast of a luminous city with the setting sun reflecting across a wide winding bay. A huge cloud-streaked starry sky, midnight ultramarine and purple high above, transitioning through lavender salmon and a glowing tangerine gold horizon, tall richly detailed banks of sunlit pink puffy cumulus on the far right. Horizon line two thirds down. A slender crescent moon and a faint short meteor. On the RIGHT at x=72%, y=61% a hand-crafted small round astronomical observatory with a big pale ivory dome telescope pointing upwards, glowing warm rectangular windows, railings, pipes, red windsock, antennas and tiny red beacon sits on a rocky wildflower and tall grass cliff. A tiny solitary figure with an orange backpack sitting with a white cat on a ledge gazing across the water. In foreground saturated dark purple navy plants, power pole and cables at the extreme right edge. Far below across the whole lower left is the city with tiny glittering lights and a bridge over the water. The upper and middle LEFT forty-five percent should be open, spacious deep blue-purple dusk sky with a few bright pinpoint stars to leave breathing room for a title to be placed later. Rich hand placed clusters, precise hard pixel steps, evocative 16-bit pixel art, gorgeous dramatic light, magical nostalgia, top quality art direction. No words or glyphs anywhere, no interface, no lettering, no typography, no borders, no logos or watermarks.
