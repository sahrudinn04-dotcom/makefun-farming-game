// Sunny Furrow Farm — main loop.
// Wires input, farm logic and rendering together: walking, using tools,
// opening the shop and market, ending days, and the title, day-end and
// festival screens. Everything the player can do passes through here.

import { CROP_ORDER, DAY_SECONDS, FIELD_X, FIELD_Y, SEASON_DAYS, TILE, VIEW_H, VIEW_W } from './config.js';
import { createInput, endFrame, isDown, wasPressed } from './input.js';
import { hasSave, loadGame, newGame, saveGame } from './state.js';
import {
  advanceDay, buySeed, buyUpgrade, collectEggs, crowNibble, festivalRank,
  getPlot, isFestivalDay, plotAt, sellAll, sellOne, shooCrow, useToolOnPlot,
} from './farm.js';
import {
  playClick, playCoin, playCrow, playDayEnd, playEgg, playError, playFestival,
  playHarvest, playPlant, playTill, playWater, setMuted, updateMelody,
} from './audio.js';
import { render } from './render.js';
import { installShots } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const ui = { buttons: [], mouseX: 0, mouseY: 0, hoverPlot: null };

let state = newGame();
let time = 0;
let last = performance.now();

// Solid things the farmer cannot walk through.
const SOLIDS = [
  { x: 700, y: 100, w: 220, h: 160 }, // farmhouse
  { x: 980, y: 100, w: 240, h: 160 }, // market stall
  { x: 1050, y: 480, w: 180, h: 120 }, // pond
];

function say(message) {
  state.message = message;
  state.messageTime = 2.5;
}

function facingPlot() {
  const p = state.player;
  const cx = p.x;
  const cy = p.y;
  let hit = plotAt(state, cx, cy);
  if (hit) return hit;
  // Otherwise the tile in front of the farmer.
  const ahead = { x: cx + p.dir * 40, y: cy };
  return plotAt(state, ahead.x, ahead.y);
}

function useTool() {
  const target = facingPlot();
  if (!target) return;
  const result = useToolOnPlot(state, target.patch, target.index);
  state.player.swing = 0.35;
  if (result === 'tilled') playTill();
  else if (result === 'planted') playPlant();
  else if (result === 'watered') playWater();
  else if (result === 'harvested') playHarvest();
  else if (result === 'noseed') { playError(); say('No seeds of that crop — buy some at the Shop (B)'); }
}

