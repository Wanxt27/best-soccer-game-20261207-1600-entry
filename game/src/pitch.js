// pitch.js — paints everything that never moves: dusk sky, string lights,
// stands and crowd, the pitch with its marked areas, and the two goals.
// One clear job: the look of the kampung ground at dusk.

import { VIEW_W, VIEW_H, PITCH, GOAL, goalMouthY, mulberry32 } from './state.js';

const STAND_TOP = { y: 74, h: 72 };
const STAND_BOTTOM = { y: 654, h: 72 };

function duskSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, 170);
  g.addColorStop(0, '#2b2350');
  g.addColorStop(0.55, '#7a3b63');
  g.addColorStop(0.85, '#e07a4a');
  g.addColorStop(1, '#f2a65e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 170);
  // Low sun sinking behind the houses.
  const sun = ctx.createRadialGradient(1050, 120, 4, 1050, 120, 90);
  sun.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  sun.addColorStop(0.4, 'rgba(255, 190, 110, 0.55)');
  sun.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(940, 10, 220, 180);
  ctx.fillStyle = '#ffdf9e';
  ctx.beginPath();
  ctx.arc(1050, 118, 26, 0, Math.PI * 2);
  ctx.fill();
  // Rooftops of the kampung behind the far stand.
  ctx.fillStyle = '#3a2b4d';
  const roofs = [[40, 128, 150], [220, 118, 130], [380, 130, 170], [620, 122, 140], [800, 132, 150], [1120, 124, 140]];
  for (const [x, y, w] of roofs) {
    ctx.beginPath();
    ctx.moveTo(x, y + 22);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x + w, y + 22);
    ctx.closePath();
    ctx.fill();
  }
}

// Festoon string lights sagging across the top of the ground.
function stringLights(ctx, t) {
  ctx.strokeStyle = 'rgba(30, 20, 40, 0.9)';
  ctx.lineWidth = 2;
  for (const sag of [96, 128]) {
    ctx.beginPath();
    for (let x = 60; x <= VIEW_W - 60; x += 16) {
      const u = (x - 60) / (VIEW_W - 120);
      const y = 58 + sag * 4 * u * (1 - u);
      if (x === 60) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const x = 60 + u * (VIEW_W - 120);
      const y = 58 + sag * 4 * u * (1 - u);
      const warm = i % 3 === 0;
      const tw = 0.75 + 0.25 * Math.sin(t * 2 + i * 1.7);
      ctx.fillStyle = warm ? `rgba(255, 214, 130, ${tw})` : `rgba(255, 240, 200, ${tw * 0.9})`;
      ctx.beginPath();
      ctx.arc(x, y + 5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 220, 140, ${0.25 * tw})`;
      ctx.beginPath();
      ctx.arc(x, y + 5, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// A crowd of dots; they jump when crowdCheer is high. Positions are fixed at
// load so the crowd never flickers between frames.
const CROWD = (() => {
  const dots = [];
  const rng = mulberry32(7);
  const palette = ['#ffd23f', '#ff6b6b', '#4ecdc4', '#f7f7f7', '#ff9f43', '#a29bfe', '#fd79a8'];
  for (let i = 0; i < 260; i++) {
    dots.push({
      x: 44 + rng() * (VIEW_W - 88),
      row: Math.floor(rng() * 3),
      color: palette[Math.floor(rng() * palette.length)],
      amp: 4 + rng() * 7,
      phase: rng() * Math.PI * 2,
    });
  }
  return dots;
})();

export function drawCrowd(ctx, cheer, t) {
  for (const stand of [STAND_TOP, STAND_BOTTOM]) {
    ctx.fillStyle = '#241a33';
    ctx.fillRect(30, stand.y, VIEW_W - 60, stand.h);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let r = 0; r < 3; r++) ctx.fillRect(30, stand.y + 8 + r * 22, VIEW_W - 60, 3);
    for (const d of CROWD) {
      const y = stand.y + 14 + d.row * 22;
      const jump = cheer * d.amp * Math.abs(Math.sin(t * 9 + d.phase));
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, y - jump, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // A few banners in the stands.
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('RT 05 • SEMANGAT!', 210, stand.y + stand.h - 6);
    ctx.fillStyle = '#7ec8ff';
    ctx.fillText('RT 07 • JUARA!', VIEW_W - 210, stand.y + stand.h - 6);
  }
}

function pitchMarkings(ctx) {
  const { x, y, w, h } = PITCH;
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.lineTo(cx, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 150), cy - 130, 150, 260);
    ctx.strokeRect(Math.min(bx, bx + dir * 60), cy - 80, 60, 160);
    ctx.beginPath();
    ctx.arc(bx + dir * 105, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs: only the quarter that lies inside the pitch.
  const corners = [
    [x, y, 0, Math.PI / 2],
    [x + w, y, Math.PI / 2, Math.PI],
    [x, y + h, -Math.PI / 2, 0],
    [x + w, y + h, Math.PI, Math.PI * 1.5],
  ];
  for (const [cxp, cyp, a0, a1] of corners) {
    ctx.beginPath();
    ctx.arc(cxp, cyp, 16, a0, a1);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const mouth = goalMouthY();
  const { x, w } = PITCH;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x - GOAL.depth : x + w;
    // Net, drawn as a faint grid.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(gx, mouth.top, GOAL.depth, mouth.bottom - mouth.top);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (GOAL.depth / 4) * i, mouth.top);
      ctx.lineTo(gx + (GOAL.depth / 4) * i, mouth.bottom);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, mouth.top + ((mouth.bottom - mouth.top) / 8) * i);
      ctx.lineTo(gx + GOAL.depth, mouth.top + ((mouth.bottom - mouth.top) / 8) * i);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side === 0 ? x : x + w, mouth.top);
    ctx.lineTo(side === 0 ? x : x + w, mouth.bottom);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(side === 0 ? x : x + w, mouth.top, 5, 0, Math.PI * 2);
    ctx.arc(side === 0 ? x : x + w, mouth.bottom, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mown stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#378f45';
    ctx.fillRect(x + (w / 10) * i, y, w / 10, h);
  }
  pitchMarkings(ctx);
  drawGoals(ctx);
}

// Full background: sky, lights, stands, crowd, pitch. `t` is render time.
export function drawGround(ctx, match, t) {
  duskSky(ctx);
  stringLights(ctx, t);
  drawCrowd(ctx, match.crowdCheer, t);
  drawPitch(ctx);
}
