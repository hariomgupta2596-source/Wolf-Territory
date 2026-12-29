import { SAVE_STORAGE_KEY } from "../mechanic/worldData.js";

const ACCOUNTS_INDEX_KEY = "wolf_territory_accounts_v1";

function hashPasscode(secret, salt) {
  // Lightweight synchronous salted digest (stored solely on user's local device)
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

export class LocalAccountManager {
  constructor(mechanic, storage = typeof window !== "undefined" ? window.localStorage : null) {
    this.mechanic = mechanic;
    this.storage = storage;
    this.accounts = [];
    this.activeAccountId = null;
    this._onChange = null;

    this._loadIndex();
    if (this.activeAccountId) {
      const acct = this.getActiveAccount();
      if (acct) {
        this.mechanic.setStorageKey(this.saveKeyFor(acct.id));
      }
    }
  }

  onChange(cb) {
    this._onChange = cb;
  }

  _notify() {
    this._onChange?.({
      accounts: this.accounts,
      activeAccount: this.getActiveAccount(),
    });
  }

  saveKeyFor(accountId) {
    return accountId ? `wolf_territory_save_acct_${accountId}` : SAVE_STORAGE_KEY;
  }

  getActiveAccount() {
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
        JSON.stringify({
          accounts: this.accounts,
          activeAccountId: this.activeAccountId,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  syncActiveSummary() {
    const acct = this.getActiveAccount();
    if (!acct) return;
    const st = this.mechanic.getState();
    acct.wolfName = st.player.name;
    acct.level = st.player.level;
    acct.cp = st.player.cp;
    acct.lastPlayedAt = Date.now();
    this._saveIndex();
  }

  registerLocalAccount({ username, passcode = "", keepGuestProgress = true }) {
    const cleanName = String(username || "").trim();
    if (cleanName.length < 2) {
      return { ok: false, error: "Enter a pack username of at least 2 characters." };
    }
    if (this.accounts.some((a) => a.username.toLowerCase() === cleanName.toLowerCase())) {
      return { ok: false, error: "That username already exists on this device. Sign in instead." };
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
      level: keepGuestProgress ? st.player.level : 1,
      cp: keepGuestProgress ? st.player.cp : 285,
      createdAt: Date.now(),
      lastPlayedAt: Date.now(),
    };

    this.accounts.push(acct);
    this.activeAccountId = id;
    this.mechanic.setStorageKey(this.saveKeyFor(id), { carryCurrentIfEmpty: keepGuestProgress });
    if (!keepGuestProgress) {
      this.mechanic.setWolfProfile({ name: cleanName.slice(0, 18) });
    }
    this.syncActiveSummary();
    this._notify();
    return { ok: true, account: acct };
  }

  signIn({ username, passcode = "" }) {
    const cleanName = String(username || "").trim().toLowerCase();
    const acct = this.accounts.find((a) => a.username.toLowerCase() === cleanName);
    if (!acct) {
      return { ok: false, error: "No local account found with that username on this device." };
    }
    if (acct.hasPasscode && hashPasscode(passcode, acct.id) !== acct.passHash) {
      return { ok: false, error: "Incorrect passcode for this local account." };
    }
    this.activeAccountId = acct.id;
    this.mechanic.setStorageKey(this.saveKeyFor(acct.id));
    this.syncActiveSummary();
    this._notify();
    return { ok: true, account: acct };
  }

  switchToAccountId(accountId) {
    const acct = this.accounts.find((a) => a.id === accountId);
    if (!acct) return { ok: false, error: "Profile not found." };
    if (acct.hasPasscode) {
      return { ok: false, needsPasscode: true, username: acct.username };
    }
    return this.signIn({ username: acct.username });
  }

  signOutToGuest() {
    this.syncActiveSummary();
    this.activeAccountId = null;
    this._saveIndex();
    this.mechanic.setStorageKey(SAVE_STORAGE_KEY);
    this._notify();
  }

  deleteAccount(accountId) {
    this.accounts = this.accounts.filter((a) => a.id !== accountId);
    if (this.storage) {
      try {
        this.storage.removeItem(this.saveKeyFor(accountId));
      } catch {
        // Ignore
      }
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
    const key = this.saveKeyFor(acct?.id || null);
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
        return { ok: false, error: "Invalid Wolf Territory save JSON file." };
      }
      const key = this.saveKeyFor(this.activeAccountId);
      this.storage?.setItem(key, JSON.stringify(parsed.saveData));
      this.mechanic.setStorageKey(key);
      this.syncActiveSummary();
      this._notify();
      return { ok: true };
    } catch {
      return { ok: false, error: "Could not parse JSON backup file." };
    }
  }
}
