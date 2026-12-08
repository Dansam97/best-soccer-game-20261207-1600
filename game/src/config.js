// config.js — Neon Night League's fixed facts: canvas, pitch geometry, kits, formations, tuning.
// Everything else reads its numbers from here so the game has one place that says how big the
// pitch is, where the goals stand and how fast everybody runs.

// Canvas and pitch. The pitch is centred in the canvas with a surround for the stadium boards.
export const VIEW_W = 1120;
export const VIEW_H = 760;
export const HUD_H = 64; // scoreboard strip across the top of the canvas
export const PITCH = { x: 70, y: HUD_H + 46, w: 980, h: 590 };
export const GOAL_W = 132; // mouth width, centred on each short side
export const GOAL_DEPTH = 26; // how far the net box sticks out behind the line
export const CENTRE_R = 78; // centre circle radius
export const BOX_W = 150; // penalty box depth
export const BOX_H = 320; // penalty box height
export const SIX_W = 56; // six-yard box depth
export const SIX_H = 168;
export const PEN_SPOT = 104; // penalty spot distance from the goal line

// Match shape: a 150 second match shown on the clock as a full 90 minutes.
export const MATCH_SECONDS = 150;
export const CLOCK_MINUTES = 90;

// The two clubs: names, kit colours and glow colours are all invented for this game.
export const HOME = {
  id: 'home',
  name: 'CYAN COMETS',
  short: 'CYN',
  kit: '#19d7f2',
  kitDark: '#0b7d94',
  shorts: '#0a2e3d',
  glow: 'rgba(25, 215, 242, 0.55)',
  attacks: 1, // attacks the right-hand goal
};
export const AWAY = {
  id: 'away',
  name: 'MAGENTA METEORS',
  short: 'MAG',
  kit: '#ff3edc',
  kitDark: '#a1128a',
  shorts: '#38082e',
  glow: 'rgba(255, 62, 220, 0.55)',
  attacks: -1, // attacks the left-hand goal
};

// Formation spots as fractions of the pitch (x across, y down), from each team's own goal
// outward: goalkeeper, two defenders, a midfielder, a striker. Mirrored for the away team.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50 },
  { role: 'DF', x: 0.24, y: 0.26 },
  { role: 'DF', x: 0.24, y: 0.74 },
  { role: 'MF', x: 0.46, y: 0.50 },
  { role: 'FW', x: 0.66, y: 0.50 },
];

// Movement and ball tuning, in pitch pixels per second unless noted.
export const PLAYER_R = 13;
export const BALL_R = 8;
export const PLAYER_SPEED = 218;
export const AI_SPEED = 196;
export const SPRINT_MULT = 1.38;
export const BALL_FRICTION = 0.36; // fraction of ball speed shed per second, rolling
export const PASS_SPEED = 430;
export const SHOT_MIN = 380;
export const SHOT_MAX = 760;
export const CHARGE_SECONDS = 0.85; // hold to charge a shot from SHOT_MIN to SHOT_MAX
export const TACKLE_RANGE = 21;
export const CONTROL_RANGE = 24; // how close a player must be to take the ball
export const KICK_COOLDOWN = 0.28; // seconds before the same player can kick again
