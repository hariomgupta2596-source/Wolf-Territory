export const WORLD_RADIUS = 260;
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
  {
    id: "moonlight_spirit",
    name: "Moonlight Spirit",
    title: "Astral Howler",
    desc: "Luminous lunar-silver fur blessed by aurora nights, pulsing with mystic pack resonance.",
    primary: 0x9ac6ff,
    secondary: 0xf0f8ff,
    dark: 0x2a456b,
    eye: 0x7ef2ff,
    auraColor: 0x6ce8ff,
    portrait: "assets/photos/wolf/Canis-lupus-arctos-howling.jpg",
    bonus: "+12% Combat & Mystic Glow",
    costCoins: 550,
    costGems: 0,
  },
  {
    id: "emberfang_alpha",
    name: "Emberfang Alpha",
    title: "Canyon Sovereign",
    desc: "Volcanic crimson-bronze war pelt forged across Redrock Canyons, radiating fierce alpha heat.",
    primary: 0xc2492d,
    secondary: 0xffd2a8,
    dark: 0x3b120c,
    eye: 0xffae3d,
    auraColor: 0xff5a36,
    portrait: "assets/photos/wolf/Iberian-Wolf-AdF-001.jpg",
    bonus: "+14% Attack & Flame Aura",
    costCoins: 0,
    costGems: 6,
  },
];

export const DEN_PLATFORMS = [
  {
    id: "stone_runic",
    name: "Stone Runic Pedestal",
    desc: "Compact ancient slate plinth edged with golden pack runes.",
    costCoins: 0,
    costGems: 0,
  },
  {
    id: "moss_crag",
    name: "Mossy Forest Mound",
    desc: "Natural rugged boulders covered in lush wild meadow grass tufts.",
    costCoins: 280,
    costGems: 0,
  },
  {
    id: "frost_glacier",
    name: "Glacier Ice Shelf",
    desc: "Crystalline frost rock radiating cool arctic shimmer under every paw.",
    costCoins: 420,
    costGems: 0,
  },
  {
    id: "redrock_mesa",
    name: "Redrock Canyon Stone",
    desc: "Layered sandstone ledge carved straight from Redrock Canyon Gorge.",
    costCoins: 520,
    costGems: 0,
  },
  {
    id: "obsidian_altar",
    name: "Obsidian Alpha Altar",
    desc: "Volcanic obsidian dais ringed with glowing ember-gold runic light.",
    costCoins: 0,
    costGems: 5,
  },
];

export const SHOP_GEAR = [
  {
    id: "ironfang_collar",
    slot: "collar",
    name: "Ironfang Collar",
    desc: "+18 Attack Power & +45 Max HP.",
    atkBonus: 18,
    hpBonus: 45,
    defBonus: 0,
    spdBonus: 0,
    collarColor: 0xaab4c2,
    costCoins: 220,
    costGems: 0,
  },
  {
    id: "solaris_alpha_collar",
    slot: "collar",
    name: "Solaris Alpha Collar",
    desc: "+42 Attack Power, +220 Max HP & +16 Defense.",
    atkBonus: 42,
    hpBonus: 220,
    defBonus: 16,
    spdBonus: 0,
    collarColor: 0xf4c452,
    costCoins: 0,
    costGems: 7,
  },
  {
    id: "frostmane_crest",
    slot: "crest",
    name: "Frostmane Runic Crest",
    desc: "+150 Max HP & +14 Defense.",
    atkBonus: 0,
    hpBonus: 150,
    defBonus: 14,
    spdBonus: 0,
    costCoins: 360,
    costGems: 0,
  },
  {
    id: "shadowpelt_mantle",
    slot: "crest",
    name: "Shadowpelt Mantle",
    desc: "+28 Defense, +110 Max HP & +1.0 m/s Speed.",
    atkBonus: 0,
    hpBonus: 110,
    defBonus: 28,
    spdBonus: 1.0,
    costCoins: 0,
    costGems: 5,
  },
  {
    id: "stormwind_claws",
    slot: "claws",
    name: "Stormwind Fang Claws",
    desc: "+24 Attack Power & +1.4 m/s Pack Speed.",
    atkBonus: 24,
    hpBonus: 0,
    defBonus: 0,
    spdBonus: 1.4,
    costCoins: 340,
    costGems: 0,
  },
];

