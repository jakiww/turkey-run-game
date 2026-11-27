// Everything the player sees: the scrolling autumn world (farmyard, barn, kitchen),
// the turkey, the farmer and the hazards, the HUD, and the title, pause and end
// screens. Drawing is pure: given the world state and a time it paints the same frame.

import { FIELD, PALETTE, STAGES } from './config.js';
import { drawTurkey } from './turkey.js';
import { MODE_TELEGRAPH, drawFarmer } from './farmer.js';
import { drawHazard } from './hazards.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER_CAUGHT = 3;
export const SCREEN_OVER_ESCAPED = 4;

const W = FIELD.width;
const H = FIELD.height;
const GROUND = FIELD.groundY;

function skyGradient(ctx, stageIndex) {
  const gradient = ctx.createLinearGradient(0, 0, 0, GROUND);
  if (stageIndex >= 2) {
    gradient.addColorStop(0, '#e8b48a');
    gradient.addColorStop(0.6, '#d98a5f');
    gradient.addColorStop(1, '#b45a3c');
  } else if (stageIndex === 1) {
    gradient.addColorStop(0, '#f7b267');
    gradient.addColorStop(0.6, '#f4845f');
    gradient.addColorStop(1, '#f7d08a');
  } else {
    gradient.addColorStop(0, '#ffd98a');
    gradient.addColorStop(0.55, '#f7b267');
    gradient.addColorStop(1, '#e89b5f');
  }
  return gradient;
}

