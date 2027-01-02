import { SAVE_STORAGE_KEY } from "../mechanic/worldData.js";
import { getEffectiveSupabaseConfig } from "../config/supabaseConfig.js";

export class LocalAccountManager {
  constructor(mechanic, storage = typeof window !== "undefined" ? window.localStorage : null, options = {}) {
    this.mechanic = mechanic;
    this.storage = storage;
    this._onChange = null;
    this._supabase = options.supabaseClient || null;
    this._supabaseFactory = options.supabaseFactory || null;
    this._cloudReady = false;
    this._cloudUser = null;
    this._syncDebounce = null;
    this._lastSyncStatus = "connecting"; // connecting | ready | syncing | synced | error

    if (typeof window !== "undefined" && !options.skipAutoCloudInit) {
      this.initCloud().catch(() => {});
    }
  }

  onChange(cb) {
    this._onChange = cb;
  }

  _notify() {
    this._onChange?.({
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

  async initCloud() {
    const cfg = getEffectiveSupabaseConfig(this.storage);
    if (!cfg.configured && !this._supabase) {
      this._cloudReady = false;
      this._lastSyncStatus = "error";
      this._notify();
      return false;
    }

    try {
      if (!this._supabase) {
        if (this._supabaseFactory) {
          this._supabase = await this._supabaseFactory(cfg.url, cfg.publishableKey);
        } else {
          const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
          this._supabase = createClient(cfg.url, cfg.publishableKey, {
            auth: { persistSession: true, autoRefreshToken: true },
          });
        }
      }
      this._cloudReady = true;
      this._lastSyncStatus = "ready";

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

  saveKeyFor(userId) {
    return userId ? `wolf_territory_save_cloud_${userId}` : SAVE_STORAGE_KEY;
  }

  getActiveAccount() {
    if (!this._cloudUser) return null;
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

  syncActiveSummary() {
    if (!this._cloudUser || !this._cloudReady) return;
    clearTimeout(this._syncDebounce);
    this._syncDebounce = setTimeout(() => {
      this.pushCurrentSaveToCloud().catch(() => {});
    }, 1500);
  }

  _resolvedLoginWolfName(explicitName = "") {
    const raw =
      String(explicitName || "").trim() ||
      this._cloudUser?.user_metadata?.username ||
      this._cloudUser?.email?.split("@")[0] ||
      "";
    return raw.trim().slice(0, 18);
  }

  _syncLoginNameToWolf(explicitName = "", forceOverwriteDefault = false) {
    const targetName = this._resolvedLoginWolfName(explicitName);
    if (!targetName) return;
    const curName = this.mechanic.getState().player.name;
    if (forceOverwriteDefault || !curName || curName === "Wolfie") {
      this.mechanic.setWolfProfile({ name: targetName });
    }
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
      const key = this.saveKeyFor(this._cloudUser.id);
      if (data?.save_data) {
        this.storage?.setItem(key, JSON.stringify(data.save_data));
        this.mechanic.setStorageKey(key);
        this._syncLoginNameToWolf("", false);
      } else {
        this.mechanic.setStorageKey(key, { carryCurrentIfEmpty: true });
        this._syncLoginNameToWolf("", false);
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
    const key = this.saveKeyFor(this._cloudUser.id);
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

  async signUpWithEmail({ email, password, username = "", keepGuestProgress = true }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    if (!password || password.length < 6) {
      return { ok: false, error: "Password must be at least 6 characters." };
    }
    if (!this._cloudReady) {
      await this.initCloud();
    }
    if (!this._supabase) {
      return { ok: false, error: "Could not reach Supabase authentication service." };
    }

    const displayName = (String(username || "").trim() || cleanEmail.split("@")[0]).slice(0, 20);
    const { data, error } = await this._supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: { username: displayName } },
    });
    if (error) return { ok: false, error: error.message };

    if (!data?.session) {
      return {
        ok: true,
        needsEmailConfirm: true,
        account: { username: displayName, email: cleanEmail, isCloud: true },
      };
    }

    this._cloudUser = data.user;
    const key = this.saveKeyFor(data.user.id);
    this.mechanic.setStorageKey(key, { carryCurrentIfEmpty: keepGuestProgress });
    const hasExplicitUsername = String(username || "").trim().length > 0;
    this._syncLoginNameToWolf(displayName, hasExplicitUsername || !keepGuestProgress);
    await this.pushCurrentSaveToCloud();
    this._notify();
    return { ok: true, isCloud: true, account: this.getActiveAccount() };
  }

  async signInWithEmail({ email, password }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    if (!password) {
      return { ok: false, error: "Please enter your password." };
    }
    if (!this._cloudReady) {
      await this.initCloud();
    }
    if (!this._supabase) {
      return { ok: false, error: "Could not reach Supabase authentication service." };
    }

    const { data, error } = await this._supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) return { ok: false, error: error.message };

    this._cloudUser = data.user;
    await this.pullCloudSaveForCurrentUser();
    this._notify();
    return { ok: true, isCloud: true, account: this.getActiveAccount() };
  }

  async sendPasswordReset(email) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return { ok: false, error: "Enter your account email first to receive a reset link." };
    }
    if (!this._cloudReady) await this.initCloud();
    if (!this._supabase) return { ok: false, error: "Supabase not connected." };
    const { error } = await this._supabase.auth.resetPasswordForEmail(cleanEmail);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  async signOut() {
    if (this._cloudReady && this._supabase && this._cloudUser) {
      await this.pushCurrentSaveToCloud().catch(() => {});
      await this._supabase.auth.signOut().catch(() => {});
      this._cloudUser = null;
      this._lastSyncStatus = "ready";
    }
    this.mechanic.setStorageKey(SAVE_STORAGE_KEY);
    this._notify();
  }
}

export { LocalAccountManager as SupabaseAccountManager };
