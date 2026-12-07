// players.js — the two teams: formations, movement, simple AI, stamina.
// One clear job: every player on the pitch and how they run.

import { PITCH, GOAL, pitchCenter } from './state.js';

export const TEAMS = [
  { name: 'RT 05', kit: '#d92626', trim: '#ffffff', socks: '#7a1010' },
  { name: 'RT 07', kit: '#1d6fd1', trim: '#ffd23f', socks: '#0d3a75' },
];

export const ROLES = ['GK', 'DF', 'DF', 'FW', 'FW'];

// Formation spots as fractions of the pitch; team 1 mirrors them.
const SPOTS = [
  { fx: 0.05, fy: 0.50 }, // GK
  { fx: 0.26, fy: 0.26 }, // DF
  { fx: 0.26, fy: 0.74 }, // DF
  { fx: 0.52, fy: 0.34 }, // FW
  { fx: 0.52, fy: 0.66 }, // FW
];

const BASE_SPEED = 235;
const SPRINT_SPEED = 330;

function spotFor(team, i) {
  const s = SPOTS[i];
  const fx = team === 0 ? s.fx : 1 - s.fx;
  return { x: PITCH.x + PITCH.w * fx, y: PITCH.y + PITCH.h * s.fy };
}

export function createPlayers() {
  const players = [];
  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < 5; i++) {
      const spot = spotFor(team, i);
      players.push({
        team, role: ROLES[i], index: i,
        x: spot.x, y: spot.y, vx: 0, vy: 0,
        home: spot,
        stamina: 1, sprinting: false,
        facing: team === 0 ? 0 : Math.PI, // team 0 faces right, team 1 faces left
        kickCd: 0, stealT: 0, controlled: false,
      });
    }
  }
  players[1].controlled = true; // RT 05 first forward starts on the ball
  return players;
}

export function resetPositions(players, kickoffTeam) {
  for (const p of players) {
    const spot = spotFor(p.team, p.index);
    p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0;
    p.stamina = 1; p.kickCd = 0; p.stealT = 0;
    p.facing = p.team === 0 ? 0 : Math.PI;
    p.controlled = false;
  }
  // The kickoff team's forwards start at the centre spot.
  const c = pitchCenter();
  const fwd = players.filter((p) => p.team === kickoffTeam && p.role === 'FW');
  fwd[0].x = c.x - 14; fwd[0].y = c.y;
  fwd[1].x = c.x + 14; fwd[1].y = c.y + 26;
  fwd[0].controlled = kickoffTeam === 0;
  if (kickoffTeam === 1) {
    // Player team still needs a controlled player: nearest forward.
    players[1].controlled = true;
  }
}

export function controlledPlayer(players) {
  return players.find((p) => p.controlled) || players[1];
}

export function switchControl(players, p) {
  for (const q of players) q.controlled = false;
  p.controlled = true;
}

// Auto-switch control to the teammate closest to the ball after a pass.
export function autoSwitch(players, ball) {
  const mine = players.filter((p) => p.team === 0 && p.role !== 'GK');
  let best = mine[0];
  let bd = Infinity;
  for (const p of mine) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  switchControl(players, best);
}

function clampToPitch(p) {
  const m = 14;
  p.x = Math.max(PITCH.x - m, Math.min(PITCH.x + PITCH.w + m, p.x));
  p.y = Math.max(PITCH.y + 10, Math.min(PITCH.y + PITCH.h - 10, p.y));
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx *= 0.8; p.vy *= 0.8;
    return;
  }
  const s = Math.min(speed, (d / Math.max(dt, 0.001)) * 0.9);
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
  p.facing = Math.atan2(dy, dx);
}

// Team 0 (the player) attack direction is +x; team 1 attacks -x.
export function attackDir(team) {
  return team === 0 ? 1 : -1;
}

export function opponentGoal(team) {
  const cy = PITCH.y + PITCH.h / 2;
  return team === 0
    ? { x: PITCH.x + PITCH.w, y: cy }
    : { x: PITCH.x, y: cy };
}

function updateControlled(p, dir, sprint, dt) {
  const tired = 0.62 + 0.38 * p.stamina;
  const speed = (sprint && p.stamina > 0.05 ? SPRINT_SPEED : BASE_SPEED) * tired;
  p.sprinting = sprint && p.stamina > 0.05 && (dir.x !== 0 || dir.y !== 0);
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - dt * 0.22);
  else p.stamina = Math.min(1, p.stamina + dt * 0.06);
  if (dir.x !== 0 || dir.y !== 0) {
    const len = Math.hypot(dir.x, dir.y);
    p.vx = (dir.x / len) * speed;
    p.vy = (dir.y / len) * speed;
    p.facing = Math.atan2(dir.y, dir.x);
  } else {
    p.vx *= 0.82; p.vy *= 0.82;
  }
}

function updateTeammate(p, ball, dt) {
  // Drift to a home spot pulled toward the ball, so the shape follows play.
  const pull = 0.28;
  const tx = p.home.x + (ball.x - p.home.x) * pull;
  const ty = p.home.y + (ball.y - p.home.y) * pull * 0.5;
  p.stamina = Math.min(1, p.stamina + dt * 0.08);
  moveToward(p, tx, ty, BASE_SPEED * 0.62, dt);
}

