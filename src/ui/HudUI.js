import { ITEMS_META, WOLF_BREEDS, WORLD_RADIUS, riverXAt } from "../mechanic/worldData.js";

const SETTINGS_KEY = "wolf_territory_settings_v2";

export class HudUI {
  constructor(mechanic, renderer, audio, archive, accountManager = null) {
    this.mechanic = mechanic;
    this.renderer = renderer;
    this.audio = audio;
    this.archive = archive;
    this.accountManager = accountManager;

    this.settings = this._loadSettings();
    this._applySettings();

    this.activeDenRail = "wolf"; // wolf | quests | modes
    this.activeDenSubtab = "customize"; // customize | attributes | skills
    this.activeShopTab = "skins"; // skins | platforms | gear | resources
    this.activeMapFilter = "coop"; // coop | domination
    this.activeRpgTab = "attrs"; // attrs | skills | satchel | quests | log
    this.activeAuthTab = "signin"; // signin | register | backup
    this.rpgOpen = false;
    this.settingsOpen = false;
    this.shopOpen = false;
    this.playerPanelOpen = false;
    this.activePlayerPanelTab = "stats"; // stats | quests | satchel | rules
    this.bigMapOpen = false;
    this.leaveConfirmOpen = false;
    this._bootComplete = false;
    this._enteringWorld = false;
    this._skipHistoryPush = false;

    this._keys = { forward: false, backward: false, left: false, right: false, sprint: false };
    this._joy = { x: 0, y: 0, active: false, pointerId: null };

    this._cacheElements();
    this._bindEvents();
    this._bindLoginAndPrivacy();
    this._initRoutingAndBoot();
    this._renderAll(this.mechanic.getState());
  }

