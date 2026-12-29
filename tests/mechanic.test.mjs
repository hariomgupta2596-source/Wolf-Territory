import assert from "node:assert/strict";
import test from "node:test";
import { WolfTerritoryMechanic } from "../src/mechanic/WolfTerritoryMechanic.js";
import { DOMINATION_BEACONS, LANDMARKS, getTerrainHeight } from "../src/mechanic/worldData.js";
import { LocalAccountManager } from "../src/ui/LocalAccountManager.js";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test("Title -> Den -> Customize Breed -> Play -> Pause lifecycle", () => {
  const m = new WolfTerritoryMechanic();
  assert.equal(m.getState().screen, "title");

  m.openDen();
  assert.equal(m.getState().screen, "den");

  const startCp = m.getState().player.cp;
  m.setWolfProfile({ name: "Fenrir", gender: "female", breedId: "silver_alpha" });
  const afterProfile = m.getState();
  assert.equal(afterProfile.player.name, "Fenrir");
  assert.equal(afterProfile.player.gender, "female");
  assert.equal(afterProfile.breed.id, "silver_alpha");
  assert.ok(afterProfile.player.cp > startCp);

  m.startGame();
  assert.equal(m.getState().screen, "play");

  m.setMovementInput({ keysForward: 1, cameraYaw: 0 });
  m.step(0.05, 100);
  const zMoved = m.getState().player.z;
  assert.ok(zMoved > 22);

  m.pauseGame();
  m.step(0.05, 200);
  assert.equal(m.getState().player.z, zMoved);
  m.resumeGame();
  assert.equal(m.getState().paused, false);
});

test("Attribute & Skill upgrades consume Alpha Points / Coins and boost Combat Power", () => {
  const m = new WolfTerritoryMechanic();
  m.openDen();
  const cp0 = m.getState().player.cp;

  assert.equal(m.upgradeStat("attackStat"), true);
  assert.ok(m.getState().player.cp > cp0);

  const coinsBefore = m.getState().player.coins;
  assert.equal(m.upgradeSkill("thunder_storm"), true);
  assert.equal(m.getState().player.skills.thunder_storm, 2);
  assert.ok(m.getState().player.coins < coinsBefore);
});

test("Elemental Skills: Frost Bite slows targets, Thunder Strike hits AoE, Healing Totem heals", () => {
  const m = new WolfTerritoryMechanic();
  m.startGame();

  const target = m.rivals[0];
  m.player.x = target.x - 2.0;
  m.player.z = target.z;
  m.player.y = getTerrainHeight(m.player.x, m.player.z);

  const hpBefore = target.hp;
  assert.equal(m.triggerPounce(), true);
  for (let i = 0; i < 10; i++) m.step(0.04, 100 + i * 40);
  assert.ok(target.hp < hpBefore, "Frost Bite lunge hit target");
  assert.ok(target.slowTimer > 2.5, "Frost Bite applied slow debuff");

  const hpAfterFrost = target.hp;
  assert.equal(m.triggerThunderStrike(), true);
  assert.ok(target.hp < hpAfterFrost, "Thunder Strike damaged nearby enemy");

  // Move away from river to trigger Healing Totem
  m.player.x = -40;
  m.player.z = -30;
  m.player.health = 200;
  assert.equal(m.triggerDrinkOrForage(), true);
  assert.ok(m.getState().activeTotem !== null);
  m.step(0.5, 800);
  assert.ok(m.getState().player.health > 200);
});

test("2-Charge Dash Surge consumes charges, grants i-frames, and recharges over time", () => {
  const m = new WolfTerritoryMechanic();
  m.startGame();
  assert.equal(m.getState().player.dashCharges, 2);

  assert.equal(m.triggerDodge(), true);
  assert.equal(m.getState().player.dashCharges, 1);

  const hp = m.player.health;
  m._damagePlayer(50, "Grizzly Matriarch");
  assert.equal(m.player.health, hp, "Dash i-frames prevented hit");

  // Advance past dash duration + recharge duration
  for (let i = 0; i < 90; i++) m.step(0.05, 100 + i * 50);
  assert.equal(m.getState().player.dashCharges, 2);
});

test("4v4 Domination Mode captures beacons and increments Blue Pack score", () => {
  const storage = createMemoryStorage();
  const m = new WolfTerritoryMechanic({ storage });
  m.startGame("domination");
  assert.equal(m.getState().gameMode, "domination");

  const beacon = DOMINATION_BEACONS[0];
  m.player.x = beacon.x;
  m.player.z = beacon.z;
  for (let i = 0; i < 80; i++) m.step(0.05, 100 + i * 50);

  const st = m.getState();
  assert.equal(st.domination.beacons[0].owner, "blue");
  assert.ok(st.domination.blueScore > 0);
});

