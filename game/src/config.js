// Sunny Furrow Farm — game configuration.
// Every number the game balances on lives here: crops, seasons, prices,
// upgrades, the field layout and the day clock. Nothing here is copied
// from any other game; the names, values and layout are this game's own.

export const GAME_TITLE = 'Sunny Furrow Farm';
export const BOUNTY_SLUG = 'best-farming-game-20261210-0800';

// Canvas size. The game is drawn at exactly this size.
export const VIEW_W = 1280;
export const VIEW_H = 800;

// The top HUD bar.
export const HUD_H = 64;

// Field layout: the tilled plots the player farms.
export const TILE = 72;
export const FIELD_COLS = 8;
export const FIELD_ROWS = 5;
export const FIELD_X = 48;
export const FIELD_Y = 108;
// Extra plots bought with the Land upgrade sit in a second patch.
export const FIELD2_COLS = 4;
export const FIELD2_ROWS = 2;
export const FIELD2_X = 48;
export const FIELD2_Y = 500;

// How long a day lasts in real seconds before the sun sets on its own.
export const DAY_SECONDS = 100;
// Days in one season, seasons in one year.
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 28;

// A crop's growth is measured in points. A watered tile earns 1 point a
// day, a dry tile half a point. A crop is ready when its points reach the
// total of its stages.
export const CROPS = {
  wheat: {
    name: 'Wheat', seedPrice: 2, sellPrice: 6, stages: 3,
    seasons: ['Spring', 'Summer', 'Autumn', 'Winter'],
    sproutColor: '#7ec850', midColor: '#e8c33a', ripeColor: '#d9a41f',
    seedColor: '#f2d06b', description: 'Hardy and fast. Grows in any season.',
  },
  carrot: {
    name: 'Carrot', seedPrice: 4, sellPrice: 11, stages: 3,
    seasons: ['Spring', 'Autumn'],
    sproutColor: '#5fb84a', midColor: '#3f9e3a', ripeColor: '#e8742a',
    seedColor: '#f2a65e', description: 'Sweet roots. Best in Spring and Autumn.',
  },
  tomato: {
    name: 'Tomato', seedPrice: 6, sellPrice: 18, stages: 4,
    seasons: ['Summer'],
    sproutColor: '#4da34d', midColor: '#2f8f3a', ripeColor: '#e23b2e',
    seedColor: '#f28b7a', description: 'Sun-lover. Only really thrives in Summer.',
  },
  pumpkin: {
    name: 'Pumpkin', seedPrice: 10, sellPrice: 30, stages: 4,
    seasons: ['Autumn'],
    sproutColor: '#5da24a', midColor: '#3c8a34', ripeColor: '#ef7d1a',
    seedColor: '#f7b267', description: 'Big and slow. The Autumn showpiece.',
  },
  strawberry: {
    name: 'Strawberry', seedPrice: 15, sellPrice: 22, stages: 4,
    seasons: ['Summer'],
    sproutColor: '#57b24e', midColor: '#2e8f3e', ripeColor: '#e83e6b',
    seedColor: '#f27ba0', description: 'Delicate and pricey. A Summer treat.',
  },
};

export const CROP_ORDER = ['wheat', 'carrot', 'tomato', 'pumpkin', 'strawberry'];
export const EGG_PRICE = 3;

// Tools, in toolbar order. Keys 1-5 select them.
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', hint: 'Till grass into soil' },
  { id: 'seeds', name: 'Seeds', key: '2', hint: 'Plant the chosen seed' },
  { id: 'water', name: 'Watering Can', key: '3', hint: 'Water a planted tile' },
  { id: 'sickle', name: 'Sickle', key: '4', hint: 'Harvest a ripe crop' },
  { id: 'hand', name: 'Hand', key: '5', hint: 'Collect eggs, shoo crows' },
];

// Upgrades sold in the seed shop.
export const UPGRADES = {
  land: { name: 'New Field', price: 60, description: 'Opens 8 more plots by the pond.' },
  bigcan: { name: 'Big Watering Can', price: 50, description: 'Waters a 3x3 patch at once.' },
  goldhoe: { name: 'Golden Hoe', price: 80, description: 'Tills a 3x3 patch at once.' },
  scarecrow: { name: 'Scarecrow', price: 40, description: 'Crows never land on your farm.' },
  chicken: { name: 'Chicken', price: 25, description: 'Lays one egg a day. Up to 4 hens.' },
};

export const START_MONEY = 40;
export const START_SEEDS = { wheat: 3, carrot: 2, tomato: 0, pumpkin: 0, strawberry: 0 };

// Festival ranks at the end of Day 28, by money on hand.
export const FESTIVAL_RANKS = [
  { min: 1500, title: 'Legend of the Valley' },
  { min: 800, title: 'Master Farmer' },
  { min: 300, title: 'Green Thumb' },
  { min: 0, title: 'Sprout' },
];

// Weather rolled each morning.
export const WEATHER = {
  sunny: { name: 'Sunny', weight: 55, sky: '#8fd0f0' },
  rain: { name: 'Rainy', weight: 25, sky: '#7fa8c8' },
  cloudy: { name: 'Cloudy', weight: 15, sky: '#a8b8c8' },
  storm: { name: 'Storm', weight: 5, sky: '#6e7f92' },
};
