// Everything the turkey meets on the run: fences and hay bales to jump, mud that
// drags, carving knives that fall from the sky, the kitchen oven with its flame jets,
// haystacks to hide in, and corn, golden corn and feathers to collect. One pool of
// objects is allocated once; spawning and drawing live here, the world decides costs.

import { FIELD, PALETTE, SPAWN, TURKEY } from './config.js';

export const KIND_FENCE = 0;
export const KIND_HAYBALE = 1;
export const KIND_MUD = 2;
export const KIND_KNIFE = 3;
export const KIND_OVEN = 4;
export const KIND_HAYSTACK = 5;
export const KIND_CORN = 6;
export const KIND_GOLDEN = 7;
export const KIND_FEATHER = 8;
/** A low branch to duck under: jumping into it hurts, ducking slides beneath. */
export const KIND_BEAM = 9;

const POOL = 48;

function blank() {
  return {
    active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0,
    vy: 0, flame: 0, flameOn: false, seed: 0,
  };
}

export function createHazards(random) {
  const list = [];
  for (let index = 0; index < POOL; index += 1) list.push(blank());

  let obstacleTimer = 1.2;
  let knifeTimer = 3;
  let cornTimer = 0.8;
  let haystackTimer = 9;
  let lastObstacleX = -10000;

  function reset() {
    for (const item of list) item.active = false;
    obstacleTimer = 1.2;
    knifeTimer = 3;
    cornTimer = 0.8;
    haystackTimer = 9;
    lastObstacleX = -10000;
  }

  function free() {
    for (let index = 0; index < list.length; index += 1) {
      if (!list[index].active) return list[index];
    }
    return null;
  }

  function place(item, kind, x, y, width, height) {
    item.active = true;
    item.kind = kind;
    item.x = x;
    item.y = y;
    item.width = width;
    item.height = height;
    item.vy = 0;
    item.flame = random.range(0, 2);
    item.flameOn = false;
    item.seed = random.range(0, Math.PI * 2);
  }

  function spawnObstacle(stage, distance) {
    const x = FIELD.width + 60;
    if (x - lastObstacleX < SPAWN.minObstacleGap) return;
    const roll = random.next();
    if (stage.oven && roll < 0.22) {
      const item = free();
      if (item === null) return;
      place(item, KIND_OVEN, x, FIELD.groundY - 92, 118, 92);
    } else if (stage.name !== 'THE FARMYARD' && roll < 0.34) {
      const item = free();
      if (item === null) return;
      place(item, KIND_BEAM, x, FIELD.groundY - 72, 96, 26);
    } else if (roll < 0.52) {
      const item = free();
      if (item === null) return;
      place(item, KIND_FENCE, x, FIELD.groundY - 48, 52, 48);
    } else if (roll < 0.78) {
      const item = free();
      if (item === null) return;
      place(item, KIND_HAYBALE, x, FIELD.groundY - 66, 66, 66);
    } else {
      const item = free();
      if (item === null) return;
      place(item, KIND_MUD, x, FIELD.groundY - 14, random.range(110, 170), 14);
    }
    lastObstacleX = x;
  }

  function spawnKnife(stage, distance) {
    const item = free();
    if (item === null) return;
    const x = random.range(TURKEY.minX + 40, FIELD.width - 100);
    place(item, KIND_KNIFE, x, -70, 26, 74);
    item.vy = 520 + distance * 0.12 + (stage.knife ? 130 : 0);
  }

  function spawnCorn() {
    const item = free();
    if (item === null) return;
    const golden = random.chance(SPAWN.goldenChance);
    const high = random.chance(0.45);
    const y = high ? FIELD.groundY - 190 : FIELD.groundY - 46;
    place(item, golden ? KIND_GOLDEN : KIND_CORN, FIELD.width + 40, y, 30, 30);
  }

  function spawnFeather() {
    const item = free();
    if (item === null) return;
    place(item, KIND_FEATHER, FIELD.width + 40, FIELD.groundY - 210, 30, 30);
  }

  function spawnHaystack() {
    const item = free();
    if (item === null) return;
    place(item, KIND_HAYSTACK, FIELD.width + 60, FIELD.groundY - 78, 132, 78);
  }

  /**
   * Timers only: the world calls this every step with the current stage and distance.
   * In `harmless` mode (the title backdrop) only corn drifts by, so nothing ever
   * threatens the turkey while it runs in place.
   */
  function spawn(dt, stage, distance, harmless) {
    if (harmless) {
      cornTimer -= dt;
      if (cornTimer <= 0) {
        spawnCorn();
        cornTimer += SPAWN.cornEvery + random.range(0, SPAWN.cornJitter);
      }
      return;
    }
    obstacleTimer -= dt;
    if (obstacleTimer <= 0) {
      spawnObstacle(stage, distance);
      const every = Math.max(
        SPAWN.obstacleMin,
        SPAWN.obstacleEvery - distance * SPAWN.obstacleShrink,
      );
      obstacleTimer += every * random.range(0.85, 1.2);
    }
    if (stage.knife) {
      knifeTimer -= dt;
      if (knifeTimer <= 0) {
        spawnKnife(stage, distance);
        knifeTimer += Math.max(SPAWN.knifeMin, SPAWN.knifeEvery - distance * 0.0004);
      }
    }
    cornTimer -= dt;
    if (cornTimer <= 0) {
      if (random.chance(SPAWN.featherChance)) spawnFeather();
      else spawnCorn();
      cornTimer += SPAWN.cornEvery + random.range(0, SPAWN.cornJitter);
    }
    haystackTimer -= dt;
    if (haystackTimer <= 0) {
      spawnHaystack();
      haystackTimer += SPAWN.haystackEvery * random.range(0.9, 1.2);
    }
  }

  function update(dt, scrollSpeed) {
    for (let index = 0; index < list.length; index += 1) {
      const item = list[index];
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE) {
        item.y += item.vy * dt;
        item.x -= scrollSpeed * 0.25 * dt;
        if (item.y > FIELD.groundY - 10) item.active = false;
        continue;
      }
      item.x -= scrollSpeed * dt;
      if (item.kind === KIND_OVEN) {
        item.flame += dt;
        // The flame jets breathe: about 1.1 s on, 1.4 s off.
        item.flameOn = (item.flame % 2.5) < 1.1;
      }
      if (item.x + item.width < -80) item.active = false;
    }
  }

  /** The haystack the turkey can dive into, or null when none is close. */
  function nearHaystack(turkeyX) {
    for (let index = 0; index < list.length; index += 1) {
      const item = list[index];
      if (!item.active || item.kind !== KIND_HAYSTACK) continue;
      if (Math.abs(item.x + item.width / 2 - turkeyX) < 110) return item;
    }
    return null;
  }

  return { list, reset, spawn, update, nearHaystack };
}

