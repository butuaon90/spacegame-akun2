// Deterministic staging for screenshots: the same scripted drive, from the same seed, always
// lands the rover in the same frame. A tiny controller drives to the nearest undrilled site and
// holds the drill key, exactly as a player would, so every staged frame is real game state, not a
// pose. Four scenes: cover (two sites drilled, parked at the next beacon), drill (mid-drill with
// the progress ring), storm (storm front in, haze and shelter run) and title (idle backdrop).
import { STEP } from './config.js';

export const SHOT_SCENES = ['cover', 'drill', 'storm', 'title'];

function control(world) {
  const near = world.nearestSite();
  if (near === null) return { direction: 0, drilling: false };
  const dx = near.site.x - world.state.rover.x;
  if (Math.abs(dx) > 82) return { direction: Math.sign(dx), drilling: false };
  if (Math.abs(world.state.rover.vx) > 45) return { direction: 0, drilling: false };
  return { direction: 0, drilling: true };
}

export function stageShot(world, scene, config) {
  const mech = config.mech;
  const state = world.state;
  world.reset();
  if (scene === 'title') {
    for (let i = 0; i < 180; i += 1) world.step(STEP, 0, false, true);
    return;
  }
  if (config.staging.stormPhase > 0) {
    state.stormLeft = mech.stormSeconds * (1 - config.staging.stormPhase);
  }
  const targetDrills = Math.max(2, config.staging.preDrilled);
  const maxSteps = 60 * 300;
  let steps = 0;
  if (scene === 'storm') {
    // Drill one site first so the log and the shelter run are real, then jump the clock.
    while (steps < maxSteps && !state.over && state.samples.length < 1) {
      const c = control(world);
      world.step(STEP, c.direction, c.drilling, false);
      steps += 1;
    }
    state.stormLeft = mech.stormSeconds * 0.12;
    // Roll clear of the beacon so the site reads beside the rover in the storm frame.
    for (let i = 0; i < 70 && !state.over; i += 1) world.step(STEP, -1, false, false);
    for (let i = 0; i < 60 && !state.over; i += 1) world.step(STEP, 0, false, false);
    return;
  }
  if (scene === 'drill') {
    // Stop mid-drill at a later site, progress ring on show.
    while (steps < maxSteps && !state.over) {
      const c = control(world);
      world.step(STEP, c.direction, c.drilling, false);
      steps += 1;
      if (state.drill !== null && state.drill.progress >= 0.55 && state.samples.length >= 1) break;
    }
    return;
  }
  // Cover: drill the target count, then park 150px short of the next beacon so the
  // beacon, its label and the rover all read in one frame.
  let parked = false;
  while (steps < maxSteps && !state.over) {
    const near = world.nearestSite();
    let direction = 0;
    let drilling = false;
    if (state.samples.length < targetDrills || near === null) {
      const c = control(world);
      direction = c.direction;
      drilling = c.drilling;
    } else if (!parked) {
      const parkX = near.site.x - 150;
      const dx = parkX - state.rover.x;
      if (Math.abs(dx) > 24) direction = Math.sign(dx);
      else if (Math.abs(state.rover.vx) > 45) direction = 0;
      else parked = true;
    }
    world.step(STEP, direction, drilling, false);
    steps += 1;
    if (parked) break;
    if (state.samples.length >= targetDrills && world.nearestSite() === null) break;
  }
}
