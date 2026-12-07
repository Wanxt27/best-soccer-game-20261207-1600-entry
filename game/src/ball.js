// ball.js — the ball: physics, dribbling, tackling, kicks, goal detection.
// One clear job: everything the ball does, from a pass to the net rippling.

import { PITCH, GOAL, goalMouthY, pitchCenter, registerGoal } from './state.js';

const FRICTION = 0.55; // per-second velocity decay when rolling free
const GRAVITY_Z = 520; // pulls a rising shot back down
const PICKUP_R = 19;
const PICKUP_MAX_SPEED = 340;

export function createBall() {
  const c = pitchCenter();
  return {
    x: c.x, y: c.y, z: 0,
    vx: 0, vy: 0, vz: 0,
    owner: null, ownerT: 0,
    spin: 0,
  };
}

export function resetBall(ball) {
  const c = pitchCenter();
  ball.x = c.x; ball.y = c.y; ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.owner = null; ball.ownerT = 0;
}

// Kick the ball toward (tx, ty) with speed; `rise` lifts it off the ground
// so a shot visibly rises and its shadow separates.
export function kickBall(ball, from, tx, ty, speed, rise) {
  const dx = tx - from.x;
  const dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = rise || 0;
  ball.z = 0;
  from.kickCd = 0.45;
  return true;
}

// The controlled player's kick: a pass when a teammate is open ahead,
// otherwise a shot at the goal. Returns 'pass' | 'shot' | null.
export function playerKick(ball, p, players, match) {
  if (ball.owner !== p || p.kickCd > 0) return null;
  const dir = p.team === 0 ? 1 : -1;
  const goalX = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;
  // Look for a teammate ahead inside a passing cone.
  let best = null;
  let bestScore = Infinity;
  for (const q of players) {
    if (q.team !== p.team || q === p) continue;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 60 || d > 420) continue;
    const ahead = dx * dir;
    if (ahead < 40) continue; // must be roughly forward
    const off = Math.abs(dy) / Math.max(ahead, 1);
    const score = d + off * 260;
    if (score < bestScore) { bestScore = score; best = q; }
  }
  if (best) {
    // Lead the pass slightly so it arrives where the teammate is running.
    kickBall(ball, p, best.x + best.vx * 0.25, best.y + best.vy * 0.25, 420, 0);
    return 'pass';
  }
  const dist = Math.hypot(goalX - p.x, goalY - p.y);
  const power = Math.min(640, 380 + dist * 0.55);
  const aimY = goalY + (match.rng() - 0.5) * 84;
  kickBall(ball, p, goalX, aimY, power, dist > 170 ? 150 : 60);
  return 'shot';
}

// AI kick used by updateAi: kick toward a point with given power and rise.
export function aiKick(ball, p, tx, ty, speed, rise) {
  if (ball.owner !== p || p.kickCd > 0) return false;
  kickBall(ball, p, tx, ty, speed, rise);
  return true;
}

function inMouth(y) {
  const m = goalMouthY();
  return y >= m.top && y <= m.bottom;
}

export function updateBall(ball, players, match, dt) {
  if (ball.owner) {
    const o = ball.owner;
    // Dribble: the ball rides just ahead of its owner.
    ball.x = o.x + Math.cos(o.facing) * 17;
    ball.y = o.y + Math.sin(o.facing) * 17;
    ball.z = 0;
    ball.vx = o.vx; ball.vy = o.vy;
    ball.ownerT += dt;
    // A nearby opponent can win it back after crowding the carrier.
    // The radius (26) is wider than the separation gap (22), so a chaser
    // glued to the carrier can actually make the tackle.
    for (const q of players) {
      if (q.team === o.team || q === o) continue;
      const d = Math.hypot(q.x - ball.x, q.y - ball.y);
      if (d < 26) {
        q.stealT += dt;
        if (q.stealT > 0.6) {
          ball.owner = q;
          ball.ownerT = 0;
          for (const r of players) r.stealT = 0;
          q.kickCd = 0.25;
          return 'steal';
        }
      } else {
        q.stealT = 0;
      }
    }
    return null;
  }

  // Free ball: integrate, drag, and lift.
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const drag = Math.exp(-FRICTION * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= GRAVITY_Z * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  // Goal detection: crossing a goal line inside the mouth, under the bar.
  // Only while play is live, so a celebrating ball cannot score twice.
  if (match.phase === 'play') {
    if (ball.x < PITCH.x - 2 && inMouth(ball.y) && ball.z < GOAL.bar) {
      registerGoal(match, 1); // team 1 scores at the left goal
      return 'goal';
    }
    if (ball.x > PITCH.x + PITCH.w + 2 && inMouth(ball.y) && ball.z < GOAL.bar) {
      registerGoal(match, 0); // team 0 scores at the right goal
      return 'goal';
    }
  }

  // Bounce off the pitch edges (posts included): keep the ball in play.
  if (ball.y < PITCH.y + 8) { ball.y = PITCH.y + 8; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > PITCH.y + PITCH.h - 8) { ball.y = PITCH.y + PITCH.h - 8; ball.vy = -Math.abs(ball.vy) * 0.55; }
  if (ball.x < PITCH.x - 4) { ball.x = PITCH.x - 4; ball.vx = Math.abs(ball.vx) * 0.5; }
  if (ball.x > PITCH.x + PITCH.w + 4) { ball.x = PITCH.x + PITCH.w + 4; ball.vx = -Math.abs(ball.vx) * 0.5; }

  // Pickup: a player claims a slow-enough ball that rolls into reach.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < PICKUP_MAX_SPEED && ball.z < 26) {
    let best = null;
    let bd = Infinity;
    for (const p of players) {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < bd) { bd = d; best = p; }
    }
    if (best && bd < PICKUP_R) {
      ball.owner = best;
      ball.ownerT = 0;
      for (const r of players) r.stealT = 0;
      return 'pickup';
    }
  }
  return null;
}

export function drawBall(ctx, ball) {
  const groundY = ball.y;
  const drawY = groundY - ball.z;
  // Shadow stays on the grass and shrinks as the ball rises.
  const sh = Math.max(0.35, 1 - ball.z / 160);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, groundY + 9, 9 * sh, 3.5 * sh, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball: white with a dark pentagon patch that spins as it rolls.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, drawY, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x + Math.cos(ball.spin) * 3.5, drawY + Math.sin(ball.spin) * 3.5, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - Math.cos(ball.spin) * 5, drawY - Math.sin(ball.spin) * 5, 1.8, 0, Math.PI * 2);
  ctx.fill();
}
