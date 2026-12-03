// Known-answer check for the ordered dither in index.html. It cuts the page's own GLSL out of the file and runs it in JS.
// 1. bayer8() is the textbook 8x8 Bayer matrix: ranks 0..63 over 64, row 0 = 0 32 8 40 2 34 10 42, and it repeats
//    every 8 cells in x and y (negative cells too), so the pattern tiles across the water and the hull.
// 2. The threshold offset (+1/128) centres each rank in its band, so over one 8x8 tile the quantised level
//    averages back to the input to within 1/128 of a band, for 2, 4 and 8 tones.
// Usage: node bayer-check.mjs              (checks the page)
//        control: node control-bayer.mjs   (same check with the two octaves' weights swapped; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

// The three one-line GLSL functions bayer2, bayer4 and bayer8, as written in the page.
export function pageBayerGlsl() {
  const lines = html.match(/^float bayer[248]\(vec2 a\) \{ .+ \}$/gm);
  assert.ok(lines && lines.length === 3, 'bayer2/bayer4/bayer8 not found in index.html');
  return lines.join('\n');
}

// Enough GLSL for those lines: vec2 is {x, y}; "k * a" with a scalar k is the only vector maths they use.
function toJs(glsl) {
  const js = glsl
    .replace(/float (bayer[248])\(vec2 a\) \{/g, 'function $1(a) {')
    .replace(/(\d+\.\d+) \* a\b/g, 'mul($1, a)');
  assert.ok(!/vec2|float /.test(js), `GLSL left after translation: ${js}`);
  const floor = (a) => ({ x: Math.floor(a.x), y: Math.floor(a.y) });
  const fract = (v) => v - Math.floor(v);
  const mul = (k, a) => ({ x: k * a.x, y: k * a.y });
  return new Function('floor', 'fract', 'mul', `${js}\nreturn bayer8;`)(floor, fract, mul);
}

const BAYER8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

export function check(glsl) {
  const bayer8 = toJs(glsl);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const got = bayer8({ x: x + 0.5, y: y + 0.5 }) * 64;
      assert.equal(got, BAYER8[y][x], `bayer8 cell (${x}, ${y}) = ${got}/64, expected ${BAYER8[y][x]}/64`);
    }
  }
  for (let y = -16; y < 24; y++) {
    for (let x = -16; x < 24; x++) {
      const want = BAYER8[((y % 8) + 8) % 8][((x % 8) + 8) % 8] / 64;
      assert.equal(bayer8({ x: x + 0.25, y: y + 0.75 }), want, `bayer8 does not repeat every 8 cells at (${x}, ${y})`);
    }
  }
  return bayer8;
}

// The threshold offset and the quantiser line from the dither pass, run on the page's bayer8.
export function checkMean(bayer8) {
  const off = html.match(/float t = mix\(mix\(t00, t10, w\.x\), mix\(t01, t11, w\.x\), w\.y\) \+ (\d+\.\d+) \/ (\d+\.\d+);/);
  assert.ok(off, 'threshold line not found in index.html');
  const offset = Number(off[1]) / Number(off[2]);
  const qm = html.match(/float q = \((lo \+ step\(t, y - lo\))\) \/ uLevels;/);
  assert.ok(qm, 'quantiser line not found in index.html');
  const quantise = new Function('step', 'lo', 't', 'y', 'uLevels', `return (${qm[1]}) / uLevels;`);
  const step = (edge, v) => (v < edge ? 0 : 1);
  let worst = 0;
  for (const levels of [2, 4, 8]) {
    for (let i = 0; i <= 1000; i++) {
      const y = (i / 1000) * levels;   // input already in tone units, as y in the shader
      const lo = Math.floor(y);
      let sum = 0;
      for (let cy = 0; cy < 8; cy++) for (let cx = 0; cx < 8; cx++) sum += quantise(step, lo, bayer8({ x: cx, y: cy }) + offset, y, levels);
      const err = Math.abs((sum / 64) * levels - y);
      worst = Math.max(worst, err);
      assert.ok(err <= 1 / 128 + 1e-12, `${levels} tones: input ${y.toFixed(4)} averages to ${((sum / 64) * levels).toFixed(4)}`);
    }
  }
  return { offset, worst };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const bayer8 = check(pageBayerGlsl());
  const { offset, worst } = checkMean(bayer8);
  console.log('bayer8 = textbook 8x8 Bayer matrix (64 cells), repeats every 8 cells over x, y in -16..23: ok');
  console.log(`row 0 x64: ${BAYER8[0].map((_, x) => bayer8({ x, y: 0 }) * 64).join(' ')}`);
  console.log(`threshold offset ${offset} = 1/128; tile mean matches input for 2, 4, 8 tones, worst error ${worst.toFixed(5)} (limit ${(1 / 128).toFixed(5)})`);
}
