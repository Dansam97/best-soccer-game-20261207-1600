// render.js — everything the eye sees: the floodlit night stadium, the glowing pitch markings,
// both goals with nets, the two kits, the ball, the scoreboard and clock, and the overlays for
// kick-off, goals and full time. Pure canvas drawing; the match state comes in, pixels go out.

import { VIEW_W, VIEW_H, HUD_H, PITCH, GOAL_W, GOAL_DEPTH, CENTRE_R, BOX_W, BOX_H, SIX_W, SIX_H, PEN_SPOT, HOME, AWAY, BALL_R, PLAYER_R } from './config.js';
import { clockText, resultText } from './match.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawStadium(ctx, t) {
  // Night surround with four floodlight glows washing over the pitch.
  ctx.fillStyle = '#05070d';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const corners = [
    [PITCH.x - 30, PITCH.y - 26],
    [PITCH.x + PITCH.w + 30, PITCH.y - 26],
    [PITCH.x - 30, PITCH.y + PITCH.h + 26],
    [PITCH.x + PITCH.w + 30, PITCH.y + PITCH.h + 26],
  ];
  for (const [fx, fy] of corners) {
    const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, 430);
    g.addColorStop(0, 'rgba(210, 240, 255, 0.30)');
    g.addColorStop(0.4, 'rgba(160, 210, 255, 0.10)');
    g.addColorStop(1, 'rgba(160, 210, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(fx - 430, fy - 430, 860, 860);
    // The floodlight head itself: a small bright cluster.
    ctx.fillStyle = '#eaf7ff';
    ctx.beginPath();
    ctx.arc(fx, fy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crowd banks: two dark stands dotted with tiny lights that twinkle.
  ctx.fillStyle = '#0a101d';
  ctx.fillRect(0, HUD_H, VIEW_W, 26);
  ctx.fillRect(0, VIEW_H - 26, VIEW_W, 26);
  for (let i = 0; i < 260; i++) {
    const seed = Math.sin(i * 127.1) * 43758.5453;
    const frac = seed - Math.floor(seed);
    const x = frac * VIEW_W;
    const y = HUD_H + 4 + ((i * 37) % 18);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillStyle = i % 7 === 0 ? `rgba(255, 62, 220, ${0.5 * tw})` : `rgba(160, 220, 255, ${0.55 * tw})`;
    ctx.fillRect(x, y, 2.4, 2.4);
    ctx.fillRect(x, VIEW_H - 22 + ((i * 53) % 18), 2.4, 2.4);
  }
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mowing stripes, deep night green.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#0d5c26' : '#0a4d20';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  // A soft light pool in the middle.
  const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 60, x + w / 2, y + h / 2, 620);
  g.addColorStop(0, 'rgba(255,255,240,0.10)');
  g.addColorStop(1, 'rgba(255,255,240,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  // Glowing line markings.
  ctx.save();
  ctx.strokeStyle = 'rgba(235, 250, 255, 0.92)';
  ctx.lineWidth = 2.4;
  ctx.shadowColor = 'rgba(140, 225, 255, 0.85)';
  ctx.shadowBlur = 7;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, CENTRE_R, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(235,250,255,0.92)';
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 3.4, 0, Math.PI * 2); ctx.fill();
  for (const s of [0, 1]) {
    const gx = s === 0 ? x : x + w;
    const dir = s === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * BOX_W), y + h / 2 - BOX_H / 2, BOX_W, BOX_H);
    ctx.strokeRect(Math.min(gx, gx + dir * SIX_W), y + h / 2 - SIX_H / 2, SIX_W, SIX_H);
    ctx.beginPath(); ctx.arc(gx + dir * PEN_SPOT, y + h / 2, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * BOX_W, y + h / 2, 58, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGoal(ctx, side) {
  // side: 0 = left goal (home defends), 1 = right goal.
  const { x, y, w, h } = PITCH;
  const gx = side === 0 ? x : x + w;
  const dir = side === 0 ? -1 : 1;
  const top = y + h / 2 - GOAL_W / 2;
  ctx.save();
  // Net box.
  ctx.fillStyle = 'rgba(10, 16, 26, 0.85)';
  ctx.fillRect(Math.min(gx, gx + dir * GOAL_DEPTH), top, GOAL_DEPTH, GOAL_W);
  ctx.strokeStyle = 'rgba(200, 230, 255, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(gx + dir * (GOAL_DEPTH * i) / 4, top);
    ctx.lineTo(gx + dir * (GOAL_DEPTH * i) / 4, top + GOAL_W);
    ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.min(gx, gx + dir * GOAL_DEPTH), top + (GOAL_W * i) / 5);
    ctx.lineTo(Math.max(gx, gx + dir * GOAL_DEPTH), top + (GOAL_W * i) / 5);
    ctx.stroke();
  }
  // Posts, glowing with the defending team's colour.
  const team = side === 0 ? HOME : AWAY;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.shadowColor = team.glow;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(gx, top);
  ctx.lineTo(gx + dir * GOAL_DEPTH, top);
  ctx.lineTo(gx + dir * GOAL_DEPTH, top + GOAL_W);
  ctx.lineTo(gx, top + GOAL_W);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(ctx, p) {
  const t = p.team;
  ctx.save();
  // Shadow and kit glow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + PLAYER_R * 0.85, PLAYER_R * 0.95, PLAYER_R * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = t.glow;
  ctx.shadowBlur = p.controlled ? 18 : 9;
  // Body: shirt with a darker band, shorts below.
  ctx.fillStyle = t.kit;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = t.kitDark;
  ctx.fillRect(p.x - PLAYER_R, p.y + PLAYER_R * 0.28, PLAYER_R * 2, PLAYER_R * 0.42);
  ctx.fillStyle = t.shorts;
  ctx.beginPath(); ctx.arc(p.x, p.y + PLAYER_R * 0.52, PLAYER_R * 0.62, 0, Math.PI); ctx.fill();
  // Head.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(p.x, p.y - PLAYER_R * 0.34, PLAYER_R * 0.42, 0, Math.PI * 2); ctx.fill();
  // Number.
  ctx.fillStyle = '#04121a';
  ctx.font = `bold ${PLAYER_R}px Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + PLAYER_R * 0.18);
  // The human's player wears a bright ring and a marker overhead.
  if (p.controlled) {
    ctx.strokeStyle = '#ffe95e';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 4.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffe95e';
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - PLAYER_R - 13);
    ctx.lineTo(p.x + 6, p.y - PLAYER_R - 13);
    ctx.lineTo(p.x, p.y - PLAYER_R - 5);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawBall(ctx, ball) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + BALL_R * 0.8, BALL_R * 0.9, BALL_R * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'rgba(255,255,255,0.8)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#f7fbff';
  ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#12222e';
  const a = ball.spin;
  for (let i = 0; i < 3; i++) {
    const px = ball.x + Math.cos(a + (i * Math.PI * 2) / 3) * BALL_R * 0.55;
    const py = ball.y + Math.sin(a + (i * Math.PI * 2) / 3) * BALL_R * 0.55;
    ctx.beginPath(); ctx.arc(px, py, 2.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawScoreboard(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 12, 22, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = HOME.kit;
  ctx.font = 'bold 21px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(HOME.name, VIEW_W / 2 - 118, HUD_H / 2 - 8);
  ctx.fillStyle = AWAY.kit;
  ctx.textAlign = 'left';
  ctx.fillText(AWAY.name, VIEW_W / 2 + 118, HUD_H / 2 - 8);
  // Score in the middle.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score.home} — ${match.score.away}`, VIEW_W / 2, HUD_H / 2 - 6);
  // Clock under the score, amber and counting.
  ctx.fillStyle = match.timeLeft <= 15 && match.phase === 'play' ? '#ff5e5e' : '#ffc44d';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillText(`⏱ ${clockText(match)}`, VIEW_W / 2, HUD_H - 13);
  // League wordmark on the left, phase note on the right.
  ctx.fillStyle = '#8fd8ff';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('NEON NIGHT LEAGUE', 18, HUD_H / 2);
  ctx.fillStyle = '#7fa6c9';
  ctx.font = '13px Verdana, sans-serif';
  ctx.textAlign = 'right';
  const phase = match.phase === 'title' ? 'PRESS ENTER' : match.phase === 'fulltime' ? 'FULL TIME' : match.phase === 'goal' ? 'GOAL!' : 'LIVE';
  ctx.fillText(phase, VIEW_W - 18, HUD_H / 2);
  ctx.restore();
}

