// ball.js — the ball: position, velocity, rolling friction, wall bounces and goal detection.
// The match owns the ball's story (who kicked it, what a goal means); this file owns its physics.

import { PITCH, GOAL_W, GOAL_DEPTH, BALL_R, BALL_FRICTION } from './config.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    spin: 0, // visual rotation, radians
    lastTouch: null, // player who kicked it last
  };
}

export function placeBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
  ball.lastTouch = null;
}

export function kickBall(ball, fromX, fromY, angle, speed, by) {
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.x = fromX + Math.cos(angle) * (BALL_R + 4);
  ball.y = fromY + Math.sin(angle) * (BALL_R + 4);
  ball.lastTouch = by;
}

// Move the ball one step. Returns 'goal-left' or 'goal-right' when it crosses a goal line inside
// the mouth (left/right name the goal it entered), 'goal-kick' when it crosses a goal line
// outside the mouth, and null otherwise. Sidelines bounce, so the game never stops for throw-ins.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const drag = Math.max(0, 1 - BALL_FRICTION * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.hypot(ball.vx, ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.06;

  const top = PITCH.y + BALL_R;
  const bottom = PITCH.y + PITCH.h - BALL_R;
  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy); }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy); }

  const mouthTop = PITCH.y + PITCH.h / 2 - GOAL_W / 2;
  const mouthBottom = PITCH.y + PITCH.h / 2 + GOAL_W / 2;
  const inMouth = ball.y > mouthTop && ball.y < mouthBottom;

  if (ball.x < PITCH.x - GOAL_DEPTH + BALL_R) {
    if (inMouth) return 'goal-left';
    ball.x = PITCH.x - GOAL_DEPTH + BALL_R;
    ball.vx = Math.abs(ball.vx);
    return 'goal-kick';
  }
  if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R) {
    if (inMouth) return 'goal-right';
    ball.x = PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R;
    ball.vx = -Math.abs(ball.vx);
    return 'goal-kick';
  }
  if (!inMouth) {
    if (ball.x < PITCH.x + BALL_R && ball.vx < 0) { ball.x = PITCH.x + BALL_R; ball.vx = Math.abs(ball.vx); }
    if (ball.x > PITCH.x + PITCH.w - BALL_R && ball.vx > 0) { ball.x = PITCH.x + PITCH.w - BALL_R; ball.vx = -Math.abs(ball.vx); }
  }
  return null;
}
