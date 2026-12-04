# ThreeJSDottedDitherBoat Repository Instructions

## Scope

ThreeJSDottedDitherBoat is a single static page, `index.html`, with no build step and no asset files: the boat, the gull and the water are all built in code. Node checks live in `checks/`. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The dither sticks to surfaces, not to the screen. A second pass writes each surface's own 2D coordinates into a float target (the water uses world x and z; the boat and gull use boat-local coordinates through `uFrameInv`), and the dither pass indexes the threshold with them. Never index it by `gl_FragCoord`.
- Each surface's level is `log2(fwidth * uDotPx / uUnit)`, so one dither cell covers about **Dot size** CSS pixels at any distance; the pass blends the two neighbouring octaves by the fractional level so dots grow and split smoothly.
- `bayer8` is the textbook 8x8 Bayer matrix (row 0: 0 32 8 40 2 34 10 42, over 64) and repeats every 8 cells. Thresholds sit at rank/64 + 1/128, so an 8x8 tile averages back to the input tone to within 1/128 of a band.
- The slider runs from 0 (day, sun, bottom of the rail) through 0.5 (sunset) to 1 (night, moon, top). `paletteAt` eases between stops with smoothstep. Camera distance and height are part of each palette: the camera moves back from 6.4 (day) to 7.4 (sunset) to 9.4 (night). Moon glitter and reflected stars belong to night.
- Colour management is off and the output is linear, so the palette hex values reach the screen as written. The terminal version in `PythonProjects/PythonDottedDitherBoatTerminal` uses the same palette values; keep the two in step.
- The left rail stays: drag it to pick a time of day. `P` jumps to the next palette, `Space` pauses, `R` restarts the clock. Keys with Cmd, Ctrl or Alt are left to the browser, and `Space` on a focused button presses that button.
- The hamburger button opens and closes the settings with correct `aria-expanded`. The panel's palette and Play/Pause buttons follow the state, whether the rail, a key, the panel or the test hook changed it. The rail, the button and the open panel never overlap, down to a 375 px wide phone.
- `window.__app.drawAt(t, slider)` draws one exact frame synchronously and pauses the clock; browser tests depend on it, because background tabs do not run `requestAnimationFrame`. Keep it and the rest of `window.__app`.
- `prefers-reduced-motion` holds the water, boat and gull still and jumps straight to a new palette without easing.
- When WebGL 2 or float render targets (`EXT_color_buffer_float`) are unavailable, the page shows the `#nogl` message instead of a blank screen.
- Keep the current look. Change it only when asked, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/dotteddither-check.mjs && node --check /tmp/dotteddither-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node bayer-check.mjs        # exit 0: bayer8() in ../index.html is the textbook 8x8 Bayer matrix, tiles every 8 cells; tile mean within 1/128
node control-bayer.mjs      # exit 1: same check with the two octaves' weights swapped in bayer8
node palette-check.mjs      # exit 0: r170 pinned, stops at 0 / 0.5 / 1 exact, smoothstep known answers (camera 6.55625 at 0.125), camera only moves back
node control-palette.mjs    # exit 1: same check with three.js colour management left on
```

Both checks cut the page's own code out of `index.html`, so they fail loudly if the code they read is renamed or rewritten. Run them when the dither pass, `PALETTES` or `paletteAt` changes.

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: `http.server` listens on every interface by default and serves dot-directories, so without it anyone on the same network can read the whole repository folder, generated local state and caches included. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-04. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
