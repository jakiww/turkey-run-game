// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed stretch, steered by a simple autopilot
// (jump the fences, duck the beams, sidestep the knives, chase the corn, hide when the
// farmer closes in), so the frame is what a real game looks like and the same seed
// always gives the same frame. Nothing here draws: it only moves the world.

import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import {
  KIND_BEAM, KIND_CORN, KIND_FENCE, KIND_GOLDEN, KIND_HAYBALE,
  KIND_KNIFE, KIND_MUD, KIND_OVEN,
} from './hazards.js';
import { SCREEN_OVER_CAUGHT, SCREEN_OVER_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 34;
const KITCHEN_DISTANCE = 2100;
const END_LIMIT_SECONDS = 400;

const GROUND_KINDS = new Set([KIND_FENCE, KIND_HAYBALE, KIND_OVEN, KIND_MUD]);

/** The nearest active hazard of any of `kinds` ahead of the turkey, or null. */
function nearestAhead(state, kinds) {
  const turkey = state.turkey.turkey;
  let found = null;
  let foundDx = Infinity;
  for (let index = 0; index < state.hazards.list.length; index += 1) {
    const item = state.hazards.list[index];
    if (!item.active || !kinds.has(item.kind)) continue;
    const dx = item.x - (turkey.x + turkey.width);
    if (dx < -20 || dx >= foundDx) continue;
    found = item;
    foundDx = dx;
  }
  return found === null ? null : { item: found, dx: foundDx };
}

/** A knife that is falling toward the turkey's ground spot within the next half second. */
function knifeThreat(state) {
  const turkey = state.turkey.turkey;
  const centre = turkey.x + turkey.width / 2;
  for (let index = 0; index < state.hazards.list.length; index += 1) {
    const item = state.hazards.list[index];
    if (!item.active || item.kind !== KIND_KNIFE) continue;
    const itemCentre = item.x + item.width / 2;
    if (Math.abs(itemCentre - centre) > 55) continue;
    const fallTime = (FIELD.groundY - item.y) / Math.max(1, item.vy);
    if (fallTime < 0.55) return itemCentre > centre ? -1 : 1;
  }
  return 0;
}

/** Steer one step: jump, duck, shuffle or hide, from the world as it stands. */
export function autopilot(state, world) {
  const turkey = state.turkey.turkey;
  const actions = {
    jump: false, down: false, left: false, right: false,
    confirm: false, pause: false, mute: false, restart: false, jumpReleased: true,
  };
  if (turkey.hidden) return actions;

  const speed = state.speed;
  const jumpWindow = speed * 0.62;

  const beam = nearestAhead(state, new Set([KIND_BEAM]));
  if (beam !== null && beam.dx < 170 && turkey.onGround) {
    actions.down = true;
    return actions;
  }

  const ground = nearestAhead(state, GROUND_KINDS);
  if (ground !== null && ground.dx < jumpWindow && turkey.onGround) {
    actions.jump = true;
    actions.jumpReleased = false;
    return actions;
  }

  const dodge = knifeThreat(state);
  if (dodge !== 0) {
    if (dodge < 0) actions.left = true;
    else actions.right = true;
    return actions;
  }

  // Hide when the farmer is breathing down the turkey's neck and a haystack is near.
  if (state.farmer.farmer.gap < 120 && world.hideSpot() !== null && turkey.onGround) {
    actions.down = true;
    return actions;
  }

  // Otherwise drift toward the nearest corn ahead.
  const corn = nearestAhead(state, new Set([KIND_CORN, KIND_GOLDEN]));
  if (corn !== null && corn.dx < 320) {
    const centre = turkey.x + turkey.width / 2;
    const target = corn.item.x + corn.item.width / 2;
    if (target < centre - 10) actions.left = true;
    else if (target > centre + 10) actions.right = true;
    if (corn.item.y < FIELD.groundY - 120 && corn.dx < 150 && turkey.onGround) {
      actions.jump = true;
      actions.jumpReleased = false;
    }
  }
  return actions;
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, {}, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    for (let index = 0; index < 6000; index += 1) {
      const events = world.step(STEP, autopilot(state, world), false);
      if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
      if (state.distance >= KITCHEN_DISTANCE) break;
    }
    return { screen: state.over ? SCREEN_OVER_CAUGHT : SCREEN_PLAY, best: Math.floor(state.score) };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const events = world.step(STEP, autopilot(state, world), false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
  if (name === 'end') {
    return {
      screen: state.escaped ? SCREEN_OVER_ESCAPED : SCREEN_OVER_CAUGHT,
      best: Math.floor(state.score),
    };
  }
  return { screen: state.over ? SCREEN_OVER_CAUGHT : SCREEN_PLAY, best: Math.floor(state.score) };
}
