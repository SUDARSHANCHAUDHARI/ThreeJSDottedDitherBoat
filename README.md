# ThreeJSDottedDitherBoat

**Live demo:** https://ditherboat.three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A rowboat with a gull on rippling water, drawn in ordered-dither dots that stick to the surfaces, from green day through gold sunset to navy night, rendered live with three.js.

ThreeJSDottedDitherBoat is a single-page WebGL piece. A small white rowboat sits on calm water with a gull perched on its stern, rings spreading slowly out from the hull. Every surface is broken into dots by an 8x8 ordered (Bayer) dither, and the dots belong to the surfaces: the pattern on the water stays on the water and the pattern on the boat rides with the boat. It is for anyone who likes print-style dithering and wants to see it move.

## Screenshots

![ThreeJSDottedDitherBoat screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSDottedDitherBoat screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSDottedDitherBoat screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSDottedDitherBoat screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSDottedDitherBoat screenshot 5](screenshots/screenshot-5.jpg)

## Overview

The boat, the gull and the water are all built in code: no model file, no textures, no npm install and no build step. Each frame is drawn in three passes. A colour pass renders the scene, a second pass writes the surface coordinates of whatever each pixel sees, and a full-screen dither pass turns the colour into a few tones of dots, choosing each dot from the Bayer matrix by those surface coordinates rather than by screen position. A slider on the left edge moves the light from day to sunset to night, and the camera eases back as it gets darker.

## Features

- Surface-stable dithering: the dot pattern is fixed to the water, the hull and the gull, so the dots move with them instead of swimming on the screen.
- Dots keep about the same size on screen at any distance; as a surface comes closer or recedes, the dot grid grows or splits smoothly.
- A rowboat with strakes, rails, two thwarts and a floor, and a gull on the stern rail, all built from a few curves and simple shapes.
- Rings that spread out from the hull, wind streaks, a mirrored reflection of the boat broken up by the ripples, and a soft shadow where the hull meets the water.
- Three palettes on one slider: **Day** (green water, pale sun glare), **Sunset** (gold, a warm rim light on the boat) and **Night** (navy, a column of moon glitter and reflected stars). The camera moves back as the slider goes from day to night.
- The left rail picks the time of day: drag it anywhere between the sun and the moon.
- Keys: `P` next palette, `Space` pause, `R` restart.
- A hamburger button opens the settings: **Palette** (Day, Sunset, Night), **Motion** (Play, Pause), **Restart**, and sliders for **Dot size**, **Tones** and **Speed**.
- Reduced-motion support: with `prefers-reduced-motion`, the water, the boat and the gull hold still and palettes change at once.
- A plain message instead of a blank screen when WebGL 2 or float render targets are not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSDottedDitherBoat.git
cd ThreeJSDottedDitherBoat
python3 -m http.server 8080
# open http://localhost:8080
```

Requirements: a current browser with WebGL 2 and float render targets (`EXT_color_buffer_float`), and an internet connection. three.js and the fonts load from a CDN.

## How It Works

- **Surface coordinates.** In the second pass the water writes its world x and z, and the boat and gull write their position in the boat's own frame, projected on the axis their normal faces most. Because the boat's coordinates come from its own frame, its dots travel with it as it bobs.
- **Dot size.** Each surface also writes `log2(fwidth · dot size / unit)`: how many octaves of the dither cell to climb so one cell covers about one dot on screen. The dither pass reads the two neighbouring octaves and blends their thresholds by the fractional part, so the grid changes size without popping.
- **Dithering.** The pass quantises luminance to a few tones (**Tones**, default 4) after a gamma of 0.8. The threshold is the 8x8 Bayer matrix, built from the 2x2 one as `bayer8(a) = bayer4(a / 2) / 4 + bayer2(a)`, plus 1/128 so every rank sits in the middle of its band. Over one 8x8 tile the dots average back to the input tone. Each dot keeps the hue of the colour it replaces.
- **Water.** The rings are sharp crests travelling outward from a tapered outline of the hull, wobbled by noise and fading with distance. Two layers of drifting noise add wind streaks. The surface normal from both gives the sky reflection, the sun or moon glare, and the glitter, which is kept to the column of water between the camera and the light.
- **Reflection.** A mirrored copy of the boat is drawn into its own target each frame and read back with an offset from the ripples.
- **Palettes.** Day, sunset and night sit at 0, 0.5 and 1 on the slider. Every value in them, colours, light direction, glitter, stars, camera distance and height, is blended between the two nearest stops with smoothstep. Colour management is off, so the hex colours reach the screen as written.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- `ShaderMaterial`, `WebGLRenderTarget` (8-bit colour and reflection targets, a float target for surface coordinates)
- WebGL 2 and GLSL
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://ditherboat.three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-left corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `ditherboat`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
