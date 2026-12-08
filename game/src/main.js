// main.js — wires it together: canvas, input, the fixed-step match loop and the ?shot= hook.
// A ?shot=<name> page load poses one deterministic frame (see shots.js) and freezes the
// simulation on it, which is how the entry's screenshots are taken; without it the game runs.

import { bindInput, consumePresses } from './input.js';
import { makeMatch, stepMatch } from './match.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
bindInput(canvas);

const match = makeMatch();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(match, shot);

let last = performance.now();
let acc = 0;
const STEP = 1 / 120;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) {
    acc += elapsed;
    while (acc >= STEP) {
      stepMatch(match, STEP);
      acc -= STEP;
    }
    consumePresses();
  }
  draw(ctx, match, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
