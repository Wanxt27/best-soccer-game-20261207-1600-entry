// state.js — match state: clock, score, phase, pitch geometry, seeded RNG.
// One clear job: hold everything both teams and the ball agree on.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Pitch in view coordinates. Stands sit above (y 70..150) and below (y 650..730).
export const PITCH = { x: 90, y: 150, w: 1100, h: 500 };
export const GOAL = { half: 70, depth: 26, bar: 34 }; // mouth half-height, depth, crossbar height (z)
export const MATCH_SECONDS = 90; // a full match lasts 90 seconds of play

export function pitchCenter() {
  return { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };
}

export function goalMouthY() {
  const cy = PITCH.y + PITCH.h / 2;
  return { top: cy - GOAL.half, bottom: cy + GOAL.half };
}

// Deterministic RNG so a staged screenshot renders the same every run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createMatch() {
  return {
    timeLeft: MATCH_SECONDS,
    score: [0, 0], // [RT 05, RT 07]
    phase: 'kickoff', // kickoff | play | goal | fulltime
    phaseT: 0,
    goalText: '',
    goalTeam: -1,
    crowdCheer: 0, // 0 calm .. 1 roaring; decays back to 0
    kickoffTeam: 0, // who restarts after a goal
    frozen: false, // ?shot= presets freeze the staged state for screenshots
    winner: -1,
    rng: mulberry32(20261207),
  };
}

export function clockText(seconds) {
  const t = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

export function resultText(match) {
  if (match.score[0] > match.score[1]) return 'RT 05 MENANG!';
  if (match.score[1] > match.score[0]) return 'RT 07 MENANG!';
  return 'IMBANG!';
}

// Advance the clock and the phase machine. Returns 'goal' once when a goal
// is confirmed by ball.js, 'fulltime' once when the clock runs out.
export function updateMatch(match, dt) {
  if (match.frozen) return null;
  match.phaseT += dt;
  match.crowdCheer = Math.max(0, match.crowdCheer - dt * 0.35);
  if (match.phase === 'kickoff' && match.phaseT > 0.7) {
    match.phase = 'play';
    match.phaseT = 0;
  }
  // The goal phase ends when main.js resets the kickoff (it owns players
  // and the ball); the clock does not run while the crowd celebrates.
  if (match.phase === 'play') {
    match.timeLeft -= dt;
    if (match.timeLeft <= 0) {
      match.timeLeft = 0;
      match.phase = 'fulltime';
      match.phaseT = 0;
      match.winner = match.score[0] === match.score[1] ? -1 : (match.score[0] > match.score[1] ? 0 : 1);
      return 'fulltime';
    }
  }
  return null;
}

export function registerGoal(match, team) {
  match.score[team] += 1;
  match.phase = 'goal';
  match.phaseT = 0;
  match.goalTeam = team;
  match.goalText = team === 0 ? 'GOOOL! RT 05!' : 'GOOOL! RT 07!';
  match.crowdCheer = 1;
  match.kickoffTeam = 1 - team; // conceding team restarts
}
