import { SAVE_STORAGE_KEY } from "../mechanic/worldData.js";
import { getEffectiveSupabaseConfig, saveCustomSupabaseConfig } from "../config/supabaseConfig.js";

const ACCOUNTS_INDEX_KEY = "wolf_territory_accounts_v1";

function hashPasscode(secret, salt) {
  const input = `${salt}::${secret}`;
  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}`;
}

function usernameToSyntheticEmail(input) {
  const clean = String(input || "").trim();
  if (clean.includes("@")) return clean.toLowerCase();
  const slug = clean.toLowerCase().replace(/[^a-z0-9._-]/g, "");
  return `${slug || "wolf"}@wolfterritory.local`;
}

export class LocalAccountManager {
  constructor(mechanic, storage = typeof window !== "undefined" ? window.localStorage : null, options = {}) {
    this.mechanic = mechanic;
    this.storage = storage;
    this.accounts = [];
    this.activeAccountId = null;
    this._onChange = null;
    this._supabase = options.supabaseClient || null;
    this._supabaseFactory = options.supabaseFactory || null;
    this._cloudReady = false;
    this._cloudUser = null;
    this._syncDebounce = null;
    this._lastSyncStatus = "local"; // local | syncing | synced | error

    this._loadIndex();
    if (this.activeAccountId) {
      const acct = this.getActiveAccount();
      if (acct) this.mechanic.setStorageKey(this.saveKeyFor(acct.id));
    }

    if (typeof window !== "undefined" && !options.skipAutoCloudInit) {
      this.initCloud().catch(() => {});
    }
  }

  onChange(cb) {
    this._onChange = cb;
  }

  _notify() {
    this._onChange?.({
      accounts: this.accounts,
      activeAccount: this.getActiveAccount(),
      cloudReady: this._cloudReady,
      cloudUser: this._cloudUser,
      syncStatus: this._lastSyncStatus,
    });
  }

  getCloudStatus() {
    const cfg = getEffectiveSupabaseConfig(this.storage);
    return {
      configured: cfg.configured,
      url: cfg.url,
      connected: this._cloudReady,
      cloudUser: this._cloudUser,
      syncStatus: this._lastSyncStatus,
    };
  }

  async configureCloud(url, publishableKey) {
    saveCustomSupabaseConfig(url, publishableKey, this.storage);
    this._supabase = null;
    this._cloudReady = false;
    this._cloudUser = null;
    await this.initCloud();
    this._notify();
    return this.getCloudStatus();
  }

  async initCloud() {
    const cfg = getEffectiveSupabaseConfig(this.storage);
    if (!cfg.configured && !this._supabase) {
      this._cloudReady = false;
      this._lastSyncStatus = "local";
      this._notify();
      return false;
    }

    try {
      if (!this._supabase) {
        if (this._supabaseFactory) {
          this._supabase = await this._supabaseFactory(cfg.url, cfg.publishableKey);
        } else {
          const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
          this._supabase = createClient(cfg.url, cfg.publishableKey);
        }
      }
      this._cloudReady = true;

      const { data } = await this._supabase.auth.getSession();
      if (data?.session?.user) {
        this._cloudUser = data.session.user;
        await this.pullCloudSaveForCurrentUser();
      }
      this._notify();
      return true;
    } catch {
      this._cloudReady = false;
      this._lastSyncStatus = "error";
      this._notify();
      return false;
    }
  }

  saveKeyFor(accountId) {
    return accountId ? `wolf_territory_save_acct_${accountId}` : SAVE_STORAGE_KEY;
  }

  getActiveAccount() {
    if (this._cloudUser) {
      const metaName = this._cloudUser.user_metadata?.username || this._cloudUser.email?.split("@")[0] || "Alpha";
      const st = this.mechanic.getState();
      return {
        id: this._cloudUser.id,
        username: metaName,
        email: this._cloudUser.email,
        isCloud: true,
        wolfName: st.player.name,
        breedId: st.breed.id,
        level: st.player.level,
        cp: st.player.cp,
      };
    }
    return this.accounts.find((a) => a.id === this.activeAccountId) || null;
  }

  _loadIndex() {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(ACCOUNTS_INDEX_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.accounts)) this.accounts = parsed.accounts;
      this.activeAccountId = parsed.activeAccountId || null;
    } catch {
      this.accounts = [];
      this.activeAccountId = null;
    }
  }

  _saveIndex() {
    if (!this.storage) return;
    try {
      this.storage.setItem(
        ACCOUNTS_INDEX_KEY,
        JSON.stringify({ accounts: this.accounts, activeAccountId: this.activeAccountId })
      );
    } catch {
      // Ignore
    }
  }

  syncActiveSummary() {
    if (this._cloudUser && this._cloudReady) {
      clearTimeout(this._syncDebounce);
      this._syncDebounce = setTimeout(() => {
        this.pushCurrentSaveToCloud().catch(() => {});
      }, 1500);
      return;
    }

    const acct = this.accounts.find((a) => a.id === this.activeAccountId);
    if (!acct) return;
    const st = this.mechanic.getState();
    acct.wolfName = st.player.name;
    acct.breedId = st.breed.id;
    acct.level = st.player.level;
    acct.cp = st.player.cp;
    acct.lastPlayedAt = Date.now();
    this._saveIndex();
  }

  async pullCloudSaveForCurrentUser() {
    if (!this._supabase || !this._cloudUser) return false;
    this._lastSyncStatus = "syncing";
    this._notify();
    try {
      const { data, error } = await this._supabase
        .from("wolf_saves")
        .select("save_data, updated_at")
        .eq("user_id", this._cloudUser.id)
        .maybeSingle();

      if (error) throw error;
      const key = this.saveKeyFor(`cloud_${this._cloudUser.id}`);
      if (data?.save_data) {
        this.storage?.setItem(key, JSON.stringify(data.save_data));
        this.mechanic.setStorageKey(key);
      } else {
        // First time this user plays on cloud: seed cloud row with current save
        this.mechanic.setStorageKey(key, { carryCurrentIfEmpty: true });
        await this.pushCurrentSaveToCloud();
      }
      this._lastSyncStatus = "synced";
      this._notify();
      return true;
    } catch {
      this._lastSyncStatus = "error";
      this._notify();
      return false;
    }
  }

  async pushCurrentSaveToCloud() {
    if (!this._supabase || !this._cloudUser) return false;
    const key = this.saveKeyFor(`cloud_${this._cloudUser.id}`);
    let saveData = null;
    try {
      saveData = JSON.parse(this.storage?.getItem(key) || "null");
    } catch {
      saveData = null;
    }
    if (!saveData) {
      this.mechanic._saveToStorage?.();
      try {
        saveData = JSON.parse(this.storage?.getItem(key) || "null");
      } catch {
        return false;
      }
    }
    if (!saveData) return false;

    const st = this.mechanic.getState();
    this._lastSyncStatus = "syncing";
    this._notify();
    try {
      const { error } = await this._supabase.from("wolf_saves").upsert(
        {
          user_id: this._cloudUser.id,
          username: this._cloudUser.user_metadata?.username || this._cloudUser.email?.split("@")[0] || "Alpha",
          wolf_name: st.player.name,
          breed_id: st.breed.id,
          level: st.player.level,
          cp: st.player.cp,
          save_data: saveData,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
      if (error) throw error;
      this._lastSyncStatus = "synced";
      this._notify();
      return true;
    } catch {
      this._lastSyncStatus = "error";
      this._notify();
      return false;
    }
  }

  async registerAccount({ username, email = "", passcode = "", keepGuestProgress = true }) {
    const cleanName = String(username || "").trim();
    if (cleanName.length < 2) {
      return { ok: false, error: "Username needs 2+ characters." };
    }

    if (this._cloudReady && this._supabase) {
      const authEmail = (email || usernameToSyntheticEmail(cleanName)).trim().toLowerCase();
      if (!passcode || passcode.length < 6) {
        return { ok: false, error: "Cloud password needs 6+ characters." };
      }
      const { data, error } = await this._supabase.auth.signUp({
        email: authEmail,
        password: passcode,
        options: { data: { username: cleanName.slice(0, 20) } },
      });
      if (error) return { ok: false, error: error.message };
      if (!data?.session) {
        return {
          ok: true,
          needsEmailConfirm: true,
          account: { username: cleanName, isCloud: true },
        };
      }
      this._cloudUser = data.user;
      const key = this.saveKeyFor(`cloud_${data.user.id}`);
      this.mechanic.setStorageKey(key, { carryCurrentIfEmpty: keepGuestProgress });
      if (!keepGuestProgress) this.mechanic.setWolfProfile({ name: cleanName.slice(0, 18) });
      await this.pushCurrentSaveToCloud();
      this._notify();
      return { ok: true, isCloud: true, account: this.getActiveAccount() };
    }

    // Local device fallback when Supabase keys are not yet configured
    if (this.accounts.some((a) => a.username.toLowerCase() === cleanName.toLowerCase())) {
      return { ok: false, error: "Username already exists locally." };
    }
    const id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const passHash = passcode ? hashPasscode(passcode, id) : "";
    const st = this.mechanic.getState();
    const acct = {
      id,
      username: cleanName.slice(0, 20),
      hasPasscode: !!passcode,
      passHash,
      wolfName: keepGuestProgress ? st.player.name : cleanName.slice(0, 18),
      breedId: keepGuestProgress ? st.breed.id : "frost",
      level: keepGuestProgress ? st.player.level : 1,
      cp: keepGuestProgress ? st.player.cp : 285,
      createdAt: Date.now(),
      lastPlayedAt: Date.now(),
    };
    this.accounts.push(acct);
    this.activeAccountId = id;
    this.mechanic.setStorageKey(this.saveKeyFor(id), { carryCurrentIfEmpty: keepGuestProgress });
    if (!keepGuestProgress) this.mechanic.setWolfProfile({ name: cleanName.slice(0, 18) });
    this.syncActiveSummary();
    this._notify();
    return { ok: true, isCloud: false, account: acct };
  }

  async signInAccount({ username, passcode = "" }) {
    if (this._cloudReady && this._supabase) {
      const authEmail = usernameToSyntheticEmail(username);
      const { data, error } = await this._supabase.auth.signInWithPassword({
        email: authEmail,
        password: passcode,
      });
      if (error) return { ok: false, error: error.message };
      this._cloudUser = data.user;
      await this.pullCloudSaveForCurrentUser();
      this._notify();
      return { ok: true, isCloud: true, account: this.getActiveAccount() };
    }

    const cleanName = String(username || "").trim().toLowerCase();
    const acct = this.accounts.find((a) => a.username.toLowerCase() === cleanName);
    if (!acct) return { ok: false, error: "Profile not found on this device." };
    if (acct.hasPasscode && hashPasscode(passcode, acct.id) !== acct.passHash) {
      return { ok: false, error: "Incorrect passcode." };
    }
    this.activeAccountId = acct.id;
    this.mechanic.setStorageKey(this.saveKeyFor(acct.id));
    this.syncActiveSummary();
    this._notify();
    return { ok: true, isCloud: false, account: acct };
  }

  // Compatibility aliases for existing tests & callers
  registerLocalAccount(args) {
    return this.registerAccount(args);
  }

  signIn(args) {
    return this.signInAccount(args);
  }

  switchToAccountId(accountId) {
    const acct = this.accounts.find((a) => a.id === accountId);
    if (!acct) return { ok: false, error: "Profile not found." };
    if (acct.hasPasscode) return { ok: false, needsPasscode: true, username: acct.username };
    return this.signInAccount({ username: acct.username });
  }

  async signOut() {
    if (this._cloudReady && this._supabase && this._cloudUser) {
      await this.pushCurrentSaveToCloud().catch(() => {});
      await this._supabase.auth.signOut().catch(() => {});
      this._cloudUser = null;
      this._lastSyncStatus = "local";
    } else {
      this.syncActiveSummary();
      this.activeAccountId = null;
      this._saveIndex();
    }
    this.mechanic.setStorageKey(SAVE_STORAGE_KEY);
    this._notify();
  }

  signOutToGuest() {
    return this.signOut();
  }

  deleteAccount(accountId) {
    this.accounts = this.accounts.filter((a) => a.id !== accountId);
    try {
      this.storage?.removeItem(this.saveKeyFor(accountId));
    } catch {
      // Ignore
    }
    if (this.activeAccountId === accountId) {
      this.activeAccountId = null;
      this.mechanic.setStorageKey(SAVE_STORAGE_KEY);
    }
    this._saveIndex();
    this._notify();
  }

  exportSavePayload() {
    this.syncActiveSummary();
    const acct = this.getActiveAccount();
    const key = this._cloudUser ? this.saveKeyFor(`cloud_${this._cloudUser.id}`) : this.saveKeyFor(acct?.id || null);
    let saveData = null;
    try {
      saveData = JSON.parse(this.storage?.getItem(key) || "null");
    } catch {
      saveData = null;
    }
    return {
      app: "WolfTerritory",
      exportedAt: new Date().toISOString(),
      account: acct ? { username: acct.username } : { username: "Guest" },
      saveData,
    };
  }

  importSavePayload(rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || !parsed.saveData || !parsed.saveData.player) {
        return { ok: false, error: "Invalid save JSON." };
      }
      const key = this._cloudUser ? this.saveKeyFor(`cloud_${this._cloudUser.id}`) : this.saveKeyFor(this.activeAccountId);
      this.storage?.setItem(key, JSON.stringify(parsed.saveData));
      this.mechanic.setStorageKey(key);
      if (this._cloudUser) this.pushCurrentSaveToCloud().catch(() => {});
      this.syncActiveSummary();
      this._notify();
      return { ok: true };
    } catch {
      return { ok: false, error: "Could not read backup JSON." };
    }
  }
}
