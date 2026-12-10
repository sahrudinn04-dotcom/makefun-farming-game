// Sunny Furrow Farm — rendering.
// Draws the whole game on one canvas: grass and paths, the tilled plots
// with crops at each growth stage, the farmhouse, market stall, chicken
// pen and pond, the farmer with the selected tool, the HUD and toolbar,
// and every panel (title, shop, market, day-end, festival, help).
// It also records the clickable buttons of the current frame in ui.buttons
// so the main loop can answer clicks.

import {
  CROPS, CROP_ORDER, DAY_SECONDS, FIELD_COLS, FIELD_ROWS, FIELD_X, FIELD_Y,
  FIELD2_COLS, FIELD2_ROWS, FIELD2_X, FIELD2_Y, HUD_H, TILE, TOOLS,
  UPGRADES, VIEW_H, VIEW_W, WEATHER,
} from './config.js';
import { cropStage, dayInSeason, plotIsRipe, seasonOf } from './state.js';
import { getPlot, inventoryValue, plotRect } from './farm.js';

const GRASS = '#79b34a';
const GRASS_DARK = '#6aa843';
const SOIL = '#8a5a33';
const SOIL_WET = '#6e4525';
const PATH = '#d9c08a';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function button(ctx, ui, id, x, y, w, h, label, opts = {}) {
  const hover = ui.mouseX >= x && ui.mouseX < x + w && ui.mouseY >= y && ui.mouseY < y + h;
  const disabled = opts.disabled === true;
  ctx.fillStyle = disabled ? '#9aa39a' : hover ? '#ffb84d' : (opts.color || '#f2a93b');
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = disabled ? '#e8e8e8' : '#4a2f10';
  ctx.font = `bold ${opts.font || 16}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ui.buttons.push({ id, x, y, w, h, disabled: !!disabled });
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#c89b4a';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawCrop(ctx, plot, x, y) {
  const cx = x + TILE / 2;
  const cy = y + TILE / 2;
  if (plot.withered) {
    ctx.strokeStyle = '#7a6a55';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 12);
    ctx.lineTo(cx - 4, cy - 6);
    ctx.moveTo(cx + 6, cy + 12);
    ctx.lineTo(cx + 2, cy - 2);
    ctx.stroke();
    return;
  }
  const crop = CROPS[plot.crop];
  const stage = cropStage(plot);
  if (stage === 0) {
    ctx.fillStyle = crop.seedColor;
    for (const [dx, dy] of [[-8, -4], [6, 2], [-2, 8]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = crop.sproutColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10);
    ctx.lineTo(cx, cy - 4);
    ctx.moveTo(cx, cy + 2);
    ctx.lineTo(cx - 8, cy - 8);
    ctx.moveTo(cx, cy + 2);
    ctx.lineTo(cx + 8, cy - 8);
    ctx.stroke();
    return;
  }
  if (stage === 2) {
    ctx.fillStyle = crop.midColor;
    ctx.beginPath();
    ctx.arc(cx - 9, cy + 4, 8, 0, Math.PI * 2);
    ctx.arc(cx + 9, cy + 4, 8, 0, Math.PI * 2);
    ctx.arc(cx, cy - 6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2e6b2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, cy - 2);
    ctx.stroke();
    return;
  }
  // Ripe: the fruit itself, drawn to read at a glance.
  if (plot.crop === 'wheat') {
    ctx.strokeStyle = crop.ripeColor;
    ctx.lineWidth = 4;
    for (const dx of [-14, -5, 5, 14]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + 14);
      ctx.lineTo(cx + dx, cy - 12);
      ctx.stroke();
      ctx.fillStyle = crop.ripeColor;
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy - 14, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (plot.crop === 'carrot') {
    ctx.fillStyle = crop.ripeColor;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 5, cy - 2);
      ctx.lineTo(cx + dx + 5, cy - 2);
      ctx.lineTo(cx + dx, cy + 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#3f9e3a';
    ctx.lineWidth = 4;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy - 2);
      ctx.lineTo(cx + dx - 5, cy - 12);
      ctx.moveTo(cx + dx, cy - 2);
      ctx.lineTo(cx + dx + 5, cy - 12);
      ctx.stroke();
    }
  } else if (plot.crop === 'tomato') {
    ctx.fillStyle = crop.midColor;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.ripeColor;
    for (const [dx, dy] of [[-9, -3], [8, 2], [-1, 9]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (plot.crop === 'pumpkin') {
    ctx.fillStyle = crop.ripeColor;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 8);
    ctx.quadraticCurveTo(cx - 4, cy + 6, cx - 8, cy + 16);
    ctx.moveTo(cx + 8, cy - 8);
    ctx.quadraticCurveTo(cx + 4, cy + 6, cx + 8, cy + 16);
    ctx.stroke();
    ctx.fillStyle = '#3c8a34';
    ctx.fillRect(cx - 2, cy - 14, 4, 8);
  } else if (plot.crop === 'strawberry') {
    ctx.fillStyle = crop.midColor;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.ripeColor;
    for (const [dx, dy] of [[-8, -4], [7, 0], [0, 9]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 4, cy + dy - 3);
      ctx.lineTo(cx + dx + 4, cy + dy - 3);
      ctx.lineTo(cx + dx, cy + dy + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawPlot(ctx, state, patch, index, hover) {
  const r = plotRect(patch, index);
  const plot = getPlot(state, patch, index);
  ctx.fillStyle = plot.state === 'grass' ? GRASS : plot.watered ? SOIL_WET : SOIL;
  ctx.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
  if (plot.state !== 'grass') {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(r.x + 6, r.y + (r.h / 3) * i);
      ctx.lineTo(r.x + r.w - 6, r.y + (r.h / 3) * i);
      ctx.stroke();
    }
  }
  if (plot.state === 'planted' && plot.crop) {
    drawCrop(ctx, plot, r.x, r.y);
    if (plotIsRipe(plot)) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      ctx.strokeRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
    }
    if (plot.watered) {
      ctx.fillStyle = 'rgba(90,160,255,0.8)';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 12, r.y + 12, 4, 0, Math.PI * 2);
      ctx.arc(r.x + r.w - 22, r.y + 18, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (hover && hover.patch === patch && hover.index === index) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
  }
}

function drawCharacter(ctx, state) {
  const p = state.player;
  const x = p.x;
  const y = p.y;
  const swing = p.swing > 0 ? Math.sin((0.35 - p.swing) / 0.35 * Math.PI) * 0.7 : 0;
  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and overalls.
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(-9, 8, 7, 8);
  ctx.fillRect(2, 8, 7, 8);
  ctx.fillStyle = '#3a6fd8';
  rr(ctx, -11, -6, 22, 16, 5);
  ctx.fill();
  // Shirt and arms.
  ctx.fillStyle = '#e8574a';
  rr(ctx, -12, -8, 24, 10, 5);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -16, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath();
  ctx.ellipse(0, -20, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -22, 8, Math.PI, 0);
  ctx.fill();
  // The tool in hand, swinging when used.
  ctx.save();
  ctx.translate(12 * p.dir, -2);
  ctx.rotate(swing * p.dir);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 4;
  if (state.selectedTool === 'hoe') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(10, -14);
    ctx.stroke();
    ctx.fillStyle = '#b8c4cc';
    ctx.beginPath();
    ctx.moveTo(10, -14);
    ctx.lineTo(18, -10);
    ctx.lineTo(14, -4);
    ctx.closePath();
    ctx.fill();
  } else if (state.selectedTool === 'water') {
    ctx.fillStyle = '#4a90d9';
    rr(ctx, -2, -12, 16, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#4a90d9';
    ctx.beginPath();
    ctx.moveTo(14, -6);
    ctx.lineTo(22, -2);
    ctx.stroke();
    if (p.swing > 0) {
      ctx.fillStyle = 'rgba(90,160,255,0.85)';
      ctx.beginPath();
      ctx.arc(26, 4, 3, 0, Math.PI * 2);
      ctx.arc(30, 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state.selectedTool === 'sickle') {
    ctx.strokeStyle = '#c8c8c8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(8, -8, 10, -0.4, 2.2);
    ctx.stroke();
  } else if (state.selectedTool === 'seeds') {
    ctx.fillStyle = '#c89b4a';
    ctx.beginPath();
    ctx.arc(6, -6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2d06b';
    ctx.beginPath();
    ctx.arc(6, -6, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawHouse(ctx) {
  const x = 700;
  const y = 100;
  ctx.fillStyle = '#f7e3c0';
  rr(ctx, x, y + 50, 220, 110, 6);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 58);
  ctx.lineTo(x + 110, y - 6);
  ctx.lineTo(x + 230, y + 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x + 96, y + 96, 28, 64);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x + 24, y + 76, 34, 30);
  ctx.fillRect(x + 162, y + 76, 34, 30);
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Farmhouse', x + 110, y + 40);
}

function drawMarket(ctx) {
  const x = 980;
  const y = 100;
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x + 14, y + 70, 10, 90);
  ctx.fillRect(x + 216, y + 70, 10, 90);
  ctx.fillStyle = '#e8574a';
  ctx.beginPath();
  ctx.moveTo(x, y + 76);
  ctx.lineTo(x + 120, y + 30);
  ctx.lineTo(x + 240, y + 76);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 40, y + 76);
    ctx.lineTo(x + 20 + i * 40, y + 30);
    ctx.lineTo(x + 40 + i * 40, y + 76);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f7e3c0';
  rr(ctx, x + 8, y + 76, 224, 84, 6);
  ctx.fill();
  ctx.fillStyle = '#e8c33a';
  ctx.beginPath();
  ctx.arc(x + 60, y + 108, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath();
  ctx.arc(x + 110, y + 108, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef7d1a';
  ctx.beginPath();
  ctx.ellipse(x + 165, y + 110, 18, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Market — press M', x + 120, y + 52);
}

function drawPen(ctx, state, time) {
  const x = 700;
  const y = 480;
  const w = 300;
  const h = 180;
  ctx.fillStyle = '#c8a86a';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  for (let i = 1; i < 6; i += 1) {
    ctx.moveTo(x + (w / 6) * i, y);
    ctx.lineTo(x + (w / 6) * i, y + h);
  }
  ctx.stroke();
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Chicken Pen', x + w / 2, y - 8);
  for (let i = 0; i < state.chickens; i += 1) {
    const cx = x + 50 + i * 62 + Math.sin(time * 0.7 + i * 2) * 12;
    const cy = y + 60 + (i % 2) * 70 + Math.cos(time * 0.5 + i) * 8;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 12, cy - 10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8742a';
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy - 11);
    ctx.lineTo(cx + 24, cy - 8);
    ctx.lineTo(cx + 18, cy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath();
    ctx.arc(cx + 12, cy - 17, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < state.eggsOnGround; i += 1) {
    const ex = x + 30 + i * 26;
    const ey = y + h - 24;
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c8b89a';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawPond(ctx, time) {
  ctx.fillStyle = '#5aa8d8';
  ctx.beginPath();
  ctx.ellipse(1140, 540, 90, 60, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const r = 20 + ((time * 12 + i * 25) % 60);
    ctx.beginPath();
    ctx.ellipse(1140, 540, r, r * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Pond', 1140, 470);
}

function drawCrow(ctx, state) {
  if (!state.crow) return;
  const r = plotRect(state.crow.patch, state.crow.index);
  const cx = r.x + TILE / 2;
  const cy = r.y + TILE / 2 - 6;
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 10, cy - 7, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath();
  ctx.moveTo(cx + 15, cy - 8);
  ctx.lineTo(cx + 21, cy - 5);
  ctx.lineTo(cx + 15, cy - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e23b2e';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', cx, cy - 22);
}

function drawRain(ctx, state, time) {
  if (state.weather !== 'rain' && state.weather !== 'storm') return;
  ctx.strokeStyle = 'rgba(180,210,255,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i += 1) {
    const x = (i * 53 + time * 320) % VIEW_W;
    const y = (i * 97 + time * 520) % VIEW_H;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 14);
    ctx.stroke();
  }
}

function clockText(state) {
  const mins = Math.floor((state.dayTime / DAY_SECONDS) * 16 * 60);
  const hh = 6 + Math.floor(mins / 60);
  const mm = mins % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function drawHud(ctx, state, ui) {
  ctx.fillStyle = 'rgba(24, 60, 24, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const season = seasonOf(state.day);
  ctx.fillText(`Day ${state.day} · ${season} ${dayInSeason(state.day)}/${7}`, 16, 22);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffd94d';
  const weather = WEATHER[state.weather];
  ctx.fillText(`${weather.name} ${state.weather === 'rain' ? '☂' : state.weather === 'storm' ? '⚡' : state.weather === 'cloudy' ? '☁' : '☀'} · ${clockText(state)}`, 16, 46);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`$${state.money}`, 330, 32);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#fff8e7';
  const seedsText = CROP_ORDER.map((k) => `${CROPS[k].name}×${state.seeds[k] || 0}`).join('  ');
  ctx.fillText(`Seeds: ${seedsText}`, 470, 22);
  ctx.fillText(`Harvest: ${CROP_ORDER.map((k) => `${CROPS[k].name}×${state.harvest[k] || 0}`).join('  ')} · Eggs×${state.eggs}`, 470, 46);
  button(ctx, ui, 'sleep', 1060, 12, 96, 40, 'Sleep ⏾');
  button(ctx, ui, 'mute', 1168, 12, 48, 40, state.muted ? '🔇' : '🔊', { font: 18 });
  button(ctx, ui, 'help', 1224, 12, 40, 40, '?');
}

function drawToolbar(ctx, state, ui) {
  const y = VIEW_H - 72;
  ctx.fillStyle = 'rgba(24, 60, 24, 0.92)';
  ctx.fillRect(0, y, VIEW_W, 72);
  let x = 16;
  for (const tool of TOOLS) {
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#ffb84d' : '#fff8e7';
    rr(ctx, x, y + 10, 108, 52, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#7a4a00' : 'rgba(0,0,0,0.25)';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    ctx.fillStyle = '#4a2f10';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${tool.key} ${tool.name}`, x + 54, y + 28);
    ctx.font = '11px sans-serif';
    ctx.fillText(tool.hint, x + 54, y + 46);
    ui.buttons.push({ id: `tool:${tool.id}`, x, y: y + 10, w: 108, h: 52 });
    x += 116;
  }
  // Seed picker.
  const crop = CROPS[state.selectedCrop];
  ctx.fillStyle = '#fff8e7';
  rr(ctx, x, y + 10, 200, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Seed: ${crop.name} ×${state.seeds[state.selectedCrop] || 0}`, x + 100, y + 28);
  ctx.font = '11px sans-serif';
  ctx.fillText('Q to change seed', x + 100, y + 46);
  ui.buttons.push({ id: 'seedcycle', x, y: y + 10, w: 200, h: 52 });
  x += 208;
  button(ctx, ui, 'shop', x, y + 10, 110, 52, '🛒 Shop (B)');
  x += 118;
  button(ctx, ui, 'market', x, y + 10, 110, 52, '🧺 Sell (M)');
  ctx.fillStyle = '#cfe8b8';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · Space use tool · Enter sleep', x + 122, y + 36);
}

function drawShop(ctx, state, ui) {
  panel(ctx, 240, 90, 800, 600);
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Seed Shop', 640, 130);
  ctx.font = '16px sans-serif';
  ctx.fillText(`Money: $${state.money}`, 640, 158);
  button(ctx, ui, 'shop:seeds', 300, 176, 120, 36, 'Seeds', { color: state.shopTab === 'seeds' ? '#ffb84d' : '#e8dcc0' });
  button(ctx, ui, 'shop:upgrades', 430, 176, 140, 36, 'Upgrades', { color: state.shopTab === 'upgrades' ? '#ffb84d' : '#e8dcc0' });
  let y = 230;
  if (state.shopTab === 'seeds') {
    for (const key of CROP_ORDER) {
      const crop = CROPS[key];
      ctx.fillStyle = '#4a2f10';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${crop.name} — $${crop.seedPrice}`, 290, y);
      ctx.font = '14px sans-serif';
      ctx.fillStyle = '#6b5a3a';
      ctx.fillText(crop.description, 290, y + 22);
      ctx.fillStyle = '#4a2f10';
      ctx.font = '16px sans-serif';
      ctx.fillText(`Owned: ${state.seeds[key] || 0}`, 700, y + 8);
      button(ctx, ui, `buy:${key}`, 850, y - 16, 120, 36, `Buy $${crop.seedPrice}`, { disabled: state.money < crop.seedPrice });
      y += 56;
    }
  } else {
    for (const id of Object.keys(UPGRADES)) {
      const up = UPGRADES[id];
      const owned = id === 'chicken' ? state.chickens >= 4 : (id === 'land' ? state.hasLand : id === 'bigcan' ? state.hasBigCan : id === 'goldhoe' ? state.hasGoldHoe : state.hasScarecrow);
      ctx.fillStyle = '#4a2f10';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${up.name} — $${up.price}`, 290, y);
      ctx.font = '14px sans-serif';
      ctx.fillStyle = '#6b5a3a';
      ctx.fillText(up.description, 290, y + 22);
      const label = owned ? (id === 'chicken' ? `Hens: ${state.chickens}/4` : 'Owned ✓') : `Buy $${up.price}`;
      button(ctx, ui, `up:${id}`, 850, y - 16, 120, 36, label, { disabled: owned || state.money < up.price });
      y += 56;
    }
  }
  button(ctx, ui, 'close', 580, 636, 120, 40, 'Close');
}

function drawMarket(ctx, state, ui) {
  panel(ctx, 280, 110, 720, 520);
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Market Stall', 640, 152);
  ctx.font = '16px sans-serif';
  ctx.fillText(`Money: $${state.money}`, 640, 180);
  let y = 220;
  for (const key of CROP_ORDER) {
    const crop = CROPS[key];
    const n = state.harvest[key] || 0;
    ctx.fillStyle = '#4a2f10';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name}`, 330, y);
    ctx.font = '16px sans-serif';
    ctx.fillText(`×${n}  ·  $${crop.sellPrice} each`, 560, y);
    button(ctx, ui, `sell:${key}`, 830, y - 16, 110, 36, 'Sell', { disabled: n <= 0 });
    y += 52;
  }
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Eggs', 330, y);
  ctx.font = '16px sans-serif';
  ctx.fillText(`×${state.eggs}  ·  $3 each`, 560, y);
  button(ctx, ui, 'sell:egg', 830, y - 16, 110, 36, 'Sell', { disabled: state.eggs <= 0 });
  y += 62;
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`Sell everything for $${inventoryValue(state)}`, 330, y + 8);
  button(ctx, ui, 'sellall', 830, y - 10, 110, 36, 'Sell All', { disabled: inventoryValue(state) <= 0 });
  button(ctx, ui, 'close', 580, 576, 120, 40, 'Close');
}

