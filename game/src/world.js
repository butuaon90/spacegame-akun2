// The game's rules and state, with no drawing and no browser in it: the canyon, the rover,
// the sites, drilling, battery and solar charge, the dust storm, the hazards, the discovery log
// and the score. step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens. Every value that differs between
// variants comes from the config; the seed fixes the canyon, so the same variant always plays
// the same canyon.
import { FIELD, SITE_NAMES, SITE_REWARDS, SITE_SAMPLES, WORLD_WIDTH } from './config.js';
import { randomInt, randomRange } from './random.js';

export const EVENT_DRILL_DONE = 1;
export const EVENT_DISCOVERY = 2;
export const EVENT_STORM = 4;
export const EVENT_OVER = 8;
export const EVENT_HIT = 16;
export const EVENT_SAMPLE = 32;

const SAMPLE_STEP = 24;
const DRILL_RANGE = 78;
const BASE_X = 180;

function buildHeights(random, mech) {
  const count = Math.ceil(WORLD_WIDTH / SAMPLE_STEP) + 1;
  const heights = new Array(count);
  const phase1 = random() * Math.PI * 2;
  const phase2 = random() * Math.PI * 2;
  const phase3 = random() * Math.PI * 2;
  const amp = 46 + mech.terrainAmp * 30;
  let noise = random() * 100;
  for (let i = 0; i < count; i += 1) {
    const x = i * SAMPLE_STEP;
    const rolling = Math.sin(x / 620 + phase1) * amp
      + Math.sin(x / 260 + phase2) * amp * 0.45
      + Math.sin(x / 97 + phase3) * 9;
    noise += (random() - 0.5) * 14;
    noise = Math.max(-30, Math.min(30, noise));
    heights[i] = 470 + rolling + noise;
  }
  return heights;
}

function flattenPad(heights, centre, halfWidth) {
  const c = Math.round(centre / SAMPLE_STEP);
  const target = heights[c];
  const half = Math.ceil(halfWidth / SAMPLE_STEP);
  for (let i = c - half; i <= c + half; i += 1) {
    if (i < 0 || i >= heights.length) continue;
    const t = 1 - Math.abs(i - c) / (half + 1);
    heights[i] = heights[i] * (1 - t * t) + target * t * t;
  }
}

