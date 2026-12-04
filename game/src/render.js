// Drawing only: the world's state and the current screen in, pixels out. Two renderers share
// one world: a flat side view (2D) and a hand-rolled relief projection (3D) that extrudes the
// same canyon into strata walls, block mesas and a depth-hazed ground plane. The HUD, the
// discovery log, the minimap and the panels are the same in both, laid out by the config, so a
// screenshot of either mode shows the whole game at a glance: rover, sites, resources, log.
import { FIELD, WORLD_WIDTH } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

function starHash(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function font(size, serif) {
    const key = `${serif ? 's' : ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${serif ? SERIF : FONT}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, serif) {
    context.font = font(size, serif);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function bar(x, y, w, h, frac, fill, back, edge) {
    context.fillStyle = back;
    context.fillRect(x, y, w, h);
    context.fillStyle = fill;
    context.fillRect(x, y, Math.max(0, Math.min(w, w * frac)), h);
    context.strokeStyle = edge;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  function drawSky(state, palette, haze) {
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, palette.skyTop);
    grad.addColorStop(0.55, palette.skyBottom);
    grad.addColorStop(1, palette.groundFill);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars pinned to the sky by a hash, so they never twinkle between runs.
    context.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i += 1) {
      const sx = starHash(i) * FIELD.width;
      const sy = starHash(i + 500) * 240;
      const a = 0.25 + starHash(i + 900) * 0.5;
      context.globalAlpha = a * (1 - haze * 0.8);
      context.fillRect(sx, sy, 2, 2);
    }
    context.globalAlpha = 1;
    // Low sun with a flat glow disc, kept clear of the right-hand log panel.
    const sunX = Math.round(FIELD.width * 0.55);
    const sunY = 112;
    context.globalAlpha = 0.25;
    context.fillStyle = palette.sun;
    context.beginPath();
    context.arc(sunX, sunY, 66, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.beginPath();
    context.arc(sunX, sunY, 38, 0, Math.PI * 2);
    context.fill();
  }

  function drawMesas(state, palette, layer, parallax, baseY, color) {
    const list = state.mesas[layer];
    const offset = state.cameraX * parallax;
    context.fillStyle = color;
    for (const mesa of list) {
      const x = mesa.x - offset;
      if (x + mesa.w < -60 || x > FIELD.width + 60) continue;
      const top = baseY - mesa.h * mesa.top;
      context.beginPath();
      context.moveTo(x, FIELD.height);
      context.lineTo(x, FIELD.height - 20);
      context.lineTo(x + mesa.w * 0.12, top + mesa.h * 0.28);
      context.lineTo(x + mesa.w * 0.3, top);
      context.lineTo(x + mesa.w * 0.72, top + mesa.h * 0.08);
      context.lineTo(x + mesa.w * 0.9, top + mesa.h * 0.34);
      context.lineTo(x + mesa.w, FIELD.height - 20);
      context.lineTo(x + mesa.w, FIELD.height);
      context.closePath();
      context.fill();
    }
  }

  function terrainPath(state, heightAt, camX, topPad) {
    context.beginPath();
    context.moveTo(-20, FIELD.height + 20);
    for (let sx = -20; sx <= FIELD.width + 20; sx += 12) {
      context.lineTo(sx, heightAt(sx + camX) + (topPad || 0));
    }
    context.lineTo(FIELD.width + 20, FIELD.height + 20);
    context.closePath();
  }

  function drawTerrain2D(state, palette, heightAt) {
    const camX = state.cameraX;
    // Strata bands clipped to the ground body.
    context.save();
    terrainPath(state, heightAt, camX, 0);
    context.clip();
    context.fillStyle = palette.groundFill;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = palette.strata1;
    for (const depth of [34, 92]) {
      context.beginPath();
      context.moveTo(-20, FIELD.height + 20);
      for (let sx = -20; sx <= FIELD.width + 20; sx += 12) {
        context.lineTo(sx, heightAt(sx + camX) + depth);
      }
      context.lineTo(FIELD.width + 20, FIELD.height + 20);
      context.closePath();
      context.fill();
    }
    context.fillStyle = palette.strata2;
    context.beginPath();
    context.moveTo(-20, FIELD.height + 20);
    for (let sx = -20; sx <= FIELD.width + 20; sx += 12) {
      context.lineTo(sx, heightAt(sx + camX) + 150);
    }
    context.lineTo(FIELD.width + 20, FIELD.height + 20);
    context.closePath();
    context.fill();
    // Wheel track: a dark thread along the ground the rover has covered.
    context.strokeStyle = 'rgba(0,0,0,0.35)';
    context.lineWidth = 3;
    context.beginPath();
    for (let wx = 180; wx <= state.maxX; wx += 24) {
      const sx = wx - camX;
      const sy = heightAt(wx) + 7;
      if (wx === 180) context.moveTo(sx, sy);
      else context.lineTo(sx, sy);
    }
    context.stroke();
    context.restore();
    // Top edge of the ground.
    context.strokeStyle = palette.groundTop;
    context.lineWidth = 4;
    context.beginPath();
    for (let sx = -20; sx <= FIELD.width + 20; sx += 12) {
      const sy = heightAt(sx + camX);
      if (sx === -20) context.moveTo(sx, sy);
      else context.lineTo(sx, sy);
    }
    context.stroke();
    // Rock patches: darker slabs sitting on the surface.
    context.fillStyle = palette.rock;
    for (const rock of state.rocks) {
      const x = rock.x - camX;
      if (x + rock.w < 0 || x > FIELD.width) continue;
      context.beginPath();
      context.ellipse(x + rock.w / 2, heightAt(rock.x + rock.w / 2) + 2, rock.w / 2, 7, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawReliefGround(state, palette, heightAt) {
    const camX = state.cameraX;
    // Canyon wall: strata bands rising behind the ground, following a broken far profile
    // so the wall reads as rock, not a shelf.
    const wallTop = 185;
    const wallProfile = (sx) => wallTop + 60
      + Math.sin((sx + camX * 0.3) / 300) * 26
      + Math.sin((sx + camX * 0.3) / 97) * 12;
    context.fillStyle = palette.mesaFar;
    context.beginPath();
    context.moveTo(-20, wallTop + 130);
    for (let sx = -20; sx <= FIELD.width + 20; sx += 16) {
      context.lineTo(sx, wallProfile(sx));
    }
    context.lineTo(FIELD.width + 20, wallTop + 130);
    context.closePath();
    context.fill();
    context.fillStyle = palette.strata1;
    context.beginPath();
    context.moveTo(-20, wallTop + 165);
    for (let sx = -20; sx <= FIELD.width + 20; sx += 16) {
      context.lineTo(sx, wallProfile(sx) + 32);
    }
    context.lineTo(FIELD.width + 20, wallTop + 165);
    context.closePath();
    context.fill();
    context.fillStyle = palette.strata2;
    context.fillRect(-20, wallTop + 165, FIELD.width + 40, 60);
    // Block mesas with a visible top face: the relief read. Blocks run down behind the
    // terrain so they ground instead of floating, and carry a strata stripe so the front
    // face reads as rock rather than cardboard.
    for (const mesa of state.mesas[1]) {
      const bw = mesa.w * 0.75;
      const x = mesa.x - camX * 0.55;
      if (x + bw < -80 || x > FIELD.width + 80) continue;
      const top = 330 - mesa.h * 0.4;
      const depth = 26;
      const bottom = 640;
      context.fillStyle = palette.mesaNear;
      context.fillRect(x, top, bw, bottom - top);
      context.fillStyle = palette.strata1;
      context.fillRect(x, top + (bottom - top) * 0.42, bw, 16);
      context.fillStyle = palette.groundTop;
      context.beginPath();
      context.moveTo(x, top);
      context.lineTo(x + depth, top - depth * 0.7);
      context.lineTo(x + bw + depth, top - depth * 0.7);
      context.lineTo(x + bw, top);
      context.closePath();
      context.fill();
      context.fillStyle = palette.strata1;
      context.beginPath();
      context.moveTo(x + bw, top);
      context.lineTo(x + bw + depth, top - depth * 0.7);
      context.lineTo(x + bw + depth, top - depth * 0.7 + (bottom - top));
      context.lineTo(x + bw, bottom);
      context.closePath();
      context.fill();
    }
    // Ground body with strata, then a depth apron of converging streaks.
    context.save();
    terrainPath(state, heightAt, camX, 0);
    context.clip();
    context.fillStyle = palette.groundFill;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = palette.strata1;
    context.beginPath();
    context.moveTo(-20, FIELD.height + 20);
    for (let sx = -20; sx <= FIELD.width + 20; sx += 12) {
      context.lineTo(sx, heightAt(sx + camX) + 40);
    }
    context.lineTo(FIELD.width + 20, FIELD.height + 20);
    context.closePath();
    context.fill();
    context.fillStyle = palette.strata2;
    context.beginPath();
    context.moveTo(-20, FIELD.height + 20);
    for (let sx = -20; sx <= FIELD.width + 20; sx += 12) {
      context.lineTo(sx, heightAt(sx + camX) + 110);
    }
    context.lineTo(FIELD.width + 20, FIELD.height + 20);
    context.closePath();
    context.fill();
    context.restore();
    context.strokeStyle = palette.groundTop;
    context.lineWidth = 4;
    context.beginPath();
    for (let sx = -20; sx <= FIELD.width + 20; sx += 12) {
      const sy = heightAt(sx + camX);
      if (sx === -20) context.moveTo(sx, sy);
      else context.lineTo(sx, sy);
    }
    context.stroke();
    // Foreground apron: streaks converging toward the horizon point.
    context.strokeStyle = 'rgba(0,0,0,0.2)';
    context.lineWidth = 2;
    for (let i = 0; i < 9; i += 1) {
      const bx = (i / 8) * FIELD.width;
      context.beginPath();
      context.moveTo(bx, FIELD.height);
      context.lineTo(FIELD.width / 2 + (bx - FIELD.width / 2) * 0.35, FIELD.height - 90);
      context.stroke();
    }
    context.fillStyle = palette.rock;
    for (const rock of state.rocks) {
      const x = rock.x - camX;
      if (x + rock.w < 0 || x > FIELD.width) continue;
      context.beginPath();
      context.ellipse(x + rock.w / 2, heightAt(rock.x + rock.w / 2) + 3, rock.w / 2, 8, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawBeacon(state, palette, site, camX, heightAt, relief) {
    const x = site.x - camX;
    if (x < -40 || x > FIELD.width + 40) return;
    const gy = heightAt(site.x);
    const tall = relief ? 74 : 56;
    context.save();
    context.globalAlpha = 0.22;
    context.fillStyle = palette.beaconGlow;
    context.beginPath();
    context.ellipse(x, gy + 4, relief ? 46 : 34, relief ? 10 : 7, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.strokeStyle = palette.beacon;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x, gy);
    context.lineTo(x, gy - tall);
    context.stroke();
    context.fillStyle = site.drilled ? palette.good : palette.beacon;
    context.beginPath();
    context.moveTo(x, gy - tall - 12);
    context.lineTo(x + 9, gy - tall - 2);
    context.lineTo(x, gy - tall + 8);
    context.lineTo(x - 9, gy - tall - 2);
    context.closePath();
    context.fill();
    if (site.drilled) {
      context.strokeStyle = palette.panel;
      context.lineWidth = 2.5;
      context.beginPath();
      context.moveTo(x - 5, gy - tall - 2);
      context.lineTo(x - 1, gy - tall + 3);
      context.lineTo(x + 6, gy - tall - 6);
      context.stroke();
    }
    // Labels only when the pylon is far enough on screen that the centred text cannot
    // clip at the frame edge, and never while the rover is drilling on top of the beacon:
    // the DRILLING chip already names the site.
    if (x > 80 && x < FIELD.width - 80 && state.drill?.site !== site) {
      text(site.name.toUpperCase(), x, gy - tall - 20, 15, palette.text, 'center');
      if (site.drilled) text('SAMPLED', x, gy + 24, 13, palette.good, 'center');
    }
  }

  function drawBase(state, palette, camX, heightAt, relief) {
    const x = 180 - camX;
    if (x < -160 || x > FIELD.width + 160) return;
    const gy = heightAt(180);
    context.fillStyle = palette.panel;
    context.beginPath();
    context.arc(x, gy, relief ? 40 : 32, Math.PI, 0);
    context.fill();
    context.fillStyle = palette.roverAccent;
    context.fillRect(x - 52, gy - 6, 104, 6);
    context.fillStyle = palette.glass;
    context.fillRect(x - 78, gy - 22, 30, 16);
    context.save();
    context.translate(x - 63, gy - 22);
    context.rotate(-0.5);
    context.fillRect(-15, -8, 30, 16);
    context.restore();
    context.strokeStyle = palette.text;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x + 52, gy - 6);
    context.lineTo(x + 52, gy - 52);
    context.stroke();
    context.fillStyle = palette.beacon;
    context.beginPath();
    context.arc(x + 52, gy - 56, 4, 0, Math.PI * 2);
    context.fill();
    if (x > 80 && x < FIELD.width - 80) text('BASE CAMP', x, gy + 30, 15, palette.text, 'center');
  }

  function drawRover(state, palette, camX, heightAt, relief) {
    const rover = state.rover;
    const x = rover.x - camX;
    const gy = heightAt(rover.x);
    const scale = (relief ? 1.45 : 1.35) * 1;
    context.save();
    context.translate(x, gy);
    context.scale(scale, scale);
    // Soft ground shadow, offset down-sun.
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.beginPath();
    context.ellipse(8, 6, 52, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.translate(0, rover.bounce);
    context.rotate(rover.angle);
    // Four big wheels with one quiet spoke each, so the row reads as wheels, not tread.
    const wheels = [-39, -13, 13, 39];
    for (const wx of wheels) {
      context.fillStyle = palette.roverDark;
      context.beginPath();
      context.arc(wx, -6, 14, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = palette.muted;
      context.lineWidth = 2;
      const a = rover.wheel;
      context.beginPath();
      context.moveTo(wx - Math.cos(a) * 10, -6 - Math.sin(a) * 10);
      context.lineTo(wx + Math.cos(a) * 10, -6 + Math.sin(a) * 10);
      context.stroke();
      context.fillStyle = palette.roverAccent;
      context.beginPath();
      context.arc(wx, -6, 3.5, 0, Math.PI * 2);
      context.fill();
    }
    // Rocker arms.
    context.strokeStyle = palette.roverDark;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(-44, -10);
    context.lineTo(-16, -30);
    context.lineTo(16, -30);
    context.lineTo(44, -10);
    context.stroke();
    // Body: a long deck with a sloped nose, the silhouette that reads at a glance.
    context.fillStyle = palette.roverBody;
    context.beginPath();
    context.moveTo(-52, -30);
    context.lineTo(40, -30);
    context.lineTo(56, -42);
    context.lineTo(52, -52);
    context.lineTo(-44, -52);
    context.lineTo(-56, -40);
    context.closePath();
    context.fill();
    context.fillStyle = palette.roverAccent;
    context.fillRect(-44, -52, 96, 5);
    // Solar deck panel.
    context.fillStyle = palette.glass;
    context.save();
    context.translate(-18, -58);
    context.rotate(-0.06);
    context.fillRect(-26, -6, 52, 12);
    context.restore();
    // Mast with camera head.
    context.fillStyle = palette.roverDark;
    context.fillRect(18, -84, 5, 32);
    context.fillStyle = palette.roverBody;
    context.fillRect(12, -92, 20, 12);
    context.fillStyle = palette.glass;
    context.fillRect(28, -89, 6, 6);
    // High-gain dish.
    context.strokeStyle = palette.roverDark;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-30, -52);
    context.lineTo(-38, -72);
    context.stroke();
    context.fillStyle = palette.roverBody;
    context.beginPath();
    context.arc(-40, -76, 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = palette.roverDark;
    context.beginPath();
    context.arc(-40, -76, 4, 0, Math.PI * 2);
    context.fill();
    // Drill arm: lowers and shakes while drilling, with a progress ring.
    const drilling = state.drill !== null;
    const armDrop = drilling ? 10 : 0;
    context.strokeStyle = palette.roverDark;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(44, -34);
    context.lineTo(58, -18 + armDrop);
    context.stroke();
    context.fillStyle = palette.roverAccent;
    context.fillRect(54, -18 + armDrop, 7, 16);
    if (drilling) {
      context.strokeStyle = palette.warn;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(58, 6, 16, -Math.PI / 2, -Math.PI / 2 + state.drill.progress * Math.PI * 2);
      context.stroke();
    }
    context.restore();
    // Wheel dust puffs.
    for (const puff of state.puffs) {
      if (!puff.active) continue;
      context.globalAlpha = Math.max(0, puff.life * 0.7);
      context.fillStyle = palette.dust;
      context.beginPath();
      context.arc(puff.x - camX, puff.y, puff.size * (1.6 - puff.life * 0.6), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawDevils(state, palette, camX, heightAt) {
    for (const devil of state.devils) {
      const x = devil.x - camX;
      if (x < -60 || x > FIELD.width + 60) continue;
      const gy = heightAt(devil.x);
      const lean = Math.sin(state.elapsed * 2 + devil.phase) * 5;
      context.save();
      context.globalAlpha = 0.32;
      context.fillStyle = palette.dust;
      for (let i = 0; i < 5; i += 1) {
        const yy = gy - 6 - i * (devil.size * 0.5);
        const ww = devil.size * (0.16 + i * 0.13);
        context.beginPath();
        context.ellipse(x + lean * (i * 0.35), yy, ww, 7, 0.1 * i, 0, Math.PI * 2);
        context.fill();
      }
      context.beginPath();
      context.ellipse(x, gy + 2, devil.size * 0.5, 4, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }

  function drawDustGrains(state, palette, haze) {
    context.fillStyle = palette.dust;
    for (const grain of state.dust) {
      const x = grain.x - state.cameraX;
      if (x < -10 || x > FIELD.width + 10) continue;
      context.globalAlpha = grain.alpha * (0.7 + haze * 0.3);
      context.fillRect(x, grain.y, grain.size, grain.size);
    }
    context.globalAlpha = 1;
  }

  function drawStormHaze(palette, haze) {
    if (haze <= 0) return;
    context.fillStyle = palette.stormHaze;
    context.globalAlpha = haze * 0.34;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.globalAlpha = 1;
    // Wind streaks, pinned to the frame by the elapsed clock.
    context.strokeStyle = palette.stormHaze;
    context.globalAlpha = haze * 0.5;
    context.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const yy = ((i * 97 + 40) % FIELD.height);
      const xx = ((i * 211) % FIELD.width);
      context.beginPath();
      context.moveTo(xx, yy);
      context.lineTo(xx + 90 + haze * 60, yy + 6);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  function stormClock(state, mech) {
    const left = Math.max(0, Math.ceil(state.stormLeft));
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(left % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function drawHud(state, palette, layout, mech, solClock, stormLeftText) {
    const batteryFrac = state.battery / state.batteryMax;
    const batteryColor = batteryFrac > 0.4 ? palette.good : batteryFrac > 0.2 ? palette.warn : palette.bad;
    const samples = `SAMPLES ${state.samples.length}/${state.sites.filter((s) => s.revealed).length}`;
    const distance = `DIST ${Math.round((state.maxX - 180) / 10)}m`;
    const science = `SCIENCE ${state.science}`;
    const storm = state.stormActive ? `STORM ${stormLeftText}` : `STORM IN ${stormLeftText}`;
    const stormColor = state.stormActive ? palette.bad : palette.warn;

    if (layout.hud === 'clusters') {
      context.fillStyle = 'rgba(0,0,0,0.42)';
      context.fillRect(16, 12, 300, 80);
      context.fillRect(FIELD.width - 316, 12, 300, 80);
      text('DUSTFALL ROVER', 28, 40, 20, palette.text, 'left', true);
      text(solClock, 28, 66, 16, palette.muted, 'left');
      bar(28, 72, 150, 10, batteryFrac, batteryColor, 'rgba(255,255,255,0.18)', palette.panelEdge);
      text(`BATT ${Math.round(batteryFrac * 100)}%`, 186, 82, 14, palette.text, 'left');
      text(storm, FIELD.width - 28, 40, 20, stormColor, 'right', true);
      text(`${samples}   ${science}`, FIELD.width - 28, 66, 15, palette.text, 'right');
      text(distance, FIELD.width - 28, 86, 14, palette.muted, 'right');
      return;
    }

    if (layout.hud === 'minimal') {
      // A slim strip: title, clock, battery and storm only. Science and distance live in
      // the discovery log header, so nothing is hidden, only moved.
      const barH = 30;
      context.fillStyle = 'rgba(0,0,0,0.45)';
      context.fillRect(0, 0, FIELD.width, barH);
      context.fillStyle = palette.roverAccent;
      context.fillRect(0, barH, FIELD.width, 2);
      const cy = barH / 2 + 5;
      text('DUSTFALL ROVER', 20, cy, 16, palette.text, 'left', true);
      text(solClock, 210, cy, 14, palette.muted, 'left');
      bar(330, barH / 2 - 6, 150, 12, batteryFrac, batteryColor, 'rgba(255,255,255,0.18)', palette.panelEdge);
      text(`BATT ${Math.round(batteryFrac * 100)}%`, 488, cy, 14, palette.text, 'left');
      text(storm, 620, cy, 16, stormColor, 'left', true);
      text(samples, FIELD.width - 20, cy, 14, palette.text, 'right');
      return;
    }

    const barH = layout.hud === 'compact' ? 34 : 46;
    context.fillStyle = 'rgba(0,0,0,0.45)';
    context.fillRect(0, 0, FIELD.width, barH);
    context.fillStyle = palette.roverAccent;
    context.fillRect(0, barH, FIELD.width, 2);
    const cy = barH / 2 + 6;
    text('DUSTFALL ROVER', 20, cy, layout.hud === 'compact' ? 17 : 20, palette.text, 'left', true);
    text(solClock, 220, cy, 16, palette.muted, 'left');
    bar(340, barH / 2 - 7, 170, 14, batteryFrac, batteryColor, 'rgba(255,255,255,0.18)', palette.panelEdge);
    text(`BATT ${Math.round(batteryFrac * 100)}%`, 518, cy, 15, palette.text, 'left');
    text(storm, 660, cy, 18, stormColor, 'left', true);
    text(samples, 860, cy, 15, palette.text, 'left');
    text(science, 1010, cy, 15, palette.text, 'left');
    text(distance, 1150, cy, 15, palette.text, 'left');
    if (layout.hud === 'full') {
      const near = state.nearest;
      const next = near === null ? 'All revealed sites sampled' : `NEXT: ${near.site.name} — ${Math.round(near.dist / 10)}m ${near.dist <= 78 ? '— HOLD SPACE TO DRILL' : ''}`;
      text(next, 20, barH + 22, 15, palette.muted, 'left');
      const charge = state.stormActive ? 'SOLAR OFFLINE' : `SOLAR +${(mech.solarRate * state.solarMult).toFixed(1)}%/s`;
      text(charge, FIELD.width - 20, barH + 22, 15, palette.muted, 'right');
    }
    if (layout.hud === 'minimal') {
      // Distance and science live in the log header for the minimal layout.
    }
  }

  function drawLogPanel(state, palette, layout) {
    const w = layout.logWidth;
    const x = FIELD.width - w - 16;
    const lines = Math.max(3, layout.logLines);
    const h = 34 + lines * 22 + 14;
    // The floating-cluster and full HUDs occupy the top strip; the log sits below them.
    const y = layout.hud === 'clusters' || layout.hud === 'full' ? 100 : 64;
    context.fillStyle = 'rgba(0,0,0,0.55)';
    context.fillRect(x, y, w, h);
    context.strokeStyle = palette.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, w, h);
    const header = layout.hud === 'minimal'
      ? `DISCOVERY LOG  •  SCI ${state.science}  •  ${Math.round((state.maxX - 180) / 10)}m`
      : 'DISCOVERY LOG';
    text(header, x + 12, y + 23, 15, palette.text, 'left', true);
    const recent = state.log.slice(-lines);
    for (let i = 0; i < recent.length; i += 1) {
      const entry = recent[i];
      const mm = String(Math.floor(entry.t / 60)).padStart(2, '0');
      const ss = String(Math.floor(entry.t % 60)).padStart(2, '0');
      const color = entry.kind === 'good' ? palette.good : entry.kind === 'warn' ? palette.warn : entry.kind === 'bad' ? palette.bad : palette.muted;
      const label = `[${mm}:${ss}] ${entry.text}`;
      const maxChars = Math.floor((w - 24) / 6.8);
      const shown = label.length > maxChars ? `${label.slice(0, maxChars - 1)}…` : label;
      text(shown, x + 12, y + 48 + i * 22, 13, color, 'left');
    }
  }

  function drawMinimap(state, palette, layout, mech) {
    const wide = layout.minimap === 'wide';
    const w = wide ? 660 : 400;
    const h = 56;
    const x = (FIELD.width - w) / 2;
    const y = FIELD.height - h - 12;
    context.fillStyle = 'rgba(0,0,0,0.55)';
    context.fillRect(x, y, w, h);
    context.strokeStyle = palette.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, w, h);
    text('CANYON CHART', x + 10, y + 17, 12, palette.muted, 'left', true);
    const mapTop = y + 24;
    const mapH = 24;
    const toMap = (wx) => x + 10 + (wx / WORLD_WIDTH) * (w - 20);
    // Terrain mini-profile.
    context.strokeStyle = palette.groundTop;
    context.lineWidth = 1.5;
    context.beginPath();
    for (let mx = x + 10; mx <= x + w - 10; mx += 6) {
      const wx = ((mx - x - 10) / (w - 20)) * WORLD_WIDTH;
      const hh = state.heights[Math.min(state.heights.length - 1, Math.round(wx / 24))];
      const my = mapTop + mapH - ((hh - 400) / 160) * mapH;
      if (mx === x + 10) context.moveTo(mx, my);
      else context.lineTo(mx, my);
    }
    context.stroke();
    // Storm front advancing from the west.
    const frontFrac = 1 - state.stormLeft / mech.stormSeconds;
    const frontX = toMap(frontFrac * WORLD_WIDTH);
    context.fillStyle = palette.stormHaze;
    context.globalAlpha = 0.3;
    context.fillRect(x + 10, mapTop, Math.max(0, frontX - x - 10), mapH);
    context.globalAlpha = 1;
    context.strokeStyle = palette.bad;
    context.beginPath();
    context.moveTo(frontX, mapTop);
    context.lineTo(frontX, mapTop + mapH);
    context.stroke();
    // Base and sites.
    context.fillStyle = palette.text;
    context.fillRect(toMap(180) - 3, mapTop + mapH - 8, 6, 8);
    for (const site of state.sites) {
      if (!site.revealed) continue;
      const sx = toMap(site.x);
      context.fillStyle = site.drilled ? palette.good : palette.beacon;
      context.beginPath();
      context.arc(sx, mapTop + mapH - 12, site.drilled ? 5 : 4, 0, Math.PI * 2);
      context.fill();
      if (!site.drilled) {
        context.strokeStyle = palette.beacon;
        context.beginPath();
        context.arc(sx, mapTop + mapH - 12, 8, 0, Math.PI * 2);
        context.stroke();
      }
    }
    // Rover arrow.
    const rx = toMap(state.rover.x);
    context.fillStyle = palette.roverAccent;
    context.beginPath();
    context.moveTo(rx, mapTop - 2);
    context.lineTo(rx - 6, mapTop - 12);
    context.lineTo(rx + 6, mapTop - 12);
    context.closePath();
    context.fill();
  }

  function drawBanner(state, palette) {
    if (state.banner === null) return;
    const alpha = Math.min(1, state.bannerTime);
    context.globalAlpha = alpha;
    text(state.banner.text, FIELD.width / 2, 128, 34, palette.text, 'center', true);
    text(state.banner.sub, FIELD.width / 2, 154, 17, palette.muted, 'center');
    context.globalAlpha = 1;
  }

  function drawDrillPrompt(state, palette, heightAt) {
    if (state.drill === null) return;
    // A status chip under the HUD, so it never collides with the beacon label or the rover.
    const site = state.drill.site;
    const w = 300;
    const x = (FIELD.width - w) / 2;
    const y = 60;
    context.fillStyle = 'rgba(0,0,0,0.55)';
    context.fillRect(x, y, w, 44);
    context.strokeStyle = palette.warn;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, w, 44);
    text(`DRILLING — ${site.name.toUpperCase()}`, FIELD.width / 2, y + 19, 14, palette.warn, 'center', true);
    bar(x + 16, y + 28, w - 32, 8, state.drill.progress, palette.warn, 'rgba(255,255,255,0.2)', palette.panelEdge);
    void heightAt;
  }

  function drawPanelBox(title, lines, prompt, palette) {
    const width = 640;
    const height = 150 + lines.length * 32 + 64;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(0,0,0,0.68)';
    context.fillRect(x, y, width, height);
    context.strokeStyle = palette.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 66, 44, palette.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 112 + i * 32, 19, palette.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 20, palette.roverAccent, 'center');
  }

  function drawWorld(state, palette, heightAt, relief, mech) {
    const stormHaze = state.stormActive
      ? Math.max(0, Math.min(1, 1 - state.stormLeft / (mech.stormSeconds * 0.25)))
      : 0;
    drawSky(state, palette, stormHaze);
    if (relief) {
      drawMesas(state, palette, 0, 0.12, 330, palette.mesaFar);
      drawReliefGround(state, palette, heightAt);
    } else {
      drawMesas(state, palette, 0, 0.15, 470, palette.mesaFar);
      drawMesas(state, palette, 1, 0.35, 520, palette.mesaNear);
      drawTerrain2D(state, palette, heightAt);
    }
    const camX = state.cameraX;
    drawBase(state, palette, camX, heightAt, relief);
    for (const site of state.sites) {
      if (site.revealed) drawBeacon(state, palette, site, camX, heightAt, relief);
    }
    drawDevils(state, palette, camX, heightAt);
    drawRover(state, palette, camX, heightAt, relief);
    drawDustGrains(state, palette, stormHaze);
    drawStormHaze(palette, stormHaze);
    drawDrillPrompt(state, palette, heightAt);
  }

  function draw(state, screen, best, config, palette, solClockText) {
    const shake = state.shake || 0;
    const jx = shake > 0 ? Math.sin(state.elapsed * 47) * shake : 0;
    const jy = shake > 0 ? Math.cos(state.elapsed * 39) * shake * 0.6 : 0;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#0e0a08';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x + jx * view.scale, view.y + jy * view.scale);
    const heightAt = (x) => {
      const clamped = Math.max(0, Math.min(WORLD_WIDTH, x));
      const f = clamped / 24;
      const i = Math.min(state.heights.length - 2, Math.floor(f));
      const t = f - i;
      return state.heights[i] * (1 - t) + state.heights[i + 1] * t;
    };
    const relief = config.mode === '3d';
    drawWorld(state, palette, heightAt, relief, config.mech);
    const stormText = (() => {
      const left = Math.max(0, Math.ceil(state.stormLeft));
      return `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    })();
    if (screen === SCREEN_TITLE) {
      drawPanelBox('DUSTFALL ROVER', [
        'Drive the canyon. Drill the sites. Beat the storm.',
        'A D / arrows to drive — hold SPACE to drill at a beacon.',
        'Battery drains as you drive; the sun trickles it back.',
        'Discoveries change the run: solar, cells, beacon maps.',
      ], 'Press SPACE or click to roll out', palette);
      return;
    }
    drawHud(state, palette, config.layout, config.mech, solClockText, stormText);
    drawLogPanel(state, palette, config.layout);
    drawMinimap(state, palette, config.layout, config.mech);
    drawBanner(state, palette);
    if (screen === SCREEN_PAUSED) {
      drawPanelBox('PAUSED', ['The storm waits for no rover.'], 'Press P to keep driving', palette);
    } else if (screen === SCREEN_OVER) {
      const distance = Math.round((state.maxX - 180) / 10);
      const lines = [
        state.result === 'stranded' ? 'Stranded on an empty battery.' : state.sheltered ? 'Storm peak passed in shelter.' : 'Storm peak passed in the open.',
        `Samples ${state.samples.length}  •  Science ${state.science}  •  Distance ${distance}m`,
        `Score ${state.scoreValue}   •   Best ${best}`,
      ];
      drawPanelBox('MISSION COMPLETE', lines, 'Press SPACE or click to drive again', palette);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
