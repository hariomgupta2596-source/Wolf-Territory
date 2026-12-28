export const WORLD_RADIUS = 142;
export const SAVE_STORAGE_KEY = "wolf_territory_rpg_v3";

export const WEATHER_TYPES = [
  { id: "clear", label: "Crisp Daylight", wind: 0.35, fogDensity: 0.0038 },
  { id: "sunrise", label: "Golden Sunset", wind: 0.25, fogDensity: 0.0048 },
  { id: "storm", label: "Approaching Storm", wind: 0.85, fogDensity: 0.0064 },
  { id: "night", label: "Moonlit Night", wind: 0.45, fogDensity: 0.0055 },
];

export const WOLF_BREEDS = [
  {
    id: "timber",
    name: "Timber Gray Wolf",
    title: "Valley Stalker",
    desc: "Balanced pack hunter with thick silver-gray pelt adapted for pine ridges and long chases.",
    primary: 0x626b78,
    secondary: 0xd9dfe6,
    dark: 0x262b33,
    eye: 0xf4bd48,
    auraColor: 0x000000,
    portrait: "assets/photos/wolf/Canis-lupus-lupus-portrait-01.jpg",
    bonus: "+5% Base Speed",
  },
  {
    id: "frost",
    name: "Frost Wolf",
    title: "Glacier Scarred",
    desc: "Frost wolves' coat has scars created by the touch of ice that make them exude a cold aura.",
    primary: 0x7e99b5,
    secondary: 0xe6f3ff,
    dark: 0x243b54,
    eye: 0x4de3ff,
    auraColor: 0x4de3ff,
    portrait: "assets/photos/wolf/Arctic-Wolf-Canis-lupus-arctos-2.jpg",
    bonus: "+12% Frost Skill Power",
  },
  {
    id: "dhole",
    name: "Crimson Dhole",
    title: "Canyon Fang",
    desc: "Fierce russet coat built for relentless flanking attacks and rapid pounces.",
    primary: 0x9c4d2e,
    secondary: 0xf0d6b8,
    dark: 0x3b1b12,
    eye: 0xffb83d,
    auraColor: 0xff8b3d,
    portrait: "assets/photos/wolf/Iberian-Wolf-AdF-001.jpg",
    bonus: "+10% Claw Attack",
  },
  {
    id: "shadow",
    name: "Obsidian Shadow",
    title: "Nightfang",
    desc: "Pitch-black night coat gleaming with amber eyes, dreaded across Whispering Ravine.",
    primary: 0x262830,
    secondary: 0x5c6270,
    dark: 0x101116,
    eye: 0xff4c4c,
    auraColor: 0x8f4dff,
    portrait: "assets/photos/wolf/Black-and-grey-wolf-female-from-Druid-pack-Half-Black-walking-in-snow.jpg",
    bonus: "+10% Defense & Dash",
  },
  {
    id: "silver_alpha",
    name: "Silver Alpha",
    title: "Mighty Wolf",
    desc: "Regal pale-silver alpha coat radiating sovereign pack authority and golden light.",
    primary: 0xb7c0cc,
    secondary: 0xf6f8fb,
    dark: 0x424a56,
    eye: 0xffe066,
    auraColor: 0xf4c452,
    portrait: "assets/photos/wolf/Canis-lupus-arctos-howling.jpg",
    bonus: "+8% All Combat Stats",
  },
];

