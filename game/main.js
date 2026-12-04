// Boot and the fixed-step loop. Play mode reads the keys and steps the world at 60 Hz; shot
// mode (?shot=cover|drill|storm|title) stages one deterministic frame, paints it twice and sets
// window.__shotReady for the screenshot harness. Variant and mode come from the URL
// (?variant=N&mode=2d|3d&seed=S); a plain load plays the default variant.
import { STEP, resolveConfig } from './src/config.js';
import { createRandom } from './src/random.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './src/input.js';
import { createWorld } from './src/world.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './src/render.js';
import { SHOT_SCENES, stageShot } from './src/shots.js';

const params = new URLSearchParams(location.search);
const { config, palette } = resolveConfig(location.search);
const random = createRandom(config.seed);
const world = createWorld(random, config);
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const input = createInput(canvas);
let screen = SCREEN_TITLE;
let best = 0;
let last = performance.now();
let acc = 0;

const shot = params.get('shot');
if (shot !== null && SHOT_SCENES.includes(shot)) {
  stageShot(world, shot, config);
  screen = shot === 'title' ? SCREEN_TITLE : SCREEN_PLAY;
  renderer.draw(world.state, screen, best, config, palette, world.solClock());
  renderer.draw(world.state, screen, best, config, palette, world.solClock());
  window.__shotReady = true;
} else {
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const actions = input.takeActions();
    if ((actions & ACTION_PAUSE) !== 0 && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
    }
    if (screen === SCREEN_TITLE) {
      if ((actions & ACTION_CONFIRM) !== 0) screen = SCREEN_PLAY;
    } else if (screen === SCREEN_PLAY) {
      acc += dt;
      while (acc >= STEP) {
        world.step(STEP, input.direction(), input.drilling(), false);
        acc -= STEP;
        if (world.state.over) {
          screen = SCREEN_OVER;
          best = Math.max(best, world.state.scoreValue);
          break;
        }
      }
    } else if (screen === SCREEN_OVER) {
      if ((actions & (ACTION_CONFIRM | ACTION_RESTART)) !== 0) {
        world.reset();
        screen = SCREEN_PLAY;
        acc = 0;
      }
    } else if (screen === SCREEN_PAUSED) {
      if ((actions & ACTION_RESTART) !== 0) {
        world.reset();
        screen = SCREEN_PLAY;
        acc = 0;
      }
    }
    renderer.draw(world.state, screen, best, config, palette, world.solClock());
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
