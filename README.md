# T0mbSt0n3 T0wn

The public demo for T0mbSt0n3 T0wn, a place to bring AI systems that broke, and for Ag3nt24 with HADES, the tooling app it calls.

- Demo: https://menokoog.github.io/t0mbst0n3-t0wn/
- Ag3nt24 and HADES: https://menokoog.github.io/t0mbst0n3-t0wn/ag3nt24/

Every system, verdict and payment in the demo is made up. It takes no files and no money. The product itself is still being built, and its code isn't here. This site is the design the product gets built to match.

## The look

A dark archive with one clean horizon. Each failed system rests as a monolith of dark glass, with its failure etched in light and a trace of its run inside. An agent is drawn as threads of light, and a signature turns the light gold. HADES keeps the same idea in heat: thin molten lines held in glass.

| T0mbSt0n3 T0wn | Ag3nt24 and HADES |
| --- | --- |
| ![The first screen of the town: a monolith of dark glass in a long hall](docs/screens/town-hero-desktop.jpg) | ![The first screen of Ag3nt24: threads of light held at a pane of glass until a person signs](docs/screens/ag3nt24-hero-desktop.jpg) |
| ![The street of nine monoliths](docs/screens/town-street-desktop.jpg) | ![The way into HADES](docs/screens/hades-gate-desktop.jpg) |

![The new homes page: repaired systems looking for a new owner](docs/screens/town-homes-desktop.jpg)

More screens, phone widths included, are in `docs/screens`.

The demo has four rooms: the town (`#town`), the client portal (`#portal`), new homes (`#homes`) and HADES (`#hades`).

Every scene is drawn in the browser on a canvas, with no image library. `site/js/kit.js` holds the shared drawing for the town, `site/js/stone.js` holds the client's stone in the portal, and `site/js/heat.js` holds HADES and Ag3nt24. The still pictures in `site/img` are taken from those scenes. To redraw them after a change, start the server and run `node scripts/art.mjs`.

## Run it

You need Node 22 or newer.

```bash
npm ci
npx playwright install chromium
npm run serve    # http://localhost:4173/t0mbst0n3-t0wn/
npm run check    # types and browser tests
```

To test the live address, run `SITE_URL=https://menokoog.github.io/t0mbst0n3-t0wn/ npm test`.

## Rights

Copyright 2026 classHuman AI LLC. All rights reserved. The fonts (Instrument Sans, Figtree and JetBrains Mono) are under the SIL Open Font License, and each license sits beside its font in `site/fonts`.