function drawDayEnd(ctx, state, ui) {
  const s = state.lastSummary || { grew: 0, ripened: 0, eggs: 0, crow: false, stormHit: false, rained: false };
  panel(ctx, 340, 150, 600, 440);
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${state.day - 1} complete`, 640, 200);
  ctx.font = '17px sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    `${s.grew} crops grew a little`,
    `${s.ripened} crops ripened and are ready`,
    `${s.eggs} fresh eggs laid in the pen`,
  ];
  if (s.rained) lines.push('Rain fell and watered every plot');
  if (s.crow) lines.push('A crow landed on a crop — shoo it away!');
  if (s.stormHit) lines.push('The storm withered one crop');
  let y = 250;
  for (const line of lines) {
    ctx.fillText(`• ${line}`, 390, y);
    y += 34;
  }
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Tomorrow: ${WEATHER[state.weather].name} · Day ${state.day} of ${28} · ${seasonOf(state.day)}`, 640, y + 20);
  button(ctx, ui, 'nextday', 540, 500, 200, 44, 'Start Day ' + state.day);
}

function drawFestival(ctx, state, ui) {
  panel(ctx, 300, 120, 680, 520);
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌻 Harvest Festival 🌻', 640, 168);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#b8860b';
  ctx.fillText(state.festivalTitle || 'Sprout', 640, 208);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#4a2f10';
  ctx.textAlign = 'left';
  const lines = [
    `Money on hand: $${state.money}`,
    `Total earned all year: $${state.totalEarned}`,
    `Crops planted: ${state.totalPlanted}`,
    `Crops harvested: ${state.totalHarvested}`,
    `Hens: ${state.chickens} · Eggs in store: ${state.eggs}`,
  ];
  let y = 260;
  for (const line of lines) {
    ctx.fillText(`• ${line}`, 380, y);
    y += 34;
  }
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#6b5a3a';
  ctx.textAlign = 'center';
  ctx.fillText('The year is over — but the farm keeps growing.', 640, y + 16);
  button(ctx, ui, 'continue', 470, 540, 160, 44, 'Keep Farming');
  button(ctx, ui, 'newgame', 660, 540, 160, 44, 'New Game');
}