function clickPlot(x, y) {
  const target = plotAt(state, x, y);
  if (!target) return false;
  // A crow sitting on a plot is shooed with the hand or any click.
  if (state.crow && state.crow.patch === target.patch && state.crow.index === target.index) {
    shooCrow(state);
    playCrow();
    say('Shooed the crow away!');
    return true;
  }
  const result = useToolOnPlot(state, target.patch, target.index);
  state.player.swing = 0.35;
  if (result === 'tilled') playTill();
  else if (result === 'planted') playPlant();
  else if (result === 'watered') playWater();
  else if (result === 'harvested') playHarvest();
  else if (result === 'noseed') { playError(); say('No seeds of that crop — buy some at the Shop (B)'); }
  return result !== null;
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function endDay() {
  crowNibble(state);
  const summary = advanceDay(state);
  state.lastSummary = summary;
  saveGame(state);
  if (isFestivalDay(state)) {
    state.festivalTitle = festivalRank(state);
    state.screen = 'festival';
    playFestival();
  } else {
    state.screen = 'dayend';
    playDayEnd();
  }
}

function startNewGame() {
  state = newGame();
  state.screen = 'play';
  saveGame(state);
}

function continueGame() {
  const loaded = loadGame();
  state = loaded || newGame();
  state.screen = 'play';
}

function handleButton(id) {
  if (id === 'start') { startNewGame(); playClick(); return; }
  if (id === 'sleep') { if (state.screen === 'play') endDay(); return; }
  if (id === 'mute') { state.muted = !state.muted; setMuted(state.muted); return; }
  if (id === 'help') { state.screen = 'help'; playClick(); return; }
  if (id === 'close') { state.screen = 'play'; playClick(); return; }
  if (id === 'shop') { state.screen = 'shop'; playClick(); return; }
  if (id === 'market') { state.screen = 'market'; playClick(); return; }
  if (id === 'seedcycle') {
    const i = CROP_ORDER.indexOf(state.selectedCrop);
    state.selectedCrop = CROP_ORDER[(i + 1) % CROP_ORDER.length];
    state.selectedTool = 'seeds';
    playClick();
    return;
  }
  if (id.startsWith('tool:')) {
    state.selectedTool = id.slice(5);
    playClick();
    return;
  }
  if (id === 'shop:seeds') { state.shopTab = 'seeds'; playClick(); return; }
  if (id === 'shop:upgrades') { state.shopTab = 'upgrades'; playClick(); return; }
  if (id.startsWith('buy:')) {
    if (buySeed(state, id.slice(4))) { playCoin(); say('Bought a seed'); }
    else { playError(); say('Not enough money'); }
    return;
  }
  if (id.startsWith('up:')) {
    if (buyUpgrade(state, id.slice(3))) { playCoin(); say('Upgrade bought!'); }
    else { playError(); say('Cannot buy that right now'); }
    return;
  }
  if (id.startsWith('sell:')) {
    const kind = id.slice(5);
    const got = sellOne(state, kind);
    if (got > 0) { playCoin(); say(`Sold for $${got}`); }
    else playError();
    return;
  }
  if (id === 'sellall') {
    const got = sellAll(state);
    if (got > 0) { playCoin(); say(`Sold everything for $${got}`); }
    return;
  }
  if (id === 'nextday') { state.screen = 'play'; playClick(); return; }
  if (id === 'continue') {
    // A new year begins; the farm keeps everything it earned.
    state.day = SEASON_DAYS + 1;
    state.festivalShown = true;
    state.screen = 'play';
    playClick();
    return;
  }
  if (id === 'newgame') { startNewGame(); return; }
}

function handleClick() {
  const x = input.mouseX;
  const y = input.mouseY;
  for (let i = ui.buttons.length - 1; i >= 0; i -= 1) {
    const b = ui.buttons[i];
    if (!b.disabled && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (state.screen !== 'play') return;
  // Collect eggs by clicking the pen.
  if (inRect(x, y, { x: 700, y: 480, w: 300, h: 180 })) {
    const n = collectEggs(state);
    if (n > 0) { playEgg(); say(`Collected ${n} egg${n > 1 ? 's' : ''}`); }
    return;
  }
  clickPlot(x, y);
}

function update(dt) {
  time += dt;
  if (state.messageTime > 0) state.messageTime -= dt;
  if (state.player.swing > 0) state.player.swing -= dt;
  updateMelody(dt, state.screen === 'play');

  if (state.screen === 'title') {
    if (wasPressed(input, 'enter')) { startNewGame(); return; }
    if (wasPressed(input, 'c') && hasSave()) { continueGame(); return; }
    return;
  }
  if (state.screen === 'dayend') {
    if (wasPressed(input, 'enter')) { state.screen = 'play'; return; }
    return;
  }
  if (state.screen === 'festival') {
    if (wasPressed(input, 'enter')) { state.screen = 'play'; state.day = SEASON_DAYS + 1; return; }
    return;
  }
  if (state.screen === 'paused') {
    if (wasPressed(input, 'p', 'escape')) state.screen = 'play';
    return;
  }
  if (state.screen === 'shop' || state.screen === 'market' || state.screen === 'help') {
    if (wasPressed(input, 'escape', 'b', 'm')) state.screen = 'play';
    return;
  }

  // Playing.
  if (wasPressed(input, 'p')) { state.screen = 'paused'; return; }
  if (wasPressed(input, 'u')) {
    state.muted = !state.muted;
    setMuted(state.muted);
    say(state.muted ? 'Sound off' : 'Sound on');
  }
  if (wasPressed(input, 'h')) { state.screen = 'help'; return; }
  if (wasPressed(input, 'b')) { state.screen = 'shop'; playClick(); return; }
  if (wasPressed(input, 'm')) { state.screen = 'market'; playClick(); return; }
  if (wasPressed(input, 'r')) { startNewGame(); say('New farm started'); return; }
  if (wasPressed(input, 'enter')) { endDay(); return; }
  if (wasPressed(input, 'q')) {
    const i = CROP_ORDER.indexOf(state.selectedCrop);
    state.selectedCrop = CROP_ORDER[(i + 1) % CROP_ORDER.length];
    state.selectedTool = 'seeds';
    playClick();
  }
  const toolKeys = { 1: 'hoe', 2: 'seeds', 3: 'water', 4: 'sickle', 5: 'hand' };
  for (const [key, tool] of Object.entries(toolKeys)) {
    if (wasPressed(input, key)) { state.selectedTool = tool; playClick(); }
  }
  if (wasPressed(input, ' ', 'e')) useTool();

  // Walking.
  const speed = 230;
  let dx = 0;
  let dy = 0;
  if (isDown(input, 'a', 'arrowleft')) dx -= 1;
  if (isDown(input, 'd', 'arrowright')) dx += 1;
  if (isDown(input, 'w', 'arrowup')) dy -= 1;
  if (isDown(input, 's', 'arrowdown')) dy += 1;
  const p = state.player;
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    const nx = p.x + (dx / len) * speed * dt;
    const ny = p.y + (dy / len) * speed * dt;
    p.dir = dx !== 0 ? Math.sign(dx) : p.dir;
    p.moving = true;
    const nxClamped = Math.max(20, Math.min(VIEW_W - 20, nx));
    const nyClamped = Math.max(84, Math.min(VIEW_H - 90, ny));
    let blocked = false;
    for (const s of SOLIDS) {
      if (nxClamped > s.x - 12 && nxClamped < s.x + s.w + 12 && nyClamped > s.y - 10 && nyClamped < s.y + s.h + 10) {
        blocked = true;
        break;
      }
    }
    if (!blocked) {
      p.x = nxClamped;
      p.y = nyClamped;
    }
  } else {
    p.moving = false;
  }

  // The day ends on its own when the sun sets.
  state.dayTime += dt;
  if (state.dayTime >= DAY_SECONDS) {
    say('The sun is setting...');
    endDay();
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.mouseX = input.mouseX;
  ui.mouseY = input.mouseY;
  ui.hoverPlot = state.screen === 'play' ? plotAt(state, input.mouseX, input.mouseY) : null;
  if (input.clicked) handleClick();
  update(dt);
  render(ctx, state, ui, time, hasSave());
  endFrame(input);
  requestAnimationFrame(frame);
}

installShots({
  getState: () => state,
  setState: (s) => { state = s; },
  startNewGame,
  endDay,
  useToolOnPlot: (patch, index) => useToolOnPlot(state, patch, index),
});

window.__farm = {
  get state() { return state; },
  startNewGame,
  endDay,
  useToolOnPlot: (patch, index) => useToolOnPlot(state, patch, index),
};

requestAnimationFrame(frame);