function drawHills(ctx, distance, time) {
  const far = (distance * 2) % 640;
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  for (let x = -640; x <= W + 640; x += 160) {
    ctx.quadraticCurveTo(x + 80 - far, 470 + Math.sin(x * 0.01 + 1) * 18, x + 160 - far, GROUND);
  }
  ctx.lineTo(W, GROUND);
  ctx.closePath();
  ctx.fill();

  const near = (distance * 4) % 480;
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  for (let x = -480; x <= W + 480; x += 120) {
    ctx.quadraticCurveTo(x + 60 - near, 540 + Math.cos(x * 0.02) * 14, x + 120 - near, GROUND);
  }
  ctx.lineTo(W, GROUND);
  ctx.closePath();
  ctx.fill();

  // A few round trees drifting past.
  const trees = (distance * 6) % 900;
  for (let index = 0; index < 3; index += 1) {
    const x = ((index * 380 - trees) % 1400 + 1400) % 1400 - 60;
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(x + 14, GROUND - 64, 10, 64);
    ctx.fillStyle = index % 2 === 0 ? '#c96f2e' : '#d2691e';
    ctx.beginPath();
    ctx.arc(x + 19, GROUND - 78, 30, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKitchenWall(ctx, time) {
  ctx.fillStyle = PALETTE.kitchenWall;
  ctx.fillRect(0, 0, W, GROUND);
  ctx.fillStyle = PALETTE.kitchenTile;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 16; col += 1) {
      if ((row + col) % 2 === 0) ctx.fillRect(col * 84, 430 + row * 48, 80, 44);
    }
  }
  // A window onto the yard, and a pot rack swaying gently.
  ctx.fillStyle = '#f7d08a';
  ctx.fillRect(880, 90, 260, 190);
  ctx.fillStyle = '#8ab4d8';
  ctx.fillRect(896, 106, 228, 158);
  ctx.fillStyle = '#fff3dd';
  ctx.beginPath();
  ctx.arc(960, 150, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d9b3f';
  ctx.beginPath();
  ctx.moveTo(896, 264);
  ctx.lineTo(1020, 264);
  ctx.lineTo(1124, 264);
  ctx.lineTo(1124, 220);
  ctx.quadraticCurveTo(1060, 180, 1010, 230);
  ctx.quadraticCurveTo(950, 200, 896, 240);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(180, 120);
  ctx.lineTo(420, 120);
  ctx.stroke();
  const sway = Math.sin(time * 1.4) * 4;
  ctx.fillStyle = '#4a4f5a';
  ctx.beginPath();
  ctx.arc(230 + sway, 168, 26, 0, Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(340 - sway, 168, 26, 0, Math.PI);
  ctx.fill();
}

function drawGround(ctx, distance, stageIndex) {
  if (stageIndex >= 2) {
    ctx.fillStyle = '#c98a5f';
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = '#a86a42';
    for (let x = 0; x < W; x += 96) ctx.fillRect(x, GROUND + 44, 92, 4);
    return;
  }
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, GROUND - 12, W, 16);
  ctx.fillStyle = PALETTE.dirt;
  ctx.fillRect(0, GROUND + 4, W, H - GROUND - 4);
  ctx.fillStyle = PALETTE.dirtDark;
  const offset = (distance * 10) % 90;
  for (let x = -offset; x < W; x += 90) {
    ctx.beginPath();
    ctx.ellipse(x + 30, GROUND + 34, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 62, GROUND + 68, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5a8a3c';
  ctx.lineWidth = 3;
  const tufts = (distance * 10) % 130;
  for (let x = -tufts; x < W; x += 130) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND - 12);
    ctx.lineTo(x + 5, GROUND - 26);
    ctx.moveTo(x + 8, GROUND - 12);
    ctx.lineTo(x + 12, GROUND - 24);
    ctx.stroke();
  }
}

function drawClouds(ctx, distance, time) {
  ctx.fillStyle = 'rgba(255, 243, 221, 0.85)';
  for (let index = 0; index < 4; index += 1) {
    const x = ((index * 360 - distance * 1.2) % 1500 + 1500) % 1500 - 110;
    const y = 70 + index * 46;
    ctx.beginPath();
    ctx.ellipse(x, y, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34, y + 6, 38, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 36, y + 8, 32, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The low autumn sun.
  ctx.fillStyle = '#fff3dd';
  ctx.beginPath();
  ctx.arc(1120, 120, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 150, 0.35)';
  ctx.beginPath();
  ctx.arc(1120, 120, 52, 0, Math.PI * 2);
  ctx.fill();
}

function panel(ctx, x, y, width, height) {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 150, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, align = 'left', bold = true) {
  ctx.fillStyle = color;
  ctx.font = (bold ? 'bold ' : '') + size + 'px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function drawHud(ctx, state, world) {
  const stage = STAGES[state.stageIndex];
  const score = Math.floor(state.score);
  const metres = Math.floor(state.distance);

  ctx.fillStyle = 'rgba(43, 32, 22, 0.55)';
  ctx.fillRect(0, 0, W, 58);

  text(ctx, `SCORE ${score}`, 24, 30, 26, PALETTE.text);
  text(ctx, `${stage.name}  •  ${metres} m / 3000 m`, W / 2, 30, 24, PALETTE.text, 'center');

  // Hearts for lives.
  ctx.font = '26px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  let hearts = '';
  for (let index = 0; index < 3; index += 1) hearts += index < state.lives ? '♥' : '♡';
  ctx.fillStyle = '#ff6a5a';
  ctx.fillText(hearts, W - 24, 30);

  // Progress bar to the woods, with stage ticks.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(0, 58, W, 8);
  ctx.fillStyle = PALETTE.good;
  ctx.fillRect(0, 58, (W * Math.min(1, state.distance / 3000)), 8);
  ctx.fillStyle = PALETTE.text;
  ctx.fillRect((W * 900) / 3000 - 1, 58, 2, 8);
  ctx.fillRect((W * 1900) / 3000 - 1, 58, 2, 8);

  // The farmer gap meter: how close the chase is.
  const meterX = 24;
  const meterY = 84;
  const meterW = 300;
  const gapRatio = Math.max(0, Math.min(1, state.farmer.farmer.gap / 300));
  ctx.fillStyle = 'rgba(43, 32, 22, 0.55)';
  ctx.beginPath();
  ctx.roundRect(meterX - 8, meterY - 8, meterW + 16, 34, 10);
  ctx.fill();
  text(ctx, 'FARMER', meterX, meterY + 9, 15, PALETTE.muted);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(meterX + 78, meterY, meterW - 78, 12);
  ctx.fillStyle = gapRatio > 0.5 ? PALETTE.good : gapRatio > 0.25 ? '#f2c94c' : PALETTE.danger;
  ctx.fillRect(meterX + 78, meterY, (meterW - 78) * gapRatio, 12);
  // A dot rides the bar: the farmer closing in from the left.
  ctx.fillStyle = PALETTE.text;
  ctx.beginPath();
  ctx.arc(meterX + 78 + (meterW - 78) * (1 - gapRatio), meterY + 6, 5, 0, Math.PI * 2);
  ctx.fill();

  if (state.farmer.farmer.mode === MODE_TELEGRAPH) {
    text(ctx, 'THE FARMER IS ABOUT TO SPRINT!', W / 2, 110, 22, PALETTE.danger, 'center');
  }

  const spot = world.hideSpot();
  if (spot !== null && state.turkey.turkey.onGround && !state.turkey.turkey.hidden) {
    text(ctx, '▼  HOLD DOWN: HIDE IN THE HAYSTACK!', W / 2, H - 44, 24, PALETTE.gold, 'center');
  }
  if (state.mudSlow) {
    text(ctx, 'STUCK IN THE MUD!', W / 2, H - 76, 20, PALETTE.muted, 'center');
  }
}

function drawTitle(ctx, state, best, time) {
  ctx.fillStyle = 'rgba(30, 18, 10, 0.45)';
  ctx.fillRect(0, 0, W, H);

  // The turkey, big, mid-stride — and the farmer sneaking in from the left edge.
  const fakeTurkey = {
    x: 0, y: 0, width: 66, height: 58, onGround: true, ducking: false,
    invulnerable: 0, runPhase: time * 11,
  };
  ctx.save();
  ctx.translate(300, 400);
  ctx.scale(2.4, 2.4);
  drawTurkey(ctx, fakeTurkey, time, PALETTE);
  ctx.restore();
  const fakeFarmer = { mode: 0, runPhase: time * 10, gap: 250 };
  drawFarmer(ctx, fakeFarmer, 120, time, PALETTE);

  text(ctx, 'GOBBLE DASH', W / 2, 150, 84, PALETTE.text, 'center');
  text(ctx, "A TURKEY'S GREAT ESCAPE", W / 2, 214, 30, PALETTE.gold, 'center');
  text(ctx, 'Thanksgiving is coming. Don\'t be dinner.', W / 2, 258, 22, PALETTE.text, 'center');

  panel(ctx, W / 2 - 330, 300, 660, 190);
  text(ctx, 'SPACE / CLICK — JUMP', W / 2, 332, 22, PALETTE.text, 'center');
  text(ctx, '↓ — DUCK & HIDE IN HAYSTACKS', W / 2, 364, 22, PALETTE.text, 'center');
  text(ctx, '← → — SHUFFLE  •  P — PAUSE  •  M — SOUND', W / 2, 396, 22, PALETTE.text, 'center');
  text(ctx, 'Outrun the farmer 3000 m: farmyard → barn → kitchen → woods.', W / 2, 436, 20, PALETTE.muted, 'center');
  text(ctx, 'Corn scores. Knives and ovens hurt. Haystacks hide you.', W / 2, 464, 20, PALETTE.muted, 'center');

  if (best > 0) text(ctx, `BEST SCORE: ${best}`, W / 2, 540, 24, PALETTE.gold, 'center');
  const pulse = 0.75 + Math.sin(time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS SPACE OR CLICK TO RUN', W / 2, 600, 30, PALETTE.text, 'center');
  ctx.globalAlpha = 1;
}

function drawOver(ctx, state, best, escaped, time) {
  ctx.fillStyle = 'rgba(30, 18, 10, 0.55)';
  ctx.fillRect(0, 0, W, H);
  const isBest = Math.floor(state.score) > best && Math.floor(state.score) > 0;

  panel(ctx, W / 2 - 360, 150, 720, 380);
  if (escaped) {
    text(ctx, 'ESCAPED!', W / 2, 210, 72, PALETTE.good, 'center');
    text(ctx, 'You made it to the woods — no Thanksgiving dinner today!', W / 2, 268, 22, PALETTE.text, 'center');
  } else {
    text(ctx, 'CAUGHT!', W / 2, 210, 72, PALETTE.danger, 'center');
    text(
      ctx,
      state.cause === 'exhausted'
        ? 'Exhausted after so many hits, the farmer scooped you up.'
        : 'The farmer caught up with you. Dinner is served... almost.',
      W / 2, 268, 22, PALETTE.text, 'center',
    );
  }
  text(ctx, `SCORE  ${Math.floor(state.score)}`, W / 2, 330, 30, PALETTE.text, 'center');
  text(ctx, `DISTANCE  ${Math.floor(state.distance)} m  •  TIME  ${Math.floor(state.elapsed)} s`, W / 2, 372, 22, PALETTE.text, 'center');
  text(ctx, `BEST  ${Math.max(best, Math.floor(state.score))}`, W / 2, 408, 22, PALETTE.gold, 'center');
  if (isBest) text(ctx, '★ NEW BEST! ★', W / 2, 448, 26, PALETTE.gold, 'center');
  const pulse = 0.75 + Math.sin(time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR SPACE TO RUN AGAIN', W / 2, 500, 26, PALETTE.text, 'center');
  ctx.globalAlpha = 1;
}

export function createRenderer(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  function draw(state, screen, best, time, world) {
    const stageIndex = state.stageIndex;
    ctx.fillStyle = skyGradient(ctx, stageIndex);
    ctx.fillRect(0, 0, W, H);
    if (stageIndex >= 2) {
      drawKitchenWall(ctx, time);
    } else {
      drawClouds(ctx, state.distance, time);
      drawHills(ctx, state.distance, time);
    }
    drawGround(ctx, state.distance, stageIndex);

    const hazards = state.hazards.list;
    for (let index = 0; index < hazards.length; index += 1) {
      const item = hazards[index];
      if (item.active) drawHazard(ctx, item, time);
    }

    const turkey = state.turkey.turkey;
    if (turkey.hidden) {
      // Only tail feathers poke out of the haystack while hiding.
      ctx.save();
      ctx.translate(turkey.x + 30, FIELD.groundY - 66);
      ctx.fillStyle = PALETTE.turkeyTail[1];
      for (let index = 0; index < 3; index += 1) {
        ctx.save();
        ctx.rotate((index - 1) * 0.4);
        ctx.beginPath();
        ctx.ellipse(0, -18, 6, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    } else {
      drawTurkey(ctx, turkey, time, PALETTE);
    }

    const farmerX = state.turkey.turkey.x - state.farmer.farmer.gap;
    if (screen !== SCREEN_TITLE && farmerX > -120) {
      drawFarmer(ctx, state.farmer.farmer, farmerX, time, PALETTE);
    }

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, state, world);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state, best, time);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(30, 18, 10, 0.55)';
      ctx.fillRect(0, 0, W, H);
      text(ctx, 'PAUSED', W / 2, H / 2 - 20, 64, PALETTE.text, 'center');
      text(ctx, 'Press P to run on', W / 2, H / 2 + 40, 24, PALETTE.muted, 'center');
    }
    if (screen === SCREEN_OVER_CAUGHT) drawOver(ctx, state, best, false, time);
    if (screen === SCREEN_OVER_ESCAPED) drawOver(ctx, state, best, true, time);
  }

  return { draw };
}
