// shots.js — deterministic posed states for the screenshots, driven by the ?shot= hook.
// Each pose arranges a real match state (score, clock, players, ball) that the normal renderer
// then draws, so every screenshot is an honest render of the game's own code. With a ?shot=
// hook present the simulation freezes on the posed frame.

import { PITCH, HOME, AWAY, MATCH_SECONDS } from './config.js';
import { placeBall } from './ball.js';

// A tiny seeded random so a pose is the same on every load.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scatter(match, rand, spread) {
  for (const p of match.players) {
    p.x += (rand() * 2 - 1) * spread;
    p.y += (rand() * 2 - 1) * spread * 0.7;
    p.face = rand() < 0.5 ? -1 : 1;
  }
}

function byRole(match, team, role) {
  return match.players.find((p) => p.team === team && p.role === role);
}

export function applyShot(match, name) {
  const rand = rng(20261207);
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;

  if (name === 'match') {
    match.phase = 'play';
    match.score.home = 1;
    match.score.away = 0;
    match.timeLeft = MATCH_SECONDS * 0.58;
    scatter(match, rand, 90);
    const mf = byRole(match, HOME, 'MF');
    placeBall(match.ball, mf.x + 26, mf.y + 6);
    match.ball.lastTouch = mf;
    mf.controlled = true;
    match.ball.vx = 130; match.ball.vy = 24;
  } else if (name === 'attack') {
    match.phase = 'play';
    match.score.home = 1;
    match.score.away = 1;
    match.timeLeft = MATCH_SECONDS * 0.30;
    scatter(match, rand, 80);
    const fw = byRole(match, HOME, 'FW');
    fw.x = PITCH.x + PITCH.w * 0.80;
    fw.y = cy - 42;
    fw.face = 1;
    fw.controlled = true;
    placeBall(match.ball, fw.x + 24, fw.y + 4);
    match.ball.lastTouch = fw;
    const gk = byRole(match, AWAY, 'GK');
    gk.x = PITCH.x + PITCH.w - 30;
    gk.y = cy - 20;
    const df = byRole(match, AWAY, 'DF');
    df.x = PITCH.x + PITCH.w * 0.88;
    df.y = cy + 52;
  } else if (name === 'goal') {
    match.phase = 'goal';
    match.score.home = 2;
    match.score.away = 1;
    match.timeLeft = MATCH_SECONDS * 0.22;
    match.lastScorer = 'home';
    match.message = 'GOAL — COMETS!';
    scatter(match, rand, 85);
    placeBall(match.ball, PITCH.x + PITCH.w + 8, cy + 10);
    const fw = byRole(match, HOME, 'FW');
    fw.x = PITCH.x + PITCH.w * 0.86;
    fw.y = cy - 30;
    for (let i = 0; i < 90; i++) {
      const a = rand() * Math.PI * 2;
      const sp = 40 + rand() * 190;
      match.particles.push({
        x: PITCH.x + PITCH.w - 6, y: cy + (rand() * 2 - 1) * 40,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
        life: 2, age: rand() * 0.7,
        color: rand() < 0.6 ? HOME.kit : '#ffffff',
        size: 2 + rand() * 3.5,
      });
    }
  } else if (name === 'fulltime') {
    match.phase = 'fulltime';
    match.score.home = 2;
    match.score.away = 1;
    match.timeLeft = 0;
    scatter(match, rand, 60);
    placeBall(match.ball, cx, cy);
  }
}