test("LocalAccountManager registers, isolates saves per profile on device, and supports passcode lock", async () => {
  const storage = createMemoryStorage();
  const m = new WolfTerritoryMechanic({ storage });
  const am = new LocalAccountManager(m, storage, { skipAutoCloudInit: true });

  const reg1 = await am.registerLocalAccount({ username: "HariAlpha", passcode: "1234", keepGuestProgress: false });
  assert.equal(reg1.ok, true);
  m.setWolfProfile({ breedId: "silver_alpha", name: "SilverKing" });

  const reg2 = await am.registerLocalAccount({ username: "SecondWolf", passcode: "", keepGuestProgress: false });
  assert.equal(reg2.ok, true);
  m.setWolfProfile({ breedId: "dhole", name: "RedScout" });
  assert.equal(m.getState().player.name, "RedScout");

  // Switching to HariAlpha requires passcode
  const sw = await am.switchToAccountId(reg1.account.id);
  assert.equal(sw.needsPasscode, true);

  assert.equal((await am.signIn({ username: "HariAlpha", passcode: "wrong" })).ok, false);
  const okLogin = await am.signIn({ username: "HariAlpha", passcode: "1234" });
  assert.equal(okLogin.ok, true);
  assert.equal(m.getState().player.name, "SilverKing");
  assert.equal(m.getState().breed.id, "silver_alpha");
});

test("Supabase Cloud mode syncs progress across completely separate devices", async () => {
  const cloudRows = new Map();
  function createMockSupabase(initialUid = null) {
    let uid = initialUid;
    return {
      auth: {
        async getSession() {
          return { data: { session: uid ? { user: { id: uid, email: "pack@test.dev", user_metadata: { username: "CloudWolf" } } } : null } };
        },
        async signUp({ email, options }) {
          uid = "user_uuid_1";
          const user = { id: uid, email, user_metadata: options?.data || {} };
          return { data: { user, session: { user } }, error: null };
        },
        async signInWithPassword({ email }) {
          uid = "user_uuid_1";
          const user = { id: uid, email, user_metadata: { username: "CloudWolf" } };
          return { data: { user, session: { user } }, error: null };
        },
        async signOut() {
          uid = null;
          return { error: null };
        },
      },
      from() {
        return {
          select() {
            return {
              eq(_col, val) {
                return {
                  async maybeSingle() {
                    return { data: cloudRows.get(val) || null, error: null };
                  },
                };
              },
            };
          },
          async upsert(row) {
            cloudRows.set(row.user_id, row);
            return { error: null };
          },
        };
      },
    };
  }

  // Device 1: Register cloud account, customize wolf, upgrade stat, push to Supabase
  const storageDevice1 = createMemoryStorage();
  const m1 = new WolfTerritoryMechanic({ storage: storageDevice1 });
  const am1 = new LocalAccountManager(m1, storageDevice1, {
    supabaseClient: createMockSupabase(),
    skipAutoCloudInit: true,
  });
  am1._cloudReady = true;

  const reg = await am1.registerAccount({ username: "CloudWolf", passcode: "secret99", keepGuestProgress: false });
  assert.equal(reg.ok, true);
  assert.equal(reg.isCloud, true);
  m1.setWolfProfile({ breedId: "silver_alpha", name: "AuroraAlpha" });
  m1.upgradeStat("attackStat");
  await am1.pushCurrentSaveToCloud();

  // Device 2 (empty localStorage!): Sign into same CloudWolf account -> pulls exact cloud progress
  const storageDevice2 = createMemoryStorage();
  const m2 = new WolfTerritoryMechanic({ storage: storageDevice2 });
  const am2 = new LocalAccountManager(m2, storageDevice2, {
    supabaseClient: createMockSupabase(),
    skipAutoCloudInit: true,
  });
  am2._cloudReady = true;

  const login2 = await am2.signInAccount({ username: "CloudWolf", passcode: "secret99" });
  assert.equal(login2.ok, true);
  assert.equal(m2.getState().player.name, "AuroraAlpha");
  assert.equal(m2.getState().breed.id, "silver_alpha");
  assert.equal(m2.getState().player.attrs.attackStat, 2);
});
