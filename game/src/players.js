// players.js — the ten footballers: creation from formations, the human's control of the home
// side, and the simple team AI that gives every other player a job each frame.
// Kicking decisions (pass or shoot, and at what) live here too; the match only keeps score.

import { PITCH, FORMATION, HOME, AWAY, PLAYER_R, PLAYER_SPEED, AI_SPEED, SPRINT_MULT, PASS_SPEED, SHOT_MIN, SHOT_MAX, CONTROL_RANGE, TACKLE_RANGE } from './config.js';
import { kickBall } from './ball.js';

function spotFor(team, f) {
  // Mirror the formation across the pitch for the team defending the right-hand goal.
  const fx = team.attacks === 1 ? f.x : 1 - f.x;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + f.y * PITCH.h };
}

export function makeTeam(team) {
  return FORMATION.map((f, i) => {
    const s = spotFor(team, f);
    return {
      team,
      role: f.role,
      number: i + 1,
      home: { ...s },
      x: s.x,
      y: s.y,
      vx: 0,
      vy: 0,
      face: team.attacks, // -1 left, 1 right
      stamina: 1,
      kickWait: 0,
      controlled: false,
    };
  });
}

export function resetPositions(players) {
  for (const p of players) {
    p.x = p.home.x;
    p.y = p.home.y;
    p.vx = 0;
    p.vy = 0;
    p.kickWait = 0;
  }
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.x + PLAYER_R, Math.min(PITCH.x + PITCH.w - PLAYER_R, p.x));
  p.y = Math.max(PITCH.y + PLAYER_R, Math.min(PITCH.y + PITCH.h - PLAYER_R, p.y));
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 3) { p.vx = 0; p.vy = 0; return; }
  const v = Math.min(speed, d / Math.max(dt, 0.001));
  p.vx = (dx / d) * v;
  p.vy = (dy / d) * v;
  if (Math.abs(dx) > 2) p.face = dx > 0 ? 1 : -1;
}

function integrate(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
  p.kickWait = Math.max(0, p.kickWait - dt);
}

// The goal each team attacks, as a point at the centre of the goal mouth.
export function attackGoal(team) {
  return {
    x: team.attacks === 1 ? PITCH.x + PITCH.w : PITCH.x,
    y: PITCH.y + PITCH.h / 2,
  };
}

// Keep players from standing inside each other: a gentle push-apart.
export function separate(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0 && d < min) {
        const push = ((min - d) / 2) * 0.7;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        clampToPitch(a); clampToPitch(b);
      }
    }
  }
}

// Can this player reach the ball well enough to play it?
export function canPlay(p, ball) {
  return p.kickWait <= 0 && Math.hypot(ball.x - p.x, ball.y - p.y) < CONTROL_RANGE + 6;
}

function takePossession(p, ball, dt) {
  // Dribble: kill most of the ball's speed and hold it just ahead of the player.
  ball.vx *= Math.max(0, 1 - 14 * dt);
  ball.vy *= Math.max(0, 1 - 14 * dt);
  const gx = p.x + p.face * (PLAYER_R + 7);
  const gy = p.y;
  ball.x += (gx - ball.x) * Math.min(1, 18 * dt);
  ball.y += (gy - ball.y) * Math.min(1, 18 * dt);
}

// --- the human's player -------------------------------------------------

export function nearestToBall(players, ball, teamId) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p.team.id !== teamId || p.role === 'GK') continue;
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function stepHuman(p, ball, input, dt) {
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  const sprinting = input.sprint && len > 0 && p.stamina > 0.05;
  if (sprinting) p.stamina = Math.max(0, p.stamina - dt * 0.45);
  else p.stamina = Math.min(1, p.stamina + dt * 0.22);
  const speed = PLAYER_SPEED * (sprinting ? SPRINT_MULT : 1) * (0.72 + 0.28 * p.stamina);
  if (len > 0) {
    p.vx = (mx / len) * speed;
    p.vy = (my / len) * speed;
    p.face = mx !== 0 ? Math.sign(mx) : p.face;
  } else {
    p.vx = 0;
    p.vy = 0;
  }
  integrate(p, dt);
  if (canPlay(p, ball)) takePossession(p, ball, dt);
}

// --- the AI ---------------------------------------------------------------

