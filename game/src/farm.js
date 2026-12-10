// Sunny Furrow Farm — farm logic.
// Everything that happens to the land: tilling, planting, watering,
// growth, harvest, weather, crows, chickens and the shop economy.
// Rendering never lives here; this file only changes the state.

import {
  CROPS, CROP_ORDER, EGG_PRICE, FIELD_COLS, FIELD_ROWS, FIELD_X, FIELD_Y,
  FIELD2_COLS, FIELD2_ROWS, FIELD2_X, FIELD2_Y, SEASON_DAYS, TILE,
  UPGRADES, WEATHER,
} from './config.js';
import { cropRipeAt, cropSeasonFactor, plotIsRipe, seasonOf } from './state.js';

export function plotRect(patch, index) {
  if (patch === 1) {
    const col = index % FIELD2_COLS;
    const row = Math.floor(index / FIELD2_COLS);
    return { x: FIELD2_X + col * TILE, y: FIELD2_Y + row * TILE, w: TILE, h: TILE };
  }
  const col = index % FIELD_COLS;
  const row = Math.floor(index / FIELD_COLS);
  return { x: FIELD_X + col * TILE, y: FIELD_Y + row * TILE, w: TILE, h: TILE };
}

export function plotAt(state, x, y) {
  for (let i = 0; i < state.plots.length; i += 1) {
    const r = plotRect(0, i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { patch: 0, index: i };
  }
  if (state.hasLand) {
    for (let i = 0; i < state.plots2.length; i += 1) {
      const r = plotRect(1, i);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { patch: 1, index: i };
    }
  }
  return null;
}

export function getPlot(state, patch, index) {
  return patch === 1 ? state.plots2[index] : state.plots[index];
}

function neighbours(patch, index, cols) {
  const col = index % cols;
  const row = Math.floor(index / cols);
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      const c = col + dc;
      const r = row + dr;
      if (c < 0 || r < 0 || c >= cols) continue;
      const rows = patch === 1 ? FIELD2_ROWS : FIELD_ROWS;
      if (r >= rows) continue;
      out.push(r * cols + c);
    }
  }
  return out;
}

// Apply the selected tool to one plot. Returns a message for the HUD,
// or null when the tool did nothing there.
export function useToolOnPlot(state, patch, index) {
  const plot = getPlot(state, patch, index);
  const tool = state.selectedTool;
  if (tool === 'hoe') {
    if (plot.state !== 'grass') return null;
    const targets = state.hasGoldHoe
      ? neighbours(patch, index, patch === 1 ? FIELD2_COLS : FIELD_COLS)
      : [index];
    let tilled = 0;
    for (const t of targets) {
      const p = getPlot(state, patch, t);
      if (p.state === 'grass') { p.state = 'tilled'; tilled += 1; }
    }
    return tilled > 0 ? 'tilled' : null;
  }
  if (tool === 'seeds') {
    if (plot.state !== 'tilled' || plot.crop !== null) return null;
    const crop = state.selectedCrop;
    if ((state.seeds[crop] || 0) <= 0) return 'noseed';
    state.seeds[crop] -= 1;
    plot.state = 'planted';
    plot.crop = crop;
    plot.growth = 0;
    plot.watered = false;
    plot.withered = false;
    state.totalPlanted += 1;
    return 'planted';
  }
  if (tool === 'water') {
    if (plot.state !== 'planted' || plot.crop === null || plot.withered) return null;
    const targets = state.hasBigCan
      ? neighbours(patch, index, patch === 1 ? FIELD2_COLS : FIELD_COLS)
      : [index];
    let watered = 0;
    for (const t of targets) {
      const p = getPlot(state, patch, t);
      if (p.state === 'planted' && p.crop !== null && !p.withered && !p.watered) {
        p.watered = true;
        watered += 1;
      }
    }
    return watered > 0 ? 'watered' : null;
  }
  if (tool === 'sickle') {
    if (!plotIsRipe(plot)) return null;
    const crop = plot.crop;
    state.harvest[crop] = (state.harvest[crop] || 0) + 1;
    state.totalHarvested += 1;
    plot.state = 'tilled';
    plot.crop = null;
    plot.growth = 0;
    plot.watered = false;
    plot.withered = false;
    return 'harvested';
  }
  return null;
}

export function rollWeather() {
  const total = Object.values(WEATHER).reduce((s, w) => s + w.weight, 0);
  let roll = Math.random() * total;
  for (const [key, w] of Object.entries(WEATHER)) {
    roll -= w.weight;
    if (roll <= 0) return key;
  }
  return 'sunny';
}