export const SKILL_DEFS = [
  {
    id: "claw",
    name: "Claw Slash",
    keyHint: "F / Click",
    type: "Basic",
    cooldown: 0.48,
    desc: "Rapid multi-claw strike in front of your wolf. Scales directly with Attack & Claw rank.",
    costCoins: 80,
  },
  {
    id: "frost_bite",
    name: "Frost Bite",
    keyHint: "Q / 1",
    type: "Elemental",
    cooldown: 4.5,
    desc: "Chilling jaw snap that deals heavy elemental damage and slows prey/rivals by 50% for 4s.",
    costCoins: 140,
  },
  {
    id: "healing_totem",
    name: "Healing Totem",
    keyHint: "E / 2",
    type: "Pack Aura",
    cooldown: 11.0,
    desc: "Summons an emerald nature totem for 6s restoring HP & Hydration to you and packmates (also Drinks by river).",
    costCoins: 150,
  },
  {
    id: "thunder_storm",
    name: "Thunder Strike",
    keyHint: "R / 3",
    type: "Area",
    cooldown: 8.5,
    desc: "Calls lightning upon the pack's foes, blasting all nearby enemies within 7.5m.",
    costCoins: 180,
  },
  {
    id: "shadow_dash",
    name: "Dash Surge",
    keyHint: "Space",
    type: "Mobility",
    cooldown: 3.4,
    maxCharges: 2,
    desc: "Holds up to 2 charges. Surge forward with brief invulnerability to evade telegraphed hits.",
    costCoins: 120,
  },
];

export const RANKS = [
  { minLevel: 1, title: "Young Pup" },
  { minLevel: 2, title: "Trail Runner" },
  { minLevel: 4, title: "Pack Hunter" },
  { minLevel: 6, title: "Mighty Wolf" },
  { minLevel: 8, title: "Ridge Warden" },
  { minLevel: 10, title: "Sovereign Alpha" },
];

export const ITEMS_META = {
  venison: {
    id: "venison",
    name: "Hearty Venison",
    desc: "Restores +160 HP and +34 Satiety.",
    hp: 160,
    satiety: 34,
    water: 0,
    fury: 0,
  },
  hare_meat: {
    id: "hare_meat",
    name: "Tender Hare",
    desc: "Restores +85 HP and +22 Satiety.",
    hp: 85,
    satiety: 22,
    water: 0,
    fury: 0,
  },
  silver_herb: {
    id: "silver_herb",
    name: "Silverleaf Herb",
    desc: "Restores +220 HP and +15 Hydration.",
    hp: 220,
    satiety: 6,
    water: 15,
    fury: 0,
  },
  alpha_talisman: {
    id: "alpha_talisman",
    name: "Moonfang Charm",
    desc: "Restores +120 HP and triggers 10s Pack Fury (+35% DMG).",
    hp: 120,
    satiety: 0,
    water: 0,
    fury: 10,
  },
};

export const LANDMARKS = [
  { id: "ancient_pine", name: "Elder Pine Sanctuary", x: -24, z: 18, radius: 13, xp: 60, coins: 40 },
  { id: "silver_ford", name: "Silver River Ford", x: 16, z: 6, radius: 14, xp: 75, coins: 50 },
  { id: "sunlit_meadow", name: "Sunlit Clover Meadow", x: 52, z: -36, radius: 16, xp: 90, coins: 65 },
  { id: "whispering_hollow", name: "Whispering Ravine", x: -58, z: -42, radius: 15, xp: 110, coins: 80 },
  { id: "moonlight_crag", name: "Moonlight Crag", x: 68, z: 58, radius: 16, xp: 140, coins: 120 },
];

export const DOMINATION_BEACONS = [
  { id: "beacon_north", name: "North Pine Beacon", x: -12, z: -42, radius: 9 },
  { id: "beacon_ford", name: "Silver Ford Beacon", x: 15, z: 4, radius: 9 },
  { id: "beacon_crag", name: "East Ridge Beacon", x: 48, z: 42, radius: 9 },
];

export const HERB_SPOTS = [
  { id: "herb_1", x: -14, z: 32 },
  { id: "herb_2", x: 36, z: -22 },
  { id: "herb_3", x: 58, z: -48 },
  { id: "herb_4", x: -46, z: -18 },
  { id: "herb_5", x: 26, z: 46 },
  { id: "herb_6", x: -72, z: 22 },
];