  _loadSettings() {
    const defaults = {
      reducedMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || false,
      haptics: true,
      hdWorld: true,
      soundEnabled: true,
      volume: 0.7,
      cameraSensitivity: 1.0,
    };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    } catch {
      return defaults;
    }
  }

  _saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore
    }
  }

  _applySettings() {
    document.body.classList.toggle("reduced-motion", !!this.settings.reducedMotion);
    this.renderer.setReducedMotion(!!this.settings.reducedMotion);
    this.renderer.setHapticsEnabled(!!this.settings.haptics);
    this.renderer.setCameraSensitivity(this.settings.cameraSensitivity);
    this.renderer.setHdWorld(!!this.settings.hdWorld);
    this.audio.setEnabled(!!this.settings.soundEnabled);
    this.audio.setVolume(this.settings.volume);
  }

  _cacheElements() {
    this.el = {
      titleScreen: document.getElementById("title-screen"),
      denScreen: document.getElementById("den-screen"),
      hudLayer: document.getElementById("hud-layer"),
      pauseModal: document.getElementById("pause-modal"),
      rpgDrawer: document.getElementById("rpg-drawer"),
      rpgBody: document.getElementById("rpg-body"),
      floatLayer: document.getElementById("floating-layer"),
      toastStack: document.getElementById("toast-stack"),
      contextPrompt: document.getElementById("context-prompt"),
      // Den elements
      denPortrait: document.getElementById("den-portrait-img"),
      denLvl: document.getElementById("den-lvl"),
      denCp: document.getElementById("den-cp"),
      denPlayerId: document.getElementById("den-player-id"),
      denHpFill: document.getElementById("den-hp-fill"),
      denHpVal: document.getElementById("den-hp-val"),
      denXpFill: document.getElementById("den-xp-fill"),
      denXpVal: document.getElementById("den-xp-val"),
      denCoins: document.getElementById("den-coins"),
      denGems: document.getElementById("den-gems"),
      denShards: document.getElementById("den-shards"),
      denDynamicRight: document.getElementById("den-dynamic-right"),
      denWolfInput: document.getElementById("den-wolf-name"),
      denBreedTitle: document.getElementById("den-breed-title"),
      denBreedFrame: document.getElementById("den-breed-portrait"),
      denBreedDesc: document.getElementById("den-breed-desc"),
      denBreedBonus: document.getElementById("den-breed-bonus"),
      denLoadoutSummary: document.getElementById("den-loadout-summary"),
      denCustomizePanel: document.getElementById("den-panel-customize"),
      denUpgradePanel: document.getElementById("den-panel-upgrade"),
      denQuestsPanel: document.getElementById("den-panel-quests"),
      shopModal: document.getElementById("shop-modal"),
      shopCoins: document.getElementById("shop-coins"),
      shopGems: document.getElementById("shop-gems"),
      shopShards: document.getElementById("shop-shards"),
      denShopBody: document.getElementById("den-shop-body"),
      denModesPanel: document.getElementById("den-panel-modes"),
      // HUD top-left
      hudPortrait: document.getElementById("hud-portrait-img"),
      hudLvl: document.getElementById("hud-level"),
      hudCp: document.getElementById("hud-cp"),
      hudNameLine: document.getElementById("hud-name-line"),
      hudHpFill: document.getElementById("bar-hp"),
      hudHpVal: document.getElementById("val-hp"),
      hudXpFill: document.getElementById("bar-xp"),
      hudXpVal: document.getElementById("val-xp"),
      hudWaterFill: document.getElementById("bar-water"),
      hudSatFill: document.getElementById("bar-satiety"),
      furyBadge: document.getElementById("fury-badge"),
      // HUD top-center
      domBar: document.getElementById("domination-scoreboard"),
      domBlue: document.getElementById("dom-blue-score"),
      domRed: document.getElementById("dom-red-score"),
      domBeaconsRow: document.getElementById("dom-beacons-row"),
      targetFrame: document.getElementById("target-frame"),
      targetName: document.getElementById("target-name"),
      targetFill: document.getElementById("target-hp-fill"),
      targetHpText: document.getElementById("target-hp-text"),
      targetAlert: document.getElementById("target-telegraph"),
      // HUD top-right
      hudCoins: document.getElementById("hud-coins"),
      hudGems: document.getElementById("hud-gems"),
      hudShards: document.getElementById("hud-shards"),
      hudRegion: document.getElementById("hud-region"),
      hudModeTag: document.getElementById("hud-mode-tag"),
      hudTopProfileImg: document.getElementById("hud-top-profile-img"),
      hudTopProfileLvl: document.getElementById("hud-top-profile-lvl"),
      minimap: document.getElementById("minimap-canvas"),
      // Popups
      playerPanelModal: document.getElementById("player-panel-modal"),
      ppPortraitImg: document.getElementById("pp-portrait-img"),
      ppTitle: document.getElementById("player-panel-title"),
      ppMeta: document.getElementById("pp-meta-line"),
      ppCoins: document.getElementById("pp-coins"),
      ppGems: document.getElementById("pp-gems"),
      ppShards: document.getElementById("pp-shards"),
      ppBody: document.getElementById("player-panel-body"),
      bigMapModal: document.getElementById("big-map-modal"),
      bigMapCanvas: document.getElementById("big-map-canvas"),
      bigMapRegion: document.getElementById("big-map-region"),
      leaveConfirmModal: document.getElementById("leave-confirm-modal"),
      // Controls & Quickbar
      joyBase: document.getElementById("joystick-base"),
      joyKnob: document.getElementById("joystick-knob"),
      btnClaw: document.getElementById("act-claw"),
      btnFrost: document.getElementById("act-frost"),
      btnTotem: document.getElementById("act-totem"),
      btnThunder: document.getElementById("act-thunder"),
      btnDash: document.getElementById("act-dash"),
      dashChargesBadge: document.getElementById("dash-charges-badge"),
      btnHowl: document.getElementById("act-howl"),
      btnMark: document.getElementById("dock-mark"),
      btnRest: document.getElementById("dock-rest"),
      // Settings
      chkReducedMotion: document.getElementById("opt-reduced-motion"),
      chkHaptics: document.getElementById("opt-haptics"),
      chkHdWorld: document.getElementById("opt-hd-world"),
      chkSound: document.getElementById("opt-sound"),
      rngVolume: document.getElementById("opt-volume"),
      rngSensitivity: document.getElementById("opt-sensitivity"),
    };
  }

  _bindEvents() {
    // Title screen buttons
    document.getElementById("btn-play-game")?.addEventListener("click", () => this.mechanic.openDen());
    document.getElementById("btn-quick-hunt")?.addEventListener("click", () => this.mechanic.startGame("coop"));
    document.getElementById("btn-title-guide")?.addEventListener("click", () => this.archive.open("lore"));
    document.getElementById("btn-title-settings")?.addEventListener("click", () => this.openSettingsModal());

    // Den navigation & controls
    document.getElementById("btn-den-play")?.addEventListener("click", () => {
      this.activeDenRail = "modes";
      this._renderDen(this.mechanic.getState());
    });
    document.getElementById("btn-choose-map-back")?.addEventListener("click", () => {
      this.activeDenRail = "wolf";
      this._renderDen(this.mechanic.getState());
    });
    document.getElementById("btn-prev-breed")?.addEventListener("click", () => this.mechanic.cycleBreed(-1));
    document.getElementById("btn-next-breed")?.addEventListener("click", () => this.mechanic.cycleBreed(1));

    this.el.denWolfInput?.addEventListener("input", (e) => {
      this.mechanic.setWolfProfile({ name: e.target.value });
    });

    document.querySelectorAll("[data-gender]").forEach((btn) => {
      btn.addEventListener("click", () => this.mechanic.setWolfProfile({ gender: btn.dataset.gender }));
    });

    document.querySelectorAll("[data-den-rail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rail = btn.dataset.denRail;
        if (rail === "archive") {
          this.archive.open("gallery");
          return;
        }
        if (rail === "settings") {
          this.openSettingsModal();
          return;
        }
        this.activeDenRail = rail;
        this._renderDen(this.mechanic.getState());
      });
    });

    document.querySelectorAll("[data-den-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.activeDenSubtab = btn.dataset.denSubtab;
        this._renderDen(this.mechanic.getState());
      });
    });

    document.querySelectorAll("[data-select-zone]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const zoneId = btn.dataset.selectZone;
        const zone = this.mechanic.getState().mapZones?.find((z) => z.id === zoneId);
        if (zone && zone.minLevel && this.mechanic.getState().player.level < zone.minLevel) {
          this.showToast(`Reach Level ${zone.minLevel} to unlock ${zone.name}.`, "info");
          return;
        }
        this.enterWorldWithLoading(zoneId);
      });
    });

    document.querySelectorAll("[data-map-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.activeMapFilter = btn.dataset.mapFilter;
        this._renderDen(this.mechanic.getState());
      });
    });

    document.getElementById("btn-den-top-shop")?.addEventListener("click", () => {
      this.openShopModal("skins");
    });

    document.getElementById("btn-close-shop")?.addEventListener("click", () => {
      this.closeShopModal();
    });

    this.el.shopModal?.addEventListener("click", (e) => {
      if (e.target === this.el.shopModal) this.closeShopModal();
    });

    document.querySelectorAll("[data-shop-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.activeShopTab = btn.dataset.shopTab;
        this._renderShopPanel(this.mechanic.getState());
      });
    });

    // Player Panel Popup triggers & tabs
    document.getElementById("hud-unit-trigger")?.addEventListener("click", () => this.openPlayerPanel("stats"));
    document.getElementById("btn-hud-top-profile")?.addEventListener("click", () => this.openPlayerPanel("stats"));
    document.getElementById("btn-hud-quests")?.addEventListener("click", () => this.openPlayerPanel("quests"));
    document.getElementById("btn-close-player-panel")?.addEventListener("click", () => this.closePlayerPanel());
    this.el.playerPanelModal?.addEventListener("click", (e) => {
      if (e.target === this.el.playerPanelModal) this.closePlayerPanel();
    });
    document.querySelectorAll("[data-pp-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.activePlayerPanelTab = btn.dataset.ppTab;
        this._renderPlayerPanel(this.mechanic.getState());
      });
    });

    // Big Map Popup triggers
    document.getElementById("hud-radar-trigger")?.addEventListener("click", () => this.openBigMapModal());
    document.getElementById("btn-close-big-map")?.addEventListener("click", () => this.closeBigMapModal());
    this.el.bigMapModal?.addEventListener("click", (e) => {
      if (e.target === this.el.bigMapModal) this.closeBigMapModal();
    });

    // Leave Game Borderless Paper Confirmation Popup triggers
    document.getElementById("btn-hud-exit")?.addEventListener("click", () => this.openLeaveConfirmModal());
    document.getElementById("btn-player-panel-leave")?.addEventListener("click", () => {
      this.closePlayerPanel();
      this.openLeaveConfirmModal();
    });
    document.getElementById("btn-cancel-leave")?.addEventListener("click", () => this.closeLeaveConfirmModal());
    document.getElementById("btn-confirm-leave")?.addEventListener("click", () => {
      this.closeLeaveConfirmModal();
      this.closeBigMapModal();
      this.closePlayerPanel();
      this.toggleRpgDrawer(false);
      this.mechanic.leaveGameToDen();
      this.showToast("Returned to Wolf Den — Health restored to 100%!", "gold");
    });
    this.el.leaveConfirmModal?.addEventListener("click", (e) => {
      if (e.target === this.el.leaveConfirmModal) this.closeLeaveConfirmModal();
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (this.leaveConfirmOpen) {
          this.closeLeaveConfirmModal();
          return;
        }
        if (this.bigMapOpen) {
          this.closeBigMapModal();
          return;
        }
        if (this.playerPanelOpen) {
          this.closePlayerPanel();
          return;
        }
        if (this.shopOpen) {
          this.closeShopModal();
          return;
        }
      }
    });

    // HUD top & dock controls
    document.getElementById("btn-open-den")?.addEventListener("click", () => this.openLeaveConfirmModal());
    document.getElementById("btn-open-pause")?.addEventListener("click", () => {
      this.mechanic.pauseGame();
      this.openSettingsModal();
    });
    document.getElementById("btn-resume-game")?.addEventListener("click", () => {
      this.closeSettingsModal();
      if (this.mechanic.getState().screen === "play") this.mechanic.resumeGame();
    });
    document.getElementById("btn-reset-save")?.addEventListener("click", () => {
      this.closeSettingsModal();
      this.mechanic.resetSave();
      this.showToast("Started fresh pack progression.", "info");
    });

    document.getElementById("dock-attrs")?.addEventListener("click", () => {
      this.activeRpgTab = "attrs";
      this.toggleRpgDrawer(true);
    });
    document.getElementById("dock-skills")?.addEventListener("click", () => {
      this.activeRpgTab = "skills";
      this.toggleRpgDrawer(true);
    });
    document.getElementById("dock-satchel")?.addEventListener("click", () => {
      this.activeRpgTab = "satchel";
      this.toggleRpgDrawer(true);
    });
    document.getElementById("dock-log")?.addEventListener("click", () => {
      this.activeRpgTab = "log";
      this.toggleRpgDrawer(true);
    });
    document.getElementById("dock-archive")?.addEventListener("click", () => this.archive.open());
    document.getElementById("dock-dawn")?.addEventListener("click", () => this.mechanic.advanceDay());
    document.getElementById("btn-close-rpg")?.addEventListener("click", () => this.toggleRpgDrawer(false));

    this.el.rpgDrawer?.querySelectorAll("[data-rpg-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.activeRpgTab = btn.dataset.rpgTab;
        this._renderRpgDrawer(this.mechanic.getState());
      });
    });

    // Combat radial wheel + Howl + Dock actions
    this.el.btnClaw?.addEventListener("click", () => this.mechanic.triggerBite());
    this.el.btnFrost?.addEventListener("click", () => this.mechanic.triggerPounce());
    this.el.btnTotem?.addEventListener("click", () => this.mechanic.triggerDrinkOrForage());
    this.el.btnThunder?.addEventListener("click", () => this.mechanic.triggerThunderStrike());
    this.el.btnDash?.addEventListener("click", () => this.mechanic.triggerDodge());
    this.el.btnHowl?.addEventListener("click", () => this.mechanic.triggerHowl());
    this.el.btnMark?.addEventListener("click", () => this.mechanic.triggerMark());
    this.el.btnRest?.addEventListener("click", () => this.mechanic.triggerRest());
    this.el.contextPrompt?.addEventListener("click", () => this.mechanic.triggerDrinkOrForage());

    // Settings inputs
    this._syncSettingsControls();
    this.el.chkReducedMotion?.addEventListener("change", (e) => {
      this.settings.reducedMotion = e.target.checked;
      this._applySettings();
      this._saveSettings();
    });
    this.el.chkHaptics?.addEventListener("change", (e) => {
      this.settings.haptics = e.target.checked;
      this._applySettings();
      this._saveSettings();
    });
    this.el.chkHdWorld?.addEventListener("change", (e) => {
      this.settings.hdWorld = e.target.checked;
      this._applySettings();
      this._saveSettings();
    });
    this.el.chkSound?.addEventListener("change", (e) => {
      this.settings.soundEnabled = e.target.checked;
      this._applySettings();
      this._saveSettings();
    });
    this.el.rngVolume?.addEventListener("input", (e) => {
      this.settings.volume = parseFloat(e.target.value);
      this._applySettings();
      this._saveSettings();
    });
    this.el.rngSensitivity?.addEventListener("input", (e) => {
      this.settings.cameraSensitivity = parseFloat(e.target.value);
      this._applySettings();
      this._saveSettings();
    });

    this._bindKeyboard();
    this._bindJoystick();

    this.mechanic.on("stateChanged", (st) => {
      this._renderAll(st);
      this.accountManager?.syncActiveSummary();
    });
    this.mechanic.on("leftToDen", () => {
      this.activeDenRail = "wolf";
      this.activeDenSubtab = "customize";
      this._renderDen(this.mechanic.getState());
    });
    this.mechanic.on("levelUp", (ev) => this.showToast(`LVL ${ev.level} (${ev.rank})! CP ${ev.cp}`, "gold"));
    this.mechanic.on("questCompleted", (ev) => this.showToast(`Quest Complete: ${ev.title} (+${ev.coins} Coins)`, "gold"));
    this.mechanic.on("landmarkDiscovered", (ev) => this.showToast(`Discovered ${ev.name} (+${ev.xp} XP)`, "teal"));
    this.mechanic.on("beaconCaptured", (ev) => this.showToast(`Captured ${ev.name}!`, "teal"));
    this.mechanic.on("dominationFinished", (ev) =>
      this.showToast(ev.winner === "blue" ? "VICTORY: Alpha Pack Controls the Arena!" : "DEFEAT: Crimson Pack Claimed Arena", ev.winner === "blue" ? "gold" : "info")
    );
    this.mechanic.on("attackEvaded", () => this.showToast("Evaded Strike!", "info"));
  }

  _syncSettingsControls() {
    if (this.el.chkReducedMotion) this.el.chkReducedMotion.checked = !!this.settings.reducedMotion;
    if (this.el.chkHaptics) this.el.chkHaptics.checked = !!this.settings.haptics;
    if (this.el.chkHdWorld) this.el.chkHdWorld.checked = !!this.settings.hdWorld;
    if (this.el.chkSound) this.el.chkSound.checked = !!this.settings.soundEnabled;
    if (this.el.rngVolume) this.el.rngVolume.value = String(this.settings.volume);
    if (this.el.rngSensitivity) this.el.rngSensitivity.value = String(this.settings.cameraSensitivity);
  }

  openSettingsModal() {
    this.settingsOpen = true;
    this._syncSettingsControls();
    this.el.pauseModal?.classList.remove("hidden");
  }

  _bindLoginAndPrivacy() {
    const loginModal = document.getElementById("login-modal");
    const privacyModal = document.getElementById("privacy-modal");
    const loginTitle = document.getElementById("login-title");
    const loginSubtitle = document.getElementById("login-subtitle");
    const authForm = document.getElementById("auth-form");
    const nameGroup = document.getElementById("auth-name-group");
    const authUsername = document.getElementById("auth-username");
    const authEmail = document.getElementById("auth-email");
    const authPasscode = document.getElementById("auth-passcode");
    const authKeepRow = document.getElementById("auth-keep-row");
    const authKeepCheck = document.getElementById("auth-keep-guest");
    const authSubmit = document.getElementById("btn-auth-submit");
    const authFeedback = document.getElementById("auth-feedback");
    const authFooter = document.getElementById("auth-switch-footer");
    const authPrompt = document.getElementById("auth-switch-prompt");
    const authToggleBtn = document.getElementById("btn-toggle-auth-mode");
    const forgotBtn = document.getElementById("btn-forgot-password");
    const togglePwBtn = document.getElementById("btn-toggle-pw");
    const activeBanner = document.getElementById("login-active-banner");

    let isRegisterMode = false;

    const setFeedback = (msg, ok = false) => {
      if (!authFeedback) return;
      if (!msg) {
        authFeedback.classList.add("hidden");
        return;
      }
      authFeedback.textContent = msg;
      authFeedback.classList.toggle("ok", ok);
      authFeedback.classList.remove("hidden");
    };

    const renderAuthUI = () => {
      if (!this.accountManager) return;
      const acct = this.accountManager.getActiveAccount();
      const cloud = this.accountManager.getCloudStatus();

      const chip = document.getElementById("active-account-chip");
      if (chip) {
        chip.classList.toggle("hidden", !acct);
        if (acct) chip.textContent = `${acct.username} • Lv.${acct.level}`;
      }

      if (acct) {
        if (loginTitle) loginTitle.textContent = acct.username;
        if (loginSubtitle) loginSubtitle.textContent = acct.email || "Supabase Cloud Pack";
        authForm?.classList.add("hidden");
        authFooter?.classList.add("hidden");
        if (activeBanner) {
          const syncLabel =
            cloud.syncStatus === "syncing"
              ? "Syncing..."
              : cloud.syncStatus === "error"
                ? "Sync Issue"
                : "Cloud Synced";
          activeBanner.classList.remove("hidden");
          activeBanner.replaceChildren();
          const row = document.createElement("div");
          row.className = "auth-acct-row";
          const info = document.createElement("div");
          const emailEl = document.createElement("div");
          emailEl.className = "auth-acct-email";
          emailEl.textContent = acct.email || acct.username;
          const statsEl = document.createElement("div");
          statsEl.className = "auth-acct-stats";
          statsEl.textContent = `${acct.wolfName} • Lv.${acct.level} • CP ${acct.cp}`;
          info.append(emailEl, statsEl);
          const badge = document.createElement("span");
          badge.className = "cloud-badge";
          badge.textContent = syncLabel;
          row.append(info, badge);

          const actions = document.createElement("div");
          actions.className = "auth-acct-actions";
          const syncBtn = document.createElement("button");
          syncBtn.id = "btn-sync-now";
          syncBtn.className = "btn-secondary small";
          syncBtn.type = "button";
          syncBtn.textContent = "Sync Progress";
          const outBtn = document.createElement("button");
          outBtn.id = "btn-sign-out-cloud";
          outBtn.className = "btn-danger small";
          outBtn.type = "button";
          outBtn.textContent = "Sign Out";
          actions.append(syncBtn, outBtn);
          activeBanner.append(row, actions);

          syncBtn.addEventListener("click", async () => {
            const ok = await this.accountManager.pushCurrentSaveToCloud();
            setFeedback(ok ? "Progress saved to Supabase." : "Sync failed.", ok);
            renderAuthUI();
          });
          outBtn.addEventListener("click", async () => {
            await this.accountManager.signOut();
            setFeedback("Signed out.", true);
            renderAuthUI();
          });
        }
        return;
      }

      activeBanner?.classList.add("hidden");
      authForm?.classList.remove("hidden");
      authFooter?.classList.remove("hidden");

      if (loginTitle) loginTitle.textContent = isRegisterMode ? "Create account" : "Welcome back";
      if (loginSubtitle) {
        loginSubtitle.textContent = isRegisterMode
          ? "Create an account with email to save your wolf across devices."
          : "Sign in with your email and password to continue your progress.";
      }
      nameGroup?.classList.toggle("hidden", !isRegisterMode);
      authKeepRow?.classList.toggle("hidden", !isRegisterMode);
      forgotBtn?.classList.toggle("hidden", isRegisterMode);
      if (authPasscode) {
        authPasscode.autocomplete = isRegisterMode ? "new-password" : "current-password";
      }
      if (authSubmit) authSubmit.textContent = isRegisterMode ? "Create Account" : "Sign In";
      if (authPrompt) authPrompt.textContent = isRegisterMode ? "Already have an account?" : "Don't have an account?";
      if (authToggleBtn) authToggleBtn.textContent = isRegisterMode ? "Sign in" : "Sign up";
    };

    document.getElementById("btn-open-login")?.addEventListener("click", () => {
      setFeedback("");
      renderAuthUI();
      loginModal?.classList.remove("hidden");
    });
    document.getElementById("btn-close-login")?.addEventListener("click", () => {
      loginModal?.classList.add("hidden");
    });
    loginModal?.addEventListener("click", (e) => {
      if (e.target === loginModal) loginModal.classList.add("hidden");
    });

    authToggleBtn?.addEventListener("click", () => {
      isRegisterMode = !isRegisterMode;
      setFeedback("");
      renderAuthUI();
    });

    togglePwBtn?.addEventListener("click", () => {
      if (!authPasscode) return;
      const show = authPasscode.type === "password";
      authPasscode.type = show ? "text" : "password";
      togglePwBtn.setAttribute("aria-pressed", String(show));
    });

    forgotBtn?.addEventListener("click", async () => {
      if (!this.accountManager) return;
      const res = await this.accountManager.sendPasswordReset(authEmail?.value || "");
      if (res.ok) setFeedback("Password reset link sent to your email.", true);
      else setFeedback(res.error);
    });

    authForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!this.accountManager) return;
      const email = authEmail?.value || "";
      const password = authPasscode?.value || "";
      const username = authUsername?.value || "";

      if (authSubmit) {
        authSubmit.disabled = true;
        authSubmit.textContent = isRegisterMode ? "Creating..." : "Signing in...";
      }

      const res = isRegisterMode
        ? await this.accountManager.signUpWithEmail({
            email,
            password,
            username,
            keepGuestProgress: authKeepCheck?.checked !== false,
          })
        : await this.accountManager.signInWithEmail({ email, password });

      if (authSubmit) authSubmit.disabled = false;
      if (!res.ok) {
        renderAuthUI();
        setFeedback(res.error);
        return;
      }

      if (authPasscode) authPasscode.value = "";
      if (res.needsEmailConfirm) {
        isRegisterMode = false;
        renderAuthUI();
        setFeedback("Check your email to confirm your account, then sign in.", true);
        return;
      }
      renderAuthUI();
      this.showToast(`Signed in: ${res.account.username}`, "gold");
      loginModal?.classList.add("hidden");
    });

    document.getElementById("btn-open-privacy")?.addEventListener("click", () => {
      privacyModal?.classList.remove("hidden");
    });
    document.getElementById("btn-close-privacy")?.addEventListener("click", () => {
      privacyModal?.classList.add("hidden");
    });
    privacyModal?.addEventListener("click", (e) => {
      if (e.target === privacyModal) privacyModal.classList.add("hidden");
    });

    this.accountManager?.onChange(() => {
      renderAuthUI();
      const st = this.mechanic.getState();
      if (st.screen === "den") this._renderDen(st);
    });
    renderAuthUI();
  }

  closeSettingsModal() {
    this.settingsOpen = false;
    this.el.pauseModal?.classList.add("hidden");
  }

  toggleRpgDrawer(force) {
    this.rpgOpen = typeof force === "boolean" ? force : !this.rpgOpen;
    this.el.rpgDrawer?.classList.toggle("open", this.rpgOpen);
    if (this.rpgOpen) this._renderRpgDrawer(this.mechanic.getState());
  }

  _pushMovementToMechanic() {
    const keysForward = (this._keys.forward ? 1 : 0) - (this._keys.backward ? 1 : 0);
    const keysRight = (this._keys.right ? 1 : 0) - (this._keys.left ? 1 : 0);
    this.mechanic.setMovementInput({
      joyX: this._joy.x,
      joyY: this._joy.y,
      keysForward,
      keysRight,
      sprint: this._keys.sprint,
      cameraYaw: this.renderer.getCameraYaw(),
    });
  }

  syncCameraYawToMechanic() {
    this.mechanic.setMovementInput({ cameraYaw: this.renderer.getCameraYaw() });
  }

  _bindKeyboard() {
    const handleKey = (e, down) => {
      if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      const code = e.code;
      let changed = false;

      if (code === "KeyW" || code === "ArrowUp") {
        this._keys.forward = down;
        changed = true;
      } else if (code === "KeyS" || code === "ArrowDown") {
        this._keys.backward = down;
        changed = true;
      } else if (code === "KeyD" || code === "ArrowRight") {
        this._keys.right = down;
        changed = true;
      } else if (code === "KeyA" || code === "ArrowLeft") {
        this._keys.left = down;
        changed = true;
      } else if (code === "ShiftLeft" || code === "ShiftRight") {
        this._keys.sprint = down;
        changed = true;
      }

      if (changed) this._pushMovementToMechanic();
      if (!down || e.repeat) return;

      if (code === "KeyF") this.mechanic.triggerBite();
      else if (code === "KeyQ" || code === "Digit1") this.mechanic.triggerPounce();
      else if (code === "KeyE" || code === "Digit2") this.mechanic.triggerDrinkOrForage();
      else if (code === "KeyR" || code === "Digit3") this.mechanic.triggerThunderStrike();
      else if (code === "Space" || code === "KeyC") {
        e.preventDefault();
        this.mechanic.triggerDodge();
      } else if (code === "KeyH") this.mechanic.triggerHowl();
      else if (code === "KeyT") this.mechanic.triggerMark();
      else if (code === "Tab") {
        e.preventDefault();
        this.toggleRpgDrawer();
      } else if (code === "Escape" || code === "KeyP") {
        if (code === "Escape") {
          const loginModal = document.getElementById("login-modal");
          const privacyModal = document.getElementById("privacy-modal");
          const lightbox = document.getElementById("media-lightbox");
          if (lightbox && !lightbox.classList.contains("hidden")) {
            this.archive.closeLightbox();
            return;
          }
          if (loginModal && !loginModal.classList.contains("hidden")) {
            loginModal.classList.add("hidden");
            return;
          }
          if (privacyModal && !privacyModal.classList.contains("hidden")) {
            privacyModal.classList.add("hidden");
            return;
          }
          if (this.settingsOpen) {
            this.closeSettingsModal();
            if (this.mechanic.getState().screen === "play") this.mechanic.resumeGame();
            return;
          }
        }
        const st = this.mechanic.getState();
        if (st.screen !== "play") return;
        if (this.settingsOpen || st.paused) {
          this.closeSettingsModal();
          this.mechanic.resumeGame();
        } else {
          this.mechanic.pauseGame();
          this.openSettingsModal();
        }
      }
    };

    window.addEventListener("keydown", (e) => handleKey(e, true));
    window.addEventListener("keyup", (e) => handleKey(e, false));
    window.addEventListener("blur", () => {
      this._keys = { forward: false, backward: false, left: false, right: false, sprint: false };
      this._resetJoystick();
      this._pushMovementToMechanic();
    });
  }

  _resetJoystick() {
    this._joy = { x: 0, y: 0, active: false, pointerId: null };
    if (this.el.joyKnob) this.el.joyKnob.style.transform = "translate(-50%, -50%)";
  }

  _bindJoystick() {
    const base = this.el.joyBase;
    const knob = this.el.joyKnob;
    if (!base || !knob) return;
    const maxDist = 42;
    const updateFromPointer = (clientX, clientY) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > maxDist) {
        dx = (dx / len) * maxDist;
        dy = (dy / len) * maxDist;
      }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      this._joy.x = dx / maxDist;
      this._joy.y = -dy / maxDist;
      this._pushMovementToMechanic();
    };

    base.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this._joy.active = true;
      this._joy.pointerId = e.pointerId;
      base.setPointerCapture?.(e.pointerId);
      updateFromPointer(e.clientX, e.clientY);
    });
    base.addEventListener("pointermove", (e) => {
      if (!this._joy.active || e.pointerId !== this._joy.pointerId) return;
      updateFromPointer(e.clientX, e.clientY);
    });
    const release = (e) => {
      if (this._joy.pointerId !== null && e.pointerId !== undefined && e.pointerId !== this._joy.pointerId) return;
      this._resetJoystick();
      this._pushMovementToMechanic();
    };
    base.addEventListener("pointerup", release);
    base.addEventListener("pointercancel", release);
  }

  spawnFloatingText({ x, y, text, tone }) {
    if (!this.el.floatLayer) return;
    const node = document.createElement("div");
    node.className = `float-text float-${tone || "damage"}`;
    node.textContent = text;
    node.style.left = `${Math.round(x)}px`;
    node.style.top = `${Math.round(y)}px`;
    this.el.floatLayer.appendChild(node);
    setTimeout(() => node.remove(), 950);
  }

  showToast(message, tone = "info") {
    if (!this.el.toastStack) return;
    const toast = document.createElement("div");
    toast.className = `hud-toast toast-${tone}`;
    toast.textContent = message;
    this.el.toastStack.appendChild(toast);
    setTimeout(() => toast.remove(), 3400);
  }

  _setBar(fillEl, textEl, val, max) {
    if (!fillEl) return;
    const pct = Math.max(0, Math.min(100, (val / Math.max(1, max)) * 100));
    fillEl.style.width = `${pct.toFixed(1)}%`;
    if (textEl) textEl.textContent = `${Math.round(val).toLocaleString()}/${Math.round(max).toLocaleString()}`;
  }

  _setBtnCooldown(btn, sec) {
    if (!btn) return;
    const badge = btn.querySelector(".cd-tag");
    if (sec > 0.05) {
      btn.classList.add("on-cd");
      if (badge) badge.textContent = sec.toFixed(1);
    } else {
      btn.classList.remove("on-cd");
      if (badge) badge.textContent = "";
    }
  }

  _routeFromPathname(pathname) {
    const clean = decodeURIComponent(String(pathname || "/")).toLowerCase().replace(/\/+$/, "") || "/";
    if (clean === "/wolf-den" || clean === "/wolf den" || clean === "/wolf-dan" || clean === "/wolf dan") {
      return "den";
    }
    if (clean === "/game") {
      return "play";
    }
    return "title";
  }

  _pathForScreen(screen) {
    if (screen === "den") return "/wolf-den";
    if (screen === "play") return "/game";
    return "/";
  }

  _syncBrowserRoute(screen) {
    if (!this._bootComplete || this._skipHistoryPush || typeof window === "undefined") return;
    const targetPath = this._pathForScreen(screen);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ screen }, "", targetPath);
    }
  }

  _initRoutingAndBoot() {
    const bootEl = document.getElementById("boot-icon-screen");
    const loadEl = document.getElementById("loading-screen");
    const fillEl = document.getElementById("loading-bar-fill");
    const pctEl = document.getElementById("loading-pct");
    const statusEl = document.getElementById("loading-status-text");

    const targetScreen = this._routeFromPathname(window.location.pathname);

    window.addEventListener("popstate", () => {
      const next = this._routeFromPathname(window.location.pathname);
      this._skipHistoryPush = true;
      if (next === "den") this.mechanic.openDen();
      else if (next === "play") this.mechanic.startGame();
      else this.mechanic.openTitle();
      this._skipHistoryPush = false;
    });

    const finishBoot = async () => {
      if (targetScreen === "play" && this.renderer?.preloadOpenWorld) {
        if (fillEl) fillEl.style.width = "88%";
        if (pctEl) pctEl.textContent = "88%";
        if (statusEl) statusEl.textContent = "Loading Open Sky, Pack & Wildlife...";
        this.mechanic.setMapZone(this.mechanic.selectedMapId || "green_hills");
        await this.renderer.preloadOpenWorld((pct, msg) => {
          const scaled = Math.max(88, Math.min(99, Math.round(pct)));
          if (fillEl) fillEl.style.width = `${scaled}%`;
          if (pctEl) pctEl.textContent = `${scaled}%`;
          if (statusEl) statusEl.textContent = msg;
        });
      }
      if (fillEl) fillEl.style.width = "100%";
      if (pctEl) pctEl.textContent = "100%";
      if (statusEl) statusEl.textContent = "Ready!";
      this._bootComplete = true;
      if (targetScreen === "den") {
        this._skipHistoryPush = true;
        this.mechanic.openDen();
        this._skipHistoryPush = false;
      } else if (targetScreen === "play") {
        this._skipHistoryPush = true;
        this.mechanic.startGame();
        this._skipHistoryPush = false;
      } else {
        this._renderAll(this.mechanic.getState());
      }
      loadEl?.classList.add("fade-out");
      setTimeout(() => loadEl?.classList.add("hidden"), 460);
    };

    if (!bootEl || !loadEl) {
      this._bootComplete = true;
      return;
    }

    // Step 1: Black game icon splash -> Step 2: loading_bg.jpg progress bar -> Step 3: target page
    const stages = [
      { pct: 24, msg: "Checking Pack Archive..." },
      { pct: 56, msg: "Sculpting Mountains, Rivers & Canyons..." },
      { pct: 84, msg: "Syncing Cloud Pack Save..." },
    ];

    setTimeout(() => {
      bootEl.classList.add("fade-out");
      loadEl.classList.remove("hidden");
      setTimeout(() => bootEl.classList.add("hidden"), 460);

      // Kick off real warm fetches in background during loading screen
      fetch("assets/manifest.json").catch(() => {});

      let idx = 0;
      const tick = () => {
        const s = stages[idx];
        if (fillEl) fillEl.style.width = `${s.pct}%`;
        if (pctEl) pctEl.textContent = `${s.pct}%`;
        if (statusEl) statusEl.textContent = s.msg;
        idx += 1;
        if (idx < stages.length) {
          setTimeout(tick, 320);
        } else {
          setTimeout(() => {
            finishBoot();
          }, 260);
        }
      };
      tick();
    }, 850);
  }

  async enterWorldWithLoading(zoneId) {
    if (this._enteringWorld) return;
    this._enteringWorld = true;

    const loadEl = document.getElementById("loading-screen");
    const fillEl = document.getElementById("loading-bar-fill");
    const pctEl = document.getElementById("loading-pct");
    const statusEl = document.getElementById("loading-status-text");

    const setLoad = (pct, msg) => {
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (statusEl && msg) statusEl.textContent = msg;
    };

    try {
      if (loadEl) {
        loadEl.classList.remove("hidden", "fade-out");
        setLoad(8, "Preparing Open Territory...");
      }
      if (zoneId) this.mechanic.setMapZone(zoneId);
      if (this.renderer?.preloadOpenWorld) {
        await this.renderer.preloadOpenWorld((pct, msg) => setLoad(pct, msg));
      } else {
        setLoad(100, "Entering Territory!");
      }
      this.mechanic.startGame(zoneId);
      await new Promise((r) => setTimeout(r, 260));
    } finally {
      if (loadEl) {
        loadEl.classList.add("fade-out");
        setTimeout(() => loadEl.classList.add("hidden"), 420);
      }
      this._enteringWorld = false;
    }
  }

  _renderAll(st) {
    document.getElementById("game-shell")?.classList.toggle("mode-den", st.screen === "den");
    document.getElementById("game-canvas")?.classList.toggle("hidden", st.screen !== "play");
    this.el.titleScreen?.classList.toggle("hidden", !this._bootComplete || st.screen !== "title");
    this.el.denScreen?.classList.toggle("hidden", !this._bootComplete || st.screen !== "den");
    this.el.hudLayer?.classList.toggle("hidden", !this._bootComplete || st.screen !== "play");

    this._syncBrowserRoute(st.screen);

    if (st.screen === "den") this._renderDen(st);
    if (st.screen === "play") this._renderPlayHud(st);
  }

  _renderDen(st) {
    const p = st.player;
    const b = st.breed;
    if (this.el.denPortrait && this.el.denPortrait.getAttribute("src") !== b.portrait) {
      this.el.denPortrait.setAttribute("src", b.portrait);
    }
    this.el.denLvl.textContent = `🐺 LVL ${p.level}`;
    this.el.denCp.textContent = `🛡️ CP ${p.cp.toLocaleString()}`;
    if (this.el.denPlayerId) this.el.denPlayerId.textContent = p.playerId || "17576";
    this._setBar(this.el.denHpFill, this.el.denHpVal, p.health, p.maxHealth);
    this._setBar(this.el.denXpFill, this.el.denXpVal, p.xp, p.xpToNext);
    this.el.denCoins.textContent = p.coins.toLocaleString();
    this.el.denGems.textContent = p.gems.toLocaleString();
    this.el.denShards.textContent = p.shards.toLocaleString();

    document.querySelectorAll("[data-den-rail]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.denRail === this.activeDenRail);
    });
    document.querySelectorAll("[data-den-subtab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.denSubtab === this.activeDenSubtab);
    });

    const isWolf = this.activeDenRail === "wolf";
    const showWolfStudio = isWolf && this.activeDenSubtab === "customize";
    this.renderer?.setDenStudioVisible?.(showWolfStudio);

    document.getElementById("den-subtabs-bar")?.classList.toggle("hidden", !isWolf);
    document.querySelector(".den-bottom-cta")?.classList.toggle("hidden", this.activeDenRail === "modes");
    this.el.denCustomizePanel?.classList.toggle("hidden", !showWolfStudio);
    this.el.denUpgradePanel?.classList.toggle("hidden", !(isWolf && (this.activeDenSubtab === "attributes" || this.activeDenSubtab === "skills")));
    this.el.denQuestsPanel?.classList.toggle("hidden", this.activeDenRail !== "quests");
    this.el.denModesPanel?.classList.toggle("hidden", this.activeDenRail !== "modes");

    if (showWolfStudio) {
      if (this.el.denWolfInput && document.activeElement !== this.el.denWolfInput) {
        this.el.denWolfInput.value = p.name;
      }
      document.querySelectorAll("[data-gender]").forEach((g) => {
        g.classList.toggle("active", g.dataset.gender === p.gender);
      });
      this.el.denBreedTitle.textContent = b.name;
      if (this.el.denBreedFrame && this.el.denBreedFrame.getAttribute("src") !== b.portrait) {
        this.el.denBreedFrame.setAttribute("src", b.portrait);
      }
      this.el.denBreedDesc.textContent = b.desc;
      this.el.denBreedBonus.textContent = `Coat Perk: ${b.bonus}`;
      if (this.el.denLoadoutSummary) {
        const plat = st.denPlatforms?.find((pl) => pl.id === st.equippedPlatform);
        const eqGearNames = ["collar", "crest", "claws"]
          .map((slot) => st.shopGear?.find((g) => g.id === st.equippedGear?.[slot])?.name)
          .filter(Boolean);
        this.el.denLoadoutSummary.innerHTML = `
          <div class="loadout-chip">🪨 Platform: <strong>${plat ? plat.name : "Stone Runic"}</strong></div>
          <div class="loadout-chip">⚔️ Gear: <strong>${eqGearNames.length ? eqGearNames.join(" • ") : "None"}</strong></div>
        `;
      }
      this.renderer?.resize();
    } else if (isWolf && this.el.denUpgradePanel) {
      this.el.denUpgradePanel.innerHTML = this.activeDenSubtab === "attributes"
        ? this._buildAttributesMarkup(st)
        : this._buildSkillsMarkup(st);
      this._bindUpgradeButtons(this.el.denUpgradePanel);
    } else if (this.activeDenRail === "quests" && this.el.denQuestsPanel) {
      this.el.denQuestsPanel.innerHTML = this._buildQuestsMarkup(st);
    } else if (this.activeDenRail === "modes" && this.el.denModesPanel) {
      document.querySelectorAll("[data-map-filter]").forEach((fBtn) => {
        fBtn.classList.toggle("active", fBtn.dataset.mapFilter === this.activeMapFilter);
      });
      document.querySelectorAll("[data-select-zone]").forEach((mBtn) => {
        const zId = mBtn.dataset.selectZone;
        const zone = st.mapZones?.find((z) => z.id === zId);
        const matchesFilter = !zone || zone.mode === this.activeMapFilter;
        mBtn.classList.toggle("hidden", !matchesFilter);
        mBtn.classList.toggle("selected-mode", zId === st.selectedMapId);
      });
    }

    if (this.shopOpen) {
      this._renderShopPanel(st);
    }
  }

  openShopModal(tab = null) {
    if (tab) this.activeShopTab = tab;
    this.shopOpen = true;
    this.el.shopModal?.classList.remove("hidden");
    this._renderShopPanel(this.mechanic.getState());
  }

  closeShopModal() {
    this.shopOpen = false;
    this.el.shopModal?.classList.add("hidden");
  }

  _renderShopPanel(st) {
    if (!this.el.denShopBody) return;
    if (this.el.shopCoins) this.el.shopCoins.textContent = st.player.coins.toLocaleString();
    if (this.el.shopGems) this.el.shopGems.textContent = st.player.gems.toLocaleString();
    if (this.el.shopShards) this.el.shopShards.textContent = st.player.shards.toLocaleString();
    document.querySelectorAll("[data-shop-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.shopTab === this.activeShopTab);
    });

    const formatPrice = (item) => {
      if (item.costGems > 0) return `${item.costGems} Gems`;
      if (item.costCoins > 0) return `${item.costCoins.toLocaleString()} Coins`;
      if (item.costShards > 0) return `${item.costShards} Shards`;
      return "Free";
    };

    if (this.activeShopTab === "skins") {
      const owned = new Set(st.ownedSkins || []);
      this.el.denShopBody.innerHTML = st.breeds
        .map((sk) => {
          const isOwned = owned.has(sk.id);
          const isEq = st.breed.id === sk.id;
          return `
            <div class="shop-card ${isEq ? "equipped" : ""}">
              <div>
                <div class="shop-card-top">
                  <strong>${sk.name}</strong>
                  <span class="shop-slot-tag">${isEq ? "Equipped" : isOwned ? "Owned" : "Skin"}</span>
                </div>
                <p>${sk.bonus} — ${sk.desc}</p>
              </div>
              <div class="shop-card-foot">
                <span class="shop-price">${isOwned ? "Unlocked" : formatPrice(sk)}</span>
                <button class="btn-gold small" data-buy-skin="${sk.id}" ${isEq ? "disabled" : ""}>${isEq ? "Active" : isOwned ? "Equip" : "Buy & Equip"}</button>
              </div>
            </div>`;
        })
        .join("");
      this.el.denShopBody.querySelectorAll("[data-buy-skin]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const r = this.mechanic.buyOrEquipSkin(btn.dataset.buySkin);
          this.showToast(r.ok ? "Wolf skin updated!" : r.error, r.ok ? "gold" : "info");
        });
      });
    } else if (this.activeShopTab === "platforms") {
      const owned = new Set(st.ownedPlatforms || []);
      this.el.denShopBody.innerHTML = (st.denPlatforms || [])
        .map((pl) => {
          const isOwned = owned.has(pl.id);
          const isEq = st.equippedPlatform === pl.id;
          return `
            <div class="shop-card ${isEq ? "equipped" : ""}">
              <div>
                <div class="shop-card-top">
                  <strong>${pl.name}</strong>
                  <span class="shop-slot-tag">${isEq ? "Equipped" : isOwned ? "Owned" : "Base"}</span>
                </div>
                <p>${pl.desc}</p>
              </div>
              <div class="shop-card-foot">
                <span class="shop-price">${isOwned ? "Unlocked" : formatPrice(pl)}</span>
                <button class="btn-gold small" data-buy-plat="${pl.id}" ${isEq ? "disabled" : ""}>${isEq ? "Active" : isOwned ? "Equip" : "Buy & Equip"}</button>
              </div>
            </div>`;
        })
        .join("");
      this.el.denShopBody.querySelectorAll("[data-buy-plat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const r = this.mechanic.buyOrEquipPlatform(btn.dataset.buyPlat);
          this.showToast(r.ok ? "Den platform equipped!" : r.error, r.ok ? "gold" : "info");
        });
      });
    } else if (this.activeShopTab === "gear") {
      const owned = new Set(st.ownedGear || []);
      this.el.denShopBody.innerHTML = (st.shopGear || [])
        .map((g) => {
          const isOwned = owned.has(g.id);
          const isEq = st.equippedGear?.[g.slot] === g.id;
          return `
            <div class="shop-card ${isEq ? "equipped" : ""}">
              <div>
                <div class="shop-card-top">
                  <strong>${g.name}</strong>
                  <span class="shop-slot-tag">${g.slot}</span>
                </div>
                <p>${g.desc}</p>
              </div>
              <div class="shop-card-foot">
                <span class="shop-price">${isOwned ? (isEq ? "Equipped" : "Owned") : formatPrice(g)}</span>
                <button class="btn-gold small" data-buy-gear="${g.id}">${isEq ? "Unequip" : isOwned ? "Equip" : "Buy & Equip"}</button>
              </div>
            </div>`;
        })
        .join("");
      this.el.denShopBody.querySelectorAll("[data-buy-gear]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const r = this.mechanic.buyOrEquipGear(btn.dataset.buyGear);
          this.showToast(r.ok ? (r.equipped ? "Gear equipped!" : "Gear unequipped.") : r.error, r.ok ? "gold" : "info");
        });
      });
    } else {
      const claimed = new Set(st.claimedPacks || []);
      this.el.denShopBody.innerHTML = (st.resourcePacks || [])
        .map((pk) => {
          const isClaimed = pk.oneTime && claimed.has(pk.id);
          return `
            <div class="shop-card">
              <div>
                <div class="shop-card-top">
                  <strong>${pk.name}</strong>
                  <span class="shop-slot-tag">Supply</span>
                </div>
                <p>${pk.desc}</p>
              </div>
              <div class="shop-card-foot">
                <span class="shop-price">${formatPrice(pk)}</span>
                <button class="btn-gold small" data-buy-pack="${pk.id}" ${isClaimed ? "disabled" : ""}>${isClaimed ? "Claimed" : pk.costCoins === 0 && pk.costGems === 0 && pk.costShards === 0 ? "Claim" : "Buy"}</button>
              </div>
            </div>`;
        })
        .join("");
      this.el.denShopBody.querySelectorAll("[data-buy-pack]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const r = this.mechanic.buyResourcePack(btn.dataset.buyPack);
          this.showToast(r.ok ? `Received ${r.pack.name}!` : r.error, r.ok ? "gold" : "info");
        });
      });
    }
  }

  _renderPlayHud(st) {
    const p = st.player;
    const b = st.breed;
    if (this.el.hudPortrait && this.el.hudPortrait.getAttribute("src") !== b.portrait) {
      this.el.hudPortrait.setAttribute("src", b.portrait);
    }
    if (this.el.hudTopProfileImg && this.el.hudTopProfileImg.getAttribute("src") !== b.portrait) {
      this.el.hudTopProfileImg.setAttribute("src", b.portrait);
    }
    if (this.el.hudTopProfileLvl) {
      this.el.hudTopProfileLvl.textContent = `LVL ${p.level}`;
    }
    this.el.hudLvl.textContent = `LVL ${p.level}`;
    this.el.hudCp.textContent = `CP ${p.cp.toLocaleString()}`;
    const sym = p.gender === "female" ? "♀" : "♂";
    this.el.hudNameLine.textContent = `${sym} ${p.name} • ${b.title}`;

    this._setBar(this.el.hudHpFill, this.el.hudHpVal, p.health, p.maxHealth);
    this._setBar(this.el.hudXpFill, this.el.hudXpVal, p.xp, p.xpToNext);
    this._setBar(this.el.hudWaterFill, null, p.water, 100);
    this._setBar(this.el.hudSatFill, null, p.satiety, 100);

    this.el.hudCoins.textContent = p.coins.toLocaleString();
    this.el.hudGems.textContent = p.gems.toLocaleString();
    this.el.hudShards.textContent = p.shards.toLocaleString();
    this.el.hudRegion.textContent = st.region;
    this.el.hudModeTag.textContent = st.gameMode === "domination" ? "4v4 Domination" : `Co-Op Hunt • ${Math.round(p.territory)}%`;

    this.el.furyBadge?.classList.toggle("hidden", p.furyRemaining <= 0);
    if (this.el.furyBadge && p.furyRemaining > 0) {
      this.el.furyBadge.textContent = `PACK FURY +35% (${Math.ceil(p.furyRemaining)}s)`;
    }

    // Domination Arena scoreboard
    const isDom = st.gameMode === "domination";
    this.el.domBar?.classList.toggle("hidden", !isDom);
    if (isDom) {
      this.el.domBlue.textContent = Math.floor(st.domination.blueScore);
      this.el.domRed.textContent = Math.floor(st.domination.redScore);
      this.el.domBeaconsRow.innerHTML = st.domination.beacons
        .map((bc) => `<span class="beacon-pip ${bc.owner}" title="${bc.name}"></span>`)
        .join("");
    }

    // Target lock
    if (st.targetLock) {
      this.el.targetFrame?.classList.remove("hidden");
      this.el.targetName.textContent = st.targetLock.name + (st.targetLock.isBoss ? " ★" : "");
      this._setBar(this.el.targetFill, this.el.targetHpText, st.targetLock.hp, st.targetLock.maxHp);
      this.el.targetAlert?.classList.toggle("hidden", !st.targetLock.telegraphing);
    } else {
      this.el.targetFrame?.classList.add("hidden");
    }

    // Context prompt
    if (st.contextPrompt) {
      this.el.contextPrompt?.classList.remove("hidden");
      this.el.contextPrompt.textContent = st.contextPrompt.label;
    } else {
      this.el.contextPrompt?.classList.add("hidden");
    }

    // Radial Skill Arc cooldowns + Dash charges
    this._setBtnCooldown(this.el.btnClaw, st.cooldowns.claw);
    this._setBtnCooldown(this.el.btnFrost, st.cooldowns.frost_bite);
    this._setBtnCooldown(this.el.btnTotem, st.cooldowns.healing_totem);
    this._setBtnCooldown(this.el.btnThunder, st.cooldowns.thunder_storm);
    this._setBtnCooldown(this.el.btnHowl, st.cooldowns.howl);
    this._setBtnCooldown(this.el.btnMark, st.cooldowns.mark);
    this.el.btnRest?.classList.toggle("active", !!p.resting);
    if (this.el.dashChargesBadge) {
      this.el.dashChargesBadge.textContent = String(p.dashCharges);
    }
    this.el.btnDash?.classList.toggle("on-cd", p.dashCharges <= 0);

    this._renderMinimap(st);
    if (this.bigMapOpen && this.el.bigMapCanvas) {
      this._drawRadarCanvas(this.el.bigMapCanvas, st, true);
      if (this.el.bigMapRegion) this.el.bigMapRegion.textContent = st.region;
    }
    if (this.playerPanelOpen) this._renderPlayerPanel(st);
    if (this.rpgOpen) this._renderRpgDrawer(st);
  }

  openPlayerPanel(tab = "stats") {
    this.activePlayerPanelTab = tab || "stats";
    this.playerPanelOpen = true;
    this.el.playerPanelModal?.classList.remove("hidden");
    this._renderPlayerPanel(this.mechanic.getState());
  }

  closePlayerPanel() {
    this.playerPanelOpen = false;
    this.el.playerPanelModal?.classList.add("hidden");
  }

  openBigMapModal() {
    this.bigMapOpen = true;
    this.el.bigMapModal?.classList.remove("hidden");
    const st = this.mechanic.getState();
    if (this.el.bigMapCanvas) this._drawRadarCanvas(this.el.bigMapCanvas, st, true);
    if (this.el.bigMapRegion) this.el.bigMapRegion.textContent = st.region;
  }

  closeBigMapModal() {
    this.bigMapOpen = false;
    this.el.bigMapModal?.classList.add("hidden");
  }

  openLeaveConfirmModal() {
    this.leaveConfirmOpen = true;
    this.el.leaveConfirmModal?.classList.remove("hidden");
  }

  closeLeaveConfirmModal() {
    this.leaveConfirmOpen = false;
    this.el.leaveConfirmModal?.classList.add("hidden");
  }

  _renderPlayerPanel(st) {
    if (!this.el.ppBody) return;
    const p = st.player;
    const b = st.breed;
    if (this.el.ppPortraitImg && this.el.ppPortraitImg.getAttribute("src") !== b.portrait) {
      this.el.ppPortraitImg.setAttribute("src", b.portrait);
    }
    if (this.el.ppTitle) this.el.ppTitle.textContent = `${p.name} • ${b.name}`;
    if (this.el.ppMeta) this.el.ppMeta.textContent = `LVL ${p.level} • CP ${p.cp.toLocaleString()} • ${p.rank} • ID ${p.playerId || "17576"}`;
    if (this.el.ppCoins) this.el.ppCoins.textContent = p.coins.toLocaleString();
    if (this.el.ppGems) this.el.ppGems.textContent = p.gems.toLocaleString();
    if (this.el.ppShards) this.el.ppShards.textContent = p.shards.toLocaleString();

    document.querySelectorAll("[data-pp-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.ppTab === this.activePlayerPanelTab);
    });

    if (this.activePlayerPanelTab === "stats") {
      const defPct = Math.min(65, (p.attrs.defenseStat - 1) * 5 + (p.breedId === "shadow" ? 8 : p.breedId === "silver_alpha" ? 6 : 0));
      const eqGear = ["collar", "crest", "claws"]
        .map((slot) => {
          const g = st.shopGear?.find((item) => item.id === st.equippedGear?.[slot]);
          return `${slot}: ${g ? g.name : "None"}`;
        })
        .join(" • ");
      this.el.ppBody.innerHTML = `
        <div class="pp-stats-grid">
          <div class="pp-stat-row"><span>❤️ Health</span><strong>${Math.round(p.health).toLocaleString()} / ${p.maxHealth.toLocaleString()}</strong></div>
          <div class="pp-stat-row"><span>⚔️ Claw Attack</span><strong>${p.clawDamage} DMG</strong></div>
          <div class="pp-stat-row"><span>❄️ Frost Bite</span><strong>${p.frostDamage} DMG</strong></div>
          <div class="pp-stat-row"><span>🌩️ Thunder Strike</span><strong>${p.thunderDamage} DMG</strong></div>
          <div class="pp-stat-row"><span>🐾 Movement Speed</span><strong>${p.moveSpeed.toFixed(2)} m/s</strong></div>
          <div class="pp-stat-row"><span>🛡️ Defense Reduction</span><strong>${defPct}%</strong></div>
          <div class="pp-stat-row"><span>🦴 Hunts / Rivals</span><strong>${st.stats.preyHunted} Prey • ${st.stats.rivalsDefeated} Rivals</strong></div>
          <div class="pp-stat-row"><span>🗺️ Landmarks &amp; Territory</span><strong>${st.discoveredLandmarks.length}/${st.landmarks.length} • ${Math.round(p.territory)}%</strong></div>
        </div>
        <div class="pp-stat-row"><span>🎖️ Loadout</span><strong>${eqGear}</strong></div>
      `;
    } else if (this.activePlayerPanelTab === "quests") {
      const doneCount = st.quests.filter((q) => q.completed).length;
      const megaPct = Math.min(100, Math.round((doneCount / Math.max(1, st.quests.length)) * 100));
      this.el.ppBody.innerHTML = `
        <div class="quest-list">
          ${st.quests
            .map(
              (q) => `
            <div class="quest-card ${q.completed ? "done" : ""}">
              <div class="quest-head">
                <strong>${q.title}</strong>
                <span>${q.completed ? "Completed ✓" : `${q.current}/${q.goal}`}</span>
              </div>
              <p>${q.desc}</p>
              <small>Reward: +${q.xp} XP · +${q.coins} Coins · +${q.gems || 0} Gems</small>
            </div>`
            )
            .join("")}
        </div>
        <div class="pp-mega-wrap">
          <div class="pp-mega-head"><span>🎁 MEGA REWARD PASS</span><span>${doneCount}/${st.quests.length} Quests</span></div>
          <div class="pp-mega-track"><div class="pp-mega-fill" style="width:${megaPct}%"></div></div>
        </div>
      `;
    } else if (this.activePlayerPanelTab === "satchel") {
      this.el.ppBody.innerHTML = `
        <div class="attr-list">
          ${Object.values(ITEMS_META)
            .map((item) => {
              const count = st.inventory[item.id] || 0;
              return `
                <div class="attr-row">
                  <div>
                    <strong>${item.name} × ${count}</strong>
                    <small>${item.desc}</small>
                  </div>
                  <button class="btn-gold small" data-pp-use-item="${item.id}" ${count <= 0 ? "disabled" : ""}>Use</button>
                </div>`;
            })
            .join("")}
        </div>
      `;
      this.el.ppBody.querySelectorAll("[data-pp-use-item]").forEach((btn) => {
        btn.addEventListener("click", () => this.mechanic.useItem(btn.dataset.ppUseItem));
      });
    } else {
      const rules = st.gameRules || [];
      this.el.ppBody.innerHTML = `
        <div class="lore-list">
          ${rules
            .map(
              (r, i) => `
            <div class="lore-card">
              <h4>Rule ${i + 1}</h4>
              <p>${r}</p>
            </div>`
            )
            .join("")}
        </div>
      `;
    }
  }

  _buildAttributesMarkup(st) {
    const p = st.player;
    const stats = [
      { key: "healthStat", label: "Health Vitality", desc: `Max HP ${p.maxHealth.toLocaleString()}`, val: p.attrs.healthStat },
      { key: "attackStat", label: "Attack Power", desc: `Claw ${p.clawDamage} / Frost ${p.frostDamage} / Thunder ${p.thunderDamage}`, val: p.attrs.attackStat },
      { key: "defenseStat", label: "Pelt Defense", desc: `${Math.min(55, (p.attrs.defenseStat - 1) * 5)}% Damage Reduction`, val: p.attrs.defenseStat },
      { key: "speedStat", label: "Swiftness", desc: `${p.moveSpeed.toFixed(1)} m/s Pack Pace`, val: p.attrs.speedStat },
    ];
    return `
      <div class="rpg-summary-row">
        <span>Attribute Pts: <strong>${p.alphaPoints}</strong></span>
        <span>Coins: <strong>${p.coins.toLocaleString()}</strong></span>
      </div>
      <div class="attr-list">
        ${stats
          .map((s) => {
            const coinCost = 50 + (s.val - 1) * 35;
            const costLabel = p.alphaPoints > 0 ? "1 Pt" : `${coinCost} Coins`;
            const canAfford = p.alphaPoints > 0 || p.coins >= coinCost;
            return `
              <div class="attr-row">
                <div>
                  <strong>${s.label} (Rank ${s.val})</strong>
                  <small>${s.desc}</small>
                </div>
                <button class="btn-gold small" data-upgrade-stat="${s.key}" ${canAfford ? "" : "disabled"}>+1 (${costLabel})</button>
              </div>`;
          })
          .join("")}
      </div>
    `;
  }

  _buildSkillsMarkup(st) {
    const p = st.player;
    return `
      <div class="rpg-summary-row">
        <span>Active Combat Skills</span>
        <span>Coins: <strong>${p.coins.toLocaleString()}</strong></span>
      </div>
      <div class="attr-list">
        ${st.skillDefs
          .map((sk) => {
            const rank = p.skills[sk.id] || 1;
            const cost = sk.costCoins * rank;
            const canAfford = p.coins >= cost;
            return `
              <div class="attr-row">
                <div>
                  <strong>${sk.name} — Rank ${rank} <span class="skill-type-tag">[${sk.keyHint}]</span></strong>
                  <small>${sk.desc}</small>
                </div>
                <button class="btn-gold small" data-upgrade-skill="${sk.id}" ${canAfford ? "" : "disabled"}>Upgrade (${cost})</button>
              </div>`;
          })
          .join("")}
      </div>
    `;
  }

  _buildQuestsMarkup(st) {
    return `
      <div class="quest-list">
        ${st.quests
          .map(
            (q) => `
          <div class="quest-card ${q.completed ? "done" : ""}">
            <div class="quest-head">
              <strong>${q.title}</strong>
              <span>${q.completed ? "Completed" : `${q.current}/${q.goal}`}</span>
            </div>
            <p>${q.desc}</p>
            <small>Reward: +${q.xp} XP · +${q.coins} Coins · +${q.gems || 0} Gems</small>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  _bindUpgradeButtons(container) {
    container.querySelectorAll("[data-upgrade-stat]").forEach((btn) => {
      btn.addEventListener("click", () => this.mechanic.upgradeStat(btn.dataset.upgradeStat));
    });
    container.querySelectorAll("[data-upgrade-skill]").forEach((btn) => {
      btn.addEventListener("click", () => this.mechanic.upgradeSkill(btn.dataset.upgradeSkill));
    });
  }

  _renderRpgDrawer(st) {
    if (!this.el.rpgBody || !this.el.rpgDrawer) return;
    this.el.rpgDrawer.querySelectorAll("[data-rpg-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.rpgTab === this.activeRpgTab);
    });

    if (this.activeRpgTab === "attrs") {
      this.el.rpgBody.innerHTML = this._buildAttributesMarkup(st);
      this._bindUpgradeButtons(this.el.rpgBody);
    } else if (this.activeRpgTab === "skills") {
      this.el.rpgBody.innerHTML = this._buildSkillsMarkup(st);
      this._bindUpgradeButtons(this.el.rpgBody);
    } else if (this.activeRpgTab === "satchel") {
      this.el.rpgBody.innerHTML = `
        <div class="attr-list">
          ${Object.values(ITEMS_META)
            .map((item) => {
              const count = st.inventory[item.id] || 0;
              return `
                <div class="attr-row">
                  <div>
                    <strong>${item.name} × ${count}</strong>
                    <small>${item.desc}</small>
                  </div>
                  <button class="btn-secondary small" data-use-item="${item.id}" ${count <= 0 ? "disabled" : ""}>Use</button>
                </div>`;
            })
            .join("")}
        </div>
      `;
      this.el.rpgBody.querySelectorAll("[data-use-item]").forEach((btn) => {
        btn.addEventListener("click", () => this.mechanic.useItem(btn.dataset.useItem));
      });
    } else if (this.activeRpgTab === "quests") {
      this.el.rpgBody.innerHTML = this._buildQuestsMarkup(st);
    } else {
      this.el.rpgBody.innerHTML = `
        <div class="log-list">
          ${st.logs.map((l) => `<div class="log-entry"><span>Day ${l.day}</span><p>${l.text}</p></div>`).join("")}
        </div>
      `;
    }
  }

  _renderMinimap(st) {
    if (!this.el.minimap) return;
    this._drawRadarCanvas(this.el.minimap, st, false);
  }

  _drawRadarCanvas(canvas, st, expanded = false) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const originX = expanded ? st.player.x : 0;
    const originZ = expanded ? st.player.z : 0;
    const viewSpan = expanded ? 220 : WORLD_RADIUS;
    const scale = (w * 0.46) / viewSpan;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(11, 17, 22, 0.94)";
    if (expanded) {
      ctx.fillRect(0, 0, w, h);
      // Tactical sector grid in expanded square map
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      for (let g = -200; g <= 200; g += 50) {
        const gx = cx + (g - (originX % 50)) * scale;
        const gz = cy + (g - (originZ % 50)) * scale;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.moveTo(0, gz);
        ctx.lineTo(w, gz);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }

    const toX = (wx) => cx + (wx - originX) * scale;
    const toY = (wz) => cy + (wz - originZ) * scale;

    // River
    ctx.strokeStyle = "#3a89ab";
    ctx.lineWidth = expanded ? 8 : 4;
    ctx.beginPath();
    let started = false;
    for (let z = originZ - viewSpan * 1.1; z <= originZ + viewSpan * 1.1; z += 10) {
      const rx = toX(riverXAt(z));
      const ry = toY(z);
      if (!started) {
        ctx.moveTo(rx, ry);
        started = true;
      } else {
        ctx.lineTo(rx, ry);
      }
    }
    ctx.stroke();

    // Domination Beacons OR Landmarks
    if (st.gameMode === "domination") {
      for (const bc of st.domination.beacons) {
        ctx.fillStyle = bc.owner === "blue" ? "#4cc9ff" : bc.owner === "red" ? "#ff4e5e" : "#ffffff";
        ctx.beginPath();
        ctx.arc(toX(bc.x), toY(bc.z), expanded ? 7.5 : 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (const lm of st.landmarks) {
        const seen = st.discoveredLandmarks.includes(lm.id);
        ctx.fillStyle = seen ? "#f4be54" : "rgba(255,255,255,0.4)";
        ctx.beginPath();
        ctx.arc(toX(lm.x), toY(lm.z), expanded ? 6 : 3.0, 0, Math.PI * 2);
        ctx.fill();
        if (expanded) {
          ctx.fillStyle = "rgba(255, 238, 198, 0.78)";
          ctx.font = "600 11px Segoe UI, sans-serif";
          ctx.fillText(lm.name, toX(lm.x) + 8, toY(lm.z) + 4);
        }
      }
    }

    for (const prey of st.prey) {
      if (!prey.alive) continue;
      const sx = toX(prey.x);
      const sy = toY(prey.z);
      ctx.fillStyle = prey.aiState === "charge" ? "#ff5252" : prey.isElite ? "#ffae42" : "#67d68d";
      const sz = expanded ? (prey.isElite ? 7 : 5) : (prey.isElite ? 4 : 3);
      ctx.fillRect(sx - sz * 0.5, sy - sz * 0.5, sz, sz);
    }
    for (const rival of st.rivals) {
      if (!rival.alive) continue;
      ctx.fillStyle = rival.isBoss ? "#ff3b6b" : "#ff6347";
      ctx.beginPath();
      ctx.arc(toX(rival.x), toY(rival.z), expanded ? (rival.isBoss ? 7.5 : 5.5) : (rival.isBoss ? 4.4 : 3), 0, Math.PI * 2);
      ctx.fill();
    }
    for (const mate of st.pack) {
      ctx.fillStyle = "#7dd4ff";
      ctx.beginPath();
      ctx.arc(toX(mate.x), toY(mate.z), expanded ? 5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const px = toX(st.player.x);
    const py = toY(st.player.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-st.player.yaw + Math.PI);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    const s = expanded ? 1.65 : 1;
    ctx.moveTo(0, -5 * s);
    ctx.lineTo(3.8 * s, 4 * s);
    ctx.lineTo(-3.8 * s, 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
