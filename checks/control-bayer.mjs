// Control for bayer-check.mjs: the page's GLSL with the two octaves' weights swapped in bayer8 (the easy mistake). It must fail.
import { check, pageBayerGlsl } from './bayer-check.mjs';

const wrong = pageBayerGlsl().replace('return bayer4(0.5 * a) * 0.25 + bayer2(a);', 'return bayer4(0.5 * a) + bayer2(a) * 0.25;');
if (wrong === pageBayerGlsl()) throw new Error('control could not swap the weights; bayer8 changed in index.html');
check(wrong);
console.log('control passed: bayer-check cannot tell swapped octave weights');