export const RESOURCE_PACKS = [
  {
    id: "pack_alpha_cache",
    name: "Alpha Supply Cache",
    desc: "Starter pack grant: +400 Coins & +4 Gems.",
    grantCoins: 400,
    grantGems: 4,
    grantShards: 1,
    costCoins: 0,
    costGems: 0,
    costShards: 0,
    oneTime: true,
  },
  {
    id: "pack_coins_pouch",
    name: "Gold Coin Pouch",
    desc: "Exchange 2 Gems for +600 Coins.",
    grantCoins: 600,
    grantGems: 0,
    grantShards: 0,
    costCoins: 0,
    costGems: 2,
    costShards: 0,
  },
  {
    id: "pack_coins_vault",
    name: "Alpha Gold Vault",
    desc: "Exchange 5 Gems for +1,800 Coins.",
    grantCoins: 1800,
    grantGems: 0,
    grantShards: 0,
    costCoins: 0,
    costGems: 5,
    costShards: 0,
  },
  {
    id: "pack_gems_satchel",
    name: "Ruby Gem Satchel",
    desc: "Exchange 350 Coins for +5 Gems.",
    grantCoins: 0,
    grantGems: 5,
    grantShards: 0,
    costCoins: 350,
    costGems: 0,
    costShards: 0,
  },
  {
    id: "pack_moon_shards",
    name: "Moon Shard Relic",
    desc: "Exchange 500 Coins for +3 Moon Shards.",
    grantCoins: 0,
    grantGems: 0,
    grantShards: 3,
    costCoins: 500,
    costGems: 0,
    costShards: 0,
  },
  {
    id: "pack_sovereign_bundle",
    name: "Sovereign Resource Bundle",
    desc: "Exchange 3 Moon Shards for +1,200 Coins & +8 Gems.",
    grantCoins: 1200,
    grantGems: 8,
    grantShards: 0,
    costCoins: 0,
    costGems: 0,
    costShards: 3,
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
  { id: "redrock_canyon", name: "Redrock Canyon Pass", x: -112, z: 8, radius: 20, xp: 190, coins: 150 },
  { id: "frostpeak_overlook", name: "Frostpeak Ridge", x: 108, z: -124, radius: 22, xp: 240, coins: 190 },
];

export const MAP_ZONES = [
  {
    id: "green_hills",
    name: "Green Hills",
    mode: "coop",
    minLevel: 1,
    tag: "CO-OP • LVL 1+",
    desc: "Lush pine valleys, clover meadows & infinite open-sky riverbanks.",
    themeColor: "#58b957",
    spawn: { x: -18, z: 22 },
  },
  {
    id: "redrock_canyon",
    name: "Dark Forest",
    mode: "coop",
    minLevel: 1,
    tag: "CO-OP • CANYON & FOREST",
    desc: "Redrock timber canyons, deep pine hollows & wandering wild boars.",
    themeColor: "#a8643b",
    spawn: { x: -92, z: 16 },
  },
  {
    id: "frostpeak_ridge",
    name: "Wild Tundra",
    mode: "coop",
    minLevel: 1,
    tag: "CO-OP • HIGHLAND SNOW",
    desc: "Crisp alpine ridges overlooking endless sunlit mountain horizons.",
    themeColor: "#7ec4eb",
    spawn: { x: 88, z: -96 },
  },
  {
    id: "domination_crag",
    name: "Domination Arena",
    mode: "domination",
    minLevel: 1,
    tag: "4v4 PVP BEACONS",
    desc: "Capture 3 Glowing Territory Beacons against Crimson Pack.",
    themeColor: "#d95b5b",
    spawn: { x: -18, z: 22 },
  },
];

export const GAME_RULES = [
  "Returning to the Wolf Den restores your wolf's Health cleanly to 100%.",
  "Tapping Claw Attack locks onto the nearest foe within 30m and closes distance automatically.",
  "Entering a predator or elite beast's aggro radius (18m–28m) draws immediate hostility.",
  "All boulders, cliffs, trees, and sanctuaries are solid obstacles.",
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
  { type: "hare", label: "Mountain Hare", count: 8, maxHp: 90, speed: 9.2, xp: 35, coins: 18, loot: "hare_meat", territory: 3, aggroRadius: 0 },
  { type: "deer", label: "White-Tail Stag", count: 8, maxHp: 210, speed: 8.6, xp: 75, coins: 35, loot: "venison", territory: 6, aggroRadius: 0 },
  { type: "boar", label: "Tusked Wild Boar", count: 6, maxHp: 320, speed: 6.4, xp: 115, coins: 55, loot: "venison", territory: 9, counterDamage: 32, aggroRadius: 18 },
  { type: "bison", label: "Highland Bison", count: 4, maxHp: 560, speed: 5.8, xp: 195, coins: 95, loot: "venison", territory: 14, counterDamage: 46, isElite: true, aggroRadius: 18 },
  { type: "bear", label: "Grizzly Matriarch", count: 3, maxHp: 780, speed: 6.8, xp: 290, coins: 145, gems: 3, loot: "alpha_talisman", territory: 18, counterDamage: 62, isElite: true, aggroRadius: 20 },
];

export const RIVAL_SPECS = [
  { id: "rival_1", name: "Ashen Scavenger", isBoss: false, x: -72, z: -56, maxHp: 280, damage: 34, speed: 7.4, xp: 120, coins: 65, territory: 12, aggroRadius: 26 },
  { id: "rival_2", name: "Ironjaw Stalker", isBoss: false, x: 64, z: 58, maxHp: 360, damage: 42, speed: 7.8, xp: 155, coins: 85, territory: 15, aggroRadius: 26 },
  { id: "rival_3", name: "Frostfang Prowler", isBoss: false, x: -115, z: 88, maxHp: 380, damage: 44, speed: 7.9, xp: 165, coins: 90, territory: 16, aggroRadius: 26 },
  { id: "rival_4", name: "Canyon Howler", isBoss: false, x: 118, z: -78, maxHp: 400, damage: 46, speed: 8.0, xp: 175, coins: 95, territory: 16, aggroRadius: 26 },
  { id: "rival_boss", name: "Redfang Alpha", isBoss: true, x: 82, z: 74, maxHp: 820, damage: 64, speed: 8.2, xp: 340, coins: 220, gems: 5, territory: 25, aggroRadius: 32 },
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

export function canyonCenterXAt(z) {
  return -114 + Math.sin(z * 0.021) * 22 + Math.cos(z * 0.009) * 8;
}

export function distanceToCanyon(x, z) {
  if (z < -170 || z > 170) return 999;
  return Math.abs(x - canyonCenterXAt(z));
}

export function getTerrainHeight(x, z) {
  const rx = riverXAt(z);
  const riverDist = Math.abs(x - rx);
  const canyonDist = distanceToCanyon(x, z);

  // Rolling infinite open valley hills (smoothly periodic for endless horizon travel)
  const baseHills =
    Math.sin(x * 0.022) * Math.cos(z * 0.021) * 3.1 +
    Math.sin((x + z) * 0.042) * 1.15 +
    Math.cos(x * 0.075 - z * 0.068) * 0.45;

  // Scenic open canyon pass without ceiling-like cliffs blocking the sky
  let canyonDelta = 0;
  if (canyonDist < 38) {
    const passEase = Math.exp(-Math.pow((z - 14) / 26, 2));
    const wallBump = Math.exp(-Math.pow((canyonDist - 24) / 8.5, 2)) * 9.5 * (1 - 0.72 * passEase);
    const floorCarve = Math.exp(-Math.pow(canyonDist / 10.5, 2)) * 3.6;
    canyonDelta = wallBump - floorCarve;
  }

  // Rolling infinite highland undulations every ~380m so the world never forms a claustrophobic wall
  const waveBand =
    Math.max(0, Math.sin(x * 0.0085) * Math.cos(z * 0.0085) - 0.25) * 16.5;

  // Secondary highland massif in North-East (Frostpeak Ridge)
  const neDist = Math.hypot(x - 115, z + 118);
  const nePeak = neDist < 68 ? Math.pow(Math.max(0, 1 - neDist / 68), 1.6) * (15 + 5 * Math.sin(x * 0.09) * Math.cos(z * 0.08)) : 0;

  const channelCut = Math.exp(-Math.pow(riverDist / 7.8, 2)) * 2.8;
  return baseHills + canyonDelta + waveBand + nePeak - channelCut;
}

export const OBSTACLE_SECTOR_SIZE = 44;

function sectorSeed(sx, sz) {
  let h = (sx * 374761393 + sz * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) % 2147483646 + 1;
}

export function getSectorObstacles(sx, sz) {
  const rng = seededRandom(sectorSeed(sx, sz));
  const out = [];
  const ox = sx * OBSTACLE_SECTOR_SIZE;
  const oz = sz * OBSTACLE_SECTOR_SIZE;

  // 9 trees + 3 solid boulders per 44m infinite sector (synchronized between Renderer & Physics!)
  for (let i = 0; i < 12; i++) {
    const kind = i < 9 ? "tree" : "rock";
    const x = ox + (0.08 + rng() * 0.84) * OBSTACLE_SECTOR_SIZE;
    const z = oz + (0.08 + rng() * 0.84) * OBSTACLE_SECTOR_SIZE;
    const scale = kind === "tree" ? 0.9 + rng() * 0.95 : 0.7 + rng() * 1.45;
    const variant = i % 3;

    if (distanceToRiver(x, z) < (kind === "tree" ? 9.5 : 6.5)) continue;
    if (kind === "tree" && distanceToCanyon(x, z) < 19) continue;
    if (Math.hypot(x - -18, z - 22) < 13) continue;
    if (Math.hypot(x - -92, z - 16) < 13) continue;
    if (Math.hypot(x - 88, z - -96) < 13) continue;

    const y = getTerrainHeight(x, z);
    if (kind === "tree" && y > 24) continue;
    const slope = Math.max(Math.abs(getTerrainHeight(x + 2, z) - y), Math.abs(getTerrainHeight(x, z + 2) - y));
    if (slope > (kind === "tree" ? 1.65 : 1.15)) continue;

    out.push({
      id: `${sx}_${sz}_${i}`,
      kind,
      variant,
      x,
      y,
      z,
      scale,
      rotY: rng() * Math.PI * 2,
      radius: kind === "tree" ? 0.72 * scale : 0.95 * scale,
    });
  }
  return out;
}

export function getObstaclesNear(x, z, searchRadius = 18) {
  const minSx = Math.floor((x - searchRadius) / OBSTACLE_SECTOR_SIZE);
  const maxSx = Math.floor((x + searchRadius) / OBSTACLE_SECTOR_SIZE);
  const minSz = Math.floor((z - searchRadius) / OBSTACLE_SECTOR_SIZE);
  const maxSz = Math.floor((z + searchRadius) / OBSTACLE_SECTOR_SIZE);
  const list = [];

  for (let sx = minSx; sx <= maxSx; sx++) {
    for (let sz = minSz; sz <= maxSz; sz++) {
      for (const ob of getSectorObstacles(sx, sz)) {
        if (Math.hypot(ob.x - x, ob.z - z) <= searchRadius + ob.radius) {
          list.push(ob);
        }
      }
    }
  }

  for (const lm of LANDMARKS) {
    if (Math.hypot(lm.x - x, lm.z - z) <= searchRadius + 2.2) {
      list.push({ id: lm.id, kind: "landmark", x: lm.x, y: getTerrainHeight(lm.x, lm.z), z: lm.z, radius: 1.95 });
    }
  }
  return list;
}

export function getRegionName(x, z) {
  if (distanceToRiver(x, z) < 12) return "Silver Riverbank";
  if (distanceToCanyon(x, z) < 28) return "Redrock Canyon Gorge";
  if (Math.hypot(x, z) > 260) return "Endless Frontier";
  if (Math.hypot(x, z) > 148) return "Frostpeak Mountains";
  if (x > 70 && z < -65) return "Frostpeak Ridge";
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
