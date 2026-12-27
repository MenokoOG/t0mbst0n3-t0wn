# T0mbSt0n3 T0wn

The public demo for T0mbSt0n3 T0wn, a place to bring AI systems that broke, and for Ag3nt24 with HADES, the tooling app it calls.

- Demo: https://menokoog.github.io/t0mbst0n3-t0wn/
- Ag3nt24 and HADES: https://menokoog.github.io/t0mbst0n3-t0wn/ag3nt24/

Every system, verdict and payment in the demo is made up. It takes no files and no money. The product itself is still being built, and its code isn't here.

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

Copyright 2026 classHuman AI LLC. All rights reserved. The fonts are under the SIL Open Font License, and each license sits beside its font in `site/fonts`.