function updateKeeper(p, ball, dt) {
  const cy = PITCH.y + PITCH.h / 2;
  const gx = p.team === 0 ? PITCH.x + 16 : PITCH.x + PITCH.w - 16;
  // Shuffle along the goal line tracking the ball, stepping out when it is near.
  const near = Math.abs(ball.x - gx) < 260;
  const tx = gx + attackDir(p.team) * (near ? 34 : 8);
  const ty = cy + (ball.y - cy) * (near ? 0.55 : 0.3);
  moveToward(p, tx, ty, BASE_SPEED * 0.85, dt);
}

function updateAi(p, ball, players, match, dt, tryKick) {
  const goal = opponentGoal(p.team);
  const ballOwnedByAi = ball.owner && ball.owner.team === 1;
  const ballOwnedByPlayer = ball.owner && ball.owner.team === 0;
  if (p.role === 'GK') { updateKeeper(p, ball, dt); return; }
  if (ball.owner === p) {
    // Dribble at the goal; shoot inside the box, pass if a teammate is open.
    const dist = Math.hypot(goal.x - p.x, goal.y - p.y);
    const dir = attackDir(p.team);
    const tx = p.x + dir * 60;
    const ty = p.y + (goal.y - p.y) * 0.25;
    moveToward(p, tx, ty, BASE_SPEED * 0.92, dt);
    if (dist < 300 && p.kickCd <= 0) {
      tryKick(p, goal.x, goal.y + (match.rng() - 0.5) * 70, 560, 150);
    } else if (dist < 520 && match.rng() < dt * 0.25 && p.kickCd <= 0) {
      // Occasionally slip a pass to a forward instead of running into trouble.
      const mates = players.filter((q) => q.team === 1 && q !== p && q.role === 'FW');
      const m = mates[Math.floor(match.rng() * mates.length)];
      if (m) tryKick(p, m.x, m.y, 380, 0);
    }
    return;
  }
  if (ballOwnedByAi) {
    // Support run: push up the pitch ahead of the carrier.
    moveToward(p, p.home.x + attackDir(1) * 130, p.home.y, BASE_SPEED * 0.7, dt);
    return;
  }
  // Ball is loose or with the player: press it.
  const chasers = players.filter((q) => q.team === 1 && q.role !== 'GK');
  let nearest = chasers[0];
  let bd = Infinity;
  for (const q of chasers) {
    const d = Math.hypot(q.x - ball.x, q.y - ball.y);
    if (d < bd) { bd = d; nearest = q; }
  }
  if (p === nearest) {
    // Press the ball, but hold off at arm's length instead of shoving the
    // carrier across the pitch; the tackle timer does the winning.
    if (bd < 30) {
      p.vx *= 0.8; p.vy *= 0.8;
    } else {
      const speed = BASE_SPEED * (ballOwnedByPlayer ? 0.98 : 0.95);
      moveToward(p, ball.x, ball.y, speed, dt);
    }
  } else if (ballOwnedByPlayer) {
    // Second defender cuts the passing lane, goal-side of the ball.
    const tx = Math.min(ball.x + 170, PITCH.x + PITCH.w - 60);
    moveToward(p, tx, PITCH.y + PITCH.h * (p.index % 2 === 0 ? 0.3 : 0.7), BASE_SPEED * 0.7, dt);
  } else {
    updateTeammate(p, ball, dt);
  }
}

export function updatePlayers(players, ball, input, match, dt, tryKick) {
  for (const p of players) {
    p.kickCd = Math.max(0, p.kickCd - dt);
    // stealT is owned by ball.js: it grows while a player crowds the
    // carrier and resets when they drop off, so it must not decay here.
    if (p.controlled) updateControlled(p, input.dir, input.sprint, dt);
    else if (p.team === 0) updateTeammate(p, ball, dt);
    else updateAi(p, ball, players, match, dt, tryKick);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    clampToPitch(p);
  }
  // Gentle separation so players never stack on one spot.
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 22) {
        const push = (22 - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

export function drawPlayers(ctx, players, ball, t) {
  const sorted = [...players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const team = TEAMS[p.team];
    const r = 13;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + r + 2, r, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled-player ring.
    if (p.controlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 10 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Body: kit circle with trim ring and number.
    ctx.fillStyle = team.kit;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r - 1.5, 0, Math.PI * 2);
    ctx.stroke();
    // Head.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 4, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // Sprint puff when running hard.
    if (p.sprinting) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(p.x - Math.cos(p.facing) * 16, p.y - Math.sin(p.facing) * 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stamina bar under the controlled player.
    if (p.controlled) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(p.x - 16, p.y + r + 8, 32, 5);
      ctx.fillStyle = p.stamina > 0.3 ? '#7CFC98' : '#ffb02e';
      ctx.fillRect(p.x - 15, p.y + r + 9, 30 * p.stamina, 3);
    }
  }
  void ball;
}
