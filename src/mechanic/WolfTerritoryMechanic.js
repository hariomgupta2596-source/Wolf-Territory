import {
  DEN_PLATFORMS,
  DOMINATION_BEACONS,
  GAME_RULES,
  HERB_SPOTS,
  ITEMS_META,
  LANDMARKS,
  MAP_ZONES,
  PREY_ARCHETYPES,
  QUEST_DEFS,
  RANKS,
  RESOURCE_PACKS,
  RIVAL_SPECS,
  SAVE_STORAGE_KEY,
  SHOP_GEAR,
  SKILL_DEFS,
  WEATHER_TYPES,
  WOLF_BREEDS,
  WORLD_RADIUS,
  clamp,
  distanceToRiver,
  getObstaclesNear,
  getRegionName,
  getTerrainHeight,
  lerpAngle,
  riverXAt,
  seededRandom,
} from "./worldData.js";

function rankForLevel(level) {
  let title = RANKS[0].title;
  for (const entry of RANKS) {
    if (level >= entry.minLevel) title = entry.title;
  }
  return title;
}

export class WolfTerritoryMechanic {
  constructor(options = {}) {
    this._storage = options.storage ?? null;
    this._storageKey = options.storageKey || SAVE_STORAGE_KEY;
    this._listeners = new Map();
    this._nextEntityUid = 1;
    this._lastStateEmitMs = 0;
    this._nowMs = 0;
    this._regenAccum = 0;
    this._autoAttackTargetId = null;
    this._input = {
      joyX: 0,
      joyY: 0,
      keysForward: 0,
      keysRight: 0,
      sprint: false,
      cameraYaw: 0,
    };

    this._initWorldState();
    this._loadFromStorage();
  }

  on(eventName, handler) {
    if (!this._listeners.has(eventName)) this._listeners.set(eventName, new Set());
    this._listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    this._listeners.get(eventName)?.delete(handler);
  }

  _emit(eventName, payload = {}) {
    const handlers = this._listeners.get(eventName);
    if (!handlers) return;
    for (const fn of handlers) fn(payload);
  }

  _initWorldState() {
    this.screen = "title"; // title | den | play
    this.gameMode = "coop"; // coop | domination
    this.selectedMapId = "green_hills";
    this.paused = false;
    this.day = 1;
    this.weatherIndex = 0;

    const startX = -18;
    const startZ = 22;
    this.player = {
      name: "Wolfie",
      gender: "male",
      breedId: "frost",
      x: startX,
      y: getTerrainHeight(startX, startZ),
      z: startZ,
      yaw: 0.45,
      speed: 0,
      vx: 0,
      vz: 0,
      isMoving: false,
      isSprinting: false,
      resting: false,
      pouncing: false,
      pounceTimer: 0,
      pounceDirX: 0,
      pounceDirZ: 0,
      dodging: false,
      dodgeTimer: 0,
      dodgeInvulnTimer: 0,
      dodgeDirX: 0,
      dodgeDirZ: 0,
      howlTimer: 0,
      biteAnimTimer: 0,
      furyRemaining: 0,
      level: 1,
      rank: rankForLevel(1),
      xp: 0,
      xpToNext: 150,
      alphaPoints: 2,
      coins: 240,
      gems: 10,
      shards: 1,
      attrs: {
        healthStat: 1,
        attackStat: 1,
        defenseStat: 1,
        speedStat: 1,
      },
      skills: {
        claw: 1,
        frost_bite: 1,
        healing_totem: 1,
        thunder_storm: 1,
        shadow_dash: 1,
      },
      health: 450,
      maxHealth: 450,
      water: 90,
      satiety: 88,
      territory: 14,
      dashCharges: 2,
      dashMaxCharges: 2,
      dashRechargeTimer: 0,
      playerId: "17576",
    };

    this.equippedPlatform = "stone_runic";
    this.ownedPlatforms = new Set(["stone_runic"]);
    this.equippedGear = { collar: null, crest: null, claws: null };
    this.ownedGear = new Set();
    this.ownedSkins = new Set(["timber", "frost", "dhole", "shadow", "silver_alpha"]);
    this.claimedPacks = new Set();

    this.cooldowns = {
      claw: 0,
      frost_bite: 0,
      healing_totem: 0,
      thunder_storm: 0,
      howl: 0,
      mark: 0,
    };

    this.activeTotem = null;
    this.domination = {
      blueScore: 0,
      redScore: 0,
      targetScore: 100,
      winner: null,
      beacons: DOMINATION_BEACONS.map((b) => ({
        ...b,
        y: getTerrainHeight(b.x, b.z),
        control: 0, // -100 red .. +100 blue
        owner: "neutral",
      })),
    };

    this.discoveredLandmarks = new Set(["ancient_pine"]);
    this.inventory = {
      venison: 1,
      hare_meat: 1,
      silver_herb: 1,
      alpha_talisman: 0,
    };

    this.quests = {
      firstHowlDone: false,
      marksPlaced: 0,
      preyHunted: 0,
      alphaDefeated: false,
    };
    this.completedQuests = new Set();

    this.pack = [
      { id: "pack_ash", name: "Ash", role: "Beta Stalker", x: startX - 4, z: startZ + 3, y: 0, yaw: 0.4, speed: 0, attackCd: 0 },
      { id: "pack_kestrel", name: "Kestrel", role: "Frost Scout", x: startX + 4, z: startZ + 4, y: 0, yaw: 0.5, speed: 0, attackCd: 0 },
    ];
    for (const mate of this.pack) mate.y = getTerrainHeight(mate.x, mate.z);

    this._spawnPrey();
    this._spawnRivals();
    this.herbs = HERB_SPOTS.map((spot) => ({
      ...spot,
      y: getTerrainHeight(spot.x, spot.z),
      active: true,
      respawnTimer: 0,
    }));
    this.scentMarks = [];
    this.stats = {
      preyHunted: 0,
      rivalsDefeated: 0,
      howls: 0,
      dodges: 0,
    };
    this.targetLockId = null;
    this.logs = [
      { day: 1, text: "Pack awakened at Elder Pine Sanctuary. Hunt elites or enter Domination Arena!" },
    ];
    this._recomputeCaps();
  }