// What an AI player does with the ball once it has it: shoot in range, else pass forward,
// else dribble toward the goal it attacks. Returns true when it kicked.
export function aiKick(p, ball, mates) {
  const goal = attackGoal(p.team);
  const distGoal = Math.hypot(goal.x - p.x, goal.y - p.y);
  const shootRange = p.role === 'GK' ? 0 : 300;
  if (distGoal < shootRange && Math.random() < 0.75) {
    const aimY = goal.y + (Math.random() * 2 - 1) * 44;
    const angle = Math.atan2(aimY - p.y, goal.x - p.x);
    kickBall(ball, p.x, p.y, angle, SHOT_MIN + Math.random() * (SHOT_MAX - SHOT_MIN) * 0.7, p);
    p.kickWait = 0.9;
    return true;
  }
  // Pass to the mate furthest forward who is not marked too closely.
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === p) continue;
    const forward = (m.x - p.x) * p.team.attacks;
    const score = forward - Math.hypot(m.x - p.x, m.y - p.y) * 0.25 + Math.random() * 30;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (best && Math.random() < 0.8) {
    const lead = 0.25;
    const tx = best.x + best.vx * lead;
    const ty = best.y + best.vy * lead;
    const angle = Math.atan2(ty - p.y, tx - p.x);
    kickBall(ball, p.x, p.y, angle, PASS_SPEED, p);
    p.kickWait = 0.8;
    return true;
  }
  // Dribble: a touch straight at the goal.
  const angle = Math.atan2(goal.y - p.y, goal.x - p.x);
  kickBall(ball, p.x, p.y, angle, 240, p);
  p.kickWait = 0.55;
  return true;
}

// One AI frame for one player. `owner` is the player currently able to play the ball, if any.
export function stepAI(p, ball, all, dt) {
  const myGoal = { x: p.team.attacks === 1 ? PITCH.x : PITCH.x + PITCH.w, y: PITCH.y + PITCH.h / 2 };
  const ballMine = ball.lastTouch && ball.lastTouch.team === p.team;
  const distBall = Math.hypot(ball.x - p.x, ball.y - p.y);

  if (p.role === 'GK') {
    // Track the ball's height from a guard spot off the line; rush and clear a ball rolling close.
    const guardX = p.team.attacks === 1 ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
    const near = Math.abs(ball.x - myGoal.x) < 130 && Math.abs(ball.y - myGoal.y) < 120;
    if (near && canPlay(p, ball)) {
      // Clear it upfield toward the wing.
      const angle = Math.atan2((Math.random() < 0.5 ? -1 : 1) * 160, p.team.attacks * 300);
      kickBall(ball, p.x, p.y, angle, 560, p);
      p.kickWait = 1;
    } else {
      const ty = Math.max(PITCH.y + PITCH.h / 2 - 74, Math.min(PITCH.y + PITCH.h / 2 + 74, ball.y));
      moveToward(p, near ? ball.x : guardX, ty, AI_SPEED * 0.9, dt);
    }
    integrate(p, dt);
    return;
  }

  if (canPlay(p, ball)) {
    takePossession(p, ball, dt);
    p.decide = (p.decide ?? 0) - dt;
    if (p.decide <= 0) {
      const mates = all.filter((q) => q.team === p.team);
      if (aiKick(p, ball, mates)) { p.decide = 0.5 + Math.random() * 0.7; return; }
      p.decide = 0.3;
    }
    // Carry the ball toward goal while deciding.
    const goal = attackGoal(p.team);
    moveToward(p, goal.x, goal.y + (p.number % 2 ? 30 : -30), AI_SPEED * 0.82, dt);
    integrate(p, dt);
    return;
  }

  // Without the ball: the closest two chase it, the rest hold a shape shifted toward the ball.
  const mates = all.filter((q) => q.team === p.team && q.role !== 'GK');
  const ranked = [...mates].sort((a, b) => Math.hypot(ball.x - a.x, ball.y - a.y) - Math.hypot(ball.x - b.x, ball.y - b.y));
  const chaser = ranked[0] === p || ranked[1] === p;
  if (chaser) {
    moveToward(p, ball.x, ball.y, AI_SPEED * (ballMine ? 0.94 : 1.02), dt);
    // A chaser who arrives as the opponent plays the ball can nick it away.
    if (distBall < TACKLE_RANGE && ball.lastTouch && ball.lastTouch.team !== p.team && Math.random() < 0.02) {
      ball.lastTouch = p;
    }
  } else {
    const shiftX = (ball.x - (PITCH.x + PITCH.w / 2)) * 0.28;
    const shiftY = (ball.y - (PITCH.y + PITCH.h / 2)) * 0.30;
    moveToward(p, p.home.x + shiftX, p.home.y + shiftY, AI_SPEED * 0.8, dt);
  }
  integrate(p, dt);
}

export { HOME, AWAY };