/** One hazard's art. Knives draw their ground shadow so the player can see them coming. */
export function drawHazard(ctx, item, time) {
  const palette = PALETTE;
  ctx.save();
  switch (item.kind) {
    case KIND_FENCE: {
      ctx.fillStyle = palette.fence;
      ctx.fillRect(item.x, item.y + 6, item.width, 8);
      ctx.fillRect(item.x, item.y + 26, item.width, 8);
      ctx.fillRect(item.x + 4, item.y, 8, item.height);
      ctx.fillRect(item.x + item.width - 12, item.y, 8, item.height);
      break;
    }
    case KIND_HAYBALE: {
      ctx.fillStyle = palette.hay;
      ctx.beginPath();
      ctx.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 18, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case KIND_MUD: {
      ctx.fillStyle = palette.mud;
      ctx.beginPath();
      ctx.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 220, 160, 0.35)';
      const bubble = (Math.sin(time * 3 + item.seed) + 1) / 2;
      ctx.beginPath();
      ctx.arc(item.x + item.width * (0.3 + bubble * 0.4), item.y + 4, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case KIND_KNIFE: {
      // Shadow on the ground marks where it will land.
      const progress = Math.max(0, Math.min(1, (item.y + 70) / FIELD.groundY));
      ctx.fillStyle = `rgba(0, 0, 0, ${0.12 + progress * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(item.x + item.width / 2, FIELD.groundY + 4, 16 + progress * 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(item.x + item.width / 2, item.y + item.height / 2);
      ctx.rotate(0.5);
      ctx.fillStyle = palette.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(11, 8);
      ctx.lineTo(0, 18);
      ctx.lineTo(-11, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = palette.knifeHandle;
      ctx.fillRect(-6, 16, 12, 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fillRect(-2, -28, 3, 30);
      break;
    }
    case KIND_OVEN: {
      ctx.fillStyle = palette.oven;
      ctx.fillRect(item.x, item.y, item.width, item.height);
      ctx.fillStyle = palette.ovenDoor;
      ctx.fillRect(item.x + 12, item.y + 16, item.width - 24, item.height - 28);
      ctx.strokeStyle = '#9aa0ab';
      ctx.lineWidth = 3;
      ctx.strokeRect(item.x + 12, item.y + 16, item.width - 24, item.height - 28);
      ctx.fillStyle = '#ff8c42';
      ctx.beginPath();
      ctx.arc(item.x + item.width / 2, item.y + 8, 5, 0, Math.PI * 2);
      ctx.fill();
      if (item.flameOn) {
        const flames = palette.flame;
        for (let index = 0; index < 3; index += 1) {
          const flicker = Math.sin(time * 18 + index * 2 + item.seed) * 6;
          ctx.fillStyle = flames[index % flames.length];
          ctx.beginPath();
          ctx.ellipse(
            item.x + item.width / 2 + (index - 1) * 26,
            item.y - 18 - flicker * 0.4,
            12, 26 + flicker, 0, 0, Math.PI * 2,
          );
          ctx.fill();
        }
      }
      break;
    }
    case KIND_BEAM: {
      // A low branch on two posts: duck beneath it, never jump into it.
      ctx.fillStyle = palette.fence;
      ctx.fillRect(item.x + 4, item.y + 22, 8, FIELD.groundY - item.y - 22);
      ctx.fillRect(item.x + item.width - 12, item.y + 22, 8, FIELD.groundY - item.y - 22);
      ctx.fillStyle = '#6b4a26';
      ctx.fillRect(item.x, item.y, item.width, 22);
      ctx.fillStyle = palette.cornHusk;
      const sway = Math.sin(time * 2 + item.seed) * 3;
      for (let leaf = 0; leaf < 4; leaf += 1) {
        ctx.beginPath();
        ctx.ellipse(item.x + 14 + leaf * 24, item.y + 4 + sway, 10, 6, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case KIND_HAYSTACK: {
      ctx.fillStyle = palette.hay;
      ctx.beginPath();
      ctx.moveTo(item.x, item.y + item.height);
      ctx.quadraticCurveTo(item.x + item.width / 2, item.y - 34, item.x + item.width, item.y + item.height);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = palette.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(item.x + 18, item.y + item.height - 8);
      ctx.quadraticCurveTo(item.x + item.width / 2, item.y - 12, item.x + item.width - 18, item.y + item.height - 8);
      ctx.stroke();
      break;
    }
    case KIND_CORN:
    case KIND_GOLDEN: {
      const golden = item.kind === KIND_GOLDEN;
      const bob = Math.sin(time * 4 + item.seed) * 4;
      ctx.translate(item.x + 15, item.y + 15 + bob);
      if (golden) {
        ctx.fillStyle = 'rgba(255, 217, 74, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.rotate(-0.5);
      ctx.fillStyle = golden ? palette.gold : palette.corn;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = golden ? '#c9a227' : '#c99a2e';
      ctx.lineWidth = 1.5;
      for (let row = -1; row <= 1; row += 1) {
        ctx.beginPath();
        ctx.moveTo(-7, row * 7);
        ctx.lineTo(7, row * 7);
        ctx.stroke();
      }
      ctx.fillStyle = palette.cornHusk;
      ctx.beginPath();
      ctx.moveTo(-8, 8);
      ctx.lineTo(-13, 20);
      ctx.lineTo(-3, 14);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case KIND_FEATHER: {
      const bob = Math.sin(time * 3 + item.seed) * 5;
      ctx.translate(item.x + 15, item.y + 15 + bob);
      ctx.rotate(Math.sin(time * 2 + item.seed) * 0.3);
      ctx.fillStyle = '#f5f0e6';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9c2b2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(0, 16);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}