export function createWorld(random, config) {
  const mech = config.mech;
  const heights = buildHeights(random, { terrainAmp: 1 });
  const sites = [];
  const usable = WORLD_WIDTH - 1100;
  for (let i = 0; i < mech.siteCount; i += 1) {
    const hidden = i >= mech.siteCount - mech.hiddenSites;
    const frac = mech.siteCount === 1 ? 0.5 : i / (mech.siteCount - 1);
    const x = 520 + frac * usable * mech.siteSpread + randomRange(random, -60, 60);
    const nameIndex = (i * 3 + Math.floor(random() * 2)) % SITE_NAMES.length;
    sites.push({
      x, name: SITE_NAMES[nameIndex], sample: SITE_SAMPLES[nameIndex],
      reward: SITE_REWARDS[nameIndex], science: 80 + randomInt(random, 0, 6) * 20,
      hidden, revealed: !hidden, drilled: false, index: i,
    });
  }
  flattenPad(heights, BASE_X, 150);
  for (const site of sites) flattenPad(heights, site.x, 130);

  const mesas = [];
  for (let layer = 0; layer < 2; layer += 1) {
    const list = [];
    let x = -200;
    while (x < WORLD_WIDTH + 400) {
      const w = randomRange(random, 260, 520);
      const h = randomRange(random, 120, 300) * (layer === 0 ? 1.35 : 1);
      list.push({ x, w, h, top: randomRange(random, 0.75, 1) });
      x += w + randomRange(random, 90, 320);
    }
    mesas.push(list);
  }

  const rocks = [];
  const rockCount = Math.round(14 * mech.rockDensity);
  for (let i = 0; i < rockCount; i += 1) {
    const x = randomRange(random, 500, WORLD_WIDTH - 300);
    rocks.push({ x, w: randomRange(random, 90, 220) });
  }

  const devils = [];
  for (let i = 0; i < mech.devils; i += 1) {
    const x = randomRange(random, 900, WORLD_WIDTH - 500);
    devils.push({
      x, home: x, range: randomRange(random, 120, 260), speed: randomRange(random, 26, 60),
      phase: random() * Math.PI * 2, size: randomRange(random, 26, 44), cooldown: 0,
    });
  }

  const dust = [];
  for (let i = 0; i < 90; i += 1) {
    dust.push({
      x: random() * WORLD_WIDTH, y: randomRange(random, 60, 660),
      speed: randomRange(random, 14, 46), size: randomRange(random, 1, 3.2), alpha: randomRange(random, 0.1, 0.5),
    });
  }

  const puffs = [];
  for (let i = 0; i < 40; i += 1) {
    puffs.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, size: 0 });
  }

  const rover = { x: BASE_X, vx: 0, angle: 0, wheel: 0, bounce: 0 };
  const state = {
    rover, heights, sites, mesas, rocks, devils, dust, puffs,
    battery: mech.startBattery, batteryMax: mech.batteryMax,
    solarMult: 1, driveMult: 1, samples: [], science: 0,
    elapsed: 0, stormLeft: mech.stormSeconds, stormActive: false,
    maxX: BASE_X, drill: null, log: [], banner: null, bannerTime: 0,
    over: false, result: '', sheltered: false, stormWarned: false,
    cameraX: 0, shake: 0, nearest: null, scoreValue: 0,
  };

  function heightAt(x) {
    const clamped = Math.max(0, Math.min(WORLD_WIDTH, x));
    const f = clamped / SAMPLE_STEP;
    const i = Math.min(heights.length - 2, Math.floor(f));
    const t = f - i;
    return heights[i] * (1 - t) + heights[i + 1] * t;
  }

  function slopeAt(x) {
    return (heightAt(x + 14) - heightAt(x - 14)) / 28;
  }

  function addLog(text, kind) {
    state.log.push({ t: state.elapsed, text, kind: kind || 'info' });
    if (state.log.length > 40) state.log.shift();
  }

  function showBanner(text, sub) {
    state.banner = { text, sub };
    state.bannerTime = 3.2;
  }

  function reset() {
    rover.x = BASE_X;
    rover.vx = 0;
    rover.angle = 0;
    rover.wheel = 0;
    rover.bounce = 0;
    state.battery = mech.startBattery;
    state.batteryMax = mech.batteryMax;
    state.solarMult = 1;
    state.driveMult = 1;
    state.samples = [];
    state.science = 0;
    state.elapsed = 0;
    state.stormLeft = mech.stormSeconds;
    state.stormActive = false;
    state.maxX = BASE_X;
    state.drill = null;
    state.log = [];
    state.banner = null;
    state.bannerTime = 0;
    state.over = false;
    state.result = '';
    state.sheltered = false;
    state.stormWarned = false;
    state.cameraX = 0;
    state.shake = 0;
    state.nearest = null;
    state.scoreValue = 0;
    for (const site of sites) {
      site.drilled = false;
      site.revealed = !site.hidden;
    }
    for (const puff of puffs) puff.active = false;
    for (const devil of devils) devil.cooldown = 0;
    addLog('Rover online. Base link green.', 'info');
    addLog(`Storm front due in ${Math.ceil(mech.stormSeconds / 60)} min.`, 'warn');
  }

  function nearestSite() {
    let best = null;
    let bestDist = Infinity;
    for (const site of sites) {
      if (!site.revealed || site.drilled) continue;
      const d = Math.abs(site.x - rover.x);
      if (d < bestDist) {
        bestDist = d;
        best = site;
      }
    }
    return best === null ? null : { site: best, dist: bestDist };
  }

  function onRock() {
    for (const rock of rocks) {
      if (rover.x > rock.x && rover.x < rock.x + rock.w) return true;
    }
    return false;
  }

  function nearBase() {
    return Math.abs(rover.x - BASE_X) < 150;
  }

  function nearShelter() {
    if (nearBase()) return true;
    for (const site of sites) {
      if (site.drilled && Math.abs(site.x - rover.x) < 170) return true;
    }
    return false;
  }

  function applyReward(site) {
    const reward = site.reward;
    if (reward.type === 'solar') {
      state.solarMult += 0.5;
    } else if (reward.type === 'capacity') {
      state.batteryMax += 25;
      state.battery = Math.min(state.batteryMax, state.battery + 25);
    } else if (reward.type === 'efficiency') {
      state.driveMult *= 0.75;
    } else if (reward.type === 'reveal') {
      for (const other of sites) {
        if (other.hidden && !other.revealed) {
          other.revealed = true;
          addLog(`Beacon map: ${other.name} revealed.`, 'good');
        }
      }
    }
    addLog(reward.label, 'good');
  }

  function finishDrill(site) {
    site.drilled = true;
    state.samples.push(site.index);
    state.science += site.science;
    state.battery = Math.max(0, state.battery - mech.drillCost);
    addLog(`Sample: ${site.sample} @ ${site.name}`, 'good');
    showBanner('SAMPLE SECURED', `${site.name} — ${site.sample}  +${site.science} science`);
    applyReward(site);
  }

  function step(dt, direction, drilling, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;

    // Storm clock. The last quarter is the storm itself: no sun, double drain.
    state.stormLeft = Math.max(0, state.stormLeft - dt);
    const stormWas = state.stormActive;
    state.stormActive = state.stormLeft <= mech.stormSeconds * 0.25;
    if (state.stormActive && !stormWas) {
      events |= EVENT_STORM;
      addLog('STORM HIT. Solar offline.', 'bad');
      showBanner('DUST STORM', 'Solar offline — drain doubled');
    } else if (!state.stormWarned && state.stormLeft <= 60) {
      state.stormWarned = true;
      addLog('Storm front 60s out.', 'warn');
    }

    // Driving: throttle with inertia, slope and rock drag, wheel spin and dust.
    const slope = slopeAt(rover.x);
    const rocky = onRock();
    const accel = mech.roverAccel * (rocky ? 0.55 : 1) - slope * 320;
    if (direction !== 0) {
      rover.vx += direction * accel * dt;
      const cap = mech.roverSpeed * (rocky ? 0.6 : 1) * Math.max(0.45, 1 - Math.abs(slope) * 1.4);
      rover.vx = Math.max(-cap, Math.min(cap, rover.vx));
    } else {
      rover.vx *= Math.max(0, 1 - 3.2 * dt);
      if (Math.abs(rover.vx) < 4) rover.vx = 0;
    }
    rover.x = Math.max(40, Math.min(WORLD_WIDTH - 40, rover.x + rover.vx * dt));
    state.maxX = Math.max(state.maxX, rover.x);
    rover.wheel += (rover.vx / 14) * dt;
    const targetAngle = Math.max(-0.22, Math.min(0.22, Math.atan(slope) * 0.9));
    rover.angle += (targetAngle - rover.angle) * Math.min(1, 8 * dt);
    rover.bounce = Math.abs(rover.vx) > 30 ? Math.sin(state.elapsed * 22) * Math.min(2.5, Math.abs(rover.vx) / 120) : 0;

    if (Math.abs(rover.vx) > 60 && random() < 0.65) {
      const puff = puffs.find((p) => !p.active);
      if (puff) {
        puff.active = true;
        puff.x = rover.x - Math.sign(rover.vx) * 30;
        puff.y = heightAt(rover.x) + 4;
        puff.vx = -rover.vx * 0.25 + randomRange(random, -14, 14);
        puff.vy = randomRange(random, -34, -12);
        puff.life = randomRange(random, 0.5, 1.1);
        puff.size = randomRange(random, 4, 9);
      }
    }
    for (const puff of puffs) {
      if (!puff.active) continue;
      puff.life -= dt;
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.vy -= 6 * dt;
      if (puff.life <= 0) puff.active = false;
    }

    // Battery: drive drain scales with speed, solar trickles back in clear sky.
    const speedFrac = Math.abs(rover.vx) / mech.roverSpeed;
    let drain = mech.drainIdle + (speedFrac > 0.05 ? mech.drainDrive * speedFrac * state.driveMult : 0);
    if (rocky && speedFrac > 0.05) drain += 0.5;
    if (state.stormActive) drain *= 2;
    state.battery -= drain * dt;
    if (!state.stormActive) state.battery += mech.solarRate * state.solarMult * dt;
    if (nearBase()) state.battery += mech.baseRecharge * dt;
    state.battery = Math.max(0, Math.min(state.batteryMax, state.battery));

    // Drilling: hold the drill key, nearly stopped, inside a revealed site's ring.
    const near = nearestSite();
    if (drilling && near !== null && near.dist <= DRILL_RANGE && Math.abs(rover.vx) < 45 && !harmless) {
      if (state.drill === null || state.drill.site !== near.site) {
        state.drill = { site: near.site, progress: 0 };
      }
      state.drill.progress += dt / mech.drillTime;
      state.shake = 1.6;
      if (state.drill.progress >= 1) {
        finishDrill(near.site);
        events |= EVENT_DRILL_DONE | EVENT_DISCOVERY | EVENT_SAMPLE;
        state.drill = null;
      }
    } else {
      if (state.drill !== null) state.drill.progress = Math.max(0, state.drill.progress - dt * 2);
      if (state.drill !== null && state.drill.progress === 0) state.drill = null;
      state.shake = Math.max(0, state.shake - dt * 6);
    }

    // Dust devils roam and cost battery on contact, with a per-devil cooldown.
    for (const devil of devils) {
      devil.phase += dt * 0.6;
      devil.x = devil.home + Math.sin(devil.phase) * devil.range;
      devil.cooldown = Math.max(0, devil.cooldown - dt);
      if (devil.cooldown === 0 && Math.abs(devil.x - rover.x) < devil.size + 26) {
        devil.cooldown = 2.5;
        state.battery = Math.max(0, state.battery - 8);
        rover.vx += (rover.x < devil.x ? -1 : 1) * 120;
        state.shake = 5;
        events |= EVENT_HIT;
        addLog('Dust devil strike: battery -8%.', 'bad');
      }
    }

    // Ambient dust drifts with the wind and wraps around the camera.
    for (const grain of dust) {
      grain.x += (grain.speed + (state.stormActive ? 90 : 0)) * dt;
      if (grain.x - state.cameraX > FIELD.width + 40) grain.x = state.cameraX - 40;
      if (grain.x < state.cameraX - 40) grain.x = state.cameraX + FIELD.width + 40;
    }

    if (state.banner !== null) {
      state.bannerTime -= dt;
      if (state.bannerTime <= 0) state.banner = null;
    }

    // Camera follows the rover and stays inside the canyon.
    const targetCam = Math.max(0, Math.min(WORLD_WIDTH - FIELD.width, rover.x - FIELD.width / 2));
    state.cameraX += (targetCam - state.cameraX) * Math.min(1, 6 * dt);
    state.nearest = nearestSite();
    state.scoreValue = score();

    // Endings: stranded on an empty battery, or the storm peak arrives.
    if (state.battery <= 0) {
      state.over = true;
      state.result = 'stranded';
      events |= EVENT_OVER;
      addLog('Battery empty. Rover holding position.', 'bad');
    } else if (state.stormLeft <= 0) {
      state.over = true;
      state.result = 'storm';
      state.sheltered = nearShelter();
      events |= EVENT_OVER;
      addLog(state.sheltered ? 'Storm peak passed in shelter.' : 'Storm peak passed in the open.', state.sheltered ? 'good' : 'warn');
    }
    return events;
  }

  function score() {
    const distance = Math.round((state.maxX - BASE_X) / 10);
    return state.science + state.samples.length * 100 + Math.floor(distance / 50) + (state.sheltered ? 150 : 0);
  }

  function solClock() {
    const total = 8 * 60 + Math.floor(state.elapsed);
    const hours = Math.floor(total / 60) % 24;
    const minutes = total % 60;
    return `SOL 1 ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  function stormHaze() {
    if (!state.stormActive) return 0;
    const span = mech.stormSeconds * 0.25;
    return Math.max(0, Math.min(1, 1 - state.stormLeft / span));
  }

  reset();
  return {
    state, reset, step, score, solClock, stormHaze,
    heightAt, slopeAt, nearestSite, nearBase, nearShelter, addLog, showBanner,
  };
}
