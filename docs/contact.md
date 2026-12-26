# Deep Field · Contact

This optional cut is available at [the cinema comparison](/studies/?view=cinema). The original [three paths](/studies/?view=paths) remain available. No updated production entry point is required.

| Flight | Opening photograph | Approach |
| --- | --- | --- |
| [Contact](/studies/?view=flight&cut=film&route=dawn) | Two taps at the viewport | Cross the sunrise and pass a gold probe |
| [Reach](/studies/?view=flight&cut=film&route=eclipse) | An outstretched glove above the horizon | Eclipsed sun, reverse bank and warm shadows |
| [Nightfall](/studies/?view=flight&cut=film&route=polar) | Auroral light in the visor | Polar roll, blue rings and an orbiting satellite |

The opening is a static photographic composition with a separate optical layer. Tapping the raised glove on Contact or choosing Follow me starts the tour with sound. On the other two routes use Follow me. A wheel, touch scroll, navigation action or Escape interrupts it. Resume leaves the listener's sound choice intact. Manual scrolling is silent by default. Orbit planet adds a complete turn at the two stops. Drag sideways across the planet to choose the angle.

The same chapter coordinate drives live WebGL drawing, title scale and the adaptive score. The three overlapping motion windows have separate hull, rock and discarded-panel geometry. The camera reaches the first stop at 10.05 seconds, leaves after 4.5 seconds, reaches the project planet at 24.55 seconds and arrives at the work section at 34.5 seconds. Direct links accept shot=ship, shot=rocks and shot=orbit. Reduced motion and WebGL loss keep the information accessible in a static layout.

## References and decisions

- [NASA Eyes](https://science.nasa.gov/eyes/) offers an interactive view of space. The approach here keeps the planet as the reference for a change in bearing. Planetary assets and their credits are listed in [Design studies](design-studies.md).
- [Jordan in Space](https://hakolkal.com/corporate/en/projects/space/) uses a guided flight through a portfolio. Here the visitor's first encounter is with a person through glass. Native scrolling and direct project links remain available at any point.
- [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) informed the pixel budget. Foreground geometry shares one vertex buffer and the existing noise texture. The WebGL loop rests behind the opening and after landing.
- The [W3C guidance on motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions) and [MDN audio autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) informed the explicit start, reduced-motion alternative and opt-in sound. The cover has a priority hint and a separate portrait source for the first route, following [web.dev on LCP](https://web.dev/articles/optimize-lcp).
- The site uses the existing Transit score. Three original Sound effects are stored as optimized MP3s under studies/flight/contact. The spacecraft pass was trimmed and given a short echo. The two debris cues use different playback rates and stereo positions. The sounds represent the experience from inside the craft.
- The project list links to [Ritasto](https://ritasto.com/) and its [gift gallery](https://preview.ritasto.com/). The latter currently uses a preview host. Check the destination before a production release.

## Validation

Run npm run typecheck, npm run lint and npm test. The browser suite includes a complete real-time flight with failed audio requests in Chromium and a mobile WebKit viewport. Manual checks on physical phones, including extended thermal load and audio interruptions, are still advisable.

## Opening frame prompts

The following prompts were used in ImageGen. The portrait uses the original window image as a visual reference. The site serves only the optimized WebP derivatives.

### window.webp

Create a stunning original 2.3:1 widescreen large-format live-action sci-fi film still, edge to edge, no text, no letterbox. POV looking out through a spacecraft observation window. Right in front of us floating in space on the RIGHT is ONE extremely convincing real astronaut in a detailed well-used off-white astronaut EVA suit with complex locking rings, tiny orange-red safety tabs, joint bellows. Extremely close, his massive helmet (center at x=70%, y=41%, height ~62% of image) entirely visible and attached shoulders going off bottom and right. Giant glossy dark bronze-black reflective curved visor hides face, with a gorgeous very fine intensely lit electric-blue arc of a planet reflected in the visor, brilliant warm point of sun, subtle detailed glints of the space station. His gloved right hand raised, curled into a loose fist to knock with his knuckles against the viewing glass near x=52%, y=62%, slightly defocused. The viewer wants to follow him. Intense contrast between a golden white hard grazing sunlight from upper left and deep cold dark blue shadows, high end tactile stitched textile detail, real optics, extremely restrained scattering on pane, micro scratches only catching in light. Left 43% is uninterrupted velvety near black outer space, a few very dim natural stars, negative space. Right background small portion of distant blue planet near lower edge. Restrained art direction, anamorphic photograph of a practical astronaut suit, very sharp and subtle grain, physically realistic speculars, exclusive luxury cinema. No illustration, no painted CGI look, no logos, no text, no flags, no labels, no UI, no border.

### tether.webp

An original, staggering wide 2.2:1 70mm cinematic photograph shot in low orbit from an astronaut POV in open space. A lifesize human astronaut drifting ahead of us, viewed from BEHIND three quarters turning his brass mirrored helmet towards us gesturing with one arm to follow him, wearing a very tactile bulky white weathered EVA suit, realistic rectangular life-support backpack, orange straps and connectors, a thin safety tether swooping off bottom right. His floating body is angled diagonally weightless, helmet positioned at x=69%, y=30%, body and boots extended down to x=85% near the bottom edge; large figure fills most of the height of frame on the RIGHT. The enormous sharply detailed cloud-streaked, azure deep-ocean planet curving across the BOTTOM RIGHT with an incredibly fine incandescent golden sunrise and layers of cold cyan atmospheric glow on the horizon behind his shoulder. Beautiful rays of light and a very restrained hint of anamorphic flare, realistic contrast, cold shadows with fine details, angled composition, hugely awe inspiring. Left 43 percent of frame almost completely empty deep black space with very few dim pinprick stars all the way down to the bottom left, as negative space. Real live action space photography and fine natural film grain. No writing or UI, no logos, no flags, no type, no borders, no fantasy illustration.

### aurora.webp

Ultra realistic epic IMAX live action photograph, wide 16:9 frame. A mysterious night spacewalk over the dark pole of Earth. A massive worn intricately detailed white and dark gray real EVA astronaut seen from the SIDE in the RIGHT of the image, profile facing LEFT, dark reflective curved visor catching a luminous turquoise aurora and a few very distant amber city lights of Earth. Crisp pearly rim light defines the helmet. Upper torso portrait, helmet center at x=73%, y=41% its height 53% of frame, shoulder extends past bottom RIGHT edge, arm reaching out towards bottom center. Cinched hoses cloth locks, jacket pressure seams and backpack. One tiny warm amber running lamp. Dark silent still of incredible scale. The Earth is upside down, the curved dark blue limb and a glistening emerald auroral curtain top right fading away by mid frame; soft black negative space with faint pinpoints of stars on entire LEFT half all the way to bottom. Shot on 70mm in a space station in near darkness, high dynamic range, sharp, beautiful and photographic detail. Restrained cold blue and black and pale mint palette. No type, no symbols or logos, no characters from existing films. No illustration, no painted CGI look or fantasy. No border.

### window-portrait.webp

Create a companion vertical 9:19.5 film still for a phone, using this same original suit design, same sun in the visor, same window glass. Recompose with helmet near center in upper 40% of frame with room for top navigation above, raised fist pressed against window near center-left in the middle above the 50% line, lower half falls off into nearly BLACK deep shadows on the suit and out of focus window rim to reserve dark space for text to be added later. Physically realistic, gorgeous, very cinematic. No text, no writing or UI.