  _spawnPrey() {
    const rng = seededRandom(4219);
    this.prey = [];

    // Stratified uniform grid slots spanning the entire region (-195m to +195m)
    const slots = [];
    const cols = 6;
    const rows = 5;
    const span = 380;
    const stepX = span / cols;
    const stepZ = span / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        slots.push({
          cx: -span * 0.5 + (c + 0.5) * stepX,
          cz: -span * 0.5 + (r + 0.5) * stepZ,
        });
      }
    }
    // Deterministic Fisher-Yates shuffle so species distribute evenly everywhere
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }

    let slotIdx = 0;
    for (const arch of PREY_ARCHETYPES) {
      for (let i = 0; i < arch.count; i++) {
        const cell = slots[slotIdx % slots.length];
        slotIdx += 1;
        let px = cell.cx;
        let pz = cell.cz;
        for (let attempt = 0; attempt < 24; attempt++) {
          px = cell.cx + (rng() - 0.5) * stepX * 0.78;
          pz = cell.cz + (rng() - 0.5) * stepZ * 0.78;
          if (Math.hypot(px - -18, pz - 22) < 16) continue;
          if (distanceToRiver(px, pz) > 10.5 && getObstaclesNear(px, pz, 2.2).length === 0) break;
        }
        this.prey.push({
          id: `prey_${this._nextEntityUid++}`,
          kind: "prey",
          type: arch.type,
          label: arch.label,
          isElite: !!arch.isElite,
          aggroRadius: arch.aggroRadius || 0,
          x: px,
          z: pz,
          y: getTerrainHeight(px, pz),
          homeX: px,
          homeZ: pz,
          yaw: rng() * Math.PI * 2,
          hp: arch.maxHp,
          maxHp: arch.maxHp,
          baseSpeed: arch.speed,
          speed: 0,
          xp: arch.xp,
          coins: arch.coins || 20,
          gems: arch.gems || 0,
          loot: arch.loot,
          territory: arch.territory,
          counterDamage: arch.counterDamage || 0,
          counterCd: 0,
          slowTimer: 0,
          alive: true,
          respawnTimer: 0,
          aiState: "graze",
          wanderTimer: 1 + rng() * 3,
        });
      }
    }
  }

  _spawnRivals() {
    this.rivals = RIVAL_SPECS.map((spec) => ({
      ...spec,
      kind: "rival",
      type: "wolf",
      label: spec.name,
      homeX: spec.x,
      homeZ: spec.z,
      y: getTerrainHeight(spec.x, spec.z),
      yaw: Math.PI,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      baseSpeed: spec.speed,
      speed: 0,
      slowTimer: 0,
      alive: true,
      respawnTimer: 0,
      aiState: "patrol",
      windupTimer: 0,
      attackCd: 0,
    }));
  }

  _getBreed() {
    return WOLF_BREEDS.find((b) => b.id === this.player.breedId) || WOLF_BREEDS[0];
  }

  _getGearTotals() {
    const res = { atk: 0, hp: 0, def: 0, spd: 0 };
    for (const slot of ["collar", "crest", "claws"]) {
      const id = this.equippedGear?.[slot];
      if (!id) continue;
      const g = SHOP_GEAR.find((item) => item.id === id);
      if (g) {
        res.atk += g.atkBonus || 0;
        res.hp += g.hpBonus || 0;
        res.def += g.defBonus || 0;
        res.spd += g.spdBonus || 0;
      }
    }
    return res;
  }

  _recomputeCaps() {
    const p = this.player;
    const gear = this._getGearTotals();
    const alphaMult = p.breedId === "silver_alpha" || p.breedId === "moonlight_spirit" ? 1.08 : 1.0;
    p.maxHealth = Math.round((450 + (p.attrs.healthStat - 1) * 95 + (p.level - 1) * 45 + gear.hp) * alphaMult);
    p.health = clamp(p.health, 0, p.maxHealth);
    p.rank = rankForLevel(p.level);
    p.dashMaxCharges = p.skills.shadow_dash >= 3 ? 3 : 2;
    p.dashCharges = clamp(p.dashCharges, 0, p.dashMaxCharges);
  }

  _computeCp() {
    const p = this.player;
    const gear = this._getGearTotals();
    const attrTotal =
      p.attrs.healthStat * 28 +
      p.attrs.attackStat * 34 +
      p.attrs.defenseStat * 26 +
      p.attrs.speedStat * 22;
    const skillTotal = Object.values(p.skills).reduce((acc, v) => acc + v * 24, 0);
    const gearTotal = gear.atk * 2.2 + gear.hp * 0.4 + gear.def * 2.5 + gear.spd * 18;
    const skinBonus = p.breedId === "silver_alpha" ? 45 : p.breedId === "moonlight_spirit" || p.breedId === "emberfang_alpha" ? 75 : 0;
    return Math.round(attrTotal + skillTotal + gearTotal + p.level * 55 + skinBonus);
  }

  _clawDamage() {
    const p = this.player;
    const gear = this._getGearTotals();
    const breedMult =
      p.breedId === "dhole" ? 1.1 :
      p.breedId === "emberfang_alpha" ? 1.14 :
      p.breedId === "moonlight_spirit" ? 1.12 :
      p.breedId === "silver_alpha" ? 1.08 : 1.0;
    const furyMult = p.furyRemaining > 0 ? 1.35 : 1;
    return Math.round((56 + (p.attrs.attackStat - 1) * 18 + (p.skills.claw - 1) * 14 + (p.level - 1) * 8 + gear.atk) * breedMult * furyMult);
  }

  _frostDamage() {
    const p = this.player;
    const gear = this._getGearTotals();
    const breedMult = p.breedId === "frost" || p.breedId === "moonlight_spirit" ? 1.12 : p.breedId === "silver_alpha" ? 1.08 : 1.0;
    return Math.round((105 + (p.attrs.attackStat - 1) * 24 + (p.skills.frost_bite - 1) * 28 + gear.atk * 0.9) * breedMult);
  }

  _thunderDamage() {
    const p = this.player;
    const gear = this._getGearTotals();
    return Math.round(135 + (p.attrs.attackStat - 1) * 28 + (p.skills.thunder_storm - 1) * 34 + gear.atk);
  }

  _moveSpeedCap() {
    const p = this.player;
    const gear = this._getGearTotals();
    const breedMult = p.breedId === "timber" ? 1.05 : p.breedId === "silver_alpha" || p.breedId === "moonlight_spirit" ? 1.04 : 1.0;
    return (10.8 + (p.attrs.speedStat - 1) * 0.95 + gear.spd) * breedMult;
  }

  _addLog(text) {
    this.logs.unshift({ day: this.day, text });
    if (this.logs.length > 26) this.logs.length = 26;
  }

  _saveToStorage() {
    if (!this._storage) return;
    try {
      const p = this.player;
      const payload = {
        day: this.day,
        weatherIndex: this.weatherIndex,
        gameMode: this.gameMode,
        player: {
          name: p.name,
          gender: p.gender,
          breedId: p.breedId,
          x: p.x,
          z: p.z,
          yaw: p.yaw,
          level: p.level,
          xp: p.xp,
          xpToNext: p.xpToNext,
          alphaPoints: p.alphaPoints,
          coins: p.coins,
          gems: p.gems,
          shards: p.shards,
          attrs: { ...p.attrs },
          skills: { ...p.skills },
          health: p.health,
          water: p.water,
          satiety: p.satiety,
          territory: p.territory,
        },
        discoveredLandmarks: [...this.discoveredLandmarks],
        inventory: { ...this.inventory },
        quests: { ...this.quests },
        completedQuests: [...this.completedQuests],
        stats: { ...this.stats },
        equippedPlatform: this.equippedPlatform,
        ownedPlatforms: [...this.ownedPlatforms],
        equippedGear: { ...this.equippedGear },
        ownedGear: [...this.ownedGear],
        ownedSkins: [...this.ownedSkins],
        claimedPacks: [...this.claimedPacks],
      };
      this._storage.setItem(this._storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  _loadFromStorage() {
    if (!this._storage) return;
    try {
      const raw = this._storage.getItem(this._storageKey);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || !data.player) return;

      this.day = data.day || 1;
      this.weatherIndex = data.weatherIndex || 0;
      this.gameMode = data.gameMode === "domination" ? "domination" : "coop";
      Object.assign(this.player, data.player);
      this.player.attrs = { ...this.player.attrs, ...(data.player.attrs || {}) };
      this.player.skills = { ...this.player.skills, ...(data.player.skills || {}) };
      this.player.y = getTerrainHeight(this.player.x, this.player.z);
      this._recomputeCaps();

      if (Array.isArray(data.discoveredLandmarks)) this.discoveredLandmarks = new Set(data.discoveredLandmarks);
      if (data.inventory) this.inventory = { ...this.inventory, ...data.inventory };
      if (data.quests) this.quests = { ...this.quests, ...data.quests };
      if (Array.isArray(data.completedQuests)) this.completedQuests = new Set(data.completedQuests);
      if (data.stats) this.stats = { ...this.stats, ...data.stats };
      if (data.equippedPlatform) this.equippedPlatform = data.equippedPlatform;
      if (Array.isArray(data.ownedPlatforms)) this.ownedPlatforms = new Set(data.ownedPlatforms);
      if (data.equippedGear) this.equippedGear = { ...this.equippedGear, ...data.equippedGear };
      if (Array.isArray(data.ownedGear)) this.ownedGear = new Set(data.ownedGear);
      if (Array.isArray(data.ownedSkins)) this.ownedSkins = new Set(data.ownedSkins);
      if (Array.isArray(data.claimedPacks)) this.claimedPacks = new Set(data.claimedPacks);
      this._recomputeCaps();
    } catch {
      // Ignore corrupt save
    }
  }

  // Screen & Den commands
  openTitle() {
    this.screen = "title";
    this.paused = false;
    this._emit("titleOpened", {});
    this._emitStateChanged();
  }

  openDen() {
    this.screen = "den";
    this.paused = false;
    this._autoAttackTargetId = null;
    this._emit("denOpened", { breedId: this.player.breedId });
    this._emitStateChanged();
  }

  leaveGameToDen() {
    const p = this.player;
    this._recomputeCaps();
    p.health = p.maxHealth;
    p.resting = false;
    p.pouncing = false;
    p.dodging = false;
    p.speed = 0;
    p.vx = 0;
    p.vz = 0;
    this._autoAttackTargetId = null;
    this.targetLockId = null;
    this.activeTotem = null;
    this._addLog("Returned safely to Wolf Den. Health restored to full (100%).");
    this._saveToStorage();
    this._emit("leftToDen", { health: p.health, maxHealth: p.maxHealth });
    this.openDen();
    return true;
  }

  setMapZone(mapId) {
    const zone = MAP_ZONES.find((z) => z.id === mapId);
    if (!zone) return false;
    this.selectedMapId = zone.id;
    this.setGameMode(zone.mode);
    this.player.x = zone.spawn.x;
    this.player.z = zone.spawn.z;
    this.player.y = getTerrainHeight(zone.spawn.x, zone.spawn.z);
    if (Array.isArray(this.pack)) {
      this.pack.forEach((mate, idx) => {
        const angle = idx * 2.1 + 1.2;
        mate.x = zone.spawn.x + Math.cos(angle) * 4.5;
        mate.z = zone.spawn.z + Math.sin(angle) * 4.5;
        mate.y = getTerrainHeight(mate.x, mate.z);
      });
    }
    this._emitStateChanged();
    return true;
  }

  startGame(modeOrZone) {
    if (modeOrZone === "coop" || modeOrZone === "domination") {
      this.setGameMode(modeOrZone);
    } else if (typeof modeOrZone === "string" && MAP_ZONES.some((z) => z.id === modeOrZone)) {
      this.setMapZone(modeOrZone);
    }
    this.screen = "play";
    this.paused = false;
    this._emit("gameStarted", { day: this.day, gameMode: this.gameMode, mapId: this.selectedMapId });
    this._emitStateChanged();
  }

  setGameMode(mode) {
    if (mode !== "coop" && mode !== "domination") return false;
    this.gameMode = mode;
    if (mode === "domination") {
      this.domination.blueScore = 0;
      this.domination.redScore = 0;
      this.domination.winner = null;
      for (const b of this.domination.beacons) {
        b.control = 0;
        b.owner = "neutral";
      }
      this._addLog("Entered 4v4 Domination Arena! Capture Beacons to reach 100 pts.");
    } else {
      this._addLog("Entered Co-Op Open Valley Hunt.");
    }
    this._saveToStorage();
    this._emitStateChanged();
    return true;
  }

  pauseGame() {
    if (this.screen !== "play" || this.paused) return;
    this.paused = true;
    this._emit("gamePaused", {});
    this._emitStateChanged();
  }

  resumeGame() {
    if (this.screen !== "play") {
      this.startGame();
      return;
    }
    if (!this.paused) return;
    this.paused = false;
    this._emit("gameResumed", {});
    this._emitStateChanged();
  }

  setStorageKey(newKey, { carryCurrentIfEmpty = false } = {}) {
    if (!newKey) return;
    const stayScreen = this.screen;
    if (carryCurrentIfEmpty && this._storage && !this._storage.getItem(newKey)) {
      this._storageKey = newKey;
      this._saveToStorage();
    } else {
      this._storageKey = newKey;
      this._initWorldState();
      this._loadFromStorage();
      this.screen = stayScreen === "play" ? "den" : stayScreen;
    }
    this._emit("accountSwitched", { storageKey: this._storageKey });
    this._emitStateChanged();
  }

  resetSave() {
    if (this._storage) {
      try {
        this._storage.removeItem(this._storageKey);
      } catch {
        // Ignore
      }
    }
    this._initWorldState();
    this.screen = "play";
    this.paused = false;
    this._emit("saveReset", {});
    this._emitStateChanged();
  }

  setWolfProfile({ name, gender, breedId } = {}) {
    if (typeof name === "string" && name.trim()) {
      this.player.name = name.trim().slice(0, 18);
    }
    if (gender === "male" || gender === "female") {
      this.player.gender = gender;
    }
    if (breedId && WOLF_BREEDS.some((b) => b.id === breedId)) {
      this.player.breedId = breedId;
      this._recomputeCaps();
      this._emit("breedChanged", { breedId });
    }
    this._saveToStorage();
    this._emitStateChanged();
  }

  cycleBreed(delta = 1) {
    const unlocked = WOLF_BREEDS.filter((b) => this.ownedSkins.has(b.id));
    const pool = unlocked.length ? unlocked : WOLF_BREEDS;
    const idx = pool.findIndex((b) => b.id === this.player.breedId);
    const nextIdx = (Math.max(0, idx) + delta + pool.length) % pool.length;
    this.setWolfProfile({ breedId: pool[nextIdx].id });
    return pool[nextIdx];
  }

  buyOrEquipPlatform(platformId) {
    const plat = DEN_PLATFORMS.find((p) => p.id === platformId);
    if (!plat) return { ok: false, error: "Platform not found." };
    if (!this.ownedPlatforms.has(platformId)) {
      if (this.player.coins < (plat.costCoins || 0)) return { ok: false, error: `Need ${plat.costCoins} Coins.` };
      if (this.player.gems < (plat.costGems || 0)) return { ok: false, error: `Need ${plat.costGems} Gems.` };
      this.player.coins -= plat.costCoins || 0;
      this.player.gems -= plat.costGems || 0;
      this.ownedPlatforms.add(platformId);
      this._addLog(`Unlocked platform: ${plat.name}!`);
    }
    this.equippedPlatform = platformId;
    this._saveToStorage();
    this._emit("platformChanged", { platformId });
    this._emitStateChanged();
    return { ok: true, equipped: platformId };
  }

  buyOrEquipGear(gearId) {
    const gear = SHOP_GEAR.find((g) => g.id === gearId);
    if (!gear) return { ok: false, error: "Gear not found." };
    if (!this.ownedGear.has(gearId)) {
      if (this.player.coins < (gear.costCoins || 0)) return { ok: false, error: `Need ${gear.costCoins} Coins.` };
      if (this.player.gems < (gear.costGems || 0)) return { ok: false, error: `Need ${gear.costGems} Gems.` };
      this.player.coins -= gear.costCoins || 0;
      this.player.gems -= gear.costGems || 0;
      this.ownedGear.add(gearId);
      this._addLog(`Acquired gear: ${gear.name}!`);
    }
    const prevHp = this.player.maxHealth;
    this.equippedGear[gear.slot] = this.equippedGear[gear.slot] === gearId ? null : gearId;
    this._recomputeCaps();
    if (this.player.maxHealth > prevHp) {
      this.player.health = Math.min(this.player.maxHealth, this.player.health + (this.player.maxHealth - prevHp));
    }
    this._saveToStorage();
    this._emit("gearChanged", { gearId, equippedGear: { ...this.equippedGear } });
    this._emitStateChanged();
    return { ok: true, equipped: this.equippedGear[gear.slot] === gearId };
  }

  buyOrEquipSkin(skinId) {
    const skin = WOLF_BREEDS.find((b) => b.id === skinId);
    if (!skin) return { ok: false, error: "Skin not found." };
    if (!this.ownedSkins.has(skinId)) {
      if (this.player.coins < (skin.costCoins || 0)) return { ok: false, error: `Need ${skin.costCoins} Coins.` };
      if (this.player.gems < (skin.costGems || 0)) return { ok: false, error: `Need ${skin.costGems} Gems.` };
      this.player.coins -= skin.costCoins || 0;
      this.player.gems -= skin.costGems || 0;
      this.ownedSkins.add(skinId);
      this._addLog(`Unlocked skin: ${skin.name}!`);
    }
    this.setWolfProfile({ breedId: skinId });
    return { ok: true, breedId: skinId };
  }

  buyResourcePack(packId) {
    const pack = RESOURCE_PACKS.find((r) => r.id === packId);
    if (!pack) return { ok: false, error: "Pack not found." };
    if (pack.oneTime && this.claimedPacks.has(packId)) {
      return { ok: false, error: "Already claimed this supply cache." };
    }
    if (this.player.coins < (pack.costCoins || 0)) return { ok: false, error: `Need ${pack.costCoins} Coins.` };
    if (this.player.gems < (pack.costGems || 0)) return { ok: false, error: `Need ${pack.costGems} Gems.` };
    if (this.player.shards < (pack.costShards || 0)) return { ok: false, error: `Need ${pack.costShards} Moon Shards.` };

    this.player.coins -= pack.costCoins || 0;
    this.player.gems -= pack.costGems || 0;
    this.player.shards -= pack.costShards || 0;
    this.player.coins += pack.grantCoins || 0;
    this.player.gems += pack.grantGems || 0;
    this.player.shards += pack.grantShards || 0;
    if (pack.oneTime) this.claimedPacks.add(packId);

    this._addLog(`Purchased ${pack.name}!`);
    this._saveToStorage();
    this._emitStateChanged();
    return { ok: true, pack };
  }

  upgradeStat(statName) {
    if (!Object.prototype.hasOwnProperty.call(this.player.attrs, statName)) return false;
    const coinCost = 50 + (this.player.attrs[statName] - 1) * 35;
    if (this.player.alphaPoints > 0) {
      this.player.alphaPoints -= 1;
    } else if (this.player.coins >= coinCost) {
      this.player.coins -= coinCost;
    } else {
      return false;
    }

    this.player.attrs[statName] += 1;
    this._recomputeCaps();
    if (statName === "healthStat") {
      this.player.health = Math.min(this.player.maxHealth, this.player.health + 95);
    }
    this._addLog(`Upgraded ${statName} to rank ${this.player.attrs[statName]} (CP ${this._computeCp()}).`);
    this._saveToStorage();
    this._emitStateChanged();
    return true;
  }

  upgradeSkill(skillId) {
    const def = SKILL_DEFS.find((s) => s.id === skillId);
    if (!def || !Object.prototype.hasOwnProperty.call(this.player.skills, skillId)) return false;
    const rank = this.player.skills[skillId];
    const cost = def.costCoins * rank;
    if (this.player.coins < cost) return false;
    this.player.coins -= cost;
    this.player.skills[skillId] = rank + 1;
    this._recomputeCaps();
    this._addLog(`Upgraded skill ${def.name} to Rank ${rank + 1}!`);
    this._saveToStorage();
    this._emitStateChanged();
    return true;
  }

  setMovementInput({ joyX, joyY, keysForward, keysRight, sprint, cameraYaw } = {}) {
    if (typeof joyX === "number") this._input.joyX = clamp(joyX, -1, 1);
    if (typeof joyY === "number") this._input.joyY = clamp(joyY, -1, 1);
    if (typeof keysForward === "number") this._input.keysForward = clamp(keysForward, -1, 1);
    if (typeof keysRight === "number") this._input.keysRight = clamp(keysRight, -1, 1);
    if (typeof sprint === "boolean") this._input.sprint = sprint;
    if (typeof cameraYaw === "number") this._input.cameraYaw = cameraYaw;
  }

  _awardRewards({ xp = 0, coins = 0, gems = 0, territory = 0 }) {
    const p = this.player;
    p.xp += xp;
    p.coins += coins;
    p.gems += gems;
    if (territory > 0) p.territory = clamp(p.territory + territory, 0, 100);

    while (p.xp >= p.xpToNext) {
      p.xp -= p.xpToNext;
      p.level += 1;
      p.alphaPoints += 1;
      p.gems += 2;
      p.shards += 1;
      p.xpToNext = Math.round(p.xpToNext * 1.38);
      this._recomputeCaps();
      p.health = p.maxHealth;
      this._addLog(`Reached LVL ${p.level} (${p.rank})! Earned +1 Attribute Pt & +2 Gems.`);
      this._emit("levelUp", { level: p.level, rank: p.rank, cp: this._computeCp() });
    }
  }

  _checkQuests() {
    const qProgress = {
      q_first_howl: (this.quests.firstHowlDone ? 1 : 0) + Math.min(1, this.quests.marksPlaced),
      q_hunt_prey: this.quests.preyHunted,
      q_explore_valley: this.discoveredLandmarks.size,
      q_defeat_alpha: this.quests.alphaDefeated ? 1 : 0,
    };

    for (const def of QUEST_DEFS) {
      if (this.completedQuests.has(def.id)) continue;
      if ((qProgress[def.id] || 0) >= def.goal) {
        this.completedQuests.add(def.id);
        this._addLog(`Quest completed: ${def.title} (+${def.xp} XP, +${def.coins} Coins).`);
        this._awardRewards({ xp: def.xp, coins: def.coins, gems: def.gems || 0, territory: def.territory });
        this._emit("questCompleted", { id: def.id, title: def.title, xp: def.xp, coins: def.coins });
      }
    }
  }

  _findClosestTarget(maxRange) {
    const p = this.player;
    let best = null;
    let bestDist = maxRange;
    for (const entity of [...this.prey, ...this.rivals]) {
      if (!entity.alive) continue;
      const dist = Math.hypot(entity.x - p.x, entity.z - p.z);
      if (dist <= bestDist) {
        best = entity;
        bestDist = dist;
      }
    }
    return best ? { entity: best, dist: bestDist } : null;
  }

  _findTargetsInRadius(radius) {
    const p = this.player;
    return [...this.prey, ...this.rivals].filter(
      (e) => e.alive && Math.hypot(e.x - p.x, e.z - p.z) <= radius
    );
  }

  _applyDamageToEntity(entity, rawDamage, style = "claw") {
    entity.hp = Math.max(0, entity.hp - rawDamage);
    this.targetLockId = entity.id;

    if (style === "frost") {
      entity.slowTimer = 4.0;
    }

    this._emit("hitConfirmed", {
      targetId: entity.id,
      targetName: entity.label,
      kind: entity.kind,
      damage: rawDamage,
      style,
      isPounce: style !== "claw",
      remainingHp: entity.hp,
      maxHp: entity.maxHp,
      x: entity.x,
      y: entity.y + 1.2,
      z: entity.z,
    });

    if (entity.kind === "prey" && entity.hp > 0) {
      entity.aiState = entity.type === "boar" || entity.type === "bison" || entity.type === "bear" ? "charge" : "flee";
    }
    if (entity.kind === "rival" && entity.hp > 0) {
      entity.aiState = "chase";
    }

    if (entity.hp <= 0) {
      entity.alive = false;
      entity.respawnTimer = entity.kind === "rival" ? 45 : 30;
      if (this.targetLockId === entity.id) this.targetLockId = null;

      if (entity.kind === "prey") {
        this.stats.preyHunted += 1;
        this.quests.preyHunted += 1;
        this.player.satiety = clamp(this.player.satiety + 22, 0, 100);
        if (entity.loot && this.inventory[entity.loot] !== undefined) {
          this.inventory[entity.loot] += 1;
          this._emit("itemLooted", { itemId: entity.loot, itemName: ITEMS_META[entity.loot].name });
        }
        this._addLog(`Hunted ${entity.label} (+${entity.xp} XP, +${entity.coins} Coins).`);
      } else {
        this.stats.rivalsDefeated += 1;
        if (entity.isBoss) {
          this.quests.alphaDefeated = true;
          this.inventory.alpha_talisman += 1;
          this._emit("itemLooted", { itemId: "alpha_talisman", itemName: ITEMS_META.alpha_talisman.name });
        }
        this._addLog(`Defeated ${entity.label} (+${entity.xp} XP, +${entity.coins} Coins)!`);
      }

      this._awardRewards({
        xp: entity.xp,
        coins: entity.coins || 25,
        gems: entity.gems || 0,
        territory: entity.territory,
      });
      this._checkQuests();
      this._emit("entityDefeated", {
        targetId: entity.id,
        targetName: entity.label,
        kind: entity.kind,
        isBoss: !!entity.isBoss,
        xp: entity.xp,
        coins: entity.coins || 25,
        x: entity.x,
        y: entity.y,
        z: entity.z,
      });
      this._saveToStorage();
    }
  }

  // Primary Attack: Claw Slash (auto-locks nearest foe within 30m and closes distance)
  triggerBite() {
    if (this.screen !== "play" || this.paused) return false;
    if (this.cooldowns.claw > 0) return false;

    this.player.resting = false;
    const hit = this._findClosestTarget(4.8);
    if (hit) {
      this._autoAttackTargetId = null;
      this.cooldowns.claw = 0.46;
      this.player.biteAnimTimer = 0.28;
      this.player.yaw = Math.atan2(hit.entity.x - this.player.x, hit.entity.z - this.player.z);
      this._applyDamageToEntity(hit.entity, this._clawDamage(), "claw");
      this._emitStateChanged();
      return true;
    }

    // Prefer current locked target if still alive within 30m, else pick nearest target within 30m
    const locked = this.targetLockId
      ? [...this.rivals, ...this.prey].find((e) => e.id === this.targetLockId && e.alive && Math.hypot(e.x - this.player.x, e.z - this.player.z) <= 30)
      : null;
    const pursuitTarget = locked || this._findClosestTarget(30)?.entity || null;
    if (pursuitTarget) {
      this.targetLockId = pursuitTarget.id;
      this._autoAttackTargetId = pursuitTarget.id;
      this.player.yaw = Math.atan2(pursuitTarget.x - this.player.x, pursuitTarget.z - this.player.z);
      this._emitStateChanged();
      return true;
    }

    this.cooldowns.claw = 0.46;
    this.player.biteAnimTimer = 0.28;
    this._emit("biteSwung", { x: this.player.x, y: this.player.y, z: this.player.z, yaw: this.player.yaw });
    this._emitStateChanged();
    return true;
  }

  // Skill 1: Frost Bite (Pounce + Ice Chill)
  triggerPounce() {
    if (this.screen !== "play" || this.paused) return false;
    if (this.cooldowns.frost_bite > 0) return false;

    this.player.resting = false;
    this._autoAttackTargetId = null;
    this.cooldowns.frost_bite = 4.2;

    const nearest = this._findClosestTarget(11.5);
    let dirX = Math.sin(this.player.yaw);
    let dirZ = Math.cos(this.player.yaw);
    if (nearest) {
      const dx = nearest.entity.x - this.player.x;
      const dz = nearest.entity.z - this.player.z;
      const len = Math.hypot(dx, dz) || 1;
      dirX = dx / len;
      dirZ = dz / len;
      this.player.yaw = Math.atan2(dirX, dirZ);
    }

    this.player.pouncing = true;
    this.player.pounceTimer = 0.3;
    this.player.pounceDirX = dirX;
    this.player.pounceDirZ = dirZ;
    this._emit("frostCast", { x: this.player.x, y: this.player.y, z: this.player.z });
    this._emitStateChanged();
    return true;
  }

  // Skill 2: Healing Totem (plus river drink if near river)
  triggerDrinkOrForage() {
    if (this.screen !== "play" || this.paused) return false;
    const p = this.player;
    p.resting = false;

    if (distanceToRiver(p.x, p.z) < 10.5) {
      p.water = clamp(p.water + 38, 0, 100);
      p.health = clamp(p.health + 45, 0, p.maxHealth);
      this._addLog("Drank crisp water from Silver River (+38 Hydration, +45 HP).");
      this._emit("waterDrunk", { x: p.x, y: p.y, z: p.z });
      this._emitStateChanged();
      return true;
    }

    const herb = this.herbs.find((h) => h.active && Math.hypot(h.x - p.x, h.z - p.z) < 4.5);
    if (herb) {
      herb.active = false;
      herb.respawnTimer = 45;
      this.inventory.silver_herb += 1;
      this._addLog("Gathered Silverleaf Herb into Satchel.");
      this._emit("itemLooted", { itemId: "silver_herb", itemName: ITEMS_META.silver_herb.name });
      this._saveToStorage();
      this._emitStateChanged();
      return true;
    }

    if (this.cooldowns.healing_totem > 0) return false;
    this.cooldowns.healing_totem = 11.0;
    const healPerSec = 26 + (p.skills.healing_totem - 1) * 10;
    this.activeTotem = { x: p.x, y: p.y, z: p.z, radius: 7.5, remaining: 6.0, healPerSec, tickAccum: 0 };
    this._addLog("Summoned Healing Totem for 6s.");
    this._emit("totemPlaced", { x: p.x, y: p.y, z: p.z });
    this._emitStateChanged();
    return true;
  }

  // Skill 3: Thunder Strike AoE
  triggerThunderStrike() {
    if (this.screen !== "play" || this.paused) return false;
    if (this.cooldowns.thunder_storm > 0) return false;

    this.player.resting = false;
    this.cooldowns.thunder_storm = 8.2;
    const p = this.player;
    const dmg = this._thunderDamage();
    const targets = this._findTargetsInRadius(8.0);
    for (const t of targets) {
      this._applyDamageToEntity(t, dmg, "thunder");
    }
    this._addLog(`Thunder Strike blasted ${targets.length} foe(s)!`);
    this._emit("thunderStruck", { x: p.x, y: p.y, z: p.z, hits: targets.length });
    this._emitStateChanged();
    return true;
  }

  // Skill 4: 2-Charge Dash Surge / Dodge
  triggerDodge() {
    if (this.screen !== "play" || this.paused) return false;
    const p = this.player;
    if (p.dashCharges <= 0 || p.dodging) return false;

    p.resting = false;
    this._autoAttackTargetId = null;
    p.dashCharges -= 1;
    p.dodging = true;
    p.dodgeTimer = 0.28;
    p.dodgeInvulnTimer = 0.38;

    const move = this._computeDesiredWorldDir();
    if (move.len > 0.1) {
      p.dodgeDirX = move.dx;
      p.dodgeDirZ = move.dz;
      p.yaw = Math.atan2(move.dx, move.dz);
    } else {
      p.dodgeDirX = Math.sin(p.yaw);
      p.dodgeDirZ = Math.cos(p.yaw);
    }

    this.stats.dodges += 1;
    this._emit("wolfDodged", { x: p.x, y: p.y, z: p.z, chargesLeft: p.dashCharges });
    this._emitStateChanged();
    return true;
  }

  triggerHowl() {
    if (this.screen !== "play" || this.paused) return false;
    if (this.cooldowns.howl > 0) return false;

    this.player.resting = false;
    this.cooldowns.howl = 6.0;
    this.player.howlTimer = 1.1;
    this.player.furyRemaining = 9;
    this.stats.howls += 1;
    this.quests.firstHowlDone = true;
    this._checkQuests();

    this._addLog("Pack Howl echoed across the valley! Pack Fury (+35% Attack) active for 9s.");
    this._emit("howlTriggered", { x: this.player.x, y: this.player.y, z: this.player.z, day: this.day });
    this._emitStateChanged();
    return true;
  }

  triggerRest() {
    if (this.screen !== "play" || this.paused) return false;
    this.player.resting = !this.player.resting;
    this._emitStateChanged();
    return true;
  }

  triggerMark() {
    if (this.screen !== "play" || this.paused) return false;
    if (this.cooldowns.mark > 0) return false;

    this.player.resting = false;
    this.cooldowns.mark = 4.0;
    const mx = this.player.x - Math.sin(this.player.yaw) * 1.45;
    const mz = this.player.z - Math.cos(this.player.yaw) * 1.45;
    const my = getTerrainHeight(mx, mz);
    this.scentMarks.push({ id: `mark_${this._nextEntityUid++}`, x: mx, y: my, z: mz, ttl: 90 });
    if (this.scentMarks.length > 14) this.scentMarks.shift();

    this.quests.marksPlaced += 1;
    this._awardRewards({ xp: 28, coins: 20, territory: 6 });
    this._checkQuests();
    this._addLog(`Marked scent post in ${getRegionName(x, z)} (+6% Territory).`);
    this._emit("territoryMarked", { x, y, z, territory: this.player.territory });
    this._saveToStorage();
    this._emitStateChanged();
    return true;
  }

  useItem(itemId) {
    const meta = ITEMS_META[itemId];
    if (!meta || (this.inventory[itemId] || 0) <= 0) return false;
    this.inventory[itemId] -= 1;

    const p = this.player;
    p.health = clamp(p.health + meta.hp, 0, p.maxHealth);
    p.satiety = clamp(p.satiety + meta.satiety, 0, 100);
    p.water = clamp(p.water + meta.water, 0, 100);
    if (meta.fury > 0) p.furyRemaining = Math.max(p.furyRemaining, meta.fury);

    this._addLog(`Used ${meta.name}.`);
    this._emit("itemUsed", { itemId, itemName: meta.name });
    this._saveToStorage();
    this._emitStateChanged();
    return true;
  }

  advanceDay() {
    this.day += 1;
    this.weatherIndex = (this.weatherIndex + 1) % WEATHER_TYPES.length;
    this._addLog(`Dawn of Day ${this.day} — ${WEATHER_TYPES[this.weatherIndex].label}.`);
    this._emit("dayAdvanced", { day: this.day, weatherIndex: this.weatherIndex });
    this._saveToStorage();
    this._emitStateChanged();
  }

  _computeDesiredWorldDir() {
    const rawRight = clamp(this._input.joyX + this._input.keysRight, -1, 1);
    const rawForward = clamp(this._input.joyY + this._input.keysForward, -1, 1);
    const mag = Math.hypot(rawRight, rawForward);
    if (mag < 0.08) return { dx: 0, dz: 0, len: 0 };

    const scale = Math.min(1, mag) / mag;
    const right = rawRight * scale;
    const forward = rawForward * scale;
    const yaw = this._input.cameraYaw;

    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const dx = forward * sinY - right * cosY;
    const dz = forward * cosY + right * sinY;
    return { dx, dz, len: Math.min(1, mag) };
  }

  _damagePlayer(amount, sourceName) {
    const p = this.player;
    if (p.dodgeInvulnTimer > 0) {
      this._emit("attackEvaded", { sourceName, x: p.x, y: p.y + 1.2, z: p.z });
      return;
    }

    const gear = this._getGearTotals();
    const breedDefBoost = p.breedId === "shadow" ? 0.08 : p.breedId === "silver_alpha" ? 0.06 : 0;
    const armorReduction = clamp((p.attrs.defenseStat - 1) * 0.05 + gear.def * 0.005 + breedDefBoost, 0, 0.65);
    const finalDmg = Math.max(6, Math.round(amount * (1 - armorReduction)));
    p.health = Math.max(0, p.health - finalDmg);
    p.resting = false;

    this._emit("wolfDamaged", {
      damage: finalDmg,
      sourceName,
      health: p.health,
      maxHealth: p.maxHealth,
      x: p.x,
      y: p.y + 1.2,
      z: p.z,
    });

    if (p.health <= 0) {
      p.x = -18;
      p.z = 22;
      p.y = getTerrainHeight(p.x, p.z);
      p.health = Math.round(p.maxHealth * 0.7);
      p.territory = Math.max(0, p.territory - 4);
      this._addLog(`Overwhelmed by ${sourceName}. Recovered at Elder Pine Sanctuary.`);
      this._emit("playerRevived", { x: p.x, y: p.y, z: p.z });
      this._saveToStorage();
    }
  }

  step(rawDt, nowMs = this._nowMs + rawDt * 1000) {
    this._nowMs = nowMs;
    if (this.screen !== "play" || this.paused) return;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    const p = this.player;
    for (const key of Object.keys(this.cooldowns)) {
      if (this.cooldowns[key] > 0) this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt);
    }
    if (p.howlTimer > 0) p.howlTimer = Math.max(0, p.howlTimer - dt);
    if (p.biteAnimTimer > 0) p.biteAnimTimer = Math.max(0, p.biteAnimTimer - dt);
    if (p.furyRemaining > 0) p.furyRemaining = Math.max(0, p.furyRemaining - dt);
    if (p.dodgeInvulnTimer > 0) p.dodgeInvulnTimer = Math.max(0, p.dodgeInvulnTimer - dt);

    // Dash charge recharge
    if (p.dashCharges < p.dashMaxCharges) {
      p.dashRechargeTimer += dt;
      const rechargeDur = Math.max(1.8, 3.4 - (p.skills.shadow_dash - 1) * 0.35);
      if (p.dashRechargeTimer >= rechargeDur) {
        p.dashRechargeTimer = 0;
        p.dashCharges += 1;
      }
    } else {
      p.dashRechargeTimer = 0;
    }

    this._stepPlayerMotion(dt);
    this._stepNeedsTotemAndLandmarks(dt);
    this._stepPack(dt);
    this._stepPrey(dt);
    this._stepRivals(dt);
    this._stepHerbsAndMarks(dt);
    if (this.gameMode === "domination") this._stepDomination(dt);

    if (nowMs - this._lastStateEmitMs >= 100) {
      this._lastStateEmitMs = nowMs;
      this._emitStateChanged();
    }
  }

  _resolveSolidCollisions(entity, entityRadius = 0.72) {
    const obstacles = getObstaclesNear(entity.x, entity.z, 10);
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      const minDist = ob.radius + entityRadius;
      const dx = entity.x - ob.x;
      const dz = entity.z - ob.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = minDist - dist;
          entity.x += (dx / dist) * push;
          entity.z += (dz / dist) * push;
        } else {
          entity.x += minDist;
        }
      }
    }
  }

  _stepPlayerMotion(dt) {
    const p = this.player;

    if (p.pouncing) {
      this._autoAttackTargetId = null;
      p.pounceTimer -= dt;
      const lungeSpeed = 24;
      p.vx = p.pounceDirX * lungeSpeed;
      p.vz = p.pounceDirZ * lungeSpeed;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.speed = lungeSpeed;
      p.isMoving = true;

      const hit = this._findClosestTarget(3.8);
      if (hit) {
        p.pouncing = false;
        const dmg = this._frostDamage();
        this._applyDamageToEntity(hit.entity, dmg, "frost");
        this._emit("pounceImpact", { x: hit.entity.x, y: hit.entity.y, z: hit.entity.z, damage: dmg, style: "frost" });
      } else if (p.pounceTimer <= 0) {
        p.pouncing = false;
        this._emit("pounceImpact", { x: p.x, y: p.y, z: p.z, damage: 0, style: "frost" });
      }
    } else if (p.dodging) {
      this._autoAttackTargetId = null;
      p.dodgeTimer -= dt;
      const dashSpeed = 23;
      p.vx = p.dodgeDirX * dashSpeed;
      p.vz = p.dodgeDirZ * dashSpeed;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.speed = dashSpeed;
      p.isMoving = true;
      if (p.dodgeTimer <= 0) p.dodging = false;
    } else {
      const dir = this._computeDesiredWorldDir();
      if (dir.len > 0.08) {
        this._autoAttackTargetId = null;
        p.resting = false;
        const canSprint = this._input.sprint;
        p.isSprinting = canSprint;
        const maxSpd = this._moveSpeedCap() * (canSprint ? 1.38 : 1.0) * dir.len;
        p.vx = dir.dx * maxSpd;
        p.vz = dir.dz * maxSpd;
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.speed = maxSpd;
        p.isMoving = true;
        p.yaw = lerpAngle(p.yaw, Math.atan2(dir.dx, dir.dz), Math.min(1, 14 * dt));
      } else if (this._autoAttackTargetId) {
        const target = [...this.rivals, ...this.prey].find((e) => e.id === this._autoAttackTargetId && e.alive);
        if (!target) {
          this._autoAttackTargetId = null;
          p.vx = 0;
          p.vz = 0;
          p.speed = 0;
          p.isMoving = false;
          p.isSprinting = false;
        } else {
          const dx = target.x - p.x;
          const dz = target.z - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= 4.3) {
            this._autoAttackTargetId = null;
            p.vx = 0;
            p.vz = 0;
            p.speed = 0;
            p.isMoving = false;
            p.isSprinting = false;
            p.yaw = Math.atan2(dx, dz);
            if (this.cooldowns.claw <= 0) {
              this.cooldowns.claw = 0.46;
              p.biteAnimTimer = 0.28;
              this._applyDamageToEntity(target, this._clawDamage(), "claw");
            }
          } else {
            const nx = dx / (dist || 1);
            const nz = dz / (dist || 1);
            const pursuitSpd = this._moveSpeedCap() * 1.24;
            p.vx = nx * pursuitSpd;
            p.vz = nz * pursuitSpd;
            p.x += p.vx * dt;
            p.z += p.vz * dt;
            p.speed = pursuitSpd;
            p.isMoving = true;
            p.isSprinting = true;
            p.yaw = lerpAngle(p.yaw, Math.atan2(nx, nz), Math.min(1, 16 * dt));
          }
        }
      } else {
        p.vx = 0;
        p.vz = 0;
        p.speed = 0;
        p.isMoving = false;
        p.isSprinting = false;
      }
    }

    this._resolveSolidCollisions(p, 0.72);

    // Keep Domination Arena scoped to Beacon Valley; allow infinite open-world exploration in Co-Op!
    if (this.gameMode === "domination") {
      const r = Math.hypot(p.x, p.z);
      if (r > WORLD_RADIUS) {
        const scale = WORLD_RADIUS / r;
        p.x *= scale;
        p.z *= scale;
      }
    }
    p.y = getTerrainHeight(p.x, p.z);
  }

  _stepNeedsTotemAndLandmarks(dt) {
    const p = this.player;
    p.water = clamp(p.water - (p.isSprinting ? 0.35 : 0.16) * dt, 0, 100);
    p.satiety = clamp(p.satiety - (p.isSprinting ? 0.32 : 0.14) * dt, 0, 100);

    if (p.resting && p.water > 15 && p.satiety > 15) {
      p.health = clamp(p.health + 38 * dt, 0, p.maxHealth);
    }

    if (this.activeTotem) {
      this.activeTotem.remaining -= dt;
      if (Math.hypot(p.x - this.activeTotem.x, p.z - this.activeTotem.z) <= this.activeTotem.radius) {
        p.health = clamp(p.health + this.activeTotem.healPerSec * dt, 0, p.maxHealth);
        p.water = clamp(p.water + 4 * dt, 0, 100);
      }
      if (this.activeTotem.remaining <= 0) this.activeTotem = null;
    }

    for (const lm of LANDMARKS) {
      if (this.discoveredLandmarks.has(lm.id)) continue;
      if (Math.hypot(p.x - lm.x, p.z - lm.z) <= lm.radius) {
        this.discoveredLandmarks.add(lm.id);
        this._addLog(`Discovered ${lm.name}! (+${lm.xp} XP, +${lm.coins} Coins)`);
        this._awardRewards({ xp: lm.xp, coins: lm.coins, territory: 5 });
        this._checkQuests();
        this._emit("landmarkDiscovered", { id: lm.id, name: lm.name, xp: lm.xp });
        this._saveToStorage();
      }
    }
  }

  _stepDomination(dt) {
    const dom = this.domination;
    if (dom.winner) return;
    const p = this.player;

    let blueHolders = 0;
    let redHolders = 0;

    for (const b of dom.beacons) {
      let delta = 0;
      if (Math.hypot(p.x - b.x, p.z - b.z) <= b.radius) delta += 22;
      for (const mate of this.pack) {
        if (Math.hypot(mate.x - b.x, mate.z - b.z) <= b.radius) delta += 10;
      }
      for (const r of this.rivals) {
        if (r.alive && Math.hypot(r.x - b.x, r.z - b.z) <= b.radius) delta -= 16;
      }
      // Gentle neutral tug from rival side on east ridge
      if (b.id === "beacon_crag" && delta === 0) delta = -4;

      b.control = clamp(b.control + delta * dt, -100, 100);
      const prevOwner = b.owner;
      if (b.control >= 60) b.owner = "blue";
      else if (b.control <= -60) b.owner = "red";
      else b.owner = "neutral";

      if (b.owner !== prevOwner && b.owner === "blue") {
        this._awardRewards({ xp: 60, coins: 45 });
        this._addLog(`Alpha Pack captured ${b.name}!`);
        this._emit("beaconCaptured", { id: b.id, name: b.name, owner: "blue" });
      }

      if (b.owner === "blue") blueHolders += 1;
      else if (b.owner === "red") redHolders += 1;
    }

    dom.blueScore = clamp(dom.blueScore + blueHolders * 2.4 * dt, 0, dom.targetScore);
    dom.redScore = clamp(dom.redScore + redHolders * 2.0 * dt, 0, dom.targetScore);

    if (dom.blueScore >= dom.targetScore) {
      dom.winner = "blue";
      this._awardRewards({ xp: 240, coins: 220, gems: 5, territory: 15 });
      this._addLog("DOMINATION VICTORY! Alpha Pack claimed the Arena (+240 XP, +220 Coins, +5 Gems).");
      this._emit("dominationFinished", { winner: "blue" });
      this._saveToStorage();
    } else if (dom.redScore >= dom.targetScore) {
      dom.winner = "red";
      this._addLog("Domination match ended — Crimson Pack held more beacons.");
      this._emit("dominationFinished", { winner: "red" });
    }
  }

  _stepPack(dt) {
    const p = this.player;
    const lockedTarget =
      [...this.rivals, ...this.prey].find((e) => e.id === this.targetLockId && e.alive) || null;

    this.pack.forEach((mate, idx) => {
      if (mate.attackCd > 0) mate.attackCd = Math.max(0, mate.attackCd - dt);
      let tx = p.x + Math.cos(p.yaw + (idx === 0 ? -2.2 : 2.2)) * 4.8;
      let tz = p.z + Math.sin(p.yaw + (idx === 0 ? -2.2 : 2.2)) * 4.8;
      let moveSpd = 8.4;

      if (lockedTarget && (p.furyRemaining > 0 || lockedTarget.kind === "rival")) {
        tx = lockedTarget.x + (idx === 0 ? -1.8 : 1.8);
        tz = lockedTarget.z + (idx === 0 ? 1.4 : -1.4);
        moveSpd = 10.8;
        if (Math.hypot(lockedTarget.x - mate.x, lockedTarget.z - mate.z) < 3.4 && mate.attackCd <= 0) {
          mate.attackCd = 1.65;
          const packDmg = Math.round(24 + p.level * 6 + (p.furyRemaining > 0 ? 14 : 0));
          this._applyDamageToEntity(lockedTarget, packDmg, "claw");
        }
      }

      const dx = tx - mate.x;
      const dz = tz - mate.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.2) {
        const stepDist = Math.min(dist, moveSpd * dt);
        mate.x += (dx / dist) * stepDist;
        mate.z += (dz / dist) * stepDist;
        mate.speed = moveSpd;
        mate.yaw = lerpAngle(mate.yaw, Math.atan2(dx, dz), Math.min(1, 10 * dt));
      } else {
        mate.speed = 0;
      }
      this._resolveSolidCollisions(mate, 0.68);
      mate.y = getTerrainHeight(mate.x, mate.z);
    });
  }

  _stepPrey(dt) {
    const p = this.player;
    for (let idx = 0; idx < this.prey.length; idx++) {
      const item = this.prey[idx];
      if (item.slowTimer > 0) item.slowTimer = Math.max(0, item.slowTimer - dt);
      if (item.counterCd > 0) item.counterCd = Math.max(0, item.counterCd - dt);
      if (!item.alive) {
        item.respawnTimer -= dt;
        if (item.respawnTimer <= 0) {
          item.alive = true;
          item.hp = item.maxHp;
          // Respawn uniformly around player region if in infinite open world beyond 180m
          if (Math.hypot(item.homeX - p.x, item.homeZ - p.z) > 190 && this.gameMode === "coop") {
            const ang = ((idx * 137.5) % 360) * (Math.PI / 180);
            const dist = 55 + ((idx * 29) % 120);
            item.homeX = p.x + Math.cos(ang) * dist;
            item.homeZ = p.z + Math.sin(ang) * dist;
          }
          item.x = item.homeX;
          item.z = item.homeZ;
          item.y = getTerrainHeight(item.x, item.z);
          item.aiState = "graze";
          item.slowTimer = 0;
        }
        continue;
      }

      const speedMult = item.slowTimer > 0 ? 0.5 : 1.0;
      const dxP = item.x - p.x;
      const dzP = item.z - p.z;
      const distP = Math.hypot(dxP, dzP);
      const aggressive = item.type === "boar" || item.type === "bison" || item.type === "bear";
      const aggroRadius = item.aggroRadius || (aggressive ? 18 : 0);

      // Keep infinite Co-Op world uniformly populated around far-roaming players
      if (this.gameMode === "coop" && distP > 270 && item.aiState === "graze") {
        const ang = ((idx * 137.5 + this._nowMs * 0.001) % 360) * (Math.PI / 180);
        const dist = 85 + ((idx * 37) % 115);
        item.homeX = p.x + Math.cos(ang) * dist;
        item.homeZ = p.z + Math.sin(ang) * dist;
        item.x = item.homeX;
        item.z = item.homeZ;
        this._resolveSolidCollisions(item, 0.85);
        item.y = getTerrainHeight(item.x, item.z);
        continue;
      }

      // Proximity aggro radius: entering aggressive animal radius attracts immediate hostility!
      if (aggressive && distP <= aggroRadius) {
        if (item.aiState !== "charge") {
          item.aiState = "charge";
          this._emit("animalAggro", { id: item.id, label: item.label, x: item.x, y: item.y + 1.2, z: item.z });
        }
        if (distP > 2.4) {
          const nx = (p.x - item.x) / (distP || 1);
          const nz = (p.z - item.z) / (distP || 1);
          const spd = item.baseSpeed * speedMult;
          item.x += nx * spd * dt;
          item.z += nz * spd * dt;
          item.yaw = lerpAngle(item.yaw, Math.atan2(nx, nz), Math.min(1, 10 * dt));
          item.speed = spd;
        } else {
          item.speed = 0;
          if (item.counterCd <= 0) {
            item.counterCd = 1.9;
            this._damagePlayer(item.counterDamage, item.label);
          }
        }
      } else if (aggressive && item.aiState === "charge" && distP < 28) {
        const nx = (p.x - item.x) / (distP || 1);
        const nz = (p.z - item.z) / (distP || 1);
        const spd = item.baseSpeed * speedMult;
        item.x += nx * spd * dt;
        item.z += nz * spd * dt;
        item.yaw = lerpAngle(item.yaw, Math.atan2(nx, nz), Math.min(1, 10 * dt));
        item.speed = spd;
      } else if (distP < 15 && !aggressive) {
        item.aiState = "flee";
        const nx = dxP / (distP || 1);
        const nz = dzP / (distP || 1);
        const spd = item.baseSpeed * speedMult;
        item.x += nx * spd * dt;
        item.z += nz * spd * dt;
        item.yaw = lerpAngle(item.yaw, Math.atan2(nx, nz), Math.min(1, 10 * dt));
        item.speed = spd;
      } else {
        item.aiState = "graze";
        item.wanderTimer -= dt;
        if (item.wanderTimer <= 0) {
          item.wanderTimer = 3.2;
          const backToHome = Math.atan2(item.homeX - item.x, item.homeZ - item.z);
          item.yaw = backToHome + ((item.id.charCodeAt(item.id.length - 1) % 5) - 2) * 0.45;
        }
        const spd = 1.6 * speedMult;
        item.x += Math.sin(item.yaw) * spd * dt;
        item.z += Math.cos(item.yaw) * spd * dt;
        item.speed = spd;
      }

      if (this.gameMode === "domination") {
        const r = Math.hypot(item.x, item.z);
        if (r > WORLD_RADIUS - 8) {
          item.x *= (WORLD_RADIUS - 8) / r;
          item.z *= (WORLD_RADIUS - 8) / r;
        }
      }
      this._resolveSolidCollisions(item, item.type === "bear" || item.type === "bison" ? 1.0 : 0.7);
      item.y = getTerrainHeight(item.x, item.z);
    }
  }

  _stepRivals(dt) {
    const p = this.player;
    for (let idx = 0; idx < this.rivals.length; idx++) {
      const rival = this.rivals[idx];
      if (rival.slowTimer > 0) rival.slowTimer = Math.max(0, rival.slowTimer - dt);
      if (rival.attackCd > 0) rival.attackCd = Math.max(0, rival.attackCd - dt);
      if (!rival.alive) {
        rival.respawnTimer -= dt;
        if (rival.respawnTimer <= 0) {
          rival.alive = true;
          rival.hp = rival.maxHp;
          rival.x = rival.homeX;
          rival.z = rival.homeZ;
          rival.y = getTerrainHeight(rival.x, rival.z);
          rival.aiState = "patrol";
          rival.windupTimer = 0;
        }
        continue;
      }

      const speedMult = rival.slowTimer > 0 ? 0.5 : 1.0;
      const dx = p.x - rival.x;
      const dz = p.z - rival.z;
      const dist = Math.hypot(dx, dz);
      const aggroR = rival.aggroRadius || 26;

      if (this.gameMode === "coop" && !rival.isBoss && dist > 290 && rival.aiState === "patrol") {
        const ang = ((idx * 90 + 45) * Math.PI) / 180;
        rival.homeX = p.x + Math.cos(ang) * 110;
        rival.homeZ = p.z + Math.sin(ang) * 110;
        rival.x = rival.homeX;
        rival.z = rival.homeZ;
        this._resolveSolidCollisions(rival, 0.76);
        rival.y = getTerrainHeight(rival.x, rival.z);
        continue;
      }

      if (rival.aiState === "windup") {
        rival.speed = 0;
        rival.yaw = lerpAngle(rival.yaw, Math.atan2(dx, dz), Math.min(1, 14 * dt));
        rival.windupTimer -= dt;
        if (rival.windupTimer <= 0) {
          rival.aiState = "chase";
          rival.attackCd = 1.8;
          if (dist < 4.5) this._damagePlayer(rival.damage, rival.name);
        }
      } else if (dist <= aggroR) {
        rival.aiState = "chase";
        if (dist > 3.1) {
          const nx = dx / (dist || 1);
          const nz = dz / (dist || 1);
          const spd = rival.baseSpeed * speedMult;
          rival.x += nx * spd * dt;
          rival.z += nz * spd * dt;
          rival.yaw = lerpAngle(rival.yaw, Math.atan2(nx, nz), Math.min(1, 11 * dt));
          rival.speed = spd;
        } else if (rival.attackCd <= 0) {
          rival.aiState = "windup";
          rival.windupTimer = 0.58;
          rival.speed = 0;
          this._emit("enemyTelegraph", { id: rival.id, name: rival.name, x: rival.x, y: rival.y + 1.4, z: rival.z });
        } else {
          rival.speed = 0;
        }
      } else {
        rival.aiState = "patrol";
        const hx = rival.homeX - rival.x;
        const hz = rival.homeZ - rival.z;
        const hDist = Math.hypot(hx, hz);
        if (hDist > 2.5) {
          const spd = 3.2 * speedMult;
          rival.x += (hx / hDist) * spd * dt;
          rival.z += (hz / hDist) * spd * dt;
          rival.yaw = lerpAngle(rival.yaw, Math.atan2(hx, hz), Math.min(1, 6 * dt));
          rival.speed = spd;
        } else {
          rival.speed = 0;
        }
      }

      this._resolveSolidCollisions(rival, rival.isBoss ? 0.92 : 0.72);
      rival.y = getTerrainHeight(rival.x, rival.z);
    }
  }

  _stepHerbsAndMarks(dt) {
    for (const h of this.herbs) {
      if (!h.active) {
        h.respawnTimer -= dt;
        if (h.respawnTimer <= 0) h.active = true;
      }
    }
    for (let i = this.scentMarks.length - 1; i >= 0; i--) {
      this.scentMarks[i].ttl -= dt;
      if (this.scentMarks[i].ttl <= 0) this.scentMarks.splice(i, 1);
    }
  }

  _computeContextPrompt() {
    const p = this.player;
    if (distanceToRiver(p.x, p.z) < 10.5) {
      return { key: "E", action: "drink", label: "Press E — Drink from Silver River" };
    }
    const nearHerb = this.herbs.find((h) => h.active && Math.hypot(h.x - p.x, h.z - p.z) < 4.5);
    if (nearHerb) {
      return { key: "E", action: "forage", label: "Press E — Gather Silverleaf Herb" };
    }
    const nearCombat = this._findClosestTarget(4.8);
    if (nearCombat) {
      return { key: "F / Click", action: "claw", label: `Claw Slash or Frost Bite ${nearCombat.entity.label}` };
    }
    return null;
  }

  _buildQuestViews() {
    const progressById = {
      q_first_howl: (this.quests.firstHowlDone ? 1 : 0) + Math.min(1, this.quests.marksPlaced),
      q_hunt_prey: this.quests.preyHunted,
      q_explore_valley: this.discoveredLandmarks.size,
      q_defeat_alpha: this.quests.alphaDefeated ? 1 : 0,
    };
    return QUEST_DEFS.map((def) => {
      const done = this.completedQuests.has(def.id);
      const current = done ? def.goal : Math.min(def.goal, progressById[def.id] || 0);
      return { ...def, current, completed: done };
    });
  }

  getState() {
    const p = this.player;
    const locked =
      [...this.rivals, ...this.prey].find((e) => e.id === this.targetLockId && e.alive) ||
      this._findClosestTarget(14)?.entity ||
      null;

    return {
      screen: this.screen,
      gameMode: this.gameMode,
      selectedMapId: this.selectedMapId,
      mapZones: MAP_ZONES,
      paused: this.paused,
      day: this.day,
      weatherIndex: this.weatherIndex,
      weather: WEATHER_TYPES[this.weatherIndex],
      region: getRegionName(p.x, p.z),
      gameRules: GAME_RULES,
      autoAttackTargetId: this._autoAttackTargetId,
      breed: this._getBreed(),
      breeds: WOLF_BREEDS,
      skillDefs: SKILL_DEFS,
      player: {
        ...p,
        attrs: { ...p.attrs },
        skills: { ...p.skills },
        cp: this._computeCp(),
        clawDamage: this._clawDamage(),
        frostDamage: this._frostDamage(),
        thunderDamage: this._thunderDamage(),
        moveSpeed: this._moveSpeedCap(),
      },
      cooldowns: { ...this.cooldowns },
      activeTotem: this.activeTotem ? { ...this.activeTotem } : null,
      domination: {
        ...this.domination,
        beacons: this.domination.beacons.map((b) => ({ ...b })),
      },
      discoveredLandmarks: [...this.discoveredLandmarks],
      landmarks: LANDMARKS,
      inventory: { ...this.inventory },
      quests: this._buildQuestViews(),
      stats: { ...this.stats },
      pack: this.pack.map((m) => ({ ...m })),
      prey: this.prey.map((e) => ({ ...e })),
      rivals: this.rivals.map((r) => ({ ...r })),
      herbs: this.herbs.map((h) => ({ ...h })),
      scentMarks: this.scentMarks.map((m) => ({ ...m })),
      targetLock: locked
        ? {
            id: locked.id,
            name: locked.label,
            kind: locked.kind,
            hp: locked.hp,
            maxHp: locked.maxHp,
            isBoss: !!locked.isBoss || !!locked.isElite,
            telegraphing: locked.aiState === "windup",
          }
        : null,
      contextPrompt: this._computeContextPrompt(),
      logs: this.logs.slice(0, 12),
      riverXAt,
      equippedPlatform: this.equippedPlatform,
      ownedPlatforms: [...this.ownedPlatforms],
      denPlatforms: DEN_PLATFORMS,
      equippedGear: { ...this.equippedGear },
      ownedGear: [...this.ownedGear],
      shopGear: SHOP_GEAR,
      ownedSkins: [...this.ownedSkins],
      claimedPacks: [...this.claimedPacks],
      resourcePacks: RESOURCE_PACKS,
    };
  }

  _emitStateChanged() {
    this._emit("stateChanged", this.getState());
  }
}