function drawChargeAndStamina(ctx, match) {
  const me = match.players.find((p) => p.controlled);
  if (!me || match.phase !== 'play') return;
  const w = 120;
  const x = me.x - w / 2;
  const y = me.y + PLAYER_R + 10;
  ctx.save();
  // Stamina.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, x, y, w, 5, 2); ctx.fill();
  ctx.fillStyle = me.stamina > 0.3 ? '#5eff8a' : '#ff5e5e';
  rr(ctx, x, y, w * me.stamina, 5, 2); ctx.fill();
  // Shot charge, when charging.
  if (match.charge > 0.02) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, x, y + 8, w, 6, 2); ctx.fill();
    ctx.fillStyle = '#ffe95e';
    rr(ctx, x, y + 8, w * match.charge, 6, 2); ctx.fill();
  }
  ctx.restore();
}

function panel(ctx, title, lines, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 16, 0.78)';
  rr(ctx, VIEW_W / 2 - 330, VIEW_H / 2 - 128, 660, 256, 16); ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 14;
  rr(ctx, VIEW_W / 2 - 330, VIEW_H / 2 - 128, 660, 256, 16); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px Verdana, sans-serif';
  ctx.fillText(title, VIEW_W / 2, VIEW_H / 2 - 62);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '19px Verdana, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, VIEW_H / 2 - 8 + i * 30));
  ctx.restore();
}

export function draw(ctx, match, t) {
  drawStadium(ctx, t);
  drawPitch(ctx);
  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
  // Players sorted by height on screen so lower ones overlap upper ones.
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p);
  drawBall(ctx, match.ball);
  // Confetti.
  for (const pt of match.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  drawChargeAndStamina(ctx, match);
  drawScoreboard(ctx, match);

  if (match.phase === 'title') {
    panel(ctx, 'NEON NIGHT LEAGUE', [
      'Cyan Comets vs Magenta Meteors — five a side under the lights',
      'WASD / arrows to move · J or click to pass · hold K / Space to shoot',
      'Shift to sprint (watch the stamina bar) · first to the final whistle wins',
      'Press ENTER or click to kick off',
    ], '#19d7f2');
  } else if (match.phase === 'goal') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = match.lastScorer === 'home' ? HOME.kit : AWAY.kit;
    ctx.font = 'bold 64px Verdana, sans-serif';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 26;
    ctx.fillText('GOAL!', VIEW_W / 2, PITCH.y + 92);
    ctx.font = 'bold 22px Verdana, sans-serif';
    ctx.fillText(match.message, VIEW_W / 2, PITCH.y + 128);
    ctx.restore();
  } else if (match.phase === 'fulltime') {
    panel(ctx, 'FULL TIME', [
      `${HOME.name}  ${match.score.home} — ${match.score.away}  ${AWAY.name}`,
      resultText(match),
      'Press R or Enter to play again',
    ], '#ffc44d');
  }
}
