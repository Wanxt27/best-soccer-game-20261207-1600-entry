// shots.js — ?shot=1..4 presets that stage a good screenshot state.
// One clear job: put the match in a photogenic, deterministic pose.
//   1 opening   kickoff, 0-0, full clock
//   2 mid-play  1-0, ball at a forward's feet, clock running down
//   3 goal      the ball has just crossed the line, crowd roaring
//   4 full-time the result screen after the whistle

import { PITCH, pitchCenter } from './state.js';
import { resetPositions } from './players.js';

export function shotNumber() {
  const q = new URLSearchParams(window.location.search).get('shot');
  const n = q ? parseInt(q, 10) : 0;
  return n >= 1 && n <= 4 ? n : 0;
}

function place(players, team, index, x, y, facing) {
  const p = players.find((q) => q.team === team && q.index === index);
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  p.facing = facing === undefined ? p.facing : facing;
  return p;
}

export function applyShot(n, match, players, ball) {
  const c = pitchCenter();
  const cy = PITCH.y + PITCH.h / 2;
  match.frozen = true;
  if (n === 1) {
    match.score = [0, 0];
    match.timeLeft = 90;
    match.phase = 'kickoff';
    match.phaseT = 0;
    match.crowdCheer = 0;
    resetPositions(players, 0);
    ball.x = c.x; ball.y = c.y; ball.z = 0;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    ball.owner = players.find((p) => p.team === 0 && p.index === 3);
  } else if (n === 2) {
    match.score = [1, 0];
    match.timeLeft = 47;
    match.phase = 'play';
    match.phaseT = 0;
    match.crowdCheer = 0.25;
    resetPositions(players, 0);
    // A forward dribbles down the right wing with a defender closing in.
    place(players, 0, 3, 830, 330, 0);
    place(players, 0, 4, 760, 470, -0.4);
    place(players, 0, 1, 560, 300, 0);
    place(players, 0, 2, 520, 520, 0);
    place(players, 1, 1, 880, 380, Math.PI);
    place(players, 1, 3, 960, 300, Math.PI);
    place(players, 1, 4, 1010, 480, Math.PI);
    place(players, 1, 0, PITCH.x + PITCH.w - 18, cy + 40, Math.PI);
    const carrier = players.find((p) => p.team === 0 && p.index === 3);
    carrier.controlled = true;
    ball.owner = carrier;
    ball.x = carrier.x + 17; ball.y = carrier.y; ball.z = 0;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
  } else if (n === 3) {
    match.score = [2, 1];
    match.timeLeft = 23;
    match.phase = 'goal';
    match.phaseT = 0.6;
    match.goalText = 'GOOOL! RT 05!';
    match.goalTeam = 0;
    match.crowdCheer = 1;
    resetPositions(players, 0);
    place(players, 0, 3, PITCH.x + PITCH.w - 120, cy - 60, 0);
    place(players, 0, 4, PITCH.x + PITCH.w - 200, cy + 90, 0.3);
    place(players, 1, 0, PITCH.x + PITCH.w - 16, cy - 30, Math.PI);
    place(players, 1, 3, PITCH.x + PITCH.w - 160, cy + 40, Math.PI);
    ball.owner = null;
    ball.x = PITCH.x + PITCH.w + 12;
    ball.y = cy - 10;
    ball.z = 0;
    ball.vx = 120; ball.vy = -20; ball.vz = 0;
  } else if (n === 4) {
    match.score = [2, 1];
    match.timeLeft = 0;
    match.phase = 'fulltime';
    match.phaseT = 0;
    match.winner = 0;
    match.crowdCheer = 0.8;
    resetPositions(players, 0);
    place(players, 0, 3, 700, 340, -0.5);
    place(players, 0, 4, 780, 460, 0.4);
    place(players, 1, 3, 980, 380, Math.PI);
    ball.owner = null;
    ball.x = c.x; ball.y = c.y + 60; ball.z = 0;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
  }
}
