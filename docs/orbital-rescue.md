# Orbital Rescue

Open [Flare](/studies/?view=rescue&course=flare) or [Umbra](/studies/?view=rescue&course=umbra) from the design studies. Both fly the same 38-second rescue. Flare passes to starboard over sunlit terrain. Umbra mirrors the intercept, crosses a polar aurora and takes a longer arc around a colder gas giant. The original [three routes](/studies/?view=paths) and [Contact](/studies/?view=cinema) remain independent.

| Time in seconds | Camera and cues |
| --- | --- |
| 0–3.2 | A pressure hull impact at 0.35, two glove contacts at 1.20 and 1.53, then a hand signal |
| 3.2–7.3 | The glazing retracts and paired shutters clear the flight path |
| 7.3–11 | Track the approaching rescue ship, roll past its registry and settle behind the engines |
| 11–23 | Follow the ship through three gaps in the debris field |
| 23–31.6 | Cross the plane of the rings and descend into a volume of moving clouds |
| 31.6–38 | Drift toward a rotating berth and browse Kuki’s projects and Ritasto |

## Interaction and fallback

Choose Begin flight or tap the astronaut to start. Tap the ship while paused for About. Tap the orbital berth to open Ritasto in the portfolio. Choose mute before departure for silent playback. Scroll or swipe vertically for a silent manual pass. During the chase, drag horizontally to change the orbital angle. Use Space to toggle playback and the left and right arrows to move 1.5 seconds while focus is outside controls. Use the scene buttons for longer jumps. Append `&t=8.35` to a route for the intercept or `#work` to open the portfolio. About and Work can interrupt the sequence at any point.

The renderer is imported only on a motion-enabled rescue page. Reduced motion, context loss and WebGL2 initialization failure leave a still from the same scene and accessible HTML. A media query selects the portrait image. Pause on tab hide prevents time and audio from advancing in the background.

## Rendering and assets

The pressure suit, articulated hands, cabin, spacecraft and berth are procedural Three.js meshes. Ring-plane and sphere intersections, atmospheric light, storms and volume sampling run in the background shader. The visor samples a locally captured [cube map](https://threejs.org/docs/pages/CubeCamera.html). The near field uses a short shadow frustum. The canvas has a pixel budget that drops during sustained slow frames. Geometry and shader resources are shared where possible. See [MDN’s WebGL recommendations](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) and [Web Audio guidance](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices).

The rock relief generator is in `studies/rescue/rocks/surface.py`. The hull and registry generator is in `scripts/studies/rescue-ship-textures.py`. Both require Python, NumPy, Pillow and SciPy. The ship stencil uses DIN Alternate Bold on macOS and falls back to DejaVu Sans Bold. Generated maps are checked in.

The galaxy uses a cropped and color-graded [ESO/S. Brunier panorama](https://www.eso.org/public/images/eso0932a/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [design studies](./design-studies.md) for planetary imagery, map sources and font notices. The score, hull impact, hatch and propulsion clips were generated for this scene with OpenAI Sound. Three earlier original cues are reused from [Contact](./contact.md). All flight audio is local. No third-party music player or audio service is contacted during the flight.

Run `npm run typecheck`, `npm run lint` and `npm test -- tests/rescue.spec.ts --workers=1`. The tests cover the controls, end links and both fallback modes on Chromium and mobile WebKit. When a host cannot initialize WebGL2, check the test report for skips and verify the moving sequence on a capable device.
