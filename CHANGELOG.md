# Changelog

## Unreleased

- First public version of both demos, with browser tests and GitHub Pages deploys.
- Fixed: an address ending in a word like `#constructor` no longer blanks the town page.
- Announced: both demo pages drop the `noindex` line, so search engines may list them. The missing-page page keeps it.
- Changed: a new look for both demos, in the same colors. The village, moon, path, grass and lanterns give way to a dark archive with one horizon. Each stone is now a monolith of dark glass that keeps its family's shape, with the failure etched in light and a trace of the run inside. The agent is drawn as threads of light, and signing turns the light gold.
- Changed: HADES and Ag3nt24 show heat held in glass in place of flames. Twenty-four threads wait at a pane until a person signs.
- Changed: headings use Instrument Sans, and records use JetBrains Mono. Marcellus and Cinzel are gone. The Ag3nt24 wordmark is flat text.
- Changed: controls are thinner and use fewer boxes. Copy, prices, flows and test hooks are unchanged.
- Changed: scenes at rest draw on every frame, and drop detail first when frames run slow.
- Added: `scripts/art.mjs` redraws the still pictures from the live scenes, and `docs/screens` holds screenshots of each screen.
- Removed: the old scenery scripts and raster art.
- Added: a new homes page at `#homes`, where repaired systems look for a new owner. A buyer checks the fit, the owner agrees, and a person signs before anything moves.
- Added: the client can pick Sell in the portal. The system gets repaired and tested first, then listed. A system nobody needs is never listed.
- Changed: the town page, the sample case and the new homes page use the same stones, type and spacing as the client portal. Each failure looks cut into the glass.
- Changed: the arrival on the first screen starts closer and has time to land before the verdict is signed.
- Changed: the arrival is lighter to draw. Its glow is painted only around the agent, and wide screens draw it at 30 frames a second.
- Removed: the older drawing code for the stones, and two still pictures no page used.
- Changed: the client portal uses the new client app look. One stone stands through the whole trip. It reads "Not known yet" until a person signs, then shows how the system failed.
- Added: a short ending on the client's stone for each way out: revived, sold or retired. It plays once, and the client can watch it again. With motion off, it opens on the finished picture.
- Added: the portal has its own button to pause the motion.
- Added: the gate shows each file going into a sealed sandbox of its own before anyone reads it.
- Added: the page says what the town's own agents do, and that they stop where a person has to sign.
- Added: the HADES sign-in shows an email, a passphrase and a 6-digit code. They're filled in and locked, so nobody types a real one.
- Added: in the HADES pipeline, a stopped stage says why and an unused stage says "Not in this case".
- Changed: the receipt ledger shows one chain for each case, and the button on a verdict reads "Sign and approve".
- Changed: the number of roles in service is counted from the role list on both pages.