// Grow every planted crop by one day, then roll tomorrow's weather,
// lay eggs, and maybe send a crow. Returns a short summary for the
// day-end panel.
export function advanceDay(state) {
  const season = seasonOf(state.day);
  const summary = { grew: 0, ripened: 0, eggs: 0, crow: false, stormHit: false, rained: false };
  const allPlots = [
    ...state.plots.map((p, i) => ({ plot: p, patch: 0, index: i })),
    ...(state.hasLand ? state.plots2.map((p, i) => ({ plot: p, patch: 1, index: i })) : []),
  ];
  for (const { plot } of allPlots) {
    if (plot.state !== 'planted' || plot.crop === null || plot.withered) continue;
    const wasRipe = plotIsRipe(plot);
    const factor = cropSeasonFactor(plot.crop, season);
    const gain = (plot.watered ? 1 : 0.5) * factor;
    plot.growth = Math.min(cropRipeAt(plot.crop), plot.growth + gain);
    plot.watered = false;
    if (plot.growth > 0) summary.grew += 1;
    if (!wasRipe && plotIsRipe(plot)) summary.ripened += 1;
  }
  // Rain waters every planted tile for the new day.
  if (state.weather === 'rain') {
    for (const { plot } of allPlots) {
      if (plot.state === 'planted' && plot.crop !== null) plot.watered = true;
    }
    summary.rained = true;
  }
  // A storm withers one random planted crop.
  if (state.weather === 'storm') {
    const planted = allPlots.filter(({ plot }) => plot.state === 'planted' && plot.crop !== null && !plot.withered);
    if (planted.length > 0) {
      const pick = planted[Math.floor(Math.random() * planted.length)];
      pick.plot.withered = true;
      summary.stormHit = true;
    }
  }
  // Chickens lay one egg each, every morning.
  const eggs = state.chickens;
  state.eggsOnGround += eggs;
  summary.eggs = eggs;
  // A crow may land on a growing crop — unless the scarecrow stands guard.
  if (!state.hasScarecrow && Math.random() < 0.3) {
    const targets = allPlots.filter(({ plot }) => plot.state === 'planted' && plot.crop !== null && !plot.withered && !plotIsRipe(plot));
    if (targets.length > 0) {
      const pick = targets[Math.floor(Math.random() * targets.length)];
      state.crow = { patch: pick.patch, index: pick.index };
      summary.crow = true;
    }
  }
  state.day += 1;
  state.dayTime = 0;
  state.weather = state.tomorrowWeather;
  state.tomorrowWeather = rollWeather();
  return summary;
}

// A crow sitting on a crop eats a little of it every day it stays.
export function crowNibble(state) {
  if (!state.crow) return;
  const plot = getPlot(state, state.crow.patch, state.crow.index);
  if (plot && plot.crop !== null && plot.growth > 0) {
    plot.growth = Math.max(0, plot.growth - 0.5);
  }
}

export function shooCrow(state) {
  if (!state.crow) return false;
  state.crow = null;
  return true;
}

export function collectEggs(state) {
  if (state.eggsOnGround <= 0) return 0;
  const n = state.eggsOnGround;
  state.eggs += n;
  state.eggsOnGround = 0;
  return n;
}

// --- Economy ---

export function buySeed(state, cropKey) {
  const crop = CROPS[cropKey];
  if (!crop) return false;
  if (state.money < crop.seedPrice) return false;
  state.money -= crop.seedPrice;
  state.seeds[cropKey] = (state.seeds[cropKey] || 0) + 1;
  return true;
}

export function buyUpgrade(state, id) {
  const up = UPGRADES[id];
  if (!up) return false;
  if (id === 'chicken' && state.chickens >= 4) return false;
  if (id !== 'chicken' && hasUpgrade(state, id)) return false;
  if (state.money < up.price) return false;
  state.money -= up.price;
  if (id === 'land') state.hasLand = true;
  if (id === 'bigcan') state.hasBigCan = true;
  if (id === 'goldhoe') state.hasGoldHoe = true;
  if (id === 'scarecrow') state.hasScarecrow = true;
  if (id === 'chicken') state.chickens += 1;
  return true;
}

export function hasUpgrade(state, id) {
  if (id === 'land') return state.hasLand;
  if (id === 'bigcan') return state.hasBigCan;
  if (id === 'goldhoe') return state.hasGoldHoe;
  if (id === 'scarecrow') return state.hasScarecrow;
  if (id === 'chicken') return state.chickens >= 4;
  return false;
}

export function sellOne(state, kind) {
  if (kind === 'egg') {
    if (state.eggs <= 0) return 0;
    state.eggs -= 1;
    state.money += EGG_PRICE;
    state.totalEarned += EGG_PRICE;
    return EGG_PRICE;
  }
  const n = state.harvest[kind] || 0;
  if (n <= 0) return 0;
  const price = CROPS[kind].sellPrice;
  state.harvest[kind] -= 1;
  state.money += price;
  state.totalEarned += price;
  return price;
}

export function sellAll(state) {
  let total = 0;
  for (const key of CROP_ORDER) {
    const n = state.harvest[key] || 0;
    if (n > 0) {
      total += n * CROPS[key].sellPrice;
      state.harvest[key] = 0;
    }
  }
  if (state.eggs > 0) {
    total += state.eggs * EGG_PRICE;
    state.eggs = 0;
  }
  state.money += total;
  state.totalEarned += total;
  return total;
}

export function inventoryValue(state) {
  let v = 0;
  for (const key of CROP_ORDER) v += (state.harvest[key] || 0) * CROPS[key].sellPrice;
  v += state.eggs * EGG_PRICE;
  return v;
}

export function isFestivalDay(state) {
  return state.day > SEASON_DAYS;
}

export function festivalRank(state) {
  const money = state.money;
  if (money >= 1500) return 'Legend of the Valley';
  if (money >= 800) return 'Master Farmer';
  if (money >= 300) return 'Green Thumb';
  return 'Sprout';
}
