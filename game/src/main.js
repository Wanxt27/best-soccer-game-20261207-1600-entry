// main.js — entry point and game loop: wire input, players and ball together,
// run the clock, and paint the scoreboard, banners and result screen.
// One clear job: make the match run and read at a glance.

import { VIEW_W, VIEW_H, PITCH, MATCH_SECONDS, createMatch, updateMatch, clockText, resultText } from './state.js';
import { drawGround } from './pitch.js';
import { createPlayers, resetPositions, controlledPlayer, autoSwitch, updatePlayers, drawPlayers, TEAMS } from './players.js';
import { createBall, resetBall, updateBall, playerKick, aiKick, kickBall, drawBall } from './ball.js';
import { createInput, attachInput, pollInput, handleClick } from './input.js';
import { shotNumber, applyShot } from './shots.js';
import { unlockSounds, playWhistle, playKick, playCheer } from './sounds.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const match = createMatch();
const players = createPlayers();
const ball = createBall();
const input = createInput();
attachInput(input, canvas);

const shot = shotNumber();
if (shot > 0) {
  applyShot(shot, match, players, ball);
} else {
  resetPositions(players, 0);
  resetBall(ball);
  ball.owner = players.find((p) => p.team === 0 && p.index === 3);
}

// Expose a tiny probe handle for automated play-testing.
window.__game = { match, players, ball };

let last = performance.now();
let renderT = 0;

function restartMatch() {
  match.timeLeft = MATCH_SECONDS;
  match.score = [0, 0];
  match.phase = 'kickoff';
  match.phaseT = 0;
  match.goalText = '';
  match.goalTeam = -1;
  match.crowdCheer = 0;
  match.winner = -1;
  match.kickoffTeam = 0;
  resetPositions(players, 0);
  resetBall(ball);
  ball.owner = players.find((p) => p.team === 0 && p.index === 3);
}

function onGoal() {
  playCheer();
  playWhistle(false);
}

function update(dt) {
  pollInput(input);
  const me = controlledPlayer(players);

  if (input.restartQueued) {
    input.restartQueued = false;
    if (match.phase === 'fulltime') restartMatch();
  }

  if (match.phase === 'fulltime') {
    input.kickQueued = false;
    if (input.click) {
      input.click = null;
      restartMatch();
    }
    return;
  }

  // Mouse: select a teammate, or pass toward the click.
  handleClick(input, players, ball, (p, x, y) => {
    kickBall(ball, p, x, y, 430, 0);
    playKick();
  });

  if (match.phase === 'play' || match.phase === 'goal') {
    if (input.kickQueued) {
      input.kickQueued = false;
      const kind = playerKick(ball, me, players, match);
      if (kind) playKick();
      if (kind === 'pass') autoSwitch(players, ball);
    }
    updatePlayers(players, ball, input, match, dt, (p, tx, ty, speed, rise) => {
      if (aiKick(ball, p, tx, ty, speed, rise)) playKick();
    });
    const event = updateBall(ball, players, match, dt);
    if (event === 'goal') onGoal();
    if (match.phase === 'goal' && match.phaseT >= 1.8) {
      // Celebration over: back to kickoff with the conceding team.
      match.phase = 'kickoff';
      match.phaseT = 0;
      resetPositions(players, match.kickoffTeam);
      resetBall(ball);
      const kicker = players.find((p) => p.team === match.kickoffTeam && p.index === 3);
      ball.owner = kicker;
      if (match.kickoffTeam === 0) {
        for (const p of players) p.controlled = false;
        kicker.controlled = true;
      }
    }
  }

  const phaseEvent = updateMatch(match, dt);
  if (phaseEvent === 'fulltime') {
    playWhistle(true);
    playCheer();
  }
}

function drawScoreboard() {
  const bw = 560;
  const bx = (VIEW_W - bw) / 2;
  const by = 8;
  ctx.fillStyle = 'rgba(20, 14, 34, 0.88)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, 62, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('RT 05', bx + 78, by + 24);
  ctx.fillText('RT 07', bx + bw - 78, by + 24);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${match.score[0]}  -  ${match.score[1]}`, bx + bw / 2, by + 25);
  // Clock chip below the score.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.roundRect(bx + bw / 2 - 36, by + 42, 72, 16, 8);
  ctx.fill();
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#1c1430';
  ctx.fillText(clockText(match.timeLeft), bx + bw / 2, by + 50);
  // Team colour chips.
  ctx.fillStyle = TEAMS[0].kit;
  ctx.fillRect(bx + 14, by + 16, 16, 16);
  ctx.fillStyle = TEAMS[1].kit;
  ctx.fillRect(bx + bw - 30, by + 16, 16, 16);
  // Title.
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText('SEPAK BOLA SENJA', 24, by + 26);
  ctx.textAlign = 'right';
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText('Kampung Cup • RT 05 vs RT 07', VIEW_W - 24, by + 26);
  ctx.textAlign = 'center';
}

function drawHints() {
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const y = 762;
  if (match.phase === 'fulltime') {
    ctx.fillText('Tekan R atau klik untuk main lagi', VIEW_W / 2, y);
  } else if (match.phase === 'kickoff') {
    ctx.fillText('Kick-off!  Gerak: WASD / panah  •  Spasi: oper / tembak  •  Shift: sprint  •  Klik: pilih pemain / oper', VIEW_W / 2, y);
  } else {
    ctx.fillText('WASD / panah: gerak  •  Spasi: oper / tembak  •  Shift: sprint  •  Klik pemain: ganti kontrol  •  Klik rumput: oper ke sana', VIEW_W / 2, y);
  }
}

function drawGoalBanner() {
  const a = match.phaseT < 0.2 ? match.phaseT / 0.2 : 1;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,10,30,0.85)';
  ctx.strokeText(match.goalText, VIEW_W / 2, 320);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(match.goalText, VIEW_W / 2, 320);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`RT 05 ${match.score[0]}  -  ${match.score[1]} RT 07`, VIEW_W / 2, 380);
  ctx.restore();
}

function drawFulltime() {
  ctx.fillStyle = 'rgba(18, 12, 32, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('PELUIT PANJANG — FULL TIME', VIEW_W / 2, 250);
  ctx.font = 'bold 88px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${match.score[0]}  -  ${match.score[1]}`, VIEW_W / 2, 350);
  ctx.font = 'bold 40px sans-serif';
  ctx.fillStyle = match.winner === 0 ? '#ff8a8a' : match.winner === 1 ? '#8ac2ff' : '#ffffff';
  ctx.fillText(resultText(match), VIEW_W / 2, 440);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('RT 05 vs RT 07  •  Kampung Cup, senja di lapangan RT', VIEW_W / 2, 500);
  ctx.font = '18px sans-serif';
  ctx.fillText('Tekan R atau klik untuk main lagi', VIEW_W / 2, 560);
}

function render() {
  drawGround(ctx, match, renderT);
  // Ball under players when low, over them when rising: draw by depth.
  drawBall(ctx, ball);
  drawPlayers(ctx, players, ball, renderT);
  drawScoreboard();
  drawHints();
  if (match.phase === 'goal') drawGoalBanner();
  if (match.phase === 'fulltime') drawFulltime();
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  renderT += dt;
  if (!match.frozen) update(dt);
  render();
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', unlockSounds);
window.addEventListener('keydown', unlockSounds);
requestAnimationFrame(frame);
