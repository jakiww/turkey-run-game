// The player: a turkey with a run cycle, a jump, a duck and a hiding trick.
// Physics live here (gravity, jump cuts, drifting back to its cruising spot); the world
// decides what a collision costs. While hidden the turkey rides inside a haystack and
// the farmer walks straight past.

import { FIELD, TURKEY } from './config.js';

export function createTurkey() {
  const turkey = {
    x: TURKEY.baseX,
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    ducking: false,
    hidden: false,
    hideTimer: 0,
    hideCooldown: 0,
    invulnerable: 0,
    runPhase: 0,
    stumble: 0,
    cutApplied: false,
  };

  function jump() {
    if (!turkey.onGround || turkey.hidden) return false;
    turkey.vy = -TURKEY.jumpVelocity;
    turkey.onGround = false;
    turkey.ducking = false;
    turkey.cutApplied = false;
    return true;
  }

  function startHide() {
    if (turkey.hideCooldown > 0 || !turkey.onGround || turkey.hidden) return false;
    turkey.hidden = true;
    turkey.hideTimer = TURKEY.hideSeconds;
    return true;
  }

  function update(dt, actions, scrolling) {
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.hideCooldown > 0) turkey.hideCooldown -= dt;
    if (turkey.stumble > 0) turkey.stumble -= dt;

    if (turkey.hidden) {
      turkey.hideTimer -= dt;
      if (turkey.hideTimer <= 0) {
        turkey.hidden = false;
        turkey.hideCooldown = TURKEY.hideCooldown;
      }
      return;
    }

    // Sideways shuffling, then a slow drift back to the cruising spot.
    if (actions.left) turkey.x -= TURKEY.moveSpeed * dt;
    if (actions.right) turkey.x += TURKEY.moveSpeed * dt;
    if (!actions.left && !actions.right) {
      const drift = TURKEY.baseX - turkey.x;
      turkey.x += Math.max(-TURKEY.driftBack * dt, Math.min(TURKEY.driftBack * dt, drift));
    }
    turkey.x = Math.max(TURKEY.minX, Math.min(TURKEY.maxX, turkey.x));

    turkey.ducking = actions.down && turkey.onGround;

    if (actions.jump) jump();
    // Letting go of jump early clips the rise once: taps hop, holds leap.
    if (actions.jumpReleased && turkey.vy < 0 && !turkey.cutApplied) {
      turkey.vy *= TURKEY.jumpCut;
      turkey.cutApplied = true;
    }

    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    const ground = FIELD.groundY - currentHeight();
    if (turkey.y >= ground) {
      turkey.y = ground;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.cutApplied = false;
    } else {
      turkey.onGround = false;
    }

    if (scrolling) turkey.runPhase += dt * 11;
  }

  function currentHeight() {
    return turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
  }

  function bodyBox() {
    return {
      x: turkey.x,
      y: turkey.y,
      width: turkey.width,
      height: currentHeight(),
    };
  }

  return { turkey, update, jump, startHide, bodyBox, currentHeight };
}

/** Draw the turkey at its current spot. `time` drives the run cycle and the tail sway. */
export function drawTurkey(ctx, turkey, time, palette) {
  const x = turkey.x;
  const y = turkey.y;
  const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
  const width = TURKEY.width;
  const blink = turkey.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  const legSwing = Math.sin(turkey.runPhase) * 10;
  const airborne = !turkey.onGround;

  ctx.save();
  ctx.translate(x, y);

  // Legs: two sticks pumping when running, tucked when airborne.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (airborne) {
    ctx.moveTo(width * 0.35, height - 4);
    ctx.lineTo(width * 0.3, height + 8);
    ctx.moveTo(width * 0.62, height - 4);
    ctx.lineTo(width * 0.68, height + 8);
  } else {
    ctx.moveTo(width * 0.35, height - 4);
    ctx.lineTo(width * 0.35 + legSwing, height + 10);
    ctx.moveTo(width * 0.62, height - 4);
    ctx.lineTo(width * 0.62 - legSwing, height + 10);
  }
  ctx.stroke();

  // Tail fan: four feathers fanning up behind the body.
  const tailColors = palette.turkeyTail;
  for (let index = 0; index < 4; index += 1) {
    const spread = (index - 1.5) * 0.5;
    const sway = Math.sin(time * 2 + index) * 0.04;
    ctx.save();
    ctx.translate(width * 0.22, height * 0.42);
    ctx.rotate(-0.7 + spread + sway);
    ctx.fillStyle = tailColors[index];
    ctx.beginPath();
    ctx.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 150, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, -44, 4, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body: a plump brown oval, darker underneath.
  ctx.fillStyle = palette.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(width * 0.52, height * 0.58, width * 0.42, height * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(width * 0.52, height * 0.72, width * 0.34, height * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing, flapping a little harder in the air.
  const flap = airborne ? Math.sin(time * 16) * 0.35 : Math.sin(turkey.runPhase) * 0.12;
  ctx.save();
  ctx.translate(width * 0.5, height * 0.5);
  ctx.rotate(-0.3 + flap);
  ctx.fillStyle = palette.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(0, 0, width * 0.26, height * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head, beak, wattle and a worried eye.
  const headX = width * 0.86;
  const headY = turkey.ducking ? height * 0.22 : height * 0.12;
  ctx.fillStyle = palette.turkeyHead;
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.beak;
  ctx.beginPath();
  ctx.moveTo(headX + 8, headY - 2);
  ctx.lineTo(headX + 24, headY + 3);
  ctx.lineTo(headX + 8, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = palette.wattle;
  ctx.beginPath();
  ctx.ellipse(headX + 6, headY + 12, 5, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath();
  ctx.arc(headX + 4, headY - 3, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1;
}