function drawTitle(ctx, state, ui, hasSaveGame) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sunny Furrow Farm', 640, 220);
  ctx.fillStyle = '#fff8e7';
  ctx.font = '22px sans-serif';
  ctx.fillText('Till the soil, plant the seeds, water the rows — and sell the harvest.', 640, 262);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffb84d';
  ctx.fillText('Press ENTER to start', 640, 330);
  if (hasSaveGame) {
    ctx.fillStyle = '#fff8e7';
    ctx.font = '18px sans-serif';
    ctx.fillText('or press C to continue your saved farm', 640, 362);
  }
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#e8f2d8';
  const lines = [
    'WASD / arrows — walk   ·   Space or click — use tool',
    '1-5 — choose tool   ·   Q — change seed   ·   B — shop   ·   M — market',
    'Enter — sleep and end the day   ·   P — pause   ·   U — mute',
  ];
  let y = 430;
  for (const line of lines) {
    ctx.fillText(line, 640, y);
    y += 30;
  }
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText('A 28-day year through four seasons. Reach the Harvest Festival and earn your farmer rank!', 640, y + 16);
  button(ctx, ui, 'start', 560, 560, 160, 48, 'Start Farming');
}

function drawHelp(ctx, state, ui) {
  panel(ctx, 260, 90, 760, 600);
  ctx.fillStyle = '#4a2f10';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to Farm', 640, 132);
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    '1. Hoe grass to till soil, then plant a seed on it.',
    '2. Water planted tiles every day — watered crops grow twice as fast.',
    '3. Rain waters everything for free. A storm may wither one crop.',
    '4. Harvest ripe crops with the sickle, then sell them at the Market.',
    '5. Buy more seeds and upgrades at the Shop. Chickens lay an egg a day.',
    '6. Crows steal growth — click one to shoo it, or buy a Scarecrow.',
    '',
    'Crops and their seasons:',
    'Wheat — any season, fast and cheap.   Carrot — Spring & Autumn.',
    'Tomato — Summer only.   Pumpkin — Autumn only.   Strawberry — Summer.',
    'Out-of-season crops grow half as fast.',
    '',
    'Sleep (Enter) ends the day. After Day 28 comes the Harvest Festival.',
  ];
  let y = 176;
  for (const line of lines) {
    ctx.fillText(line, 300, y);
    y += 30;
  }
  button(ctx, ui, 'close', 580, 636, 120, 40, 'Close');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused — press P to continue', 640, 400);
}

