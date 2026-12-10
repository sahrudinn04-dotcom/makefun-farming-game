// Sunny Furrow Farm — game state.
// Holds everything that changes as the player farms: money, seeds,
// harvest, plots, chickens, the day and season, and the day's weather.
// A fresh state is built by newGame(); saveGame/loadGame keep it in
// localStorage so a farmer can come back tomorrow.

import {
  CROPS, DAYS_PER_SEASON, FIELD_COLS, FIELD_ROWS, FIELD2_COLS, FIELD2_ROWS,
  SEASONS, START_MONEY, START_SEEDS,
} from './config.js';

export const SAVE_KEY = 'sunny-furrow-farm-save-v1';

// One plot of land. state: 'grass' | 'tilled' | 'planted'.
// crop: a key of CROPS or null. growth: points earned toward ripe.
// watered: true until the day rolls over. withered: storm damage.
export function newPlot() {
  return { state: 'grass', crop: null, growth: 0, watered: false, withered: false };
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < FIELD_COLS * FIELD_ROWS; i += 1) plots.push(newPlot());
  const plots2 = [];
  for (let i = 0; i < FIELD2_COLS * FIELD2_ROWS; i += 1) plots2.push(newPlot());
  return {
    screen: 'title', // title | play | shop | market | dayend | festival | help | gameover
    day: 1,
    money: START_MONEY,
    seeds: { ...START_SEEDS },
    harvest: { wheat: 0, carrot: 0, tomato: 0, pumpkin: 0, strawberry: 0 },
    eggs: 0,
    plots,
    plots2,
    hasLand: false,
    hasBigCan: false,
    hasGoldHoe: false,
    hasScarecrow: false,
    chickens: 1,
    eggsOnGround: 0,
    crow: null, // { plot: index, patch: 0|1 } or null
    weather: 'sunny',
    tomorrowWeather: 'sunny',
    dayTime: 0, // seconds into the current day
    totalEarned: 0,
    totalHarvested: 0,
    totalPlanted: 0,
    selectedTool: 'hoe',
    selectedCrop: 'wheat',
    player: { x: 340, y: 640, dir: 1, moving: false, swing: 0 },
    message: '',
    messageTime: 0,
    muted: false,
    festivalShown: false,
    shopTab: 'seeds',
    lastSummary: null,
  };
}

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function cropSeasonFactor(cropKey, season) {
  const crop = CROPS[cropKey];
  if (!crop) return 1;
  return crop.seasons.includes(season) ? 1 : 0.5;
}

export function cropRipeAt(cropKey) {
  return CROPS[cropKey].stages;
}

export function cropStage(plot) {
  if (!plot.crop) return -1;
  const stages = CROPS[plot.crop].stages;
  return Math.min(stages, Math.floor(plot.growth));
}

export function plotIsRipe(plot) {
  return plot.crop !== null && plot.growth >= CROPS[plot.crop].stages && !plot.withered;
}

export function saveGame(state) {
  try {
    const data = { ...state, screen: 'play', message: '', messageTime: 0 };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (err) {
    // Storage can be full or blocked; the game still plays.
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data.day !== 'number' || !Array.isArray(data.plots)) return null;
    const fresh = newGame();
    return { ...fresh, ...data, screen: 'play' };
  } catch (err) {
    return null;
  }
}

export function hasSave() {
  try {
    return localStorage.getItem(SAVE_KEY) !== null;
  } catch (err) {
    return false;
  }
}
