// Known-answer check for the day / sunset / night slider in index.html (three.js r170 from ./vendor/).
// It cuts the page's own PALETTES, helpers and paletteAt() out of the file and runs them on three.js's Color and Vector3.
// 1. The page is pinned to three.js r170 and turns colour management off, so the hex colours reach the screen as written.
// 2. The stops sit at 0 (day), 0.5 (sunset) and 1 (night), and paletteAt() returns each palette exactly there.
// 3. Between stops it eases with smoothstep: at 0.25 and 0.75 every value is the mean of its two stops,
//    at 0.125 it is a quarter of the way in time but 0.15625 of the way in value (camera distance 6.55625, not 6.65).
// 4. Along the slider the camera only moves back (6.4 -> 7.4 -> 9.4), moon glitter only grows, stars only show past sunset,
//    every light direction stays unit length, and the name flips at 0.25 and 0.75.
// Usage: node palette-check.mjs              (checks the page)
//        control: node control-palette.mjs   (same check with colour management left on, the three.js default; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from './vendor/three.module.js';

const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function pagePalette() {
  const pieces = [
    html.match(/^const PALETTES = \[[\s\S]*?\n\];$/m),
    ...['clamp', 'smooth', 'lerp', 'col'].map((n) => html.match(new RegExp(`^const ${n} = .+;$`, 'm'))),
    html.match(/^function paletteAt\(s\) \{[\s\S]*?\n\}$/m),
  ];
  assert.ok(pieces.every(Boolean), 'PALETTES, clamp, smooth, lerp, col or paletteAt not found in index.html');
  return new Function('THREE', `${pieces.map((m) => m[0]).join('\n')}\nreturn { PALETTES, paletteAt };`)(THREE);
}

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const COLOUR_KEYS = ['deep', 'base', 'sky', 'crest', 'glare', 'lightCol', 'ambSky', 'ambGround', 'rim', 'reflTint'];
const NUMBER_KEYS = ['glareAmt', 'glarePow', 'glitter', 'rimAmt', 'spec', 'interior', 'reflAmt', 'stars', 'crestAmt', 'camDist', 'camElev', 'ink'];

export function check({ colorManagement = false } = {}) {
  const imports = html.match(/three@[\d.]+/g) || [];
  assert.ok(imports.length === 2 && imports.every((v) => v === 'three@0.170.0'), `import map not pinned to three@0.170.0: ${imports}`);
  assert.ok(html.includes('THREE.ColorManagement.enabled = false;'), 'the page no longer turns colour management off');
  THREE.ColorManagement.enabled = colorManagement;
  const { PALETTES, paletteAt } = pagePalette();

  assert.deepEqual(PALETTES.map((p) => [p.name, p.at]), [['day', 0], ['sunset', 0.5], ['night', 1]]);
  const expectAt = (s, a, b, w) => {
    const p = paletteAt(s);
    for (const k of COLOUR_KEYS) {
      const want = rgb(a[k]).map((v, i) => v + (rgb(b[k])[i] - v) * w);
      const got = [p[k].r, p[k].g, p[k].b];
      assert.ok(got.every((v, i) => near(v, want[i])), `s=${s} ${k}: got ${got.map((v) => v.toFixed(4))}, expected ${want.map((v) => v.toFixed(4))}`);
    }
    for (const k of NUMBER_KEYS) assert.ok(near(p[k], a[k] + (b[k] - a[k]) * w), `s=${s} ${k}: got ${p[k]}, expected ${a[k] + (b[k] - a[k]) * w}`);
    return p;
  };
  const [day, sunset, night] = PALETTES;
  expectAt(0, day, sunset, 0);
  expectAt(0.5, sunset, night, 0);
  expectAt(1, sunset, night, 1);
  const q1 = expectAt(0.25, day, sunset, 0.5);
  const q3 = expectAt(0.75, sunset, night, 0.5);
  const e = expectAt(0.125, day, sunset, 0.15625);
  assert.ok(near(q1.camDist, 6.9) && near(q3.camDist, 8.4) && near(e.camDist, 6.55625), 'camera distance known answers');

  let prev = null;
  for (let i = 0; i <= 200; i++) {
    const s = i / 200;
    const p = paletteAt(s);
    if (prev) {
      assert.ok(p.camDist >= prev.camDist - 1e-12, `camera moves closer at s=${s}`);
      assert.ok(p.glitter >= prev.glitter - 1e-12, `glitter drops at s=${s}`);
    }
    if (s <= 0.5) assert.equal(p.stars, 0, `stars before sunset at s=${s}`);
    for (const k of ['lightDir', 'glareDir']) assert.ok(near(p[k].length(), 1, 1e-6), `${k} not unit length at s=${s}`);
    prev = p;
  }
  assert.deepEqual([0.24, 0.26, 0.74, 0.76].map((s) => paletteAt(s).name), ['day', 'sunset', 'sunset', 'night']);
  return { q1, q3, e };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { q1, q3, e } = check();
  console.log('three@0.170.0 pinned, colour management off; stops day 0, sunset 0.5, night 1 reproduced exactly: ok');
  console.log(`smoothstep easing: camera distance ${e.camDist} at 0.125, ${q1.camDist.toFixed(4)} at 0.25, ${q3.camDist.toFixed(4)} at 0.75; deep at 0.25 = #${q1.deep.getHexString()}`);
  console.log('201 slider steps: camera only moves back, glitter only grows, no stars before sunset, unit light directions, names flip at 0.25 and 0.75: ok');
}
