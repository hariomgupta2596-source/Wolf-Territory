/* ══════════════════════════════════════════════════════
   WOLF TERRITORY — Scrollable Animated Website + 3D Game
   ═══════════════════════════════════════════════════════ */

/* ─────────────────────────────────────────────
   PART 1 · WEBSITE LAYER (the scroll experience)
   ───────────────────────────────────────────── */

// ── Preloader ──
window.addEventListener("load", () => {
    const pre = document.getElementById("preloader");
    if (!pre) return;
    setTimeout(() => {
        pre.classList.add("done");
        setTimeout(() => pre.remove(), 800);
    }, 500);
});
// Safety net — never trap the visitor behind the loader
setTimeout(() => {
    const pre = document.getElementById("preloader");
    if (pre) {
        pre.classList.add("done");
        setTimeout(() => pre.remove(), 800);
    }
}, 4500);

// ── Navbar state, scroll progress & hero parallax ──
const navbar = document.getElementById("navbar");
const progressBar = document.getElementById("scrollProgressBar");
const heroBg = document.getElementById("heroBg");
const heroMoon = document.getElementById("heroMoon");
const heroContent = document.getElementById("heroContent");
const toTopBtn = document.getElementById("toTop");

let scrollTicking = false;
function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
        const y = window.scrollY;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

        if (navbar) navbar.classList.toggle("scrolled", y > 40);
        if (progressBar) progressBar.style.width = `${Math.min(100, (y / max) * 100)}%`;

        // Hero parallax — layers move at different speeds
        if (y < window.innerHeight * 1.3) {
            if (heroBg) heroBg.style.transform = `translateY(${y * 0.35}px) scale(1.08)`;
            if (heroMoon) heroMoon.style.transform = `translateY(${y * 0.55}px)`;
            if (heroContent) {
                heroContent.style.transform = `translateY(${y * 0.22}px)`;
                heroContent.style.opacity = Math.max(0, 1 - y / (window.innerHeight * 0.85));
            }
        }
        if (toTopBtn) toTopBtn.classList.toggle("show", y > 650);
        scrollTicking = false;
    });
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

if (toTopBtn) toTopBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

// ── Mobile navigation ──
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
        navLinks.classList.toggle("open");
        navToggle.classList.toggle("open");
    });
    navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("open");
            navToggle.classList.remove("open");
        });
    });
}

// ── Footer year ──
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();
// ── Scroll reveal animations ──
const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });

document.querySelectorAll(".reveal, .reveal-left, .reveal-right, .reveal-scale")
    .forEach(el => revealObserver.observe(el));

// Staggered children inside .stagger groups
document.querySelectorAll(".stagger").forEach(group => {
    Array.from(group.children).forEach((child, i) => {
        child.style.transitionDelay = `${i * 0.12}s`;
    });
});

// ── Animated counters ──
const counterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseInt(el.dataset.count, 10) || 0;
        const duration = 1600;
        const start = performance.now();
        (function step(now) {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(target * eased);
            if (p < 1) requestAnimationFrame(step);
        })(start);
        counterObserver.unobserve(el);
    });
}, { threshold: 0.6 });

document.querySelectorAll("[data-count]").forEach(el => counterObserver.observe(el));

// ── Active nav link while scrolling ──
const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        document.querySelectorAll(".nav-link").forEach(link =>
            link.classList.toggle("active", link.getAttribute("href") === `#${id}`)
        );
    });
}, { rootMargin: "-42% 0px -54% 0px" });

document.querySelectorAll("header.hero, section.section, section.stats-strip")
    .forEach(sec => { if (sec.id) sectionObserver.observe(sec); });

