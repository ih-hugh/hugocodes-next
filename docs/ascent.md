# Vertical Summit climb

The scene stays beside the profile from About through Contact. On narrow screens it stays above the text. The climber uses the jacket, pack, joints, boots and staff from the BytFrontier game splash. The scarf loops through the banner's 80 wind poses every four seconds, even when the reader stops scrolling.

## Rebuilding the traveler and sky

The site serves the checked-in artwork from `public/studio/ascent`. Use Node 24, ImageMagick 7 and the BytFrontier checkout next to this project. Install the studio drawing dependencies once.

```sh
npm ci --prefix ../BytFrontier/docs/brand/summit/source
node scripts/sync-summit.mjs ../BytFrontier --check
node scripts/render-ascent.mjs ../BytFrontier
node scripts/render-ascent.mjs ../BytFrontier --check
```

The renderer reads `docs/brand/summit/source/First-Light.mjs` in the studio checkout. It draws 160 climbing and summit poses plus 16 slip poses per leading hand into `traveler.webp`. It renders the first pose with the scarf into `trailhead.webp` and writes the collar and snow contact coordinates to `lib/ascent/poses.json`.

`scripts/ascent-sky.mjs` separates the painted clouds in `range.webp` into two layers, fills the sky behind them and preserves the outline of the nearest peak. The resulting `sky.webp` lets the clouds pass behind the peak. The renderer's `--check` compares all four outputs without writing them.

## Keeping the feet on the snow

The cliff is a 1024 × 1536 painting. Each pixel on the 256 × 384 animation canvas corresponds to a 4 × 4 block in the painting. The canvas starts 96 sprite pixels above the rock so the traveler can stand on the peak. The lowest ledge is at (128, 360) on the canvas. Seven rises of 33 pixels put the top at (128, 129). The ridge, traveler and still move together. The pines and distant range travel at different speeds.

Opening **Earlier roles** extends the scroll range. When the traveler loses height, a boot slips and the high glove catches a lower shelf. After 0.8 seconds the normal climb finishes the reach to the new position. Closing the disclosure or scrolling past the catch returns control to the reader immediately.

## Checking motion

The stars drift up to six pixels in the 1402 × 1122 painting. The sun stays fixed and the highlights in `lib/ascent/landscape.ts` follow the painted water. The sky, reflections and scarf share a clock. Pausing, leaving the scene, hiding the tab or opening the reel stops the clock. Reduced motion and data saving use the still artwork without requesting the animation sheets.

After a production build, run the Chrome and WebKit checks in `AGENTS.md`. They check the vertical route, moving pixels in each layer, the slip and return after toggling Earlier roles, pause and resume, rotation, reel handoff, static fallbacks and recovery after a blocked sprite download.
