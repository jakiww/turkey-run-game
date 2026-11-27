// The game's rules and state, with no drawing and no browser in it: the turkey, the
// farmer's gap, the hazards, spawning, collisions, score, lives and stages. step()
// advances one fixed step and returns what happened as bit flags, so the caller can
// react (sounds, announcements) without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.

import {
  ESCAPE_DISTANCE, FARMER, FIELD, LIVES, PX_PER_METRE, SCORE,
  SPEED_MAX, SPEED_PER_METRE, STAGES, TURKEY,
} from './config.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import {
  KIND_BEAM, KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_GOLDEN,
  KIND_HAYBALE, KIND_HAYSTACK, KIND_KNIFE, KIND_MUD, KIND_OVEN,
  createHazards,
} from './hazards.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_GOLDEN = 4;
export const EVENT_FEATHER = 8;
export const EVENT_STAGE = 16;
export const EVENT_CAUGHT = 32;
export const EVENT_ESCAPED = 64;
export const EVENT_HIDE = 128;
export const EVENT_SPRINT = 256;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkeyApi = createTurkey();
  const farmerApi = createFarmer();
  const hazardsApi = createHazards(random);
  const state = {
    score: 0,
    lives: LIVES,
    distance: 0,
    elapsed: 0,
    stageIndex: 0,
    speed: STAGES[0].speed,
    over: false,
    escaped: false,
    cause: '',
    mudSlow: false,
    turkey: turkeyApi,
    farmer: farmerApi,
    hazards: hazardsApi,
  };
  let hiddenStack = null;

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.elapsed = 0;
    state.stageIndex = 0;
    state.speed = STAGES[0].speed;
    state.over = false;
    state.escaped = false;
    state.cause = '';
    state.mudSlow = false;
    hiddenStack = null;
    const freshTurkey = createTurkey();
    const freshFarmer = createFarmer();
    state.turkey = freshTurkey;
    state.farmer = freshFarmer;
    state.turkey.turkey.x = TURKEY.baseX;
    state.turkey.turkey.y = FIELD.groundY - TURKEY.height;
    hazardsApi.reset();
  }

  function stage() {
    return STAGES[state.stageIndex];
  }

  function hit(loss) {
    const turkey = state.turkey.turkey;
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    turkey.stumble = 0.5;
    state.farmer.stumble(loss);
    if (state.lives <= 0) {
      state.over = true;
      state.cause = 'exhausted';
      return EVENT_HIT | EVENT_CAUGHT;
    }
    return EVENT_HIT;
  }

  /**
   * One fixed step. `actions` is the frame's input object. With `harmless` set (the
   * title screen's backdrop) the turkey runs in place, corn drifts by and nothing can
   * touch it. Returns EVENT_* flags.
   */
  function step(dt, actions, harmless) {
    if (state.over || state.escaped) return 0;
    let events = 0;
    state.elapsed += dt;

    const mudFactor = state.mudSlow ? 0.55 : 1;
    const base = stage().speed + state.distance * SPEED_PER_METRE;
    state.speed = Math.min(SPEED_MAX, base) * mudFactor;
    const metres = (state.speed * dt) / PX_PER_METRE;
    state.distance += metres;
    state.score += metres * SCORE.perMetre;

    while (state.stageIndex < STAGES.length - 1 && state.distance >= STAGES[state.stageIndex + 1].from) {
      state.stageIndex += 1;
      state.score += SCORE.stageBonus;
      events |= EVENT_STAGE;
    }

    const turkey = state.turkey.turkey;
    if (turkey.hidden && hiddenStack !== null) {
      // Ride inside the haystack as the world scrolls past.
      turkey.x = Math.max(TURKEY.minX, Math.min(TURKEY.maxX, hiddenStack.x + 34));
    }
    state.turkey.update(dt, actions, true);

    if (!harmless && !turkey.hidden && actions.down && turkey.onGround) {
      const stack = hazardsApi.nearHaystack(turkey.x + turkey.width / 2);
      if (stack !== null && state.turkey.startHide()) {
        hiddenStack = stack;
        events |= EVENT_HIDE;
      }
    }
    if (!turkey.hidden) hiddenStack = null;

    if (!harmless) {
      const before = state.farmer.farmer.mode;
      state.farmer.update(dt, turkey.hidden);
      if (before !== 2 && state.farmer.farmer.mode === 2) events |= EVENT_SPRINT;
    }

    hazardsApi.spawn(dt, stage(), state.distance, harmless);
    hazardsApi.update(dt, state.speed);

    if (!harmless && !turkey.hidden) {
      const box = state.turkey.bodyBox();
      const forgiving = { x: box.x + 6, y: box.y + 4, width: box.width - 12, height: box.height - 6 };
      let inMud = false;
      for (let index = 0; index < hazardsApi.list.length; index += 1) {
        const item = hazardsApi.list[index];
        if (!item.active) continue;
        if (item.kind === KIND_HAYSTACK) continue;
        const itemBox = { x: item.x, y: item.y, width: item.width, height: item.height };
        if (item.kind === KIND_MUD) {
          if (overlaps(forgiving, itemBox)) inMud = true;
          continue;
        }
        if (!overlaps(forgiving, itemBox)) continue;
        if (item.kind === KIND_CORN) {
          item.active = false;
          state.score += SCORE.corn;
          events |= EVENT_CORN;
        } else if (item.kind === KIND_GOLDEN) {
          item.active = false;
          state.score += SCORE.goldenCorn;
          events |= EVENT_GOLDEN;
        } else if (item.kind === KIND_FEATHER) {
          item.active = false;
          state.lives = Math.min(LIVES, state.lives + 1);
          events |= EVENT_FEATHER;
        } else if (turkey.invulnerable === 0) {
          item.active = false;
          if (item.kind === KIND_KNIFE) events |= hit(FARMER.knifeLoss);
          else events |= hit(FARMER.stumbleLoss);
          if (state.over) break;
        }
      }
      state.mudSlow = inMud;
      if (inMud) state.farmer.farmer.gap = Math.max(0, state.farmer.farmer.gap - 14 * dt);
    } else {
      state.mudSlow = false;
    }

    if (!harmless && state.farmer.farmer.gap <= 0) {
      state.over = true;
      state.cause = 'caught';
      events |= EVENT_CAUGHT;
    }

    if (!harmless && state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      state.score += SCORE.escapeBonus;
      events |= EVENT_ESCAPED;
    }

    return events;
  }

  /** The haystack the turkey could dive into right now, for the on-screen hint. */
  function hideSpot() {
    if (state.turkey.turkey.hidden) return null;
    return hazardsApi.nearHaystack(state.turkey.turkey.x + state.turkey.turkey.width / 2);
  }

  reset();
  return { state, reset, step, stage, hit, hideSpot };
}