// ── Hero firefly particles ──
(function heroParticles() {
    const canvas = document.getElementById("heroParticles");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0;
    const parts = [];

    function resize() {
        W = canvas.width = canvas.offsetWidth;
        H = canvas.height = canvas.offsetHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < 70; i++) {
        parts.push({
            x: Math.random(), y: Math.random(),
            r: 0.8 + Math.random() * 2.2,
            vx: (Math.random() - 0.5) * 0.0006,
            vy: -0.0004 - Math.random() * 0.0009,
            phase: Math.random() * Math.PI * 2,
            speed: 0.008 + Math.random() * 0.02
        });
    }

    function frame(t) {
        if (window.scrollY < window.innerHeight * 1.1 && W > 0) {
            ctx.clearRect(0, 0, W, H);
            parts.forEach(p => {
                p.x += p.vx + Math.sin(t * 0.001 + p.phase) * 0.0004;
                p.y += p.vy;
                if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
                if (p.x < -0.05) p.x = 1.05;
                if (p.x > 1.05) p.x = -0.05;
                const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * p.speed + p.phase));
                ctx.beginPath();
                ctx.arc(p.x * W, p.y * H, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(245, 226, 160, ${0.75 * twinkle})`;
                ctx.shadowBlur = 12;
                ctx.shadowColor = "rgba(245, 215, 150, 0.9)";
                ctx.fill();
                ctx.shadowBlur = 0;
            });
        }
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})();

/* ─────────────────────────────────────────────
   PART 2 · 3D WOLF RPG GAME ENGINE (Three.js)
   ───────────────────────────────────────────── */

const SAVE_KEY = "wolf-territory-rpg-v1";
const WORLD_SIZE = 300;
const WORLD_EDGE = 136;

const RANKS = [
    "Lone Pup",
    "Pack Scout",
    "Ridge Stalker",
    "Bloodfang Hunter",
    "Valley Alpha",
    "Aurora Dire Wolf"
];

const LANDMARKS = [
    { id: "den", name: "Home Den", x: 0, z: 0, radius: 18, desc: "Safe shelter — resting here heals 2x faster." },
    { id: "river", name: "Silver River", x: 18, z: 22, radius: 18, desc: "Clear glacial current for hydration." },
    { id: "pine", name: "Pine Hollow", x: -56, z: 42, radius: 22, desc: "Dense timber rich with herbs and wild boars." },
    { id: "meadow", name: "Stag Meadow", x: 58, z: -42, radius: 24, desc: "Open grazing valley of red deer stags." },
    { id: "ironfang", name: "Ironfang Ridge", x: -68, z: -68, radius: 26, desc: "Hostile territory ruled by Fenrir Shadowfang." },
    { id: "cairn", name: "Aurora Cairn", x: 68, z: 68, radius: 18, desc: "Ancient rune monument steeped in moonstone lore." }
];

const QUEST_DEFS = [
    { id: "hunt_first", title: "First Blood", desc: "Hunt 2 prey in the valley", type: "hunt", target: 2, xp: 85, pts: 1, item: "venison" },
    { id: "howl_mark", title: "Voice of the Ridge", desc: "Howl to rally (Space) & mark 2 territories (M)", type: "howl_mark", target: 3, xp: 95, pts: 1, territory: 12 },
    { id: "river_cairn", title: "Pilgrimage of the North", desc: "Drink at Silver River & discover Aurora Cairn", type: "explore", target: 2, xp: 110, pts: 1, item: "herbs" },
    { id: "ironfang_raiders", title: "Break the Raiders", desc: "Defeat 2 Ironfang Raiders near Ironfang Ridge", type: "raider", target: 2, xp: 150, pts: 1, item: "moonstone" },
    { id: "alpha_boss", title: "Crown of the Valley", desc: "Defeat Rival Alpha Fenrir Shadowfang", type: "boss", target: 1, xp: 260, pts: 2, territory: 20 }
];

const ITEMS_META = {
    venison: { name: "Fresh Venison", icon: "🥩", desc: "+35 Stamina, +28 Satiety & +18 HP", hotkey: "1" },
    herbs: { name: "Mountain Herbs", icon: "🌿", desc: "Instantly restores +48 Health", hotkey: "2" },
    antlers: { name: "Stag Antlers", icon: "🦌", desc: "Consume for +55 XP & +8% Territory", hotkey: "3" },
    moonstone: { name: "Moonstone Shard", icon: "💎", desc: "Triggers 14s Pack Fury & +80 XP", hotkey: "4" }
};

const COOLDOWN_MS = {
    howl: 9000,
    bite: 650,
    pounce: 4200,
    drink: 1200,
    rest: 4000,
    mark: 5000
};

const state = {
    day: 1,
    level: 1,
    xp: 0,
    xpToNext: 100,
    alphaPoints: 1,
    attrs: { str: 1, agi: 1, vit: 1, lead: 1 },
    energy: 100,
    water: 85,
    health: 100,
    satiety: 82,
    territory: 45,
    pack: 7,
    score: 0,
    speed: 0,
    isSprinting: false,
    isMoving: false,
    weatherIndex: 0,
    howlUntil: 0,
    furyUntil: 0,
    restUntil: 0,
    pounceUntil: 0,
    attackUntil: 0,
    pounceDir: { x: 0, z: 1 },
    cameraYaw: 0,
    cameraPitch: 0.36,
    currentRegion: "Home Den",
    discoveredLandmarks: ["den"],
    inventory: { venison: 1, herbs: 1, antlers: 0, moonstone: 0 },
    quests: {
        activeIndex: 0,
        progress: { hunt_first: 0, howl_mark: 0, river_cairn: 0, ironfang_raiders: 0, alpha_boss: 0 },
        howledOnce: false,
        marksCount: 0,
        drankRiver: false,
        foundCairn: false,
        dailyKills: 0
    },
    cooldowns: { howl: 0, bite: 0, pounce: 0, drink: 0, rest: 0, mark: 0 },
    keys: { w: false, a: false, s: false, d: false, Shift: false },
    joystickVector: { x: 0, y: 0, magnitude: 0 }
};

// ── Derived RPG formulas ──
function getMaxHealth() { return 85 + state.attrs.vit * 15; }
function getMaxEnergy() { return 85 + state.attrs.lead * 15; }
function getBiteDamage() { return 18 + state.attrs.str * 6 + (isFuryActive() ? Math.round(6 + state.attrs.lead * 2) : 0); }
function getCritChance() { return Math.min(0.55, 0.07 + state.attrs.str * 0.03 + state.attrs.agi * 0.01); }
function getBaseWalkSpeed() { return 10.5 + state.attrs.agi * 1.2; }
function getPackFuryBonus() { return 20 + state.attrs.lead * 8; }
function isFuryActive() { return performance.now() < state.furyUntil; }
function getRankTitle(lvl) { return RANKS[Math.min(RANKS.length - 1, Math.floor((lvl - 1) / 1.5))]; }

const weatherTypes = [
    { name: "Northern Ridge (Day)", icon: "☀️", sky: 0x87ceeb, fog: 0xcce0ff, light: 0xfffaed, hemi: 0.65 },
    { name: "Misty River Valley", icon: "🌫️", sky: 0xa0b0a0, fog: 0x90a090, light: 0xddeedd, hemi: 0.55 },
    { name: "Amber Sunset Heights", icon: "🌅", sky: 0xd97736, fog: 0xe89b6b, light: 0xffaa55, hemi: 0.45 },
    { name: "Aurora Midnight", icon: "🌌", sky: 0x050e1a, fog: 0x0a1c30, light: 0x88bbee, hemi: 0.3 }
];

// ── Small helpers ──
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function lerpAngle(a, b, t) {
    let diff = (b - a) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
}

function riverXAt(z) { return Math.sin(z * 0.02) * 20; }

function getTerrainHeight(x, z) {
    const hill1 = Math.sin(x * 0.03) * Math.cos(z * 0.03) * 4;
    const hill2 = Math.sin(x * 0.08 + z * 0.05) * 1.5;
    const distFromCenter = Math.sqrt(x * x + z * z);
    let mountainBorder = 0;
    if (distFromCenter > 110) {
        mountainBorder = Math.pow((distFromCenter - 110) * 0.35, 1.8);
    }
    return hill1 + hill2 + mountainBorder;
}

function dist2D(ax, az, bx, bz) {
    const dx = ax - bx;
    const dz = az - bz;
    return Math.sqrt(dx * dx + dz * dz);
}

// ── Save / Load RPG Progress ──
function saveGameState() {
    try {
        const payload = {
            day: state.day,
            level: state.level,
            xp: state.xp,
            xpToNext: state.xpToNext,
            alphaPoints: state.alphaPoints,
            attrs: state.attrs,
            energy: Math.round(state.energy),
            water: Math.round(state.water),
            health: Math.round(state.health),
            satiety: Math.round(state.satiety),
            territory: Math.round(state.territory),
            score: state.score,
            weatherIndex: state.weatherIndex,
            discoveredLandmarks: state.discoveredLandmarks,
            inventory: state.inventory,
            quests: state.quests,
            pos: player ? { x: player.group.position.x, z: player.group.position.z } : null
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (e) { /* storage unavailable */ }
}

function loadGameState() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || typeof data.level !== "number") return null;
        state.day = data.day || 1;
        state.level = data.level || 1;
        state.xp = data.xp || 0;
        state.xpToNext = data.xpToNext || 100;
        state.alphaPoints = data.alphaPoints ?? 0;
        if (data.attrs) state.attrs = Object.assign(state.attrs, data.attrs);
        state.energy = clamp(data.energy ?? getMaxEnergy(), 10, getMaxEnergy());
        state.water = clamp(data.water ?? 85, 10, 100);
        state.health = clamp(data.health ?? getMaxHealth(), 15, getMaxHealth());
        state.satiety = clamp(data.satiety ?? 80, 10, 100);
        state.territory = clamp(data.territory ?? 45, 0, 100);
        state.score = data.score || 0;
        state.weatherIndex = data.weatherIndex || 0;
        if (Array.isArray(data.discoveredLandmarks)) state.discoveredLandmarks = data.discoveredLandmarks;
        if (data.inventory) state.inventory = Object.assign(state.inventory, data.inventory);
        if (data.quests) state.quests = Object.assign(state.quests, data.quests);
        return data.pos || null;
    } catch (e) {
        return null;
    }
}

function resetGameSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    location.reload();
}

// ── Web Audio synth engine ──
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
}

function playSynthHowl() {
    initAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.8);
    osc.frequency.exponentialRampToValueAtTime(380, now + 2.0);
    osc.frequency.exponentialRampToValueAtTime(180, now + 3.2);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.4);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 3.5);
}

function playHuntSound() {
    initAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.25);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.3);
}

function playDrinkSound() {
    initAudio();
    if (!audioCtx) return;
    for (let i = 0; i < 3; i++) {
        const now = audioCtx.currentTime + i * 0.12;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(600 + i * 80, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.08);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.09);
    }
}

function playBlip(freq, type) {
    initAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.18);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.3);
}

function playLevelUpChime() {
    initAudio();
    if (!audioCtx) return;
    [392, 493.88, 587.33, 783.99].forEach((freq, idx) => {
        const now = audioCtx.currentTime + idx * 0.1;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.48);
    });
}

function playMarkSound() { playBlip(320, "square"); }
function playRestSound() { playBlip(160, "sine"); }
function playPounceSound() { playBlip(260, "sawtooth"); }

// ── Three.js engine handles ──
let scene, camera, renderer, clock;
let player = null;
let packWolves = [];
let preyList = [];
let rivalsList = [];
let herbNodes = [];
let landmarkMeshes = {};
let clouds = [];
let dustPool = [];
let flags = [];
let sunLight, hemiLight, riverMesh, denLight, cairnCrystal;
let uiTimer = 0;
let saveTimer = 0;
let bannerTimer = null;

let terrainMesh = null, terrainMaterial = null;
let rockMaterial = null, barkMaterial = null;
let proceduralScenery = null, hdScenery = null;

function init3D() {
    const container = document.getElementById("game3d");
    if (!container) return;
    const width = container.clientWidth || 900;
    const height = container.clientHeight || 560;

    scene = new THREE.Scene();
    const initialWeather = weatherTypes[state.weatherIndex % weatherTypes.length];
    scene.background = new THREE.Color(initialWeather.sky);
    scene.fog = new THREE.FogExp2(initialWeather.fog, 0.0068);

    camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 700);
    camera.position.set(0, 10, -18);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    clock = new THREE.Clock();

    hemiLight = new THREE.HemisphereLight(0xffffff, 0x334433, 0.65);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xfffaed, 0.95);
    sunLight.position.set(60, 100, 40);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 320;
    const d = 110;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    createTerrain();
    createRiver();
    createEnvironment();
    createLandmarks();
    createHerbNodes();
    createClouds();
    createDustPool();

    player = createWolfModel(0x3e3b36, 0x8a7f72, 1.05);
    player.group.position.set(0, getTerrainHeight(0, 0), 0);
    scene.add(player.group);

    createPackWolves();
    createWildlife();
    createRivals();

    window.addEventListener("resize", onWindowResize);
}

function createTerrain() {
    const geometry = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 90, 90);
    geometry.rotateX(-Math.PI / 2);

    const posAttr = geometry.attributes.position;
    const colors = [];

    for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const y = getTerrainHeight(x, z);
        posAttr.setY(i, y);

        const color = new THREE.Color();
        if (y > 22) {
            color.setHex(0xefefef);
        } else if (y > 10) {
            color.setHex(0x5c4d3c);
        } else if (Math.abs(x - riverXAt(z)) < 12) {
            color.setHex(0x423829);
        } else if (dist2D(x, z, -68, -68) < 24) {
            color.setHex(0x3a322d); // scorched rival ridge soil
        } else {
            const greenVar = 0.2 + (Math.sin(x * 0.1) + Math.cos(z * 0.1)) * 0.05;
            color.setRGB(0.18 + greenVar * 0.2, 0.32 + greenVar * 0.4, 0.15);
        }
        colors.push(color.r, color.g, color.b);
    }

    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    terrainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.1 });
    terrainMesh = new THREE.Mesh(geometry, terrainMaterial);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);
}

function createRiver() {
    const riverGeo = new THREE.PlaneGeometry(16, WORLD_SIZE, 8, 60);
    riverGeo.rotateX(-Math.PI / 2);

    const pos = riverGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i);
        const curveX = riverXAt(z);
        pos.setX(i, pos.getX(i) + curveX);
        pos.setY(i, getTerrainHeight(curveX, z) + 0.2);
    }

    const riverMat = new THREE.MeshStandardMaterial({
        color: 0x3a8ebd, roughness: 0.1, metalness: 0.8, transparent: true, opacity: 0.72
    });
    riverMesh = new THREE.Mesh(riverGeo, riverMat);
    scene.add(riverMesh);
}

function createEnvironment() {
    proceduralScenery = new THREE.Group();
    scene.add(proceduralScenery);

    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.5, 3, 6);
    barkMaterial = new THREE.MeshStandardMaterial({ color: 0x3d271d, roughness: 0.9 });
    const foliageGeo = new THREE.ConeGeometry(2.5, 6, 6);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1e381b, roughness: 0.9 });

    for (let i = 0; i < 90; i++) {
        const x = (Math.random() - 0.5) * 240;
        const z = (Math.random() - 0.5) * 240;
        if (Math.abs(x - riverXAt(z)) < 14 || dist2D(x, z, 0, 0) < 12) continue;

        const y = getTerrainHeight(x, z);
        const tree = new THREE.Group();

        const trunk = new THREE.Mesh(trunkGeo, barkMaterial);
        trunk.position.y = 1.5;
        trunk.castShadow = true;

        const foliage1 = new THREE.Mesh(foliageGeo, foliageMat);
        foliage1.position.y = 4.5;
        foliage1.castShadow = true;

        const foliage2 = new THREE.Mesh(foliageGeo, foliageMat);
        foliage2.position.y = 6.5;
        foliage2.scale.set(0.75, 0.75, 0.75);
        foliage2.castShadow = true;

        tree.add(trunk, foliage1, foliage2);
        tree.position.set(x, y, z);
        const s = 0.8 + Math.random() * 0.6;
        tree.scale.set(s, s, s);
        proceduralScenery.add(tree);
    }

    const rockGeo = new THREE.DodecahedronGeometry(1.2, 1);
    rockMaterial = new THREE.MeshStandardMaterial({ color: 0x6e6e6e, roughness: 0.95 });

    for (let i = 0; i < 45; i++) {
        const x = (Math.random() - 0.5) * 250;
        const z = (Math.random() - 0.5) * 250;
        if (dist2D(x, z, 0, 0) < 10) continue;
        const y = getTerrainHeight(x, z);

        const rock = new THREE.Mesh(rockGeo, rockMatOrFallback(rockMaterial));
        rock.position.set(x, y + 0.4, z);
        const r = 0.6 + Math.random() * 1.2;
        rock.scale.set(r, r * (0.6 + Math.random() * 0.4), r);
        rock.rotation.set(Math.random(), Math.random(), Math.random());
        rock.castShadow = true;
        proceduralScenery.add(rock);
    }
}

function rockMatOrFallback(m) { return m; }

function createLandmarks() {
    // 1. Home Den stone shelter + glowing hearth crystal at (0, 0)
    const denGroup = new THREE.Group();
    const denY = getTerrainHeight(0, -6);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4e4a44, roughness: 0.95 });
    const leftPillar = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), stoneMat);
    leftPillar.position.set(-2.6, denY + 1.4, -7);
    const rightPillar = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), stoneMat);
    rightPillar.position.set(2.6, denY + 1.4, -7);
    const roof = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 1), stoneMat);
    roof.scale.set(1.5, 0.7, 1.2);
    roof.position.set(0, denY + 3.4, -7.2);

    const ember = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.6, 0),
        new THREE.MeshStandardMaterial({ color: 0xffb74d, emissive: 0xff6d00, emissiveIntensity: 1.4 })
    );
    ember.position.set(0, getTerrainHeight(0, -4.5) + 0.7, -4.5);
    denLight = new THREE.PointLight(0xff9e40, 1.3, 24);
    denLight.position.set(0, ember.position.y + 1.5, -4.5);

    denGroup.add(leftPillar, rightPillar, roof, ember, denLight);
    scene.add(denGroup);
    landmarkMeshes.den = ember;

    // 2. Aurora Cairn at (68, 68)
    const cairnGroup = new THREE.Group();
    const cy = getTerrainHeight(68, 68);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x566573, roughness: 0.8 });
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const st = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.8, 0.9), pillarMat);
        st.position.set(68 + Math.cos(a) * 4.5, cy + 1.7, 68 + Math.sin(a) * 4.5);
        st.rotation.y = -a;
        st.castShadow = true;
        cairnGroup.add(st);
    }
    cairnCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.15, 0),
        new THREE.MeshStandardMaterial({ color: 0x80deea, emissive: 0x00e5ff, emissiveIntensity: 1.3, roughness: 0.2 })
    );
    cairnCrystal.position.set(68, cy + 3.2, 68);
    const cairnLight = new THREE.PointLight(0x4dd0e1, 1.6, 28);
    cairnLight.position.set(68, cy + 4.2, 68);
    cairnGroup.add(cairnCrystal, cairnLight);
    scene.add(cairnGroup);

    // 3. Ironfang Ridge Bone/Rock Totem at (-68, -68)
    const iy = getTerrainHeight(-68, -68);
    const totem = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 6.5, 5),
        new THREE.MeshStandardMaterial({ color: 0x2c1b18, roughness: 0.9, emissive: 0x4a0e0e, emissiveIntensity: 0.4 })
    );
    totem.position.set(-68, iy + 3.0, -68);
    totem.castShadow = true;
    const bossLight = new THREE.PointLight(0xff5252, 1.3, 25);
    bossLight.position.set(-68, iy + 5.5, -68);
    scene.add(totem, bossLight);
}

function createHerbNodes() {
    const herbSpots = [
        [-48, 34], [-62, 48], [-44, 55], [-70, 26],
        [34, -22], [46, 18], [-22, -32], [28, 52]
    ];
    const leafMat = new THREE.MeshStandardMaterial({
        color: 0x66bb6a, emissive: 0x2e7d32, emissiveIntensity: 0.65, roughness: 0.5
    });
    herbSpots.forEach(([hx, hz]) => {
        const g = new THREE.Group();
        for (let i = 0; i < 3; i++) {
            const blade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 5), leafMat);
            blade.position.set((i - 1) * 0.35, 0.5, (i % 2 ? 0.2 : -0.2));
            blade.rotation.z = (i - 1) * 0.25;
            g.add(blade);
        }
        g.position.set(hx, getTerrainHeight(hx, hz), hz);
        scene.add(g);
        herbNodes.push({ group: g, x: hx, z: hz, available: true, respawnTimer: 0 });
    });
}

function createClouds() {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, roughness: 1 });
    for (let i = 0; i < 8; i++) {
        const cloud = new THREE.Group();
        const puffs = 2 + Math.floor(Math.random() * 3);
        for (let j = 0; j < puffs; j++) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(4 + Math.random() * 3, 8, 6), mat);
            puff.position.set(j * 5 - puffs * 2.2, Math.random() * 1.5, Math.random() * 3);
            puff.scale.y = 0.55;
            cloud.add(puff);
        }
        cloud.position.set((Math.random() - 0.5) * 320, 48 + Math.random() * 18, (Math.random() - 0.5) * 320);
        scene.add(cloud);
        clouds.push({ mesh: cloud, speed: 0.8 + Math.random() * 1.2 });
    }
}

function createDustPool() {
    for (let i = 0; i < 40; i++) {
        const mat = new THREE.SpriteMaterial({ color: 0xcbb489, transparent: true, opacity: 0 });
        const sprite = new THREE.Sprite(mat);
        sprite.scale.setScalar(0.8);
        sprite.visible = false;
        scene.add(sprite);
        dustPool.push({ sprite: sprite, life: 0 });
    }
}

function spawnDust(x, y, z, colorHex) {
    const d = dustPool.find(item => item.life <= 0);
    if (!d) return;
    d.life = 1;
    d.sprite.material.color.setHex(colorHex || 0xcbb489);
    d.sprite.visible = true;
    d.sprite.position.set(x + (Math.random() - 0.5) * 0.9, y + 0.35, z + (Math.random() - 0.5) * 0.9);
    d.sprite.scale.setScalar(0.5 + Math.random() * 0.5);
}

function updateDust(dt) {
    dustPool.forEach(d => {
        if (d.life <= 0) return;
        d.life -= dt * 1.9;
        d.sprite.position.y += dt * 2.4;
        d.sprite.scale.multiplyScalar(1 + dt * 1.5);
        d.sprite.material.opacity = Math.max(0, d.life * 0.52);
        if (d.life <= 0) d.sprite.visible = false;
    });
}

// ── Procedural wolf model with animated legs, tail and ears ──
function createWolfModel(bodyColor, faceColor, scale, eyeColor, eyeEmissive) {
    const s = scale || 1;
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.8 });
    const faceMat = new THREE.MeshStandardMaterial({ color: faceColor, roughness: 0.8 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 1.2), bodyMat);
    body.position.y = 1.55;
    body.castShadow = true;
    group.add(body);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.45, 1.35), bodyMat);
    chest.position.set(1.15, 1.6, 0);
    chest.castShadow = true;
    group.add(chest);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.7, 8), bodyMat);
    neck.position.set(1.75, 2.05, 0);
    neck.rotation.z = -0.5;
    neck.castShadow = true;
    group.add(neck);

    const head = new THREE.Group();
    head.position.set(2.35, 2.5, 0);
    head.rotation.y = -0.06;

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.75), bodyMat);
    skull.castShadow = true;
    head.add(skull);

    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.45), faceMat);
    muzzle.position.set(0.78, -0.12, 0);
    muzzle.castShadow = true;
    head.add(muzzle);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.22), darkMat);
    nose.position.set(1.24, -0.12, 0);
    head.add(nose);

    [-0.22, 0.22].forEach(z => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8),
            new THREE.MeshStandardMaterial({
                color: eyeColor || 0xffc93c,
                emissive: eyeEmissive || 0x995500,
                emissiveIntensity: 0.85
            }));
        eye.position.set(0.42, 0.18, z);
        head.add(eye);
    });

    const earGeo = new THREE.ConeGeometry(0.2, 0.5, 4);
    const earL = new THREE.Mesh(earGeo, bodyMat);
    earL.position.set(-0.18, 0.55, -0.24);
    earL.rotation.z = -0.22;
    const earR = new THREE.Mesh(earGeo, bodyMat);
    earR.position.set(-0.18, 0.55, 0.24);
    earR.rotation.z = -0.22;
    head.add(earL, earR);
    group.add(head);

    const legGeo = new THREE.BoxGeometry(0.32, 1.05, 0.32);
    const legPositions = [
        [0.95, 0.55, -0.44], [0.95, 0.55, 0.44],
        [-0.95, 0.55, -0.44], [-0.95, 0.55, 0.44]
    ];
    const legs = legPositions.map(p => {
        const pivot = new THREE.Group();
        pivot.position.set(p[0], p[1] + 0.5, p[2]);
        const leg = new THREE.Mesh(legGeo, bodyMat);
        leg.position.y = -0.52;
        leg.castShadow = true;
        pivot.add(leg);
        group.add(pivot);
        return pivot;
    });

    const tailPivot = new THREE.Group();
    tailPivot.position.set(-1.35, 1.8, 0);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.2, 6), bodyMat);
    tail.rotation.z = Math.PI / 2 + 0.4;
    tail.position.set(-0.45, 0.25, 0);
    tail.castShadow = true;
    tailPivot.add(tail);
    group.add(tailPivot);

    // Orient nose down local +Z
    const facing = new THREE.Group();
    facing.rotation.y = -Math.PI / 2;
    group.children.slice().forEach(part => facing.add(part));
    group.add(facing);

    group.scale.setScalar(s);
    group.traverse(obj => { if (obj.isMesh) obj.castShadow = true; });

    return { group: group, head: head, tailPivot: tailPivot, legs: legs, tail: tail };
}

function createPackWolves() {
    const bodyColors = [0x4a4640, 0x35322d, 0x554e45, 0x2b2925, 0x474139, 0x3f3a33];
    const faceColors = [0x9b9083, 0x8a7f72, 0xa89c8b, 0x7d7367, 0x94897b, 0x8f8579];

    for (let i = 0; i < 6; i++) {
        const wolf = createWolfModel(bodyColors[i], faceColors[i], 0.82 + Math.random() * 0.1);
        const angle = (i / 6) * Math.PI * 2;
        const radius = 9 + Math.random() * 7;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        wolf.group.position.set(x, getTerrainHeight(x, z), z);
        wolf.group.rotation.y = Math.atan2(-x, -z);

        scene.add(wolf.group);
        packWolves.push({
            model: wolf,
            home: new THREE.Vector3(x, 0, z),
            target: new THREE.Vector3(x, 0, z),
            wanderTimer: Math.random() * 3,
            gaitTime: Math.random() * 10,
            attackCooldown: 0
        });
    }
}

function createWildlife() {
    const kinds = [
        { name: "Red Deer", key: "deer", color: 0xa9743f, scale: 1.05, speed: 10.5, maxHp: 48, reward: 38, food: 34, aggressive: false, dmg: 0, drop: "venison" },
        { name: "Valley Stag", key: "deer", color: 0x8b5a2b, scale: 1.12, speed: 11, maxHp: 62, reward: 52, food: 38, aggressive: false, dmg: 0, drop: "antlers" },
        { name: "Mountain Hare", key: "rabbit", color: 0xb9b2a4, scale: 0.56, speed: 13.5, maxHp: 22, reward: 18, food: 18, aggressive: false, dmg: 0, drop: "venison" },
        { name: "Wild Boar", key: "boar", color: 0x4e3b31, scale: 0.92, speed: 9.5, maxHp: 78, reward: 64, food: 46, aggressive: true, dmg: 9, drop: "venison" }
    ];

    for (let i = 0; i < 16; i++) {
        const kind = kinds[i % kinds.length];
        let x, z;
        if (kind.key === "boar") {
            x = -56 + (Math.random() - 0.5) * 44;
            z = 42 + (Math.random() - 0.5) * 44;
        } else if (kind.key === "deer") {
            x = 45 + (Math.random() - 0.5) * 70;
            z = -25 + (Math.random() - 0.5) * 70;
        } else {
            const angle = Math.random() * Math.PI * 2;
            const radius = 20 + Math.random() * 75;
            x = Math.cos(angle) * radius;
            z = Math.sin(angle) * radius;
        }
        x = clamp(x, -WORLD_EDGE + 10, WORLD_EDGE - 10);
        z = clamp(z, -WORLD_EDGE + 10, WORLD_EDGE - 10);

        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: kind.color, roughness: 0.85 });
        const bodyH = kind.key === "rabbit" ? 0.7 : (kind.key === "boar" ? 0.95 : 1.1);
        const bodyL = kind.key === "rabbit" ? 1.1 : (kind.key === "boar" ? 1.75 : 2.2);

        const body = new THREE.Mesh(new THREE.BoxGeometry(bodyL, bodyH, bodyH * 0.85), mat);
        body.position.y = bodyH * 0.95;
        body.castShadow = true;
        group.add(body);

        const head = new THREE.Mesh(new THREE.BoxGeometry(bodyH * 0.7, bodyH * 0.7, bodyH * 0.65), mat);
        head.position.set(bodyL * 0.6, bodyH * 1.35, 0);
        head.castShadow = true;
        group.add(head);

        if (kind.key === "deer") {
            const antlerGeo = new THREE.ConeGeometry(0.07, 0.75, 5);
            const antlerMat = new THREE.MeshStandardMaterial({ color: 0x6b5333 });
            [-0.2, 0.2].forEach(zz => {
                const a = new THREE.Mesh(antlerGeo, antlerMat);
                a.position.set(bodyL * 0.6, bodyH * 2.0, zz);
                a.rotation.z = -0.28;
                group.add(a);
            });
        } else if (kind.key === "boar") {
            const tuskGeo = new THREE.ConeGeometry(0.06, 0.35, 4);
            const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf0ead6 });
            [-0.18, 0.18].forEach(zz => {
                const t = new THREE.Mesh(tuskGeo, tuskMat);
                t.position.set(bodyL * 0.9, bodyH * 1.15, zz);
                t.rotation.z = -0.9;
                group.add(t);
            });
        }

        const legGeo = new THREE.BoxGeometry(0.17, bodyH * 0.9, 0.17);
        const legPivots = [];
        [[bodyL * 0.35, 0.3], [bodyL * 0.35, -0.3], [-bodyL * 0.35, 0.3], [-bodyL * 0.35, -0.3]].forEach(p => {
            const pivot = new THREE.Group();
            pivot.position.set(p[0], bodyH * 0.95, p[1]);
            const leg = new THREE.Mesh(legGeo, mat);
            leg.position.y = -bodyH * 0.45;
            pivot.add(leg);
            group.add(pivot);
            legPivots.push(pivot);
        });

        const facing = new THREE.Group();
        facing.rotation.y = -Math.PI / 2;
        group.children.slice().forEach(part => facing.add(part));
        group.add(facing);

        group.scale.setScalar(kind.scale);
        group.position.set(x, getTerrainHeight(x, z), z);

        scene.add(group);
        preyList.push({
            group: group,
            head: head,
            legs: legPivots,
            kind: kind,
            isRival: false,
            isBoss: false,
            hp: kind.maxHp,
            maxHp: kind.maxHp,
            alive: true,
            respawnTimer: 0,
            stunUntil: 0,
            aggroUntil: 0,
            attackCooldown: 0,
            home: new THREE.Vector3(x, 0, z),
            target: new THREE.Vector3(x, 0, z),
            wanderTimer: Math.random() * 4,
            gaitTime: Math.random() * 10,
            fleeTime: 0
        });
    }
}

function createRivals() {
    const rivalSpecs = [
        { name: "Ironfang Raider", x: -54, z: -56, scale: 1.02, maxHp: 95, dmg: 12, speed: 12.5, reward: 85, isBoss: false },
        { name: "Ironfang Raider", x: -78, z: -52, scale: 1.02, maxHp: 95, dmg: 12, speed: 12.5, reward: 85, isBoss: false },
        { name: "Ironfang Stalker", x: -48, z: -82, scale: 1.05, maxHp: 110, dmg: 14, speed: 13.5, reward: 100, isBoss: false },
        { name: "Fenrir Shadowfang", x: -70, z: -70, scale: 1.4, maxHp: 240, dmg: 19, speed: 14, reward: 240, isBoss: true }
    ];

    rivalSpecs.forEach(spec => {
        const wolf = createWolfModel(
            spec.isBoss ? 0x161414 : 0x262120,
            spec.isBoss ? 0x5c2b2b : 0x544845,
            spec.scale,
            0xff4444,
            0xcc0000
        );
        wolf.group.position.set(spec.x, getTerrainHeight(spec.x, spec.z), spec.z);
        scene.add(wolf.group);

        rivalsList.push({
            group: wolf.group,
            head: wolf.head,
            tailPivot: wolf.tailPivot,
            legs: wolf.legs,
            model: wolf,
            name: spec.name,
            isRival: true,
            isBoss: spec.isBoss,
            hp: spec.maxHp,
            maxHp: spec.maxHp,
            dmg: spec.dmg,
            speed: spec.speed,
            reward: spec.reward,
            alive: true,
            respawnTimer: 0,
            stunUntil: 0,
            attackCooldown: 0,
            home: new THREE.Vector3(spec.x, 0, spec.z),
            target: new THREE.Vector3(spec.x, 0, spec.z),
            wanderTimer: Math.random() * 3,
            gaitTime: Math.random() * 10
        });
    });
}

// ── Floating Combat Text (3D -> 2D projection) ──
function spawnFloatingText(worldPos, text, cls) {
    const layer = document.getElementById("floatingLayer");
    if (!layer || !camera || !renderer) return;
    const v = worldPos.clone();
    v.y += 2.8;
    v.project(camera);
    if (v.z > 1) return;

    const w = layer.clientWidth || renderer.domElement.clientWidth;
    const h = layer.clientHeight || renderer.domElement.clientHeight;
    const sx = (v.x * 0.5 + 0.5) * w;
    const sy = (-v.y * 0.5 + 0.5) * h;

    const el = document.createElement("span");
    el.className = "float-pop " + (cls || "dmg");
    el.textContent = text;
    el.style.left = `${sx + (Math.random() - 0.5) * 24}px`;
    el.style.top = `${sy}px`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1150);
}

function showRpgBanner(kicker, title, sub) {
    const banner = document.getElementById("rpgBanner");
    if (!banner) return;
    document.getElementById("rpgBannerKicker").textContent = kicker;
    document.getElementById("rpgBannerTitle").textContent = title;
    document.getElementById("rpgBannerSub").textContent = sub;
    banner.hidden = false;
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { banner.hidden = true; }, 3800);
}

// ── RPG Progression, Quests & Inventory ──
function grantXP(amount) {
    state.xp += amount;
    state.score += amount;
    let leveled = false;
    while (state.xp >= state.xpToNext) {
        state.xp -= state.xpToNext;
        state.level += 1;
        state.alphaPoints += 1;
        state.xpToNext = Math.round(100 * Math.pow(1.32, state.level - 1));
        state.health = getMaxHealth();
        state.energy = getMaxEnergy();
        leveled = true;
    }
    if (leveled) {
        playLevelUpChime();
        const rank = getRankTitle(state.level);
        showRpgBanner("ALPHA LEVEL UP", `Level ${state.level} · ${rank}`, "+1 Alpha Point earned — upgrade your wolf below!");
        pushLog(`👑 <strong>Level ${state.level} (${rank})!</strong> Full health & stamina restored (+1 Alpha Point).`);
    }
    renderRpgDeck();
    saveGameState();
}

function upgradeStat(statKey) {
    if (state.alphaPoints <= 0 || !(statKey in state.attrs)) return;
    state.alphaPoints -= 1;
    state.attrs[statKey] += 1;
    if (statKey === "vit") state.health = Math.min(getMaxHealth(), state.health + 15);
    if (statKey === "lead") state.energy = Math.min(getMaxEnergy(), state.energy + 15);
    playBlip(560, "triangle");
    renderRpgDeck();
    updateHUD();
    saveGameState();
}

function addItem(key, qty) {
    if (!ITEMS_META[key]) return;
    state.inventory[key] = (state.inventory[key] || 0) + (qty || 1);
    renderRpgDeck();
}

function useItem(key) {
    if (!state.inventory[key] || state.inventory[key] <= 0) return;
    state.inventory[key] -= 1;
    const pos = player ? player.group.position : new THREE.Vector3();

    if (key === "venison") {
        state.energy = clamp(state.energy + 35, 0, getMaxEnergy());
        state.satiety = clamp(state.satiety + 28, 0, 100);
        state.health = clamp(state.health + 18, 0, getMaxHealth());
        spawnFloatingText(pos, "+35 STM / +18 HP", "heal");
        pushLog("🥩 Ate Fresh Venison — restored stamina, satiety & health.");
        playDrinkSound();
    } else if (key === "herbs") {
        state.health = clamp(state.health + 48, 0, getMaxHealth());
        spawnFloatingText(pos, "+48 HP", "heal");
        pushLog("🌿 Applied Mountain Herbs — deep wounds healed.");
        playRestSound();
    } else if (key === "antlers") {
        state.territory = clamp(state.territory + 8, 0, 100);
        spawnFloatingText(pos, "+55 XP · +8% Land", "loot");
        grantXP(55);
        pushLog("🦌 Claimed Stag Antler Trophy — +55 XP & +8% Territory!");
        playMarkSound();
    } else if (key === "moonstone") {
        state.furyUntil = performance.now() + 14000;
        spawnFloatingText(pos, "💎 MOONSTONE FURY!", "crit");
        grantXP(80);
        pushLog("💎 Crushed a Moonstone Shard — 14s Pack Fury & +80 XP!");
        playLevelUpChime();
    }

    renderRpgDeck();
    updateHUD();
    saveGameState();
}

function advanceQuest(eventType, detail) {
    const idx = state.quests.activeIndex;
    if (idx >= QUEST_DEFS.length) {
        if (eventType === "hunt" || eventType === "raider") {
            state.quests.dailyKills = (state.quests.dailyKills || 0) + 1;
            if (state.quests.dailyKills >= 3) {
                state.quests.dailyKills = 0;
                showRpgBanner("PATROL BOUNTY", "Valley Patrol Complete", "+90 XP · +1 Fresh Venison");
                addItem("venison", 1);
                grantXP(90);
            }
            renderRpgDeck();
        }
        return;
    }

    const q = QUEST_DEFS[idx];
    let prog = state.quests.progress[q.id] || 0;

    if (q.type === "hunt" && eventType === "hunt") prog += 1;
    else if (q.type === "howl_mark") {
        if (eventType === "howl" && !state.quests.howledOnce) {
            state.quests.howledOnce = true;
            prog += 1;
        } else if (eventType === "mark" && state.quests.marksCount < 2) {
            state.quests.marksCount += 1;
            prog += 1;
        }
    } else if (q.type === "explore") {
        if (eventType === "drink_river" && !state.quests.drankRiver) {
            state.quests.drankRiver = true;
            prog += 1;
        } else if (eventType === "cairn" && !state.quests.foundCairn) {
            state.quests.foundCairn = true;
            prog += 1;
        }
    } else if (q.type === "raider" && eventType === "raider") prog += 1;
    else if (q.type === "boss" && eventType === "boss") prog += 1;

    state.quests.progress[q.id] = Math.min(q.target, prog);

    if (state.quests.progress[q.id] >= q.target) {
        state.quests.activeIndex += 1;
        if (q.pts) state.alphaPoints += q.pts;
        if (q.territory) state.territory = clamp(state.territory + q.territory, 0, 100);
        if (q.item) addItem(q.item, 1);
        showRpgBanner("QUEST COMPLETE", q.title, `+${q.xp} XP${q.pts ? ` · +${q.pts} Alpha Pt` : ""}`);
        pushLog(`📜 <strong>Quest Complete: ${q.title}</strong> (+${q.xp} XP).`);
        grantXP(q.xp);
    }
    renderRpgDeck();
}

// ── Movement seeking ──
function seekTarget(animal, target, dt, maxSpeed, turnRate) {
    const dx = target.x - animal.group.position.x;
    const dz = target.z - animal.group.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 0.25) return 0;

    const desiredAngle = Math.atan2(dx, dz);
    animal.group.rotation.y = lerpAngle(animal.group.rotation.y, desiredAngle, Math.min(1, turnRate * dt));

    const step = Math.min(dist, maxSpeed * dt);
    animal.group.position.x += (dx / dist) * step;
    animal.group.position.z += (dz / dist) * step;
    animal.group.position.y = getTerrainHeight(animal.group.position.x, animal.group.position.z);
    return maxSpeed;
}

function animateLegs(model, gaitTime, speedFactor) {
    const swing = 0.75 * speedFactor;
    model.legs.forEach((leg, i) => {
        const phase = gaitTime * 9 + (i === 0 || i === 3 ? 0 : Math.PI);
        leg.rotation.z = Math.sin(phase) * swing;
    });
    model.tailPivot.rotation.y = Math.sin(gaitTime * 3.1) * 0.28;
    model.tailPivot.rotation.z = Math.sin(gaitTime * 2.2) * 0.14 - 0.08;
    if (model.head) {
        model.head.rotation.z = Math.sin(gaitTime * 5.4) * 0.05 * speedFactor;
    }
}

// ── Player movement (camera-relative + pounce + terrain slope + river splashes) ──
function updatePlayer(dt, t) {
    if (!player) return;
    const now = performance.now();
    const maxHp = getMaxHealth();
    const maxEn = getMaxEnergy();

    let inputRight = 0;
    let inputForward = 0;
    if (state.keys.w) inputForward += 1;
    if (state.keys.s) inputForward -= 1;
    if (state.keys.a) inputRight -= 1;
    if (state.keys.d) inputRight += 1;

    if (state.joystickVector.magnitude > 0.06) {
        inputRight += state.joystickVector.x;
        inputForward += -state.joystickVector.y;
    }

    const len = Math.sqrt(inputRight * inputRight + inputForward * inputForward);
    const resting = now < state.restUntil;
    const pouncing = now < state.pounceUntil;
    const inDen = dist2D(player.group.position.x, player.group.position.z, 0, 0) < 16;

    let speed = 0;
    if (pouncing) {
        const lungeSpeed = 30;
        speed = lungeSpeed;
        player.group.position.x += state.pounceDir.x * lungeSpeed * dt;
        player.group.position.z += state.pounceDir.z * lungeSpeed * dt;
        if (Math.random() < 0.7) spawnDust(player.group.position.x, player.group.position.y, player.group.position.z, 0xf5d796);
    } else if (len > 0.06 && !resting) {
        const normR = inputRight / len;
        const normF = inputForward / len;

        // Camera-relative world movement (right-handed Three.js: forward=+Z at yaw=0, right=-X at yaw=0)
        const fwdX = Math.sin(state.cameraYaw);
        const fwdZ = Math.cos(state.cameraYaw);
        const rightX = -Math.cos(state.cameraYaw);
        const rightZ = Math.sin(state.cameraYaw);

        const moveX = fwdX * normF + rightX * normR;
        const moveZ = fwdZ * normF + rightZ * normR;

        const sprinting = (state.keys.Shift || state.isSprinting) && state.energy > 6;
        const walkSpd = getBaseWalkSpeed();
        const maxSpeed = sprinting ? walkSpd * 1.85 : walkSpd;
        speed = maxSpeed * Math.min(1, len);

        player.group.position.x += moveX * speed * dt;
        player.group.position.z += moveZ * speed * dt;

        const targetAngle = Math.atan2(moveX, moveZ);
        player.group.rotation.y = lerpAngle(player.group.rotation.y, targetAngle, Math.min(1, 9 * dt));

        const inRiver = Math.abs(player.group.position.x - riverXAt(player.group.position.z)) < 8.5;
        if (sprinting) {
            state.energy -= 11 * dt;
            if (Math.random() < 0.55) {
                spawnDust(player.group.position.x, player.group.position.y, player.group.position.z, inRiver ? 0x81d4fa : 0xcbb489);
            }
        } else {
            state.energy -= 2.6 * dt;
            if (inRiver && Math.random() < 0.25) {
                spawnDust(player.group.position.x, player.group.position.y, player.group.position.z, 0x81d4fa);
            }
        }
        state.water -= 1.25 * dt;
        state.satiety -= 0.55 * dt;
    } else {
        const regenScale = (resting ? (inDen ? 3.4 : 2.1) : 1) * (state.satiety > 25 ? 1 : 0.45);
        state.energy += 6 * regenScale * dt;
        if (resting) state.health += (inDen ? 7.5 : 4.2) * dt;
        state.water -= 0.28 * dt;
        state.satiety -= 0.2 * dt;
    }

    // Passive Vitality regen when well-fed & hydrated
    if (state.satiety > 60 && state.water > 40 && state.health < maxHp) {
        state.health += (0.5 + state.attrs.vit * 0.35) * dt;
    }

    player.group.position.x = clamp(player.group.position.x, -WORLD_EDGE, WORLD_EDGE);
    player.group.position.z = clamp(player.group.position.z, -WORLD_EDGE, WORLD_EDGE);
    const px = player.group.position.x;
    const pz = player.group.position.z;
    const py = getTerrainHeight(px, pz);
    player.group.position.y = py;

    // Subtle terrain slope pitch along wolf forward axis
    const sinY = Math.sin(player.group.rotation.y);
    const cosY = Math.cos(player.group.rotation.y);
    const aheadY = getTerrainHeight(px + sinY * 1.4, pz + cosY * 1.4);
    const slopePitch = clamp((py - aheadY) * 0.24, -0.35, 0.35);
    player.group.rotation.x += (slopePitch - player.group.rotation.x) * Math.min(1, 10 * dt);

    state.energy = clamp(state.energy, 0, maxEn);
    state.water = clamp(state.water, 0, 100);
    state.satiety = clamp(state.satiety, 0, 100);
    state.speed = speed;
    state.isMoving = speed > 0.3;

    if (state.isMoving) player.gaitTime = (player.gaitTime || 0) + dt;
    const speedFactor = speed > 16 ? 1.38 : (speed > 0.3 ? 1 : 0);
    animateLegs(player, player.gaitTime || 0, speedFactor + (speed > 0.3 ? 0.15 : 0));

    // Poses: howl / bite lunge / rest
    if (now < state.howlUntil) {
        player.head.rotation.z = 0.62 + Math.sin(t * 0.02) * 0.05;
    } else if (now < state.attackUntil) {
        player.head.rotation.z = -0.38;
        player.group.position.y += 0.18;
    } else if (resting) {
        player.group.position.y -= 0.35;
        player.head.rotation.z = -0.32;
    } else {
        player.head.rotation.z *= 0.9;
    }
    player.group.rotation.z = resting ? 0.22 : 0;

    // Survival damage checks
    if (state.water <= 0) state.health -= 3.0 * dt;
    if (state.satiety <= 0) state.health -= 2.0 * dt;
    state.health = clamp(state.health, 0, maxHp);
    if (state.health <= 0) reviveWolf();

    updateLandmarksAndRegion(px, pz);
}

function updateLandmarksAndRegion(px, pz) {
    let regionName = "Northern Valley";
    for (const lm of LANDMARKS) {
        const d = dist2D(px, pz, lm.x, lm.z);
        if (d < lm.radius) {
            regionName = lm.name;
            if (!state.discoveredLandmarks.includes(lm.id)) {
                state.discoveredLandmarks.push(lm.id);
                if (lm.id === "cairn") {
                    addItem("moonstone", 1);
                    advanceQuest("cairn");
                }
                showRpgBanner("LANDMARK DISCOVERED", lm.name, `${lm.desc} (+45 XP)`);
                pushLog(`🧭 Discovered <strong>${lm.name}</strong> — ${lm.desc}`);
                grantXP(45);
            }
            break;
        }
    }
    state.currentRegion = regionName;
}

function reviveWolf() {
    state.health = Math.round(getMaxHealth() * 0.65);
    state.energy = Math.round(getMaxEnergy() * 0.65);
    state.water = 55;
    state.satiety = Math.max(40, state.satiety);
    if (player) player.group.position.set(0, getTerrainHeight(0, 0), 0);
    spawnFloatingText(new THREE.Vector3(0, getTerrainHeight(0, 0), 0), "REVIVED AT DEN", "heal");
    pushLog("💤 The pack drags you safely back to Home Den. Rest and recover, alpha.");
}

// ── Camera orbit follow ──
function updateCamera(dt) {
    if (!player) return;
    const p = player.group.position;
    const dist = 13.5;
    const horiz = Math.cos(state.cameraPitch) * dist;
    const height = Math.sin(state.cameraPitch) * dist + 2.5;

    const targetX = p.x - Math.sin(state.cameraYaw) * horiz;
    const targetZ = p.z - Math.cos(state.cameraYaw) * horiz;
    const targetY = p.y + height;

    camera.position.x += (targetX - camera.position.x) * Math.min(1, 5.5 * dt);
    camera.position.y += (targetY - camera.position.y) * Math.min(1, 5.5 * dt);
    camera.position.z += (targetZ - camera.position.z) * Math.min(1, 5.5 * dt);

    camera.lookAt(p.x, p.y + 2.3, p.z);

    sunLight.position.set(p.x + 60, p.y + 100, p.z + 40);
    sunLight.target.position.set(p.x, p.y, p.z);
    sunLight.target.updateMatrixWorld();
}

// ── Pack behaviour: assist in combat, rally on howl, or roam near alpha ──
function updatePack(dt, t) {
    const now = performance.now();
    const rallying = now < state.howlUntil;
    const fury = isFuryActive();

    // Find nearest hostile or wounded target within 22m of alpha for pack assist
    let combatTarget = null;
    let bestDist = 22;
    [...rivalsList, ...preyList].forEach(ent => {
        if (!ent.alive) return;
        if (!ent.isRival && ent.hp >= ent.maxHp) return;
        const d = dist2D(ent.group.position.x, ent.group.position.z, player.group.position.x, player.group.position.z);
        if (d < bestDist) { bestDist = d; combatTarget = ent; }
    });

    packWolves.forEach((wolf, i) => {
        const pos = wolf.model.group.position;
        wolf.wanderTimer -= dt;
        if (wolf.attackCooldown > 0) wolf.attackCooldown -= dt;

        if (combatTarget && (fury || combatTarget.isRival)) {
            const angle = (i / packWolves.length) * Math.PI * 2;
            wolf.target.set(
                combatTarget.group.position.x + Math.cos(angle) * 2.4,
                0,
                combatTarget.group.position.z + Math.sin(angle) * 2.4
            );
            const dToEnemy = dist2D(pos.x, pos.z, combatTarget.group.position.x, combatTarget.group.position.z);
            if (dToEnemy < 4.5 && wolf.attackCooldown <= 0) {
                wolf.attackCooldown = fury ? 1.15 : 1.75;
                const packDmg = Math.round((5 + state.attrs.lead * 2.5) * (fury ? 1.35 : 1));
                damageEntity(combatTarget, packDmg, false, true);
            }
        } else if (rallying) {
            const angle = (i / packWolves.length) * Math.PI * 2 + t * 0.0005;
            const radius = 3.4 + (i % 3) * 1.1;
            wolf.target.set(
                player.group.position.x + Math.cos(angle) * radius,
                0,
                player.group.position.z + Math.sin(angle) * radius
            );
        } else if (wolf.wanderTimer <= 0) {
            wolf.wanderTimer = 3.5 + Math.random() * 4;
            const p = player.group.position;
            const angle = Math.random() * Math.PI * 2;
            const radius = 6 + Math.random() * 15;
            wolf.target.set(
                clamp(p.x + Math.cos(angle) * radius, -WORLD_EDGE, WORLD_EDGE),
                0,
                clamp(p.z + Math.sin(angle) * radius, -WORLD_EDGE, WORLD_EDGE)
            );
        }

        const dist = dist2D(wolf.target.x, wolf.target.z, pos.x, pos.z);
        if (dist > 0.5) {
            const maxSpeed = (rallying || combatTarget) ? 22 : 12.5;
            const moved = seekTarget(wolf.model, wolf.target, dt, maxSpeed, (rallying || combatTarget) ? 7 : 3.5);
            wolf.model.group.position.y = getTerrainHeight(pos.x, pos.z);
            wolf.gaitTime += dt;
            animateLegs(wolf.model, wolf.gaitTime, moved > 17 ? 1.3 : 0.85);
        } else {
            animateLegs(wolf.model, (wolf.gaitTime += dt * 0.3), 0.12);
            wolf.model.head.rotation.y = Math.sin(t * 0.0012 + i) * 0.45;
        }
    });
}

// ── Wildlife & Boar AI ──
function updatePrey(dt, t) {
    const now = performance.now();
    preyList.forEach(prey => {
        if (!prey.alive) {
            prey.respawnTimer -= dt;
            if (prey.respawnTimer <= 0) {
                prey.alive = true;
                prey.hp = prey.maxHp;
                prey.aggroUntil = 0;
                prey.group.visible = true;
                const angle = Math.random() * Math.PI * 2;
                const radius = 35 + Math.random() * 75;
                const x = clamp(player.group.position.x + Math.cos(angle) * radius, -WORLD_EDGE, WORLD_EDGE);
                const z = clamp(player.group.position.z + Math.sin(angle) * radius, -WORLD_EDGE, WORLD_EDGE);
                prey.group.position.set(x, getTerrainHeight(x, z), z);
                prey.home.set(x, 0, z);
                prey.target.set(x, 0, z);
            }
            return;
        }

        if (now < prey.stunUntil) return;
        if (prey.attackCooldown > 0) prey.attackCooldown -= dt;

        const pos = prey.group.position;
        const dx = pos.x - player.group.position.x;
        const dz = pos.z - player.group.position.z;
        const distToPlayer = Math.sqrt(dx * dx + dz * dz);

        let speedFactor = 0;

        if (prey.kind.aggressive && (now < prey.aggroUntil || distToPlayer < 11)) {
            // Boar charges back!
            if (distToPlayer > 3.2) {
                prey.target.copy(player.group.position);
                speedFactor = seekTarget(prey, prey.target, dt, prey.kind.speed * 1.45, 7);
            } else if (prey.attackCooldown <= 0) {
                prey.attackCooldown = 1.6;
                applyPlayerDamage(prey.kind.dmg, prey.kind.name);
            }
        } else {
            const panicRadius = prey.kind.key === "deer" ? 17 : 11;
            if (distToPlayer < panicRadius) {
                prey.fleeTime = 1.4;
                const fleeX = clamp(pos.x + (dx / (distToPlayer || 1)) * 26, -WORLD_EDGE, WORLD_EDGE);
                const fleeZ = clamp(pos.z + (dz / (distToPlayer || 1)) * 26, -WORLD_EDGE, WORLD_EDGE);
                prey.target.set(fleeX, 0, fleeZ);
                speedFactor = seekTarget(prey, prey.target, dt, prey.kind.speed * 1.75, 8);
            } else {
                if (prey.fleeTime > 0) prey.fleeTime -= dt;
                prey.wanderTimer -= dt;
                if (prey.wanderTimer <= 0) {
                    prey.wanderTimer = 4 + Math.random() * 5;
                    const angle = Math.random() * Math.PI * 2;
                    const radius = 6 + Math.random() * 20;
                    prey.target.set(
                        clamp(prey.home.x + Math.cos(angle) * radius, -WORLD_EDGE, WORLD_EDGE),
                        0,
                        clamp(prey.home.z + Math.sin(angle) * radius, -WORLD_EDGE, WORLD_EDGE)
                    );
                }
                const d = dist2D(prey.target.x, prey.target.z, pos.x, pos.z);
                if (d > 0.5) speedFactor = seekTarget(prey, prey.target, dt, prey.kind.speed, 3);
            }
        }

        prey.group.position.y = getTerrainHeight(pos.x, pos.z);
        prey.gaitTime += dt * (speedFactor > 0 ? 1 : 0.4);
        const swing = speedFactor > 0 ? 0.85 : 0.05;
        prey.legs.forEach((leg, i) => {
            leg.rotation.z = Math.sin(prey.gaitTime * 10 + (i % 2 ? Math.PI : 0)) * swing;
        });
        if (prey.head) {
            prey.head.rotation.z = speedFactor > 0 ? 0 : -0.28 + Math.sin(t * 0.002 + pos.x) * 0.07;
        }
    });
}

// ── Rival Wolves & Boss AI ──
function updateRivals(dt) {
    const now = performance.now();
    rivalsList.forEach(rival => {
        if (!rival.alive) {
            rival.respawnTimer -= dt;
            if (rival.respawnTimer <= 0) {
                rival.alive = true;
                rival.hp = rival.maxHp;
                rival.group.visible = true;
                rival.group.position.set(rival.home.x, getTerrainHeight(rival.home.x, rival.home.z), rival.home.z);
            }
            return;
        }

        if (now < rival.stunUntil) return;
        if (rival.attackCooldown > 0) rival.attackCooldown -= dt;

        const pos = rival.group.position;
        const distToPlayer = dist2D(pos.x, pos.z, player.group.position.x, player.group.position.z);
        const aggroRange = rival.isBoss ? 24 : 18;
        let speedFactor = 0;

        if (distToPlayer < aggroRange || rival.hp < rival.maxHp) {
            if (distToPlayer > 3.6 && distToPlayer < 45) {
                rival.target.copy(player.group.position);
                speedFactor = seekTarget(rival, rival.target, dt, rival.speed, 6.5);
            } else if (distToPlayer <= 3.6 && rival.attackCooldown <= 0) {
                rival.attackCooldown = rival.isBoss ? 1.35 : 1.65;
                applyPlayerDamage(rival.dmg, rival.name);
            } else if (distToPlayer >= 45) {
                // Leash back to Ironfang Ridge
                speedFactor = seekTarget(rival, rival.home, dt, rival.speed, 4);
                rival.hp = Math.min(rival.maxHp, rival.hp + 6 * dt);
            }
        } else {
            rival.wanderTimer -= dt;
            if (rival.wanderTimer <= 0) {
                rival.wanderTimer = 3.5 + Math.random() * 4;
                const a = Math.random() * Math.PI * 2;
                rival.target.set(
                    clamp(rival.home.x + Math.cos(a) * 12, -WORLD_EDGE, WORLD_EDGE),
                    0,
                    clamp(rival.home.z + Math.sin(a) * 12, -WORLD_EDGE, WORLD_EDGE)
                );
            }
            if (dist2D(rival.target.x, rival.target.z, pos.x, pos.z) > 0.6) {
                speedFactor = seekTarget(rival, rival.target, dt, rival.speed * 0.6, 3);
            }
        }

        rival.group.position.y = getTerrainHeight(pos.x, pos.z);
        rival.gaitTime += dt * (speedFactor > 0 ? 1.15 : 0.3);
        animateLegs(rival.model, rival.gaitTime, speedFactor > 0 ? 1.1 : 0.12);
    });
}

function applyPlayerDamage(rawDmg, attackerName) {
    if (!player) return;
    const dodgeChance = Math.min(0.38, 0.04 + state.attrs.agi * 0.04);
    if (Math.random() < dodgeChance) {
        spawnFloatingText(player.group.position, "DODGE!", "xp");
        return;
    }
    state.health = clamp(state.health - rawDmg, 0, getMaxHealth());
    spawnFloatingText(player.group.position, `-${rawDmg} HP`, "hurt");
    playHuntSound();
    if (state.health <= 0) {
        pushLog(`⚔️ Overwhelmed by <strong>${attackerName}</strong> — retreating to Home Den!`);
        reviveWolf();
    }
}

function damageEntity(ent, dmg, isCrit, fromPack) {
    if (!ent || !ent.alive) return;
    ent.hp = Math.max(0, ent.hp - dmg);
    if (!ent.isRival && ent.kind && ent.kind.aggressive) {
        ent.aggroUntil = performance.now() + 9000;
    }
    spawnFloatingText(
        ent.group.position,
        fromPack ? `-${dmg}` : (isCrit ? `CRIT! -${dmg}` : `-${dmg}`),
        isCrit ? "crit" : "dmg"
    );

    if (ent.hp <= 0) {
        ent.alive = false;
        ent.group.visible = false;
        ent.respawnTimer = ent.isBoss ? 75 : (ent.isRival ? 45 : 24 + Math.random() * 10);
        spawnDust(ent.group.position.x, ent.group.position.y, ent.group.position.z, 0xf5d796);

        if (ent.isRival) {
            state.territory = clamp(state.territory + (ent.isBoss ? 18 : 8), 0, 100);
            if (ent.isBoss) {
                addItem("moonstone", 1);
                addItem("venison", 1);
                showRpgBanner("ALPHA VANQUISHED", "Fenrir Shadowfang Defeated!", `+${ent.reward} XP · +1 Moonstone Shard`);
                pushLog(`👑 <strong>Defeated ${ent.name}!</strong> Ironfang Ridge bows to your pack (+${ent.reward} XP).`);
                advanceQuest("boss");
            } else {
                if (Math.random() < 0.6) addItem("venison", 1);
                pushLog(`⚔️ <strong>Defeated ${ent.name}!</strong> +${ent.reward} XP · territory secured.`);
                advanceQuest("raider");
            }
            spawnFloatingText(ent.group.position, `+${ent.reward} XP`, "xp");
            grantXP(ent.reward);
        } else {
            state.satiety = clamp(state.satiety + ent.kind.food, 0, 100);
            state.health = clamp(state.health + 10, 0, getMaxHealth());
            state.territory = clamp(state.territory + 3, 0, 100);
            addItem(ent.kind.drop || "venison", 1);
            if (ent.kind.key === "deer" && Math.random() < 0.35) addItem("antlers", 1);

            spawnFloatingText(ent.group.position, `+${ent.kind.reward} XP`, "xp");
            pushLog(`🥩 Brought down a <strong>${ent.kind.name}</strong>! +${ent.kind.reward} XP &amp; +1 ${ITEMS_META[ent.kind.drop || "venison"].name}.`);
            grantXP(ent.kind.reward);
            advanceQuest("hunt");
        }
        saveGameState();
    }
}

// ── Territory flags ──
function plantFlag() {
    if (!player) return;
    const x = player.group.position.x;
    const z = player.group.position.z;
    const y = getTerrainHeight(x, z);

    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 4.4, 6),
        new THREE.MeshStandardMaterial({ color: 0x6b5333 })
    );
    pole.position.set(x, y + 2.2, z);
    pole.castShadow = true;

    const cloth = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 1.05, 8, 5),
        new THREE.MeshStandardMaterial({ color: 0xf5d796, side: THREE.DoubleSide, roughness: 0.7 })
    );
    cloth.position.set(x + 0.85, y + 3.6, z);

    scene.add(pole, cloth);
    flags.push({ cloth: cloth, phase: Math.random() * 6 });
}

// ── Cooldown check helper ──
function checkCooldown(key) {
    const now = performance.now();
    if (now < state.cooldowns[key]) return false;
    state.cooldowns[key] = now + COOLDOWN_MS[key];
    return true;
}

function getNearestCombatTarget(maxRange) {
    if (!player) return { target: null, dist: Infinity };
    let nearest = null;
    let nearestDist = Infinity;
    [...rivalsList, ...preyList].forEach(ent => {
        if (!ent.alive) return;
        const d = dist2D(ent.group.position.x, ent.group.position.z, player.group.position.x, player.group.position.z);
        if (d < nearestDist) { nearestDist = d; nearest = ent; }
    });
    if (nearest && nearestDist <= (maxRange || 999)) return { target: nearest, dist: nearestDist };
    return { target: null, dist: nearestDist };
}

// ── RPG Actions ──
function doHowl() {
    if (!player || !checkCooldown("howl")) return;
    const now = performance.now();
    state.howlUntil = now + 2600;
    state.furyUntil = now + 10000;
    state.pack = packWolves.length + 1;
    state.territory = clamp(state.territory + 1.5, 0, 100);
    playHowlFile(0.9);
    spawnFloatingText(player.group.position, "🔥 PACK FURY!", "loot");
    grantXP(14);
    advanceQuest("howl");
    pushLog("🐺 <strong>Rally Howl!</strong> Pack Fury active for 10s — companions surge forward!");
    pulseButton("howlBtn");
}

function doHunt() {
    if (!player || !checkCooldown("bite")) return;
    if (state.energy < 6) {
        pushLog("⚡ Too exhausted to bite — rest or eat venison!");
        return;
    }
    state.attackUntil = performance.now() + 260;
    state.energy = clamp(state.energy - 6, 0, getMaxEnergy());
    playHuntSound();
    pulseButton("huntBtn");

    const { target } = getNearestCombatTarget(10.5);
    if (!target) {
        pushLog("🌿 Nothing within bite range — stalk closer or use Shadow Pounce (Q)!");
        return;
    }
    const isCrit = Math.random() < getCritChance();
    const dmg = Math.round(getBiteDamage() * (isCrit ? 1.65 : 1));
    damageEntity(target, dmg, isCrit, false);
}

function doPounce() {
    if (!player || !checkCooldown("pounce")) return;
    if (state.energy < 14) {
        pushLog("⚡ Need at least 14 Stamina for Shadow Pounce!");
        return;
    }
    const now = performance.now();
    state.energy = clamp(state.energy - 14, 0, getMaxEnergy());
    state.pounceUntil = now + 280;
    state.attackUntil = now + 340;
    state.pounceDir.x = Math.sin(player.group.rotation.y);
    state.pounceDir.z = Math.cos(player.group.rotation.y);
    playPounceSound();
    pulseButton("pounceBtn");

    const { target } = getNearestCombatTarget(13.5);
    if (target) {
        target.stunUntil = now + 1800;
        const dmg = Math.round(getBiteDamage() * 1.65);
        damageEntity(target, dmg, true, false);
        pushLog(`⚡ <strong>Shadow Pounce!</strong> Stunned ${target.isRival ? target.name : target.kind.name} for ${dmg} DMG!`);
    } else {
        spawnFloatingText(player.group.position, "POUNCE!", "loot");
    }
}

function doDrink() {
    if (!player || !checkCooldown("drink")) return;
    const p = player.group.position;

    // Check nearby herb node first if not at river
    const nearHerb = herbNodes.find(h => h.available && dist2D(p.x, p.z, h.x, h.z) < 9.5);
    const riverDist = Math.abs(p.x - riverXAt(p.z));

    if (riverDist < 13) {
        state.water = clamp(state.water + 38, 0, 100);
        state.energy = clamp(state.energy + 8, 0, getMaxEnergy());
        playDrinkSound();
        spawnFloatingText(p, "+38% WATER", "heal");
        grantXP(8);
        advanceQuest("drink_river");
        pushLog("💧 Lapped fresh glacial water from <strong>Silver River</strong>.");
    } else if (nearHerb) {
        nearHerb.available = false;
        nearHerb.group.visible = false;
        nearHerb.respawnTimer = 40;
        addItem("herbs", 1);
        playRestSound();
        spawnFloatingText(p, "+1 MOUNTAIN HERB", "loot");
        grantXP(16);
        pushLog("🌿 Foraged <strong>Mountain Herbs</strong> (+1 Satchel, +16 XP).");
    } else {
        state.water = clamp(state.water + 8, 0, 100);
        playDrinkSound();
        pushLog("💧 Found only morning dew. Follow the blue radar line to Silver River or forage green herbs!");
    }
    pulseButton("drinkBtn");
}

function doRest() {
    if (!checkCooldown("rest")) return;
    state.restUntil = performance.now() + 3000;
    playRestSound();
    const inDen = player && dist2D(player.group.position.x, player.group.position.z, 0, 0) < 16;
    pushLog(inDen
        ? "⛺ Resting safely inside <strong>Home Den</strong> — rapid healing &amp; stamina recovery!"
        : "⛺ Settled into the grass to recover Health and Stamina.");
    pulseButton("restBtn");
}

function doMark() {
    if (!player || !checkCooldown("mark")) return;
    state.territory = clamp(state.territory + 6, 0, 100);
    plantFlag();
    playMarkSound();
    spawnFloatingText(player.group.position, "+6% TERRITORY", "loot");
    grantXP(18);
    advanceQuest("mark");
    pushLog("🚩 Scent mark planted — pack territory stretches further across the ridge.");
    pulseButton("markBtn");
}

function pulseButton(id) {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.classList.remove("pulse");
    void btn.offsetWidth;
    btn.classList.add("pulse");
}

// ── Weather / day cycle ──
function applyWeather(index) {
    const w = weatherTypes[index % weatherTypes.length];
    state.weatherIndex = index % weatherTypes.length;

    scene.background.setHex(w.sky);
    scene.fog.color.setHex(w.fog);
    hemiLight.intensity = w.hemi;
    sunLight.color.setHex(w.light);
    sunLight.intensity = 0.55 + w.hemi * 0.6;

    const iconEl = document.getElementById("weatherIcon");
    const nameEl = document.getElementById("terrainName");
    if (iconEl) iconEl.textContent = w.icon;
    if (nameEl) nameEl.textContent = w.name;

    applyWeatherHdri(state.weatherIndex);
}

function advanceDay() {
    state.day += 1;
    applyWeather(state.day - 1);
    state.energy = clamp(state.energy + 25, 0, getMaxEnergy());
    state.water = clamp(state.water - 8, 0, 100);
    state.satiety = clamp(state.satiety - 8, 0, 100);
    grantXP(25);
    pushLog(`${weatherTypes[state.weatherIndex].icon} <strong>Day ${state.day}</strong> dawns — ${weatherTypes[state.weatherIndex].name}.`);
    playBlip(520, "triangle");
    saveGameState();
}

// ── Log ──
function pushLog(message) {
    const board = document.getElementById("logBoard");
    if (!board) return;
    const item = document.createElement("article");
    item.className = "log-item log-new";
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    item.innerHTML = `<span class="log-time">Day ${String(state.day).padStart(2, "0")} · ${time}</span><p>${message}</p>`;
    board.prepend(item);
    while (board.children.length > 6) board.removeChild(board.lastChild);
}

// ── RPG Command Deck Renderers ──
function renderRpgDeck() {
    const ptsBadge = document.getElementById("statPointsBadge");
    if (ptsBadge) {
        ptsBadge.textContent = `${state.alphaPoints} Pt${state.alphaPoints === 1 ? "" : "s"}`;
        ptsBadge.classList.toggle("has-pts", state.alphaPoints > 0);
    }

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt("attrStr", state.attrs.str);
    setTxt("attrAgi", state.attrs.agi);
    setTxt("attrVit", state.attrs.vit);
    setTxt("attrLead", state.attrs.lead);

    document.querySelectorAll(".attr-up").forEach(btn => {
        btn.disabled = state.alphaPoints <= 0;
    });

    setTxt(
        "derivedStats",
        `Bite ${getBiteDamage()} · Crit ${Math.round(getCritChance() * 100)}% · Walk ${getBaseWalkSpeed().toFixed(1)} · Fury +${getPackFuryBonus()}%`
    );

    // Satchel
    const satchel = document.getElementById("satchelGrid");
    if (satchel) {
        satchel.innerHTML = "";
        Object.keys(ITEMS_META).forEach(key => {
            const meta = ITEMS_META[key];
            const qty = state.inventory[key] || 0;
            const card = document.createElement("div");
            card.className = "satchel-item";
            card.innerHTML =
                `<div class="satchel-top"><span>${meta.icon} ${meta.name}</span><span class="satchel-qty">×${qty}</span></div>` +
                `<div class="satchel-desc">${meta.desc}</div>` +
                `<button class="satchel-use" type="button" ${qty <= 0 ? "disabled" : ""}>Use [${meta.hotkey}]</button>`;
            card.querySelector("button").addEventListener("click", () => useItem(key));
            satchel.appendChild(card);
        });
    }

    // Quests & Landmarks
    const qList = document.getElementById("questList");
    if (qList) {
        qList.innerHTML = "";
        QUEST_DEFS.forEach((q, idx) => {
            const done = idx < state.quests.activeIndex;
            const cur = state.quests.progress[q.id] || 0;
            if (idx > state.quests.activeIndex + 1) return;
            const row = document.createElement("div");
            row.className = "quest-row" + (done ? " done" : "");
            row.innerHTML =
                `<div class="quest-row-top"><b>${done ? "✓ " : ""}${q.title}</b><span>${done ? "Done" : `${cur}/${q.target}`}</span></div>` +
                `<p>${q.desc}</p>` +
                `<div class="quest-reward">Reward: +${q.xp} XP${q.pts ? ` · +${q.pts} Alpha Pt` : ""}${q.item ? ` · ${ITEMS_META[q.item].icon}` : ""}</div>`;
            qList.appendChild(row);
        });
        if (state.quests.activeIndex >= QUEST_DEFS.length) {
            const row = document.createElement("div");
            row.className = "quest-row";
            row.innerHTML =
                `<div class="quest-row-top"><b>Valley Patrol (Repeatable)</b><span>${state.quests.dailyKills || 0}/3</span></div>` +
                `<p>Hunt prey or patrol Ironfang Ridge</p>` +
                `<div class="quest-reward">Reward: +90 XP · 🥩 Fresh Venison</div>`;
            qList.appendChild(row);
        }
    }

    const lmCount = document.getElementById("landmarkCounter");
    if (lmCount) lmCount.textContent = `${state.discoveredLandmarks.length} / ${LANDMARKS.length} Discovered`;

    const lmPills = document.getElementById("landmarkPills");
    if (lmPills) {
        lmPills.innerHTML = "";
        LANDMARKS.forEach(lm => {
            const found = state.discoveredLandmarks.includes(lm.id);
            const s = document.createElement("span");
            s.className = "lm-pill" + (found ? " found" : "");
            s.textContent = (found ? "✓ " : "? ") + lm.name;
            s.title = lm.desc;
            lmPills.appendChild(s);
        });
    }
}

// ── HUD + Target Frame + Cooldowns + Minimap ──
function updateHUD() {
    const maxHp = getMaxHealth();
    const maxEn = getMaxEnergy();
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const bar = (id, pct) => { const el = document.getElementById(id); if (el) el.style.width = `${clamp(pct, 0, 100)}%`; };

    set("playerLevel", state.level);
    set("playerRank", getRankTitle(state.level));
    set("scoreNumber", state.xp);
    set("xpNext", state.xpToNext);
    bar("xpBarFill", (state.xp / Math.max(1, state.xpToNext)) * 100);

    set("dayNumber", String(state.day).padStart(2, "0"));
    set("regionName", state.currentRegion);

    set("healthValue", `${Math.round(state.health)}/${maxHp}`);
    set("energyValue", `${Math.round(state.energy)}/${maxEn}`);
    set("waterValue", `${Math.round(state.water)}%`);
    set("satietyValue", `${Math.round(state.satiety)}%`);
    set("territoryValue", `${Math.round(state.territory)}%`);

    bar("healthMeter", (state.health / maxHp) * 100);
    bar("energyMeter", (state.energy / maxEn) * 100);
    bar("waterMeter", state.water);
    bar("satietyMeter", state.satiety);
    bar("territoryMeter", state.territory);

    set("speedHud", (state.speed * 1.4).toFixed(1));
    set("packHud", state.pack);

    const buffEl = document.getElementById("buffBadge");
    if (buffEl) buffEl.hidden = !isFuryActive();

    let nearby = 0;
    if (player) {
        [...preyList, ...rivalsList].forEach(ent => {
            if (!ent.alive) return;
            if (dist2D(ent.group.position.x, ent.group.position.z, player.group.position.x, player.group.position.z) < 40) nearby++;
        });
    }
    set("preyHud", nearby);

    // Active Quest HUD
    const qIdx = state.quests.activeIndex;
    if (qIdx < QUEST_DEFS.length) {
        const q = QUEST_DEFS[qIdx];
        set("questHudTitle", q.title);
        set("questHudDesc", q.desc);
        set("questHudProgress", `${state.quests.progress[q.id] || 0}/${q.target}`);
    } else {
        set("questHudTitle", "Valley Patrol");
        set("questHudDesc", "Hunt prey or defend the ridge");
        set("questHudProgress", `${state.quests.dailyKills || 0}/3`);
    }

    // Target Lock Frame
    const tf = document.getElementById("targetFrame");
    const { target, dist } = getNearestCombatTarget(22);
    if (tf && target) {
        tf.hidden = false;
        set("targetName", target.isRival ? target.name : target.kind.name);
        const badge = document.getElementById("targetBadge");
        if (badge) {
            badge.className = "target-badge" + (target.isBoss ? " boss" : (target.isRival || (target.kind && target.kind.aggressive) ? " hostile" : ""));
            badge.textContent = target.isBoss ? "ALPHA BOSS" : (target.isRival ? "RIVAL" : (target.kind.aggressive ? "HOSTILE" : "PREY"));
        }
        bar("targetHpFill", (target.hp / target.maxHp) * 100);
        set("targetMeta", `${Math.round(dist)}m · ${dist <= 10.5 ? "Press E (Bite) or Q (Pounce)" : "Move closer to strike"}`);
    } else if (tf) {
        tf.hidden = true;
    }

    // Context Interaction Prompt
    const promptEl = document.getElementById("contextPrompt");
    if (promptEl && player) {
        const p = player.group.position;
        const nearRiver = Math.abs(p.x - riverXAt(p.z)) < 13;
        const nearHerb = herbNodes.find(h => h.available && dist2D(p.x, p.z, h.x, h.z) < 9.5);
        if (nearRiver && state.water < 96) {
            promptEl.textContent = "💧 Press F to Drink from Silver River";
            promptEl.hidden = false;
        } else if (nearHerb) {
            promptEl.textContent = "🌿 Press F to Forage Mountain Herbs";
            promptEl.hidden = false;
        } else {
            promptEl.hidden = true;
        }
    }

    // Cooldown button overlays
    const now = performance.now();
    [
        ["howlBtn", "cdHowl", "howl"],
        ["huntBtn", "cdBite", "bite"],
        ["pounceBtn", "cdPounce", "pounce"],
        ["drinkBtn", "cdDrink", "drink"],
        ["restBtn", "cdRest", "rest"],
        ["markBtn", "cdMark", "mark"]
    ].forEach(([btnId, cdId, key]) => {
        const btn = document.getElementById(btnId);
        const cd = document.getElementById(cdId);
        if (!btn || !cd) return;
        const rem = Math.max(0, state.cooldowns[key] - now);
        btn.classList.toggle("on-cd", rem > 120);
        cd.textContent = rem > 900 ? `${Math.ceil(rem / 1000)}s` : (rem > 120 ? (rem / 1000).toFixed(1) : "");
    });
}

function drawMinimap() {
    const canvas = document.getElementById("minimap");
    if (!canvas || !player) return;
    const ctx = canvas.getContext("2d");
    const size = canvas.width;
    const range = 135;

    ctx.clearRect(0, 0, size, size);

    ctx.strokeStyle = "rgba(245, 215, 150, 0.08)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
        const p = (i / 4) * size;
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
    }

    const toRadar = (wx, wz) => ({
        x: size / 2 + ((wx - player.group.position.x) / range) * size,
        y: size / 2 + ((wz - player.group.position.z) / range) * size
    });

    // River band
    ctx.strokeStyle = "rgba(100, 181, 246, 0.85)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let wz = player.group.position.z - range; wz <= player.group.position.z + range; wz += 4) {
        const pt = toRadar(riverXAt(wz), wz);
        if (wz === player.group.position.z - range) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();

    // Home Den & Cairns
    const denPt = toRadar(0, 0);
    if (denPt.x >= 0 && denPt.x <= size && denPt.y >= 0 && denPt.y <= size) {
        ctx.fillStyle = "#a5d6a7";
        ctx.beginPath(); ctx.arc(denPt.x, denPt.y, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Territory flags
    ctx.fillStyle = "rgba(245, 215, 150, 0.95)";
    flags.forEach(f => {
        const pt = toRadar(f.cloth.position.x, f.cloth.position.z);
        if (pt.x < 0 || pt.x > size || pt.y < 0 || pt.y > size) return;
        ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
    });

    // Pack
    ctx.fillStyle = "rgba(200, 200, 200, 0.85)";
    packWolves.forEach(w => {
        const pt = toRadar(w.model.group.position.x, w.model.group.position.z);
        if (pt.x < 0 || pt.x > size || pt.y < 0 || pt.y > size) return;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.3, 0, Math.PI * 2); ctx.fill();
    });

    // Prey
    ctx.fillStyle = "rgba(255, 183, 77, 0.95)";
    preyList.forEach(p => {
        if (!p.alive) return;
        const pt = toRadar(p.group.position.x, p.group.position.z);
        if (pt.x < 0 || pt.x > size || pt.y < 0 || pt.y > size) return;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.4, 0, Math.PI * 2); ctx.fill();
    });

    // Rivals
    rivalsList.forEach(r => {
        if (!r.alive) return;
        const pt = toRadar(r.group.position.x, r.group.position.z);
        if (pt.x < 0 || pt.x > size || pt.y < 0 || pt.y > size) return;
        ctx.fillStyle = r.isBoss ? "#ea80fc" : "#ef5350";
        ctx.beginPath(); ctx.arc(pt.x, pt.y, r.isBoss ? 3.8 : 2.8, 0, Math.PI * 2); ctx.fill();
    });

    // Player + facing cone
    const c = size / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(Math.PI - player.group.rotation.y);
    ctx.fillStyle = "rgba(245, 215, 150, 0.28)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 22, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#f5d796";
    ctx.beginPath(); ctx.arc(c, c, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(9, 16, 10, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
}

// ── Ambient world animation ──
function updateAmbient(dt, t) {
    clouds.forEach(c => {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 190) c.mesh.position.x = -190;
    });

    flags.forEach(f => {
        const posAttr = f.cloth.geometry.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            posAttr.setZ(i, Math.sin(t * 0.006 + x * 2.2 + f.phase) * 0.16 * (x + 0.9));
        }
        posAttr.needsUpdate = true;
        f.cloth.geometry.computeVertexNormals();
    });

    if (cairnCrystal) {
        cairnCrystal.rotation.y += dt * 0.9;
        cairnCrystal.position.y = getTerrainHeight(68, 68) + 3.2 + Math.sin(t * 0.0025) * 0.28;
    }

    herbNodes.forEach(h => {
        if (!h.available) {
            h.respawnTimer -= dt;
            if (h.respawnTimer <= 0) {
                h.available = true;
                h.group.visible = true;
            }
        } else {
            h.group.rotation.y += dt * 0.6;
        }
    });

    if (riverMesh) {
        riverMesh.material.opacity = 0.62 + Math.sin(t * 0.0016) * 0.1;
    }
    updateDust(dt);
}

// ── Main loop ──
function animate() {
    requestAnimationFrame(animate);
    if (!scene || !player) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const t = performance.now();

    updatePlayer(dt, t);
    updatePack(dt, t);
    updatePrey(dt, t);
    updateRivals(dt);
    updateCamera(dt);
    updateAmbient(dt, t);

    uiTimer += dt;
    if (uiTimer > 0.1) {
        uiTimer = 0;
        updateHUD();
        drawMinimap();
    }

    saveTimer += dt;
    if (saveTimer > 5) {
        saveTimer = 0;
        saveGameState();
    }

    renderer.render(scene, camera);
}

function onWindowResize() {
    const container = document.getElementById("game3d");
    if (!container || !renderer || !camera) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
}

/* ─────────────────────────────────────────────
   PART 3 · CONTROLS & BOOT
   ───────────────────────────────────────────── */

function bindControls() {
    window.addEventListener("keydown", e => {
        if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
        const k = e.key;
        const lower = k.toLowerCase();

        if (["w", "a", "s", "d", " ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(lower)) {
            const playEl = document.getElementById("play");
            if (playEl) {
                const r = playEl.getBoundingClientRect();
                if (r.top < window.innerHeight && r.bottom > 0) e.preventDefault();
            }
        }

        if (lower === "w" || k === "ArrowUp") state.keys.w = true;
        if (lower === "a" || k === "ArrowLeft") state.keys.a = true;
        if (lower === "s" || k === "ArrowDown") state.keys.s = true;
        if (lower === "d" || k === "ArrowRight") state.keys.d = true;
        if (k === "Shift") state.keys.Shift = true;

        if (e.repeat) return;
        if (lower === " ") doHowl();
        if (lower === "e") doHunt();
        if (lower === "q") doPounce();
        if (lower === "f") doDrink();
        if (lower === "r") doRest();
        if (lower === "m") doMark();
        if (k === "1") useItem("venison");
        if (k === "2") useItem("herbs");
        if (k === "3") useItem("antlers");
        if (k === "4") useItem("moonstone");
    });

    window.addEventListener("keyup", e => {
        const k = e.key;
        const lower = k.toLowerCase();
        if (lower === "w" || k === "ArrowUp") state.keys.w = false;
        if (lower === "a" || k === "ArrowLeft") state.keys.a = false;
        if (lower === "s" || k === "ArrowDown") state.keys.s = false;
        if (lower === "d" || k === "ArrowRight") state.keys.d = false;
        if (k === "Shift") state.keys.Shift = false;
    });

    const wire = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", fn);
    };
    wire("howlBtn", doHowl);
    wire("huntBtn", doHunt);
    wire("pounceBtn", doPounce);
    wire("drinkBtn", doDrink);
    wire("restBtn", doRest);
    wire("markBtn", doMark);
    wire("nextDayBtn", advanceDay);
    wire("resetSaveBtn", resetGameSave);

    document.querySelectorAll(".attr-up").forEach(btn => {
        btn.addEventListener("click", () => upgradeStat(btn.dataset.stat));
    });

    // Camera orbit via mouse/touch drag over the 3D viewport
    const viewport = document.getElementById("viewportContainer");
    if (viewport) {
        let dragging = false;
        let lastX = 0;
        let lastY = 0;

        viewport.addEventListener("mousedown", e => {
            if (e.target.closest && e.target.closest(".joystick-wrapper, .action-quickbar, .quick-btn, .minimap-card")) return;
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
        });
        window.addEventListener("mouseup", () => { dragging = false; });
        window.addEventListener("mousemove", e => {
            if (!dragging) return;
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            state.cameraYaw -= dx * 0.007;
            state.cameraPitch = clamp(state.cameraPitch + dy * 0.004, 0.14, 0.85);
        });
    }

    ["click", "keydown", "touchstart"].forEach(evt =>
        window.addEventListener(evt, initAudio, { once: true })
    );
}

// ── Virtual analog joystick (touch + mouse + pen via pointer events) ──
function bindJoystick() {
    const base = document.getElementById("joystickBase");
    const knob = document.getElementById("joystickKnob");
    if (!base || !knob) return;

    const maxRadius = 34;
    let active = false;
    let pointerId = null;

    function updateFromPoint(clientX, clientY) {
        const rect = base.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = clientX - cx;
        let dy = clientY - cy;

        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > maxRadius) {
            dx = (dx / dist) * maxRadius;
            dy = (dy / dist) * maxRadius;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        state.joystickVector.x = dx / maxRadius;
        state.joystickVector.y = dy / maxRadius;
        state.joystickVector.magnitude = Math.min(1, dist / maxRadius);
        state.isSprinting = state.joystickVector.magnitude > 0.84;
    }

    function resetJoystick() {
        active = false;
        pointerId = null;
        knob.style.transform = "translate(0px, 0px)";
        state.joystickVector.x = 0;
        state.joystickVector.y = 0;
        state.joystickVector.magnitude = 0;
        state.isSprinting = false;
    }

    function start(e) {
        active = true;
        pointerId = e.pointerId !== undefined ? e.pointerId : null;
        if (pointerId !== null && base.setPointerCapture) {
            try { base.setPointerCapture(pointerId); } catch (err) { /* not supported */ }
        }
        updateFromPoint(e.clientX, e.clientY);
    }

    function move(e) {
        if (!active || (pointerId !== null && e.pointerId !== undefined && e.pointerId !== pointerId)) return;
        if (e.preventDefault) e.preventDefault();
        updateFromPoint(e.clientX, e.clientY);
    }

    base.addEventListener("pointerdown", start);
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", resetJoystick);
    window.addEventListener("pointercancel", resetJoystick);

    base.addEventListener("touchstart", e => {
        if (e.touches[0]) start({ clientX: e.touches[0].clientX, clientY: e.touches[0].clientY, pointerId: undefined });
        e.preventDefault();
    }, { passive: false });
    base.addEventListener("touchmove", e => {
        if (e.touches[0]) updateFromPoint(e.touches[0].clientX, e.touches[0].clientY);
        e.preventDefault();
    }, { passive: false });
    base.addEventListener("touchend", resetJoystick);
    base.addEventListener("touchcancel", resetJoystick);
}

// ─ Boot ──
function boot() {
    initMediaViewer();
    initGallery();
    initFilms();
    initLearn();
    initAudioMixer();
    initSoundToggle();

    const savedPos = loadGameState();

    if (typeof THREE === "undefined") {
        const container = document.getElementById("game3d");
        if (container) {
            container.innerHTML =
                '<div style="display:flex;height:100%;align-items:center;justify-content:center;' +
                'color:#f5d796;font-family:Inter,sans-serif;font-weight:700;text-align:center;padding:30px">' +
                "⚠️ The 3D engine could not load.<br>Connect to the internet and refresh to enter the wild." +
                "</div>";
        }
        renderRpgDeck();
        updateHUD();
        return;
    }

    init3D();
    if (savedPos && player) {
        const sx = clamp(savedPos.x, -WORLD_EDGE, WORLD_EDGE);
        const sz = clamp(savedPos.z, -WORLD_EDGE, WORLD_EDGE);
        player.group.position.set(sx, getTerrainHeight(sx, sz), sz);
    }
    scene.add(sunLight.target);
    applyWeather(state.weatherIndex);
    initHdWorld();
    bindControls();
    bindJoystick();
    renderRpgDeck();
    updateHUD();
    drawMinimap();
    animate();
}

/* ─────────────────────────────────────────────
   PART 4 · ASSET RESOURCE LAYER
   Wires the free asset library in /assets into the page:
   field recordings, photography, b-roll, PBR textures, glTF scenery.
   ───────────────────────────────────────────── */

const ASSET = {
    audio: "assets/audio/",
    photos: "assets/photos/",
    video: "assets/video/mixkit/",
    thumbs: "assets/video/thumbs/",
    textures: "assets/textures/",
    models: "assets/models/",
    hdri: "assets/textures/_hdri/"
};

// ── Ambience beds — real field recordings, openly licensed ──
const AMBIENCE = [
    { id: "wind",  icon: "i-wind",  title: "Mountain Wind",  note: "Wind in a foggy December forest", file: "ambience/Sound-of-wind-through-Singing-Ringing-Tree-in-a-foggy-December-afterno.oga", vol: 0.5 },
    { id: "brook", icon: "i-river", title: "Forest Brook",   note: "Hemlock stream over stones",      file: "ambience/Hemlock-stream.ogg", vol: 0.45 },
    { id: "river", icon: "i-river", title: "River Rapids",   note: "Shallow river, stony riverbed",   file: "ambience/Shallow-small-river-with-stony-riverbed.ogg", vol: 0 },
    { id: "night", icon: "i-moon",  title: "Night Crickets", note: "Crickets winding down at dusk",   file: "ambience/Ringing-cricket-winding-down.ogg", vol: 0 },
    { id: "rain",  icon: "i-drink", title: "Rain & Gusts",   note: "Rain and wind in a storm",        file: "ambience/Rain-and-wind-in-London-2026-08-28.wav", vol: 0 }
];

// ── Howl board — vocalisations captured in the field ──
const HOWLS = [
    { title: "Grey Wolf Howls",  note: "Pack chorus",     icon: "i-wolf", file: "howl/Wolf-howls.ogg" },
    { title: "Coyote Chorus",    note: "Pack howling",    icon: "i-moon", file: "howl/Pack-of-coyotes-howling.ogg" },
    { title: "Singing Dogs",     note: "New Guinea",      icon: "i-paw",  file: "howl/New-Guinea-Singing-Dogs-vocalizations.wav" },
    { title: "African Wild Dog", note: "Contact call",    icon: "i-hunt", file: "howl/Lupulella-mesomelas-Corvus-albus-2022-09-24-18h25-Dinokeng-a.mp3" },
    { title: "Howling Wind",     note: "Ridge ambience",  icon: "i-wind", file: "howl/Howling-wind.ogg" },
    { title: "Human Imitation",  note: "Field recording", icon: "i-star", file: "howl/Man-howls-like-wolf.ogg" }
];

// ── B-roll clips (Mp4 + poster frames from assets/video) ──
const FILMS = [
    { file: "maned-wolf-in-the-high-grass-17942.mp4",           thumb: "mixkit-maned-wolf-in-the-high-grass-17942.jpg",           title: "Maned wolf in the high grass", note: "Wildlife" },
    { file: "fox-running-in-the-snow-9629.mp4",                 thumb: "mixkit-fox-running-in-the-snow-9629.jpg",                 title: "Fox running in the snow",      note: "Wildlife" },
    { file: "aurora-borealis-timelapse-4033.mp4",               thumb: "mixkit-aurora-borealis-timelapse-4033.jpg",               title: "Aurora borealis timelapse",    note: "Night sky" },
    { file: "northern-lights-above-the-mountains-4039.mp4",     thumb: "mixkit-northern-lights-above-the-mountains-4039.jpg",     title: "Northern lights over peaks",   note: "Night sky" },
    { file: "aerial-view-of-lush-river-valley-and-snowy-mountains-15919.mp4", thumb: "mixkit-aerial-view-of-lush-river-valley-and-snowy-mountains-15919.jpg", title: "River valley from above", note: "Aerial" },
    { file: "foggy-morning-in-a-snowy-mountain-17881.mp4",      thumb: "mixkit-foggy-morning-in-a-snowy-mountain-17881.jpg",      title: "Foggy mountain morning",      note: "Weather" },
    { file: "fog-on-the-heights-of-the-snowy-mountains-4396.mp4", thumb: "mixkit-fog-on-the-heights-of-the-snowy-mountains-4396.jpg", title: "Fog on the high ridges",   note: "Weather" },
    { file: "curve-on-a-snowy-forest-road-3317.mp4",            thumb: "mixkit-curve-on-a-snowy-forest-road-3317.jpg",            title: "Snowy forest road",            note: "Landscape" },
    { file: "houses-in-a-forest-during-winter-2598.mp4",        thumb: "mixkit-houses-in-a-forest-during-winter-2598.jpg",        title: "Winter forest settlement",     note: "Landscape" }
];
/* ── Gallery: curated photography from assets/photos ─ */
const PHOTOS = [
    /* — Wolves — */
    { cat: "Wolves", file: "wolf/Canis-lupus-arctos-howling.jpg", title: "Arctic wolf mid-howl" },
    { cat: "Wolves", file: "wolf/Howling-wolf-01.jpg", title: "Howling across the ridge" },
    { cat: "Wolves", file: "wolf/Gray-Wolf-Running.jpg", title: "Grey wolf at full run" },
    { cat: "Wolves", file: "wolf/Wolf-Running-in-the-Woods.jpg", title: "Running through the woods" },
    { cat: "Wolves", file: "wolf/Running-Wolf-2.jpg", title: "Sprint across open ground" },
    { cat: "Wolves", file: "wolf/Canis-lupus-baileyi-running.jpg", title: "Mexican wolf running" },
    { cat: "Wolves", file: "wolf/Wolf-pack-in-Yellowstone-NP.jpg", title: "Pack in Yellowstone" },
    { cat: "Wolves", file: "wolf/Yellowstone-Delta-Pack-wolf.jpg", title: "Delta Pack wolf" },
    { cat: "Wolves", file: "wolf/Canis-lupus-standing-in-snow.jpg", title: "Standing in fresh snow" },
    { cat: "Wolves", file: "wolf/Black-and-grey-wolf-female-from-Druid-pack-Half-Black-walking-in-snow.jpg", title: "Druid Pack female" },
    { cat: "Wolves", file: "wolf/Aerial-view-of-arctic-wolf-pack-in-snow-canis-lupus.jpg", title: "Arctic pack from above" },
    { cat: "Wolves", file: "wolf/Portrait-of-a-common-european-wolf.jpg", title: "European wolf portrait" },
    { cat: "Wolves", file: "wolf/Canis-lupus-lupus-portrait-01.jpg", title: "Eurasian wolf portrait" },
    { cat: "Wolves", file: "wolf/MC-Timberwolf.jpg", title: "Timber wolf" },
    { cat: "Wolves", file: "wolf/Scandinavian-grey-wolf-Canis-lupus.jpg", title: "Scandinavian grey wolf" },
    { cat: "Wolves", file: "wolf/Iberian-Wolf-AdF-001.jpg", title: "Iberian wolf" },
    { cat: "Wolves", file: "wolf/Mexican-Wolf-2-yfb-edit-1.jpg", title: "Mexican wolf" },
    { cat: "Wolves", file: "wolf/Loup-gris-Canis-lupus.jpg", title: "Grey wolf in profile" },
    { cat: "Wolves", file: "wolf/Arctic-Wolf-Canis-lupus-arctos-2.jpg", title: "Arctic wolf" },
    { cat: "Wolves", file: "wolf/Canis-lupus-Kopf.jpg", title: "Head study" },
    { cat: "Wolves", file: "wolf/Front-view-of-a-resting-Canis-lupus-ssp.jpg", title: "Resting wolf, front view" },
    { cat: "Wolves", file: "wolf/Canis-lupus-Wild-wolf-puppy.jpg", title: "Wild wolf puppy" },
    /* — Prey — */
    { cat: "Prey", file: "prey/Cervus-elaphus-italicus-stag.jpg", title: "Red deer stag" },
    { cat: "Prey", file: "prey/RedDeerStag.jpg", title: "Red deer in velvet light" },
    { cat: "Prey", file: "prey/Alces-alces-moose-animal.jpg", title: "Moose" },
    { cat: "Prey", file: "prey/American-bison-in-Yellowstone-National-Park.jpg", title: "Bison in Yellowstone" },
    { cat: "Prey", file: "prey/Capreolus-capreolus-Wien-Zentralfriedhof-20221021-01.jpg", title: "Roe deer" },
    { cat: "Prey", file: "prey/White-tailed-deer-Odocoileus-virginianus-nelsoni-female-with-fawns-Ora.jpg", title: "White-tail with fawns" },
    { cat: "Prey", file: "prey/Mountain-hare-Lepus-timidus-Oppdal.jpg", title: "Mountain hare" },
    { cat: "Prey", file: "prey/Lepus-timidus-01.jpg", title: "Hare in winter coat" },
    /* — Landscape — */
    { cat: "Landscape", file: "landscape/Aurora-borealis-glowing-over-the-boreal-forest-Chisasibi-Quebec-Canada.jpg", title: "Aurora over the boreal forest" },
    { cat: "Landscape", file: "landscape/Aurora---Mendenhall.jpg", title: "Aurora at Mendenhall" },
    { cat: "Landscape", file: "landscape/Arctic-taiga-south-of-Inuvik-NT.jpg", title: "Arctic taiga" },
    { cat: "Landscape", file: "landscape/Trail-into-taiga-Inuvik-NT.jpg", title: "Trail into the taiga" },
    { cat: "Landscape", file: "landscape/Snowy-winter-forest.jpg", title: "Snowy winter forest" },
    { cat: "Landscape", file: "landscape/Snowy-Forest-Path-in-Winter.jpg", title: "Forest path in winter" },
    { cat: "Landscape", file: "landscape/Peyto-Lake-in-winter.jpg", title: "Peyto Lake in winter" },
    { cat: "Landscape", file: "landscape/Tarfala-valley-panorama.jpg", title: "Tarfala valley panorama" },
    { cat: "Landscape", file: "landscape/Morning-mist---geograph.org.uk---1750691.jpg", title: "Morning mist" },
    { cat: "Landscape", file: "landscape/Tundra-landscape-with-mountain-Ivvavik-National-Park-YT.jpg", title: "Tundra and mountain" },
    { cat: "Landscape", file: "landscape/Zagedan-Ridge-Zagedan-Valley-Caucasus-Mountains-Karachay-Cherkessia.jpg", title: "Caucasus ridge" },
    { cat: "Landscape", file: "landscape/Wolf-tracks-in-the-snow.jpg", title: "Wolf tracks in snow" },
    { cat: "Landscape", file: "landscape/Gray-wolves-leaving-tracks-in-the-snow.jpg", title: "Wolves leaving tracks" },
    /* — Field Guide — */
    { cat: "Field Guide", file: "education/Canis-lupus-range-europe.png", title: "Grey wolf range — Europe" },
    { cat: "Field Guide", file: "education/Present-as-of-2015-distribution-of-Canis-lupus-in-North-America.png", title: "Grey wolf range — North America" },
    { cat: "Field Guide", file: "education/Canis-lupus-subspecies-range-Eurasia.png", title: "Subspecies range — Eurasia" },
    { cat: "Field Guide", file: "education/Canis-lupus-clades.jpg", title: "The wolf family tree" },
    { cat: "Field Guide", file: "education/Canis-lupus-skull-side.jpg", title: "Skull, side view" },
    { cat: "Field Guide", file: "education/Canis-lupus-skull-front.jpg", title: "Skull, front view" },
    { cat: "Field Guide", file: "education/Canis-lupus-skull-top-view-1.jpg", title: "Skull, top view" },
    { cat: "Field Guide", file: "education/Canis-lupus-italicus-skeleton-white-background.jpg", title: "Italian wolf skeleton" },
    { cat: "Field Guide", file: "education/The-Wolves-of-North-America-1944-C.-lupus-subspecies-skulls.jpg", title: "Subspecies skull comparison" },
    { cat: "Field Guide", file: "education/Wolf-track-SNRA.jpg", title: "Reading a wolf track" },
    { cat: "Field Guide", file: "education/Canis-lupus-hodophilax-skull---Sep-21-2020.jpeg", title: "Extinct subspecies skull" },
    { cat: "Field Guide", file: "education/German-Shepherd-dog.-Canis-lupus-familiaris.jpg", title: "The dog is a wolf subspecies" }
];
// ── Field-guide entries (accordion content) ──
const LEARN = [
    {
        icon: "i-mountain",
        q: "Where do wolves live today?",
        a: "The grey wolf once ranged across most of the Northern Hemisphere. Centuries of persecution pushed it back into the wildest corners of the map: northern Canada and Alaska, the northern Rockies, and in Europe pockets such as Iberia, Italy, the Carpathians and Scandinavia, alongside vast tracts of Russia and Central Asia. Returns like the 1995 Yellowstone reintroduction show how quickly a valley can recover once wolves are back.",
        figs: [
            { file: "education/Canis-lupus-range-europe.png", title: "Grey wolf range in Europe" },
            { file: "education/Present-as-of-2015-distribution-of-Canis-lupus-in-North-America.png", title: "North American range" }
        ]
    },
    {
        icon: "i-wolf",
        q: "How is a pack organised?",
        a: "A pack is not a gang of strangers — it is a family. At its centre sits a breeding pair, usually the only wolves in the group that raise pups, surrounded by their offspring of different ages. Older siblings help feed and guard the youngest. Wolves generally leave the pack somewhere between one and three years old to find a mate and claim a territory of their own.",
        figs: [
            { file: "wolf/Wolf-pack-in-Yellowstone-NP.jpg", title: "A pack travelling together" },
            { file: "wolf/Canis-lupus-Wild-wolf-puppy.jpg", title: "A pup at the den" }
        ]
    },
    {
        icon: "i-hunt",
        q: "What is inside a wolf's skull?",
        a: "An adult wolf carries 42 teeth, including a pair of carnassials — shearing blades that slice meat like scissors. Long, forward-facing canines grip and hold prey, while powerful jaw muscles anchor to a ridge along the top of the skull. That skull is long and slender compared with a bear's, built for a biting and shaking attack rather than brute crushing.",
        figs: [
            { file: "education/Canis-lupus-skull-side.jpg", title: "Skull in profile" },
            { file: "education/Canis-lupus-skull-front.jpg", title: "Skull, front view" },
            { file: "education/Canis-lupus-skull-top-view-1.jpg", title: "Skull, top view" },
            { file: "education/Canis-lupus-italicus-skeleton-white-background.jpg", title: "Complete skeleton" }
        ]
    },
    {
        icon: "i-paw",
        q: "Wolves, dogs and dingoes — one species?",
        a: "Modern taxonomy treats the domestic dog, the dingo and the New Guinea singing dog as subspecies of the grey wolf rather than separate species. Genetically they sit inside Canis lupus; the differences are ones we bred, or that isolation produced. That is why a howl recorded from a singing dog still sounds unmistakably like a wolf answering the dark.",
        figs: [
            { file: "education/Canis-lupus-clades.jpg", title: "Wolf family tree" },
            { file: "education/German-Shepherd-dog.-Canis-lupus-familiaris.jpg", title: "The dog is a wolf subspecies" }
        ]
    },
    {
        icon: "i-radar",
        q: "How do you read a wolf track?",
        a: "Look at the shape and the pattern, not just the size. A wolf's front paws are noticeably larger than its hind paws, the claws usually leave no mark in snow or soft soil, and a travelling wolf walks a near-straight line, often placing each hind foot in the print of the front foot ahead of it. Track size alone is a poor guide — snow depth, mud and gait change it more than the animal's bulk does.",
        figs: [
            { file: "education/Wolf-track-SNRA.jpg", title: "A single clear print" },
            { file: "landscape/Wolf-tracks-in-the-snow.jpg", title: "A travelling trail" },
            { file: "landscape/Gray-wolves-leaving-tracks-in-the-snow.jpg", title: "Fresh tracks, fresh wolves" },
            { file: "education/The-Wolves-of-North-America-1944-C.-lupus-subspecies-skulls.jpg", title: "Comparing subspecies" }
        ]
    }
];
/* ── Media viewer: photo lightbox + film player ── */
const viewerState = { el: null, items: [], index: 0, mode: "photo" };

function initMediaViewer() {
    const el = document.getElementById("viewer");
    if (!el) return;
    viewerState.el = el;

    const closeBtn = document.getElementById("viewerClose");
    const prevBtn = document.getElementById("viewerPrev");
    const nextBtn = document.getElementById("viewerNext");
    const backdrop = document.getElementById("viewerBackdrop");

    if (closeBtn) closeBtn.addEventListener("click", closeViewer);
    if (backdrop) backdrop.addEventListener("click", closeViewer);
    if (prevBtn) prevBtn.addEventListener("click", () => stepViewer(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => stepViewer(1));

    window.addEventListener("keydown", e => {
        if (el.hidden) return;
        if (e.key === "Escape") closeViewer();
        else if (e.key === "ArrowLeft") stepViewer(-1);
        else if (e.key === "ArrowRight") stepViewer(1);
    });

    // Swipe navigation for touch devices
    let startX = null;
    el.addEventListener("touchstart", e => {
        startX = e.touches[0] ? e.touches[0].clientX : null;
    }, { passive: true });
    el.addEventListener("touchend", e => {
        if (startX === null || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 60) stepViewer(dx < 0 ? 1 : -1);
        startX = null;
    });
}

function openViewer(items, index, mode) {
    const el = viewerState.el || document.getElementById("viewer");
    if (!el || !items || !items.length) return;
    viewerState.el = el;
    viewerState.items = items;
    viewerState.index = Math.max(0, Math.min(index || 0, items.length - 1));
    viewerState.mode = mode === "film" ? "film" : "photo";

    el.hidden = false;
    document.body.classList.add("viewer-open");
    showViewerItem();
}

function showViewerItem() {
    const items = viewerState.items;
    const index = viewerState.index;
    const item = items[index];
    if (!item) return;

    const img = document.getElementById("viewerImage");
    const vid = document.getElementById("viewerVideo");
    const title = document.getElementById("viewerTitle");
    const credit = document.getElementById("viewerCredit");
    const isFilm = viewerState.mode === "film";

    if (isFilm) {
        if (img) { img.hidden = true; img.removeAttribute("src"); }
        if (vid) {
            vid.hidden = false;
            vid.src = ASSET.video + item.file;
            if (item.thumb) vid.poster = ASSET.thumbs + item.thumb;
            const p = vid.play();
            if (p && p.catch) p.catch(() => { /* autoplay blocked — controls are visible */ });
        }
    } else {
        if (vid) { vid.pause(); vid.hidden = true; vid.removeAttribute("src"); }
        if (img) {
            img.hidden = false;
            img.src = ASSET.photos + item.file;
            img.alt = item.title || "";
        }
    }

    if (title) title.textContent = item.title || "";
    if (credit) {
        credit.textContent = (isFilm ? "Stock footage" : "Photograph") +
            " " + (index + 1) + " / " + items.length + " · from the Wolf Territory asset library";
    }

    const many = items.length > 1;
    ["viewerPrev", "viewerNext"].forEach(id => {
        const b = document.getElementById(id);
        if (b) b.hidden = !many;
    });
}

function stepViewer(dir) {
    const items = viewerState.items;
    if (items.length < 2) return;
    viewerState.index = (viewerState.index + dir + items.length) % items.length;
    showViewerItem();
}

function closeViewer() {
    const el = viewerState.el || document.getElementById("viewer");
    if (!el) return;
    const vid = document.getElementById("viewerVideo");
    if (vid) { vid.pause(); vid.removeAttribute("src"); }
    el.hidden = true;
    document.body.classList.remove("viewer-open");
}
/* ─ Small escaping helpers ─ */
function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttr(s) {
    return escapeHtml(s).replace(/"/g, "&quot;");
}

/* ── Gallery: filterable grid with paging ── */
const galleryState = { filter: "All", shown: 12, page: 12 };

function categoryIcon(cat) {
    if (cat === "Wolves") return "i-wolf";
    if (cat === "Prey") return "i-deer";
    if (cat === "Landscape") return "i-mountain";
    if (cat === "Field Guide") return "i-radar";
    return "i-paw";
}

function currentGalleryItems() {
    return galleryState.filter === "All" ? PHOTOS.slice() : PHOTOS.filter(p => p.cat === galleryState.filter);
}

function renderGalleryFilters() {
    const box = document.getElementById("galleryFilters");
    if (!box) return;
    const cats = ["All", "Wolves", "Prey", "Landscape", "Field Guide"];
    box.innerHTML = "";
    cats.forEach(cat => {
        const count = cat === "All" ? PHOTOS.length : PHOTOS.filter(p => p.cat === cat).length;
        if (!count) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "filter-btn" + (galleryState.filter === cat ? " active" : "");
        btn.innerHTML = '<svg class="icon icon-sm" aria-hidden="true"><use href="#' + categoryIcon(cat) + '"/></svg>' +
            "<span>" + cat + '</span><span class="filter-count">' + count + "</span>";
        btn.addEventListener("click", () => {
            galleryState.filter = cat;
            galleryState.shown = galleryState.page;
            renderGalleryFilters();
            renderGalleryGrid();
        });
        box.appendChild(btn);
    });
}

function renderGalleryGrid() {
    const grid = document.getElementById("galleryGrid");
    if (!grid) return;
    const all = currentGalleryItems();
    const slice = all.slice(0, galleryState.shown);

    grid.innerHTML = "";
    slice.forEach((photo, i) => {
        const fig = document.createElement("figure");
        fig.className = "gallery-item";
        fig.tabIndex = 0;
        fig.setAttribute("role", "button");
        fig.setAttribute("aria-label", "Open " + (photo.title || "photograph"));
        fig.innerHTML =
            '<img loading="lazy" src="' + ASSET.photos + photo.file + '" alt="' + escapeAttr(photo.title) + '">' +
            '<span class="gallery-tag">' + photo.cat + "</span>" +
            "<figcaption>" + escapeHtml(photo.title) + "</figcaption>";

        const open = () => openViewer(all, i, "photo");
        fig.addEventListener("click", open);
        fig.addEventListener("keydown", e => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
        });
        grid.appendChild(fig);
    });

    const moreBtn = document.getElementById("galleryMore");
    if (moreBtn) {
        const left = all.length - slice.length;
        moreBtn.hidden = left <= 0;
        moreBtn.textContent = "Show " + Math.min(left, galleryState.page) + " More Photographs";
    }
}

function initGallery() {
    renderGalleryFilters();
    renderGalleryGrid();
    const moreBtn = document.getElementById("galleryMore");
    if (moreBtn) {
        moreBtn.addEventListener("click", () => {
            galleryState.shown += galleryState.page;
            renderGalleryGrid();
        });
    }
}
/* ── Films: poster cards that open the viewer ── */
function initFilms() {
    const grid = document.getElementById("filmGrid");
    if (!grid) return;
    grid.innerHTML = "";
    FILMS.forEach((film, i) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "film-card";
        card.innerHTML =
            '<span class="film-thumb">' +
                '<img loading="lazy" src="' + ASSET.thumbs + film.thumb + '" alt="' + escapeAttr(film.title) + '">' +
                '<span class="film-play"><span>▶</span></span>' +
            "</span>" +
            '<span class="film-meta"><b>' + escapeHtml(film.title) + "</b><span>" + film.note + "</span></span>";
        card.addEventListener("click", () => openViewer(FILMS, i, "film"));
        grid.appendChild(card);
    });
}

/* ── Field guide: accordion ── */
function initLearn() {
    const list = document.getElementById("learnList");
    if (!list) return;
    list.innerHTML = "";
    LEARN.forEach((entry, i) => {
        const item = document.createElement("article");
        item.className = "learn-item" + (i === 0 ? " open" : "");

        const figs = entry.figs.map(f =>
            '<img loading="lazy" src="' + ASSET.photos + f.file + '" alt="' + escapeAttr(f.title) +
            '" data-file="' + escapeAttr(f.file) + '">'
        ).join("");

        item.innerHTML =
            '<button class="learn-q" type="button" aria-expanded="' + (i === 0) + '">' +
                '<svg class="icon" aria-hidden="true"><use href="#' + entry.icon + '"/></svg>' +
                "<span>" + escapeHtml(entry.q) + "</span>" +
                '<span class="learn-chev" aria-hidden="true">▾</span>' +
            "</button>" +
            '<div class="learn-a"><div class="learn-body">' +
                "<p>" + escapeHtml(entry.a) + "</p>" +
                '<div class="learn-figs">' + figs + "</div>" +
            "</div></div>";

        const question = item.querySelector(".learn-q");
        question.addEventListener("click", () => {
            const isOpen = item.classList.toggle("open");
            question.setAttribute("aria-expanded", String(isOpen));
        });

        const figsList = entry.figs.map(f => ({ file: f.file, title: f.title }));
        item.querySelectorAll(".learn-figs img").forEach(img => {
            img.addEventListener("click", () => {
                const idx = figsList.findIndex(f => f.file === img.dataset.file);
                openViewer(figsList, idx < 0 ? 0 : idx, "photo");
            });
        });

        list.appendChild(item);
    });
}
/* ─ Audio resource layer: ambience mixer + howl playback ── */
const mixerState = { layers: [], enabled: false, storageKey: "wolf-territory-sound" };

function readSoundPref() {
    try { return localStorage.getItem(mixerState.storageKey) === "on"; } catch (e) { return false; }
}
function writeSoundPref(on) {
    try { localStorage.setItem(mixerState.storageKey, on ? "on" : "off"); } catch (e) { /* private mode */ }
}

function playLayer(audio) {
    const p = audio.play();
    if (p && p.catch) p.catch(() => { /* missing file or autoplay policy — leave it silent */ });
}

function initAudioMixer() {
    const box = document.getElementById("mixerLayers");
    if (box) {
        box.innerHTML = "";
        AMBIENCE.forEach(def => {
            const audio = new Audio();
            audio.src = ASSET.audio + def.file;
            audio.loop = true;
            audio.preload = "none";
            audio.volume = def.vol;

            const row = document.createElement("div");
            row.className = "mixer-layer";
            row.innerHTML =
                '<span class="layer-icon"><svg class="icon" aria-hidden="true"><use href="#' + def.icon + '"/></svg></span>' +
                '<span class="layer-body"><span class="layer-title">' + def.title + "</span>" +
                '<span class="layer-note">' + def.note + "</span></span>" +
                '<span class="layer-vol">100%</span>' +
                '<input type="range" min="0" max="100" value="' + Math.round(def.vol * 100) +
                '" aria-label="' + def.title + ' volume">';

            const input = row.querySelector("input");
            const out = row.querySelector(".layer-vol");

            const paint = v => {
                out.textContent = v + "%";
                input.style.setProperty("--fill", v + "%");
                row.classList.toggle("active", v > 0 && mixerState.enabled);
            };
            paint(Math.round(def.vol * 100));

            input.addEventListener("input", () => {
                const v = Number(input.value) || 0;
                audio.volume = v / 100;
                paint(v);
                if (mixerState.enabled && v > 0) playLayer(audio);
                else if (v === 0) audio.pause();
            });

            box.appendChild(row);
            mixerState.layers.push({ audio: audio, row: row, input: input, paint: paint });
        });
    }

    const master = document.getElementById("mixerMaster");
    if (master) master.addEventListener("click", () => setSoundEnabled(!mixerState.enabled));

    setSoundEnabled(readSoundPref(), true);
    initHowlBoard();
}

function setSoundEnabled(on, silent) {
    mixerState.enabled = !!on;
    if (!silent) writeSoundPref(mixerState.enabled);

    mixerState.layers.forEach(layer => {
        const vol = Number(layer.input.value) || 0;
        if (mixerState.enabled && vol > 0) playLayer(layer.audio);
        else layer.audio.pause();
        layer.paint(vol);
    });

    const master = document.getElementById("mixerMaster");
    const masterLabel = document.getElementById("mixerMasterLabel");
    if (master) master.setAttribute("aria-pressed", String(mixerState.enabled));
    if (masterLabel) masterLabel.textContent = mixerState.enabled ? "Sound On" : "Start Sound";

    const toggle = document.getElementById("soundToggle");
    const toggleState = document.getElementById("soundState");
    if (toggle) toggle.setAttribute("aria-pressed", String(mixerState.enabled));
    if (toggleState) toggleState.textContent = mixerState.enabled ? "Sound On" : "Sound Off";
}

function initSoundToggle() {
    const toggle = document.getElementById("soundToggle");
    if (!toggle) return;
    toggle.addEventListener("click", () => setSoundEnabled(!mixerState.enabled));
}

/* ── Howl board: one-shot playback of field recordings ── */
function initHowlBoard() {
    const grid = document.getElementById("howlGrid");
    if (!grid) return;
    grid.innerHTML = "";
    let current = null;

    HOWLS.forEach(h => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "howl-btn";
        btn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#' + h.icon + '"/></svg>' +
            '<span class="howl-text"><b>' + h.title + "</b><span>" + h.note + "</span></span>";

        btn.addEventListener("click", () => {
            if (current) {
                current.audio.pause();
                current.btn.classList.remove("playing");
            }
            const audio = new Audio(ASSET.audio + h.file);
            audio.volume = 0.9;
            current = { audio: audio, btn: btn };
            btn.classList.add("playing");

            audio.addEventListener("ended", () => btn.classList.remove("playing"));
            const p = audio.play();
            if (p && p.catch) {
                p.catch(() => {
                    btn.classList.remove("playing");
                    pushLog("⚠️ That recording could not be played from this browser.");
                });
            }
        });

        grid.appendChild(btn);
    });
}

/* ── In-game howl now uses a real recording, with synth fallback ── */
let lastHowlIndex = -1;
function playHowlFile(volume) {
    if (!HOWLS.length) { playSynthHowl(); return null; }
    let i = Math.floor(Math.random() * HOWLS.length);
    if (i === lastHowlIndex) i = (i + 1) % HOWLS.length;
    lastHowlIndex = i;
    try {
        const audio = new Audio(ASSET.audio + HOWLS[i].file);
        audio.volume = clamp(volume == null ? 0.85 : volume, 0, 1);
        const p = audio.play();
        if (p && p.catch) p.catch(() => playSynthHowl());
        return audio;
    } catch (e) {
        playSynthHowl();
        return null;
    }
}
/* ─ HD world: PBR textures, glTF scenery and HDRI skies ─ */
const hdState = { on: true, loaded: false, loading: false, storageKey: "wolf-territory-hd", envCache: {} };

// One HDRI per weather state, in weatherTypes order
const HDRI_BY_WEATHER = [
    "forest_slope_1k.hdr",       // bright day
    "approaching_storm_1k.hdr",  // misty valley
    "spruit_sunrise_1k.hdr",     // amber sunset
    "satara_night_1k.hdr"        // aurora midnight
];

const HD_TEXTURES = {
    terrain: { dir: "forest_floor", repeat: 24 },
    rock:    { dir: "gray_rocks",   repeat: 2 },
    bark:    { dir: "pine_bark",    repeat: 1 }
};

// targetHeight is in world units — models are normalised so scale never guesses
const HD_SCENERY = [
    { model: "pine_tree_01",     count: 26, height: 12,  cast: true },
    { model: "fir_tree_01",      count: 16, height: 11,  cast: true },
    { model: "tree_small_02",    count: 14, height: 7,   cast: true },
    { model: "shrub_01",         count: 18, height: 1.9, cast: false },
    { model: "boulder_01",       count: 12, height: 2.2, cast: true },
    { model: "dead_tree_trunk",  count: 8,  height: 3.4, cast: true }
];

function readHdPref() {
    try { return localStorage.getItem(hdState.storageKey) !== "off"; } catch (e) { return true; }
}
function writeHdPref(on) {
    try { localStorage.setItem(hdState.storageKey, on ? "on" : "off"); } catch (e) { /* ignore */ }
}

function setHdToggleUi(on, busy, note) {
    const btn = document.getElementById("hdToggle");
    const label = document.getElementById("hdState");
    if (btn) {
        btn.setAttribute("aria-pressed", String(!!on));
        btn.classList.toggle("busy", !!busy);
    }
    if (label) label.textContent = note || ("HD World: " + (on ? "On" : "Off"));
}

function showAssetToast(text) {
    const toast = document.getElementById("assetToast");
    const span = document.getElementById("assetToastText");
    if (!toast) return;
    if (span) span.textContent = text;
    toast.hidden = false;
}
function hideAssetToast() {
    const toast = document.getElementById("assetToast");
    if (toast) toast.hidden = true;
}

function loadPbrTexture(dir, file, repeat, srgb) {
    const tex = new THREE.TextureLoader().load(ASSET.textures + dir + "/" + file);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    if (srgb) tex.encoding = THREE.sRGBEncoding;   // three r128 colour-space API
    tex.anisotropy = 4;
    return tex;
}

function initHdWorld() {
    const wanted = readHdPref();
    setHdToggleUi(wanted, false);

    const btn = document.getElementById("hdToggle");
    if (btn) {
        btn.addEventListener("click", () => {
            if (hdState.loading) return;
            setHdEnabled(!hdState.on);
        });
    }
    if (wanted) loadHdWorld();
}

function loadHdWorld() {
    if (hdState.loaded || hdState.loading) return;
    hdState.loading = true;
    setHdToggleUi(true, true, "HD World: Loading…");
    showAssetToast("Streaming in PBR textures, scenery and skies…");

    activateHd();

    loadHdScenery(() => {
        hdState.loading = false;
        hdState.loaded = true;
        hdState.on = true;
        setHdToggleUi(true, false);
        hideAssetToast();
        pushLog("🏔️ HD valley loaded — PBR terrain, glTF scenery and HDRI skies.");
    });
}

function activateHd() {
    applyHdTextures();
    scaleTerrainVertexColors(2.6);
    applyWeatherHdri(state.weatherIndex);
    if (hdScenery) hdScenery.visible = true;
    if (proceduralScenery) proceduralScenery.visible = false;
}

function applyHdTextures() {
    if (terrainMaterial) {
        const t = HD_TEXTURES.terrain;
        terrainMaterial.map = loadPbrTexture(t.dir, t.dir + "_diffuse_1k.jpg", t.repeat, true);
        terrainMaterial.normalMap = loadPbrTexture(t.dir, t.dir + "_nor_gl_1k.jpg", t.repeat, false);
        const arm = loadPbrTexture(t.dir, t.dir + "_arm_1k.jpg", t.repeat, false);
        terrainMaterial.roughnessMap = arm;   // ARM: R=AO, G=roughness, B=metalness
        terrainMaterial.metalnessMap = arm;
        terrainMaterial.roughness = 1;
        terrainMaterial.metalness = 0.25;
        terrainMaterial.normalScale.set(0.7, 0.7);
        terrainMaterial.needsUpdate = true;
    }
    if (rockMaterial) {
        const t = HD_TEXTURES.rock;
        rockMaterial.map = loadPbrTexture(t.dir, t.dir + "_diffuse_1k.jpg", t.repeat, true);
        rockMaterial.normalMap = loadPbrTexture(t.dir, t.dir + "_nor_gl_1k.jpg", t.repeat, false);
        rockMaterial.roughness = 0.95;
        rockMaterial.color.setHex(0xffffff);
        rockMaterial.needsUpdate = true;
    }
    if (barkMaterial) {
        const t = HD_TEXTURES.bark;
        barkMaterial.map = loadPbrTexture(t.dir, t.dir + "_diffuse_1k.jpg", t.repeat, true);
        barkMaterial.color.setHex(0xffffff);
        barkMaterial.needsUpdate = true;
    }
}
/* ── Vertex-colour compensation so textured terrain keeps its snow/rock tint ── */
let terrainColorFactor = 1;
function scaleTerrainVertexColors(factor) {
    if (!terrainMesh || !terrainMesh.geometry) return;
    const attr = terrainMesh.geometry.attributes.color;
    if (!attr) return;
    const data = attr.array;
    const prev = terrainColorFactor || 1;
    for (let i = 0; i < data.length; i++) {
        data[i] = Math.min(1, (data[i] / prev) * factor);
    }
    terrainColorFactor = factor;
    attr.needsUpdate = true;
}

/* ── glTF scenery: normalised to a target height, then scattered ── */
function normalizeModel(proto, targetHeight) {
    const box = new THREE.Box3().setFromObject(proto);
    const size = new THREE.Vector3();
    box.getSize(size);
    if (size.y > 0.0001) proto.scale.setScalar(targetHeight / size.y);
}

function scatterInstance(proto, spec) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 14 + Math.random() * 106;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.abs(x - riverXAt(z)) < 11) return;   // keep the river clear

    const clone = proto.clone(true);
    clone.scale.multiplyScalar(0.85 + Math.random() * 0.4);
    clone.position.set(x, getTerrainHeight(x, z), z);
    clone.rotation.y = Math.random() * Math.PI * 2;
    clone.traverse(obj => {
        if (obj.isMesh) {
            obj.castShadow = !!spec.cast;
            obj.receiveShadow = true;
        }
    });
    hdScenery.add(clone);
}

function loadHdScenery(done) {
    if (typeof THREE.GLTFLoader !== "function") {
        pushLog("🌲 glTF loader unavailable — keeping the procedural valley.");
        if (done) done();
        return;
    }
    if (!hdScenery) {
        hdScenery = new THREE.Group();
        scene.add(hdScenery);
    }

    const loader = new THREE.GLTFLoader();
    let pending = HD_SCENERY.length;
    let finished = false;
    const finish = () => { if (!finished) { finished = true; if (done) done(); } };

    HD_SCENERY.forEach(spec => {
        const url = ASSET.models + spec.model + "/" + spec.model + "_1k.gltf";
        loader.load(url, gltf => {
            normalizeModel(gltf.scene, spec.height);
            for (let i = 0; i < spec.count; i++) scatterInstance(gltf.scene, spec);
            if (--pending <= 0) finish();
        }, undefined, () => {
            if (--pending <= 0) finish();
        });
    });

    setTimeout(finish, 15000);   // never leave the loading toast hanging
}

/* ── HDRI environment, swapped together with the weather cycle ── */
function applyWeatherHdri(index) {
    if (!hdState.on || !scene || typeof THREE.RGBELoader !== "function") return;
    const len = HDRI_BY_WEATHER.length;
    const file = HDRI_BY_WEATHER[((index % len) + len) % len];

    if (hdState.envCache[file]) {
        scene.environment = hdState.envCache[file];
        return;
    }
    new THREE.RGBELoader().load(ASSET.hdri + file, tex => {
        tex.mapping = THREE.EquirectangularReflectionMapping;
        hdState.envCache[file] = tex;
        if (hdState.on) scene.environment = tex;
    }, undefined, () => { /* keep flat lighting if the HDRI is missing */ });
}

/* ─ HD toggle ── */
function setHdEnabled(on) {
    writeHdPref(on);
    if (on) {
        hdState.on = true;
        if (!hdState.loaded) { loadHdWorld(); return; }
        activateHd();
        setHdToggleUi(true, false);
        pushLog("🏔️ HD valley enabled.");
    } else {
        hdState.on = false;
        clearHdTextures();
        if (terrainColorFactor !== 1) scaleTerrainVertexColors(1 / terrainColorFactor);
        if (scene) scene.environment = null;
        if (hdScenery) hdScenery.visible = false;
        if (proceduralScenery) proceduralScenery.visible = true;
        setHdToggleUi(false, false);
        pushLog("🌲 Switched to the lightweight procedural valley.");
    }
}

function clearHdTextures() {
    [terrainMaterial, rockMaterial, barkMaterial].forEach(mat => {
        if (!mat) return;
        if (mat.map) { mat.map.dispose(); mat.map = null; }
        if (mat.normalMap) { mat.normalMap.dispose(); mat.normalMap = null; }
        if (mat.roughnessMap) { mat.roughnessMap.dispose(); mat.roughnessMap = null; }
        if (mat.metalnessMap) { mat.metalnessMap.dispose(); mat.metalnessMap = null; }
        mat.needsUpdate = true;
    });
    if (terrainMaterial) { terrainMaterial.roughness = 0.85; terrainMaterial.metalness = 0.1; }
    if (rockMaterial) rockMaterial.color.setHex(0x6e6e6e);
    if (barkMaterial) barkMaterial.color.setHex(0x3d271d);
}
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
} else {
    boot();
}