export function render(ctx, state, ui, time, hasSaveGame) {
  ui.buttons = [];
  ui.mouseX = ui.mouseX || 0;
  ui.mouseY = ui.mouseY || 0;
  // Grass with a soft checker of mown stripes.
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = GRASS_DARK;
  for (let i = 0; i < 8; i += 1) {
    if (i % 2 === 0) ctx.fillRect(0, HUD_H + i * 90, VIEW_W, 90);
  }
  // Dirt path from the house to the field.
  ctx.fillStyle = PATH;
  ctx.fillRect(624, 200, 76, 300);
  ctx.fillRect(624, 470, 76, 30);
  // Decorative trees and flowers on the grass edges.
  const trees = [[30, 700], [660, 700], [1240, 700], [660, 60], [30, 60]];
  for (const [tx, ty] of trees) {
    ctx.fillStyle = '#5b3a1e';
    ctx.fillRect(tx - 4, ty, 8, 18);
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.arc(tx, ty - 12, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#43a047';
    ctx.beginPath();
    ctx.arc(tx - 8, ty - 20, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  const flowers = [[660, 400], [1200, 400], [380, 690], [1080, 690], [660, 330]];
  const petalColors = ['#ff8fb3', '#ffd94d', '#fff', '#c58bff'];
  flowers.forEach(([fx, fy], i) => {
    ctx.fillStyle = petalColors[i % petalColors.length];
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8742a';
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  // The plots.
  const hover = ui.hoverPlot || null;
  for (let i = 0; i < state.plots.length; i += 1) drawPlot(ctx, state, 0, i, hover);
  if (state.hasLand) {
    for (let i = 0; i < state.plots2.length; i += 1) drawPlot(ctx, state, 1, i, hover);
  }
  // A locked second field hint.
  if (!state.hasLand) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(FIELD2_X, FIELD2_Y, FIELD2_COLS * TILE, FIELD2_ROWS * TILE);
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('New Field — buy in the Shop ($60)', FIELD2_X + (FIELD2_COLS * TILE) / 2, FIELD2_Y + 70);
  }

  drawHouse(ctx);
  drawMarket(ctx);
  drawPen(ctx, state, time);
  drawPond(ctx, time);
  drawCrow(ctx, state);
  drawCharacter(ctx, state);
  drawRain(ctx, state, time);

  // Message toast.
  if (state.message && state.messageTime > 0) {
    ctx.fillStyle = 'rgba(24, 60, 24, 0.85)';
    const w = ctx.measureText(state.message).width + 32;
    rr(ctx, (VIEW_W - w) / 2, HUD_H + 10, w, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.message, VIEW_W / 2, HUD_H + 29);
  }

  drawHud(ctx, state, ui);
  drawToolbar(ctx, state, ui);

  if (state.screen === 'title') drawTitle(ctx, state, ui, hasSaveGame);
  else if (state.screen === 'shop') drawShop(ctx, state, ui);
  else if (state.screen === 'market') drawMarket(ctx, state, ui);
  else if (state.screen === 'dayend') drawDayEnd(ctx, state, ui);
  else if (state.screen === 'festival') drawFestival(ctx, state, ui);
  else if (state.screen === 'help') drawHelp(ctx, state, ui);
  else if (state.screen === 'paused') drawPaused(ctx);
}
