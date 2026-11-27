// The farmer: he chases the turkey from behind, and the gap between them is the
// game's real health bar. He has three moods: CHASE (steady pursuit), SEARCH (the
// turkey vanished into a haystack, so he stops, looks around and scratches his head)
// and SPRINT (a telegraphed lunge that eats the gap fast). The world feeds him events;
// he only worries about the gap.

import { FARMER, FIELD, TURKEY } from './config.js';

export const MODE_CHASE = 0;
export const MODE_SEARCH = 1;
export const MODE_TELEGRAPH = 2;
export const MODE_LUNGE = 3;

export function createFarmer() {
  const farmer = {
    gap: FARMER.startGap,
    mode: MODE_CHASE,
    modeTimer: 0,
    sprintTimer: FARMER.sprintEvery,
    runPhase: 0,
    searching: false,
  };

  function reset() {
    farmer.gap = FARMER.startGap;
    farmer.mode = MODE_CHASE;
    farmer.modeTimer = 0;
    farmer.sprintTimer = FARMER.sprintEvery;
    farmer.searching = false;
  }

  function stumble(loss) {
    farmer.gap = Math.max(0, farmer.gap - loss);
  }

  function startSearch() {
    if (farmer.mode === MODE_SEARCH) return;
    farmer.mode = MODE_SEARCH;
    farmer.modeTimer = 1.4;
    farmer.searching = true;
  }

  function update(dt, turkeyHidden) {
    farmer.runPhase += dt * 10;

    if (farmer.mode === MODE_SEARCH) {
      farmer.modeTimer -= dt;
      if (farmer.modeTimer <= 0) {
        farmer.mode = MODE_CHASE;
        farmer.searching = false;
        farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.searchBonus);
        farmer.sprintTimer = FARMER.sprintEvery;
      }
      return;
    }

    if (turkeyHidden) {
      startSearch();
      return;
    }

    // Clean running buys a little room back, up to the starting gap.
    farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.recoverPerSecond * dt);

    if (farmer.mode === MODE_TELEGRAPH) {
      farmer.modeTimer -= dt;
      if (farmer.modeTimer <= 0) {
        farmer.mode = MODE_LUNGE;
        farmer.modeTimer = FARMER.sprintLunge;
      }
      return;
    }

    if (farmer.mode === MODE_LUNGE) {
      farmer.modeTimer -= dt;
      farmer.gap = Math.max(0, farmer.gap - (FARMER.sprintLoss / FARMER.sprintLunge) * dt);
      if (farmer.modeTimer <= 0) {
        farmer.mode = MODE_CHASE;
        farmer.sprintTimer = FARMER.sprintEvery;
      }
      return;
    }

    farmer.sprintTimer -= dt;
    if (farmer.sprintTimer <= 0) {
      farmer.mode = MODE_TELEGRAPH;
      farmer.modeTimer = FARMER.sprintTelegraph;
    }
  }

  function x() {
    return TURKEY.baseX - farmer.gap;
  }

  return { farmer, reset, update, stumble, startSearch, x };
}

/** Draw the farmer mid-stride at `x` on the ground. `time` drives his run cycle. */
export function drawFarmer(ctx, farmer, x, time, palette) {
  const groundY = FIELD.groundY;
  const height = 92;
  const width = 58;
  const top = groundY - height;
  const swing = Math.sin(farmer.runPhase) * 12;
  const lunging = farmer.mode === MODE_LUNGE;
  const lean = lunging ? 0.22 : 0.08;

  ctx.save();
  ctx.translate(x, top);
  ctx.rotate(lean);

  // Legs: blue overalls pumping.
  ctx.strokeStyle = palette.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(width * 0.4, height - 34);
  ctx.lineTo(width * 0.4 + swing, height);
  ctx.moveTo(width * 0.62, height - 34);
  ctx.lineTo(width * 0.62 - swing, height);
  ctx.stroke();

  // Torso: red shirt under the overalls bib.
  ctx.fillStyle = palette.farmerShirt;
  ctx.fillRect(width * 0.22, height - 62, width * 0.56, 32);
  ctx.fillStyle = palette.farmerOveralls;
  ctx.fillRect(width * 0.3, height - 62, width * 0.4, 20);

  // Arms: one pumping, one waving a carving fork when he lunges.
  ctx.strokeStyle = palette.farmerShirt;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(width * 0.28, height - 56);
  ctx.lineTo(width * 0.28 - swing * 0.7, height - 30);
  ctx.moveTo(width * 0.74, height - 56);
  ctx.lineTo(width * 0.74 + (lunging ? 16 : swing * 0.7), height - 34);
  ctx.stroke();

  // Head with a straw hat and a moustache made for shouting.
  ctx.fillStyle = palette.farmerSkin;
  ctx.beginPath();
  ctx.arc(width * 0.52, height - 74, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(width * 0.4, height - 70, 22, 5);
  ctx.fillStyle = palette.farmerHat;
  ctx.beginPath();
  ctx.ellipse(width * 0.52, height - 84, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(width * 0.38, height - 98, 28, 16);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(width * 0.56, height - 76, 2, 0, Math.PI * 2);
  ctx.arc(width * 0.66, height - 76, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Telegraph: a big red "!" over his head while he winds up a sprint.
  if (farmer.mode === MODE_TELEGRAPH) {
    const pulse = 1 + Math.sin(time * 14) * 0.15;
    ctx.save();
    ctx.translate(x + width * 0.5, top - 26);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = palette.danger;
    ctx.font = 'bold 34px ' + '"Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}
