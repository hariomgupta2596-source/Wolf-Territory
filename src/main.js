import { WolfTerritoryMechanic } from "./mechanic/WolfTerritoryMechanic.js";
import { WorldRenderer } from "./engine/WorldRenderer.js";
import { AudioManager } from "./ui/AudioManager.js";
import { AssetArchiveUI } from "./ui/AssetArchiveUI.js";
import { LocalAccountManager } from "./ui/LocalAccountManager.js";
import { HudUI } from "./ui/HudUI.js";

const canvas = document.getElementById("game-canvas");
const denCanvas = document.getElementById("den-wolf-canvas");

const mechanic = new WolfTerritoryMechanic({
  storage: typeof window !== "undefined" ? window.localStorage : null,
});

const accountManager = new LocalAccountManager(mechanic);

let hud = null;
const renderer = new WorldRenderer(canvas, mechanic, {
  denCanvas,
  onFloatingText: (payload) => hud?.spawnFloatingText(payload),
});
const audio = new AudioManager(mechanic);
const archive = new AssetArchiveUI(audio);
hud = new HudUI(mechanic, renderer, audio, archive, accountManager);

function frameLoop(nowMs) {
  hud.syncCameraYawToMechanic();
  renderer.update(nowMs);
  requestAnimationFrame(frameLoop);
}

requestAnimationFrame(frameLoop);

window.__WOLF_TERRITORY__ = {
  mechanic,
  renderer,
  audio,
  archive,
  accountManager,
  hud,
};
