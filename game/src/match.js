// match.js — the match itself: phases (title, play, goal celebration, full time), the clock,
// the score, kick-offs, the human's passing and shooting, and goal confetti.
// Rendering lives in render.js; this file decides what is true, that file draws it.

import { PITCH, HOME, AWAY, MATCH_SECONDS, CLOCK_MINUTES, PASS_SPEED, SHOT_MIN, SHOT_MAX, CHARGE_SECONDS } from './config.js';
import { makeBall, placeBall, stepBall, kickBall } from './ball.js';
import { makeTeam, resetPositions, separate, nearestToBall, stepHuman, stepAI, canPlay, attackGoal } from './players.js';
import { input } from './input.js';
import { whistle, thump, crowdSwell, unlockAudio } from './sound.js';

export function makeMatch() {
  const home = makeTeam(HOME);
  const away = makeTeam(AWAY);
  return {
    phase: 'title', // title | play | goal | fulltime
    players: [...home, ...away],
    ball: makeBall(),
    score: { home: 0, away: 0 },
    timeLeft: MATCH_SECONDS,
    phaseTime: 0,
    lastScorer: null, // 'home' | 'away'
    kickoffTeam: HOME,
    charge: 0, // 0..1 shot charge while the human holds shoot
    chargeFromMouse: false, // whether the current charge began with the mouse (aims at cursor)
    particles: [],
    message: '',
  };
}

export function clockText(match) {
  const played = MATCH_SECONDS - match.timeLeft;
  const minutes = Math.floor((played / MATCH_SECONDS) * CLOCK_MINUTES);
  const seconds = Math.floor((((played / MATCH_SECONDS) * CLOCK_MINUTES) - minutes) * 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function kickoff(match, team) {
  resetPositions(match.players);
  placeBall(match.ball, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
  match.kickoffTeam = team;
  // The kicking-off team's striker starts on the ball.
  const striker = match.players.find((p) => p.team === team && p.role === 'FW');
  if (striker) {
    striker.x = PITCH.x + PITCH.w / 2 - team.attacks * 16;
    striker.y = PITCH.y + PITCH.h / 2;
  }
}

export function startMatch(match) {
  match.score.home = 0;
  match.score.away = 0;
  match.timeLeft = MATCH_SECONDS;
  match.phase = 'play';
  match.phaseTime = 0;
  kickoff(match, HOME);
  unlockAudio();
  whistle(1);
}

function endMatch(match) {
  match.phase = 'fulltime';
  match.phaseTime = 0;
  whistle(3);
}

export function resultText(match) {
  if (match.score.home > match.score.away) return 'COMETS WIN!';
  if (match.score.home < match.score.away) return 'METEORS WIN!';
  return 'HONOURS EVEN — A DRAW';
}

function burstConfetti(match, x, y, team) {
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 190;
    match.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 70,
      life: 1.1 + Math.random() * 0.9,
      age: 0,
      color: Math.random() < 0.6 ? team.kit : '#ffffff',
      size: 2 + Math.random() * 3.5,
    });
  }
}

function stepParticles(match, dt) {
  for (const pt of match.particles) {
    pt.age += dt;
    pt.vy += 260 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }
  match.particles = match.particles.filter((pt) => pt.age < pt.life);
}

function onGoal(match, side) {
  // side names the goal the ball entered; the other team scores.
  const scorer = side === 'goal-left' ? AWAY : HOME;
  if (scorer === HOME) match.score.home += 1;
  else match.score.away += 1;
  match.lastScorer = scorer.id;
  match.phase = 'goal';
  match.phaseTime = 0;
  match.message = scorer === HOME ? 'GOAL — COMETS!' : 'GOAL — METEORS!';
  burstConfetti(match, match.ball.x, match.ball.y, scorer);
  crowdSwell();
  whistle(1);
}

// The human's kicks: a tap of pass plays the ball to the best-placed team-mate; holding shoot
// charges a shot that fires on release. A charge started with the mouse aims at the cursor; a
// charge started with the keyboard aims at the goal the Comets attack.
function humanKicks(match, me, dt) {
  const ball = match.ball;
  if (!canPlay(me, ball)) {
    match.charge = 0;
    return;
  }
  const wantShoot = input.shootHeld || input.mouseDown;
  if (wantShoot) {
    if (match.charge === 0) match.chargeFromMouse = input.mouseDown;
    match.charge = Math.min(1, match.charge + dt / CHARGE_SECONDS);
    return;
  }
  if (match.charge > 0.05) {
    let angle;
    if (match.chargeFromMouse) {
      angle = Math.atan2(input.mouseY - me.y, input.mouseX - me.x);
    } else {
      const goal = attackGoal(HOME);
      const aimY = goal.y + (Math.random() * 2 - 1) * 30;
      angle = Math.atan2(aimY - me.y, goal.x - me.x);
    }
    kickBall(ball, me.x, me.y, angle, SHOT_MIN + match.charge * (SHOT_MAX - SHOT_MIN), me);
    me.kickWait = 0.5;
    match.charge = 0;
    thump();
    return;
  }
  if (input.pressed.pass) {
    // Best team-mate: furthest forward, weighted by distance.
    let best = null;
    let bestScore = -Infinity;
    for (const m of match.players) {
      if (m.team !== HOME || m === me) continue;
      const forward = (m.x - me.x) * HOME.attacks;
      const score = forward - Math.hypot(m.x - me.x, m.y - me.y) * 0.2;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (best) {
      const tx = best.x + best.vx * 0.22;
      const ty = best.y + best.vy * 0.22;
      kickBall(ball, me.x, me.y, Math.atan2(ty - me.y, tx - me.x), PASS_SPEED, me);
      me.kickWait = 0.4;
      thump();
    }
  }
}

export function stepMatch(match, dt) {
  match.phaseTime += dt;
  stepParticles(match, dt);

  if (match.phase === 'title') {
    if (input.pressed.start) startMatch(match);
    return;
  }
  if (match.phase === 'fulltime') {
    if (input.pressed.restart || input.pressed.start) startMatch(match);
    return;
  }
  if (match.phase === 'goal') {
    // Players drift and celebrate while the confetti falls, then kick off again.
    for (const p of match.players) {
      p.x += p.vx * dt * 0.3;
      p.y += p.vy * dt * 0.3;
    }
    if (match.phaseTime > 2.2) {
      match.phase = 'play';
      kickoff(match, match.lastScorer === 'home' ? AWAY : HOME);
    }
    return;
  }

  // phase === 'play'
  match.timeLeft -= dt;
  if (match.timeLeft <= 0) {
    match.timeLeft = 0;
    endMatch(match);
    return;
  }

  const me = nearestToBall(match.players, match.ball, 'home');
  for (const p of match.players) p.controlled = p === me;

  for (const p of match.players) {
    if (p === me) {
      stepHuman(p, match.ball, input, dt);
      humanKicks(match, p, dt);
    } else {
      stepAI(p, match.ball, match.players, dt);
    }
  }
  separate(match.players);

  const event = stepBall(match.ball, dt);
  if (event === 'goal-left' || event === 'goal-right') onGoal(match, event);
  else if (event === 'goal-kick') {
    // Behind the goal outside the mouth: give it to that end's keeper.
    const left = match.ball.x < PITCH.x + PITCH.w / 2;
    const keeper = match.players.find((p) => p.role === 'GK' && (left ? p.team === HOME : p.team === AWAY));
    if (keeper) placeBall(match.ball, keeper.x + keeper.team.attacks * -14, keeper.y);
  }
}