export const PREY_ARCHETYPES = [
  { type: "hare", label: "Mountain Hare", count: 5, maxHp: 90, speed: 9.2, xp: 35, coins: 18, loot: "hare_meat", territory: 3 },
  { type: "deer", label: "White-Tail Stag", count: 5, maxHp: 210, speed: 8.6, xp: 75, coins: 35, loot: "venison", territory: 6 },
  { type: "boar", label: "Tusked Wild Boar", count: 3, maxHp: 320, speed: 6.4, xp: 115, coins: 55, loot: "venison", territory: 9, counterDamage: 32 },
  { type: "bison", label: "Highland Bison", count: 2, maxHp: 560, speed: 5.8, xp: 195, coins: 95, loot: "venison", territory: 14, counterDamage: 46, isElite: true },
  { type: "bear", label: "Grizzly Matriarch", count: 1, maxHp: 780, speed: 6.8, xp: 290, coins: 145, gems: 3, loot: "alpha_talisman", territory: 18, counterDamage: 62, isElite: true },
];

export const RIVAL_SPECS = [
  { id: "rival_1", name: "Ashen Scavenger", isBoss: false, x: -56, z: -38, maxHp: 280, damage: 34, speed: 7.4, xp: 120, coins: 65, territory: 12 },
  { id: "rival_2", name: "Ironjaw Stalker", isBoss: false, x: 46, z: 44, maxHp: 360, damage: 42, speed: 7.8, xp: 155, coins: 85, territory: 15 },
  { id: "rival_boss", name: "Redfang Alpha", isBoss: true, x: 72, z: 62, maxHp: 820, damage: 64, speed: 8.2, xp: 340, coins: 220, gems: 5, territory: 25 },
];

export const QUEST_DEFS = [
  {
    id: "q_first_howl",
    title: "Voice of the Pack",
    desc: "Raise your snout to call the pack and claim a territory post.",
    goal: 2,
    xp: 90,
    coins: 75,
    gems: 2,
    territory: 8,
  },
  {
    id: "q_hunt_prey",
    title: "Hunt the Valley",
    desc: "Hunt 3 wild prey using Claw Slash, Frost Bite, and Thunder Strike.",
    goal: 3,
    xp: 140,
    coins: 120,
    gems: 3,
    territory: 10,
  },
  {
    id: "q_explore_valley",
    title: "Scout All Ridges",
    desc: "Discover 4 landmarks across Silver River and Moonlight Crag.",
    goal: 4,
    xp: 180,
    coins: 160,
    gems: 4,
    territory: 12,
  },
  {
    id: "q_defeat_alpha",
    title: "Crown of Redfang Alpha",
    desc: "Challenge and defeat Redfang Alpha at Moonlight Crag.",
    goal: 1,
    xp: 320,
    coins: 300,
    gems: 8,
    territory: 22,
  },
];

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerpAngle(current, target, alpha) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export function riverXAt(z) {
  return Math.sin(z * 0.032) * 18 + Math.cos(z * 0.015) * 6 + 14;
}

export function distanceToRiver(x, z) {
  return Math.abs(x - riverXAt(z));
}

export function getTerrainHeight(x, z) {
  const rx = riverXAt(z);
  const riverDist = Math.abs(x - rx);
  const ridge =
    Math.sin(x * 0.032) * Math.cos(z * 0.031) * 3.1 +
    Math.sin((x + z) * 0.055) * 1.15 +
    Math.cos(x * 0.095 - z * 0.075) * 0.45;
  const distFromCenter = Math.hypot(x, z);
  const outerRim = Math.max(0, (distFromCenter - 84) * 0.24);
  const channelCut = Math.exp(-Math.pow(riverDist / 7.5, 2)) * 2.9;
  return ridge + outerRim - channelCut;
}

export function getRegionName(x, z) {
  if (distanceToRiver(x, z) < 12) return "Silver Riverbank";
  if (x > 35 && z > 30) return "Moonlight Crag";
  if (x > 25 && z < -15) return "Sunlit Clover Meadow";
  if (x < -30 && z < -15) return "Whispering Ravine";
  if (x < 0 && z > 0) return "Elder Pine Sanctuary";
  return "Whispering Grove";
}

export function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
