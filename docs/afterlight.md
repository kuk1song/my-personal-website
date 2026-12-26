# Afterlight

Open [/studies/?view=afterlight&edition=halo](/studies/?view=afterlight&edition=halo) or switch to [Veil](/studies/?view=afterlight&edition=veil). The gallery and Orbital Rescue remain separate routes. The home page is unchanged.

## Shot plan

The first five seconds carry the name, so advancing through the type becomes the first camera move. Halo uses serif type, warm dawn and a curved optical rim. Veil opens on the night side with widely spaced capitals, an unobstructed sky and a reversed arc. The routes share a score and the same three opportunities to steer.

| Seconds | Camera and light | Visitor |
| --- | --- | --- |
| 0–7 | Push through the name, leaving the curve of Earth as a reference for scale. | Start with sound or scroll silently. |
| 7–16 | Bank over city lights beneath moving curtains of aurora. | Follow the lights. |
| 16–29 | Approach the lunar limb. The score pulls back around totality, then the light returns. | Reveal the sun or return to shadow. |
| 29–46.5 | Exchange a thin line of light for the edge of a ring plane. | Change the inclination. |
| 46.5–60 | Pass the rings, slow down, leave space for the project index. | Choose a project, visit Ritasto or replay. |

Use the lower right selector to compare editions at the same instant. Append `&t=23` or `&t=39` to hold a shot. Drag horizontally to turn, scroll vertically to seek. Space toggles playback, Escape pauses, arrows seek, Home and End go to the ends. Work jumps directly to the portfolio. Page hiding pauses playback. The static route offers a portrait or landscape cover, contact details and work links without WebGL or audio.

## Rendering and sources

A WebGL2 fragment shader shades ray intersections with spheres and a ring plane. It uses directional lighting, graded maps, procedural atmospheric light and an optical rim. The sky and planet maps are artistic composites, not an astronomical simulation. The renderer budgets pixels and reduces resolution during sustained slow playback. The audio element loads an original one-minute instrumental score on demand. No character sprites, debris overlays or film clips are used in flight. The archived astronaut portrait appears in the About dialog.

The [asset notes](design-studies.md) credit ESO/S. Brunier, NASA Earth Observatory, NASA SVS, LROC and STScI. The [Milky Way panorama](https://www.eso.org/public/images/eso0932a/) is adapted from ESO/S. Brunier under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The engine crops and grades the image.

## Design references

- [Framestore on Project Hail Mary](https://www.framestore.com/work/project-hail-mary) informed the use of previs to judge scale and eyelines before adding foreground detail.
- [Dogstudio on Virgin Galactic](https://dogstudio.co/cases/virgin-galactic/) informed the transition between an immersive WebGL journey and readable content.
- [Lusion v3](https://rickcreates.com/design/r/2023-10-02-lusion-v3) and [FunTech](https://rickcreates.com/design/r/2026-10-09-experience-funtech-creativity) are related screen-interaction references. The original remembered site is unconfirmed.
- [W3C on animation from interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) informed the motion toggle and static path.
