// Sunny Furrow Farm — screenshot scenes.
// Each function stages the game into a readable moment for a screenshot:
// the title, a farm in full growth, planting and watering, a ripe
// harvest, and the end-of-year festival. Tests and the screenshot
// driver call these through window.__shots.

import { CROPS } from './config.js';
import { newGame } from './state.js';

function plantPlot(state, patch, index, crop, growth, watered) {
  const plots = patch === 1 ? state.plots2 : state.plots;
  const plot = plots[index];
  plot.state = 'planted';
  plot.crop = crop;
  plot.growth = growth;
  plot.watered = watered;
  plot.withered = false;
}

function tillPlot(state, patch, index) {
  const plots = patch === 1 ? state.plots2 : state.plots;
  plots[index].state = 'tilled';
}

export function installShots(hooks) {
  const scenes = {
    title() {
      const s = newGame();
      s.screen = 'title';
      hooks.setState(s);
    },
    // A farm in full growth: crops at every stage, some watered, the
    // farmer mid-field with the hoe, day 3 of Summer.
    farm() {
      const s = newGame();
      s.screen = 'play';
      s.day = 10;
      s.money = 128;
      s.seeds = { wheat: 6, carrot: 4, tomato: 3, pumpkin: 2, strawberry: 1 };
      s.harvest = { wheat: 2, carrot: 1, tomato: 0, pumpkin: 0, strawberry: 0 };
      s.eggs = 3;
      for (let i = 0; i < 8; i += 1) tillPlot(s, 0, i);
      plantPlot(s, 0, 0, 'wheat', 0, true);
      plantPlot(s, 0, 1, 'wheat', 1, true);
      plantPlot(s, 0, 2, 'wheat', 3, false);
      plantPlot(s, 0, 3, 'carrot', 1, true);
      plantPlot(s, 0, 4, 'carrot', 2, false);
      plantPlot(s, 0, 5, 'tomato', 2, true);
      plantPlot(s, 0, 6, 'tomato', 4, false);
      plantPlot(s, 0, 7, 'pumpkin', 3, true);
      for (let i = 8; i < 16; i += 1) tillPlot(s, 0, i);
      plantPlot(s, 0, 8, 'strawberry', 1, true);
      plantPlot(s, 0, 9, 'strawberry', 4, false);
      plantPlot(s, 0, 10, 'wheat', 2, true);
      plantPlot(s, 0, 11, 'carrot', 3, true);
      s.player.x = 340;
      s.player.y = 300;
      s.selectedTool = 'hoe';
      s.dayTime = 30;
      hooks.setState(s);
    },
    // Planting and watering: fresh rows, the can in hand.
    plant() {
      const s = newGame();
      s.screen = 'play';
      s.day = 4;
      s.money = 86;
      s.seeds = { wheat: 8, carrot: 5, tomato: 2, pumpkin: 0, strawberry: 0 };
      for (let i = 0; i < 16; i += 1) tillPlot(s, 0, i);
      plantPlot(s, 0, 0, 'wheat', 0, true);
      plantPlot(s, 0, 1, 'wheat', 0, true);
      plantPlot(s, 0, 2, 'wheat', 1, false);
      plantPlot(s, 0, 3, 'carrot', 0, true);
      plantPlot(s, 0, 4, 'carrot', 1, false);
      plantPlot(s, 0, 8, 'tomato', 0, true);
      plantPlot(s, 0, 9, 'tomato', 0, false);
      s.player.x = 300;
      s.player.y = 260;
      s.selectedTool = 'water';
      s.selectedCrop = 'carrot';
      s.dayTime = 20;
      hooks.setState(s);
    },
    // A ripe harvest: pumpkins and tomatoes ready, the sickle in hand,
    // and a full basket to sell.
    harvest() {
      const s = newGame();
      s.screen = 'play';
      s.day = 18;
      s.money = 342;
      s.seeds = { wheat: 2, carrot: 2, tomato: 1, pumpkin: 1, strawberry: 0 };
      s.harvest = { wheat: 4, carrot: 3, tomato: 2, pumpkin: 1, strawberry: 0 };
      s.eggs = 5;
      for (let i = 0; i < 16; i += 1) tillPlot(s, 0, i);
      plantPlot(s, 0, 0, 'pumpkin', CROPS.pumpkin.stages, false);
      plantPlot(s, 0, 1, 'pumpkin', CROPS.pumpkin.stages, false);
      plantPlot(s, 0, 2, 'tomato', CROPS.tomato.stages, false);
      plantPlot(s, 0, 3, 'tomato', CROPS.tomato.stages, true);
      plantPlot(s, 0, 4, 'wheat', CROPS.wheat.stages, false);
      plantPlot(s, 0, 5, 'carrot', CROPS.carrot.stages, false);
      plantPlot(s, 0, 8, 'wheat', 2, true);
      plantPlot(s, 0, 9, 'carrot', 1, false);
      s.hasLand = true;
      plantPlot(s, 1, 0, 'pumpkin', CROPS.pumpkin.stages, false);
      plantPlot(s, 1, 1, 'wheat', CROPS.wheat.stages, false);
      s.player.x = 300;
      s.player.y = 300;
      s.selectedTool = 'sickle';
      s.dayTime = 55;
      hooks.setState(s);
    },
    // The Harvest Festival after Day 28.
    festival() {
      const s = newGame();
      s.screen = 'festival';
      s.day = 29;
      s.money = 912;
      s.totalEarned = 1480;
      s.totalPlanted = 64;
      s.totalHarvested = 41;
      s.chickens = 3;
      s.eggs = 4;
      s.festivalTitle = 'Master Farmer';
      hooks.setState(s);
    },
  };
  window.__shots = scenes;
  return scenes;
}
