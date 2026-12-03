// Control for palette-check.mjs: the same check with three.js colour management left on (its default since r152),
// which turns every hex colour into linear light, so the blends stop matching the colours as written. It must fail.
import { check } from './palette-check.mjs';

check({ colorManagement: true });
console.log('control passed: palette-check cannot tell colour management being on');
