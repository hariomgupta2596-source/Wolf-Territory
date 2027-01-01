import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import {
  DOMINATION_BEACONS,
  LANDMARKS,
  WORLD_RADIUS,
  canyonCenterXAt,
  distanceToCanyon,
  distanceToRiver,
  getTerrainHeight,
  riverXAt,
  seededRandom,
} from "../mechanic/worldData.js";
import {
  animateQuadrupedRig,
  applyWolfBreedMaterials,
  buildBearRig,
  buildBisonRig,
  buildBoarRig,
  buildDeerRig,
  buildHareRig,
  buildWolfRig,
  tryLoadCustomCreatureGlb,
} from "./creatureModels.js";
import { A3GameCameraRig, A3GameFeedback } from "./gameFeel.js";

const HDRI_PATHS = [
  "assets/textures/_hdri/forest_slope_1k.hdr",
  "assets/textures/_hdri/spruit_sunrise_1k.hdr",
  "assets/textures/_hdri/approaching_storm_1k.hdr",
  "assets/textures/_hdri/satara_night_1k.hdr",
];

const WEATHER_LIGHTING = [
  { sky: 0x355b7a, fog: 0x335269, fogDensity: 0.0021, sunColor: 0xffeed2, sunInt: 2.25, hemiSky: 0xa2cae8, hemiGround: 0x2c4228, hemiInt: 0.95 },
  { sky: 0x563544, fog: 0x48313b, fogDensity: 0.0025, sunColor: 0xffab62, sunInt: 2.05, hemiSky: 0xf4a872, hemiGround: 0x2d241f, hemiInt: 0.9 },
  { sky: 0x1a2636, fog: 0x1c2938, fogDensity: 0.0036, sunColor: 0xaac4de, sunInt: 1.35, hemiSky: 0x5c728a, hemiGround: 0x1a221d, hemiInt: 0.76 },
  { sky: 0x091326, fog: 0x0b162a, fogDensity: 0.0030, sunColor: 0xa7c6f7, sunInt: 1.15, hemiSky: 0x43628e, hemiGround: 0x0f1814, hemiInt: 0.7 },
];

export class WorldRenderer {
  constructor(canvas, mechanic, options = {}) {
    this.canvas = canvas;
    this.denCanvas = options.denCanvas || null;
    this.mechanic = mechanic;
    this.onFloatingText = options.onFloatingText || (() => {});

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(WEATHER_LIGHTING[0].sky);
    this.scene.fog = new THREE.FogExp2(WEATHER_LIGHTING[0].fog, WEATHER_LIGHTING[0].fogDensity);

    this.camera = new THREE.PerspectiveCamera(
      54,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.15,
      760
    );

    this.feedback = new A3GameFeedback({
      reducedMotion: options.reducedMotion,
      hapticsEnabled: options.hapticsEnabled ?? true,
    });
    this.cameraRig = new A3GameCameraRig(this.camera, {
      feedback: this.feedback,
      baseFov: 54,
      followDistance: 8.8,
      followHeight: 3.1,
      initialYaw: 0.48,
      initialPitch: 0.28,
    });
    this.cameraSensitivity = Number(options.cameraSensitivity ?? 1.0);
    this.hdWorld = options.hdWorld ?? true;
    this._activeWeatherIndex = -1;
    this._activeBreedId = null;
    this._hdApplied = false;
    this._hdLoading = false;
    this._openWorldBuilt = false;
    this._denStudioVisible = false;
    this._denYaw = 0;
    this._activePlatformId = null;
    this._windUniform = { value: 0 };
    this._lastTime = 0;

    this.gltfLoader = new GLTFLoader();
    this.rgbeLoader = new RGBELoader();
    this.textureLoader = new THREE.TextureLoader();

    this._entityRigs = new Map();
    this._scentMeshes = new Map();
    this._herbMeshes = new Map();
    this._beaconMeshes = new Map();
    this._particles = [];
    this._vfxRings = [];
    this._slashArcs = [];
    this._lightningBolts = [];
    this._telegraphRings = new Map();

    // Isolate Wolf Den turntable on its own bounded canvas; Open World lazy-builds only on /game!
    this._buildDenStudio();
    this._bindCameraControls();
    this._bindMechanicEvents();

    const st = this.mechanic.getState();
    this._syncPlayerBreedCoat(st.breed);
    if (st.screen === "play") {
      this._ensureOpenWorldBuilt();
    }

    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
  }

  setDenStudioVisible(visible) {
    this._denStudioVisible = !!visible;
  }

  _ensureOpenWorldBuilt() {
    if (this._openWorldBuilt || !this.canvas) return;
    this._openWorldBuilt = true;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(WEATHER_LIGHTING[0].sky, 1);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this._buildLighting();
    this._buildTerrain();
    this._buildRiver();
    this._buildMountainSkyline();
    this._buildStylizedScenery();
    this._buildInstancedMeadowGrass();
    this._buildLandmarks();
    this._buildBeacons();
    this._buildTotemMesh();
    this._buildEntities();

    const st = this.mechanic.getState();
    this._activeBreedId = null;
    this._syncPlayerBreedCoat(st.breed);
    this.cameraRig.snapToTarget(new THREE.Vector3(st.player.x, st.player.y, st.player.z), getTerrainHeight);
    this.applyWeather(st.weatherIndex, true);
    if (this.hdWorld) this._enableHdWorld();
  }

  _buildLighting() {
    this.hemiLight = new THREE.HemisphereLight(0x90b9de, 0x293b25, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffeed2, 2.15);
    this.sunLight.position.set(48, 72, 34);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 210;
    const d = 95;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  _buildTerrain() {
    const size = WORLD_RADIUS * 2.25;
    const segs = 220;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const colGrass = new THREE.Color(0x284526);
    const colMeadow = new THREE.Color(0x3f6131);
    const colSand = new THREE.Color(0x6e5f4d);
    const colCanyon = new THREE.Color(0x7c4f35);
    const colCanyonFloor = new THREE.Color(0x5c4738);
    const colRock = new THREE.Color(0x555c63);
    const colSnow = new THREE.Color(0xeef5fb);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const riverDist = distanceToRiver(x, z);
      const canyonDist = distanceToCanyon(x, z);
      const slope = Math.max(
        Math.abs(getTerrainHeight(x + 2, z) - y),
        Math.abs(getTerrainHeight(x, z + 2) - y)
      );

      if (riverDist < 7.8) {
        c.copy(colSand).lerp(colGrass, Math.max(0, (riverDist - 4.2) / 3.6));
      } else if (y > 26) {
        c.copy(colRock).lerp(colSnow, Math.min(1, (y - 26) / 11));
      } else if (canyonDist < 34) {
        if (canyonDist < 11) {
          c.copy(colCanyonFloor).lerp(colSand, 0.35);
        } else if (slope > 1.25 || y > 7.5) {
          c.copy(colCanyon).lerp(colRock, Math.min(1, slope / 4.2));
        } else {
          c.copy(colGrass).lerp(colCanyonFloor, 0.45);
        }
      } else if (slope > 1.55 || y > 13.5) {
        c.copy(colGrass).lerp(colRock, Math.min(1, Math.max((y - 11) / 8, slope / 3.2)));
      } else {
        const patch = 0.5 + 0.5 * Math.sin(x * 0.065) * Math.cos(z * 0.058);
        c.copy(colGrass).lerp(colMeadow, patch);
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    this.terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.02 });
    this.terrainMesh = new THREE.Mesh(geo, this.terrainMat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);
  }

  _buildRiver() {
    const length = WORLD_RADIUS * 2.18;
    const width = 12.5;
    const geo = new THREE.PlaneGeometry(width, length, 8, 220);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      pos.setX(i, riverXAt(lz) + lx);
      pos.setY(i, -0.78);
    }
    geo.computeVertexNormals();

    this.riverMat = new THREE.MeshStandardMaterial({
      color: 0x2b7598,
      emissive: 0x0b2a3c,
      emissiveIntensity: 0.36,
      roughness: 0.14,
      metalness: 0.3,
      transparent: true,
      opacity: 0.88,
    });
    this.riverMesh = new THREE.Mesh(geo, this.riverMat);
    this.riverMesh.receiveShadow = true;
    this.scene.add(this.riverMesh);
  }

  _buildMountainSkyline() {
    const rng = seededRandom(9001);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x4b535e, roughness: 0.92, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xecf4fc, roughness: 0.72, flatShading: true });
    const canyonStoneMat = new THREE.MeshStandardMaterial({ color: 0x7c4e36, roughness: 0.9, flatShading: true });

    // Distant jagged alpine mountains ringing the whole 360-degree horizon
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2 + (rng() - 0.5) * 0.12;
      const dist = WORLD_RADIUS * (0.9 + rng() * 0.22);
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      const baseY = getTerrainHeight(Math.max(-245, Math.min(245, x)), Math.max(-245, Math.min(245, z)));
      const rad = 26 + rng() * 24;
      const h = 44 + rng() * 48;

      const peak = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), rockMat);
      peak.position.set(x, baseY + h * 0.32 - 8, z);
      peak.rotation.y = rng() * Math.PI;
      this.scene.add(peak);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.44, h * 0.42, 7), snowMat);
      cap.position.set(x, peak.position.y + h * 0.3, z);
      cap.rotation.y = peak.rotation.y;
      this.scene.add(cap);
    }

    // Dramatic Redrock Canyon cliff outcrops flanking the western gorge (properly grounded)
    for (let i = 0; i < 28; i++) {
      const z = -150 + (i / 27) * 300;
      if (Math.abs(z - 14) < 18) continue; // Keep canyon entrance pass clear
      const cx = canyonCenterXAt(z);
      for (const side of [-1, 1]) {
        const rx = cx + side * (22 + rng() * 6);
        const ry = getTerrainHeight(rx, z);
        const w = 3.2 + rng() * 3.4;
        const h = 4.2 + rng() * 4.5;
        const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(w, 1), canyonStoneMat);
        cliff.scale.set(1.2, h / w, 1.3);
        cliff.position.set(rx, ry - h * 0.28, z);
        cliff.rotation.set(0, rng() * Math.PI, 0);
        cliff.castShadow = true;
        cliff.receiveShadow = true;
        this.scene.add(cliff);
      }
    }
  }

  _buildStylizedScenery() {
    this.stylizedGroup = new THREE.Group();
    this.hdGroup = new THREE.Group();
    this.scene.add(this.stylizedGroup);
    this.scene.add(this.hdGroup);

    const rng = seededRandom(1337);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.9 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x1d3b24, roughness: 0.86 }),
      new THREE.MeshStandardMaterial({ color: 0x25492c, roughness: 0.86 }),
      new THREE.MeshStandardMaterial({ color: 0x2d5836, roughness: 0.84 }),
    ];
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c636a, roughness: 0.88 });

    // Dense alpine & valley conifers spanning the whole open world
    for (let i = 0; i < 360; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = 14 + Math.sqrt(rng()) * (WORLD_RADIUS - 26);
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (distanceToRiver(x, z) < 10.5) continue;
      if (distanceToCanyon(x, z) < 20) continue;
      if (Math.hypot(x - -18, z - 22) < 14) continue;

      const y = getTerrainHeight(x, z);
      if (y > 24) continue; // Above snow tree-line
      const slope = Math.max(Math.abs(getTerrainHeight(x + 2, z) - y), Math.abs(getTerrainHeight(x, z + 2) - y));
      if (slope > 1.75) continue;

      const scale = 0.85 + rng() * 1.15;
      const tree = new THREE.Group();
      tree.position.set(x, y, z);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * scale, 0.36 * scale, 3.6 * scale, 7), trunkMat);
      trunk.position.y = 1.8 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tree.add(trunk);

      const lm = leafMats[i % leafMats.length];
      for (let tier = 0; tier < 3; tier++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry((1.75 - tier * 0.38) * scale, (2.35 - tier * 0.28) * scale, 8),
          lm
        );
        cone.position.y = (3.6 + tier * 1.38) * scale;
        cone.castShadow = true;
        cone.receiveShadow = true;
        tree.add(cone);
      }
      this.stylizedGroup.add(tree);
    }

    for (let i = 0; i < 150; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = 10 + Math.sqrt(rng()) * (WORLD_RADIUS - 18);
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (distanceToRiver(x, z) < 5.5) continue;

      const y = getTerrainHeight(x, z);
      const slope = Math.max(Math.abs(getTerrainHeight(x + 2, z) - y), Math.abs(getTerrainHeight(x, z + 2) - y));
      if (slope > 1.2) continue;
      const rx = 0.55 + rng() * 1.9;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rx, 0), rockMat);
      rock.position.set(x, y - rx * 0.15, z);
      rock.scale.set(1.25, 0.78, 1.05);
      rock.rotation.set(rng() * 0.4, rng() * Math.PI, rng() * 0.3);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);
    }
  }

  _buildInstancedMeadowGrass() {
    // 6,500 wind-swaying tapered multi-blade grass tufts (sharp natural blades, 1 GPU draw call)
    const posArr = [];
    const normArr = [];
    const idxArr = [];
    const blades = 6;
    for (let b = 0; b < blades; b++) {
      const yaw = (b / blades) * Math.PI * 2 + (b % 2) * 0.25;
      const rad = 0.06 + (b % 2) * 0.06;
      const h = 0.34 + (b % 3) * 0.09;
      const baseW = 0.048;
      const lean = 0.14;
      const cx = Math.cos(yaw) * rad;
      const cz = Math.sin(yaw) * rad;
      const tx = cx + Math.cos(yaw) * lean;
      const tz = cz + Math.sin(yaw) * lean;
      const px = -Math.sin(yaw) * baseW;
      const pz = Math.cos(yaw) * baseW;

      const vBase = b * 3;
      posArr.push(
        cx - px, 0, cz - pz,
        cx + px, 0, cz + pz,
        tx, h, tz
      );
      normArr.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      idxArr.push(vBase, vBase + 1, vBase + 2);
    }

    const tuftGeo = new THREE.BufferGeometry();
    tuftGeo.setAttribute("position", new THREE.Float32BufferAttribute(posArr, 3));
    tuftGeo.setAttribute("normal", new THREE.Float32BufferAttribute(normArr, 3));
    tuftGeo.setIndex(idxArr);
    tuftGeo.computeVertexNormals();

    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x5c8f3d,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    grassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = this._windUniform;
      shader.vertexShader = "uniform float uWindTime;\n" + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vec4 instWorld = vec4(0.0);
         #ifdef USE_INSTANCING
           instWorld = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
         #endif
         float sway = sin(uWindTime * 2.3 + instWorld.x * 0.28 + instWorld.z * 0.22) * 0.12;
         float heightFactor = clamp(position.y / 0.52, 0.0, 1.0);
         transformed.x += sway * heightFactor * heightFactor;
         transformed.z += sway * 0.45 * heightFactor * heightFactor;`
      );
    };

    const count = 6500;
    const mesh = new THREE.InstancedMesh(tuftGeo, grassMat, count);
    mesh.receiveShadow = true;

    const rng = seededRandom(5512);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    let placed = 0;

    for (let attempt = 0; attempt < 14000 && placed < count; attempt++) {
      const ang = rng() * Math.PI * 2;
      const dist = 3 + Math.sqrt(rng()) * 165;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (distanceToRiver(x, z) < 7.2) continue;
      if (distanceToCanyon(x, z) < 30) continue;

      const y = getTerrainHeight(x, z);
      if (y > 12 || y < -1.5) continue;
      const slope = Math.max(Math.abs(getTerrainHeight(x + 1.5, z) - y), Math.abs(getTerrainHeight(x, z + 1.5) - y));
      if (slope > 0.65) continue;

      dummy.position.set(x, y - 0.03, z);
      dummy.rotation.y = rng() * Math.PI * 2;
      const s = 0.78 + rng() * 0.85;
      dummy.scale.set(s, s * (0.75 + rng() * 0.55), s);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);

      tint.setHSL(0.24 + (rng() - 0.5) * 0.06, 0.42 + rng() * 0.16, 0.36 + rng() * 0.16);
      mesh.setColorAt(placed, tint);
      placed++;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.scene.add(mesh);
  }

  _buildLandmarks() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f757c, roughness: 0.8 });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0xe6b55c,
      emissive: 0xc58529,
      emissiveIntensity: 0.85,
      roughness: 0.4,
    });

    for (const lm of LANDMARKS) {
      const y = getTerrainHeight(lm.x, lm.z);
      const group = new THREE.Group();
      group.position.set(lm.x, y, lm.z);

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 0.6, 8), stoneMat);
      plinth.position.y = 0.25;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      group.add(plinth);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 3.6, 7), stoneMat);
      pillar.position.y = 2.0;
      pillar.castShadow = true;
      group.add(pillar);

      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), runeMat);
      crest.position.y = 4.25;
      group.add(crest);
      this.scene.add(group);
    }
  }

  _buildBeacons() {
    for (const b of DOMINATION_BEACONS) {
      const y = getTerrainHeight(b.x, b.z);
      const grp = new THREE.Group();
      grp.position.set(b.x, y, b.z);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xd0d8e0,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
      });
      const halo = new THREE.Mesh(new THREE.RingGeometry(b.radius - 0.5, b.radius, 42), ringMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.14;
      grp.add(halo);

      const gemMat = new THREE.MeshStandardMaterial({
        color: 0xd0d8e0,
        emissive: 0x5d728a,
        emissiveIntensity: 1.0,
      });
      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), gemMat);
      spire.position.y = 2.8;
      grp.add(spire);

      grp.visible = false;
      this.scene.add(grp);
      this._beaconMeshes.set(b.id, { grp, ringMat, gemMat, spire });
    }
  }

  _buildTotemMesh() {
    const grp = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(7.1, 7.5, 42),
      new THREE.MeshBasicMaterial({ color: 0x45e88b, side: THREE.DoubleSide, transparent: true, opacity: 0.52 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.12;
    grp.add(ring);

    const totemPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 1.8, 7),
      new THREE.MeshStandardMaterial({ color: 0x3b634a, emissive: 0x2fd675, emissiveIntensity: 0.7 })
    );
    totemPost.position.y = 0.9;
    grp.add(totemPost);
    grp.visible = false;
    this.scene.add(grp);
    this.totemGroup = grp;
  }

  _buildDenStudio() {
    if (!this.denCanvas) return;
    this.denRenderer = new THREE.WebGLRenderer({
      canvas: this.denCanvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.denRenderer.setClearColor(0x000000, 0);
    this.denRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.denRenderer.shadowMap.enabled = true;
    this.denRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.denRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.denRenderer.toneMappingExposure = 1.12;
    this.denRenderer.outputColorSpace = THREE.SRGBColorSpace;

    this.denScene = new THREE.Scene();
    const dw = Math.max(1, this.denCanvas.clientWidth || 420);
    const dh = Math.max(1, this.denCanvas.clientHeight || 340);
    this.denCamera = new THREE.PerspectiveCamera(36, dw / dh, 0.1, 40);
    this.denRenderer.setSize(dw, dh, false);

    const hemi = new THREE.HemisphereLight(0xffe6bd, 0x3b2516, 1.05);
    this.denScene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
    key.position.set(4, 6, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    this.denScene.add(key);

    const rim = new THREE.DirectionalLight(0x7cc8ff, 1.15);
    rim.position.set(-4, 4, -4);
    this.denScene.add(rim);

    this.denPlatformGroup = new THREE.Group();
    this.denScene.add(this.denPlatformGroup);
    this.setDenPlatform(this.mechanic.getState().equippedPlatform || "stone_runic");

    this.denWolfRig = buildWolfRig({ scale: 1.16 });
    this.denScene.add(this.denWolfRig.root);
    this._attachOptionalGlb(this.denWolfRig, "wolf", 1.24);
  }

  setDenPlatform(platformId = "stone_runic") {
    if (!this.denPlatformGroup || this._activePlatformId === platformId) return;
    this._activePlatformId = platformId;
    while (this.denPlatformGroup.children.length > 0) {
      const child = this.denPlatformGroup.children.pop();
      this.denPlatformGroup.remove(child);
    }

    const addShadowDisk = (topR, botR, h, segs, color, rough = 0.88, emissive = 0, emInt = 0) => {
      const mat = new THREE.MeshStandardMaterial({ color, roughness: rough, emissive, emissiveIntensity: emInt });
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(topR, botR, h, segs), mat);
      slab.position.y = -h * 0.5;
      slab.receiveShadow = true;
      slab.castShadow = true;
      this.denPlatformGroup.add(slab);
    };

    const addRuneRing = (rIn, rOut, color, opacity = 0.48) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(rIn, rOut, 36),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.008;
      this.denPlatformGroup.add(ring);
    };

    if (platformId === "moss_crag") {
      // Low natural rocky mound with grassy tufts inspired by reference art
      addShadowDisk(0.95, 1.18, 0.14, 10, 0x524c44, 0.92);
      const mossCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.96, 0.04, 12),
        new THREE.MeshStandardMaterial({ color: 0x3f5e2c, roughness: 0.9 })
      );
      mossCap.position.y = -0.015;
      mossCap.receiveShadow = true;
      this.denPlatformGroup.add(mossCap);

      const rng = seededRandom(4242);
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x5e584e, roughness: 0.9, flatShading: true });
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + (rng() - 0.5) * 0.25;
        const dist = 0.78 + rng() * 0.34;
        const sz = 0.14 + rng() * 0.14;
        const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), rockMat);
        boulder.scale.set(1.3, 0.55, 1.1);
        boulder.position.set(Math.cos(ang) * dist, -0.06, Math.sin(ang) * dist);
        boulder.rotation.set(rng() * 0.3, rng() * Math.PI, rng() * 0.3);
        boulder.receiveShadow = true;
        boulder.castShadow = true;
        this.denPlatformGroup.add(boulder);
      }
      const grassMat = new THREE.MeshStandardMaterial({ color: 0x5b8f3c, roughness: 0.85, side: THREE.DoubleSide });
      for (let g = 0; g < 22; g++) {
        const ang = rng() * Math.PI * 2;
        const dist = 0.62 + rng() * 0.42;
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14 + rng() * 0.08, 3), grassMat);
        blade.position.set(Math.cos(ang) * dist, 0.04, Math.sin(ang) * dist);
        blade.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI, (rng() - 0.5) * 0.35);
        this.denPlatformGroup.add(blade);
      }
    } else if (platformId === "frost_glacier") {
      addShadowDisk(1.0, 1.2, 0.13, 8, 0x6ba7cc, 0.35, 0x1e5c82, 0.28);
      addRuneRing(0.92, 1.0, 0x80ecff, 0.6);
      const iceMat = new THREE.MeshStandardMaterial({ color: 0xa6ecff, roughness: 0.2, metalness: 0.1, emissive: 0x267aa8, emissiveIntensity: 0.35 });
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 5), iceMat);
        shard.position.set(Math.cos(ang) * 0.98, 0.02, Math.sin(ang) * 0.98);
        shard.rotation.z = -Math.cos(ang) * 0.4;
        shard.rotation.x = Math.sin(ang) * 0.4;
        this.denPlatformGroup.add(shard);
      }
    } else if (platformId === "redrock_mesa") {
      addShadowDisk(1.04, 1.22, 0.12, 9, 0x7b4b32, 0.92);
      addShadowDisk(0.86, 0.98, 0.06, 9, 0x945c3d, 0.9);
      addRuneRing(0.92, 0.99, 0xf2a154, 0.45);
    } else if (platformId === "obsidian_altar") {
      addShadowDisk(1.04, 1.22, 0.14, 8, 0x1a1920, 0.45, 0x3b1218, 0.25);
      addRuneRing(0.9, 1.0, 0xff5544, 0.65);
    } else {
      // Compact stone_runic default (noticeably shorter and sleeker!)
      addShadowDisk(1.02, 1.18, 0.12, 10, 0x3d3934, 0.88);
      addRuneRing(0.93, 1.01, 0xdba54c, 0.48);
    }
  }

  _buildEntities() {
    const st = this.mechanic.getState();

    const playerRig = buildWolfRig({ scale: 1.08 });
    this.scene.add(playerRig.root);
    this._entityRigs.set("player", playerRig);
    this._attachOptionalGlb(playerRig, "wolf", 1.15);

    this.furyRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.18, 28),
      new THREE.MeshBasicMaterial({ color: 0xf4b942, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    this.furyRing.rotation.x = -Math.PI / 2;
    this.furyRing.position.y = 0.08;
    playerRig.root.add(this.furyRing);

    st.pack.forEach((mate, idx) => {
      const rig = buildWolfRig({
        primaryColor: idx === 0 ? 0x878e97 : 0x5c758f,
        secondaryColor: 0xd4cec4,
        darkColor: 0x2c2926,
        eyeColor: 0x7ae2ff,
        scale: 0.96,
      });
      this.scene.add(rig.root);
      this._entityRigs.set(mate.id, rig);
      this._attachOptionalGlb(rig, "wolf", 1.04, idx === 0 ? 0xdce4f0 : 0xc6d5e8);
    });

    for (const item of st.prey) {
      let rig;
      if (item.type === "deer") {
        rig = buildDeerRig();
        this._attachOptionalGlb(rig, "deer", 1.58);
      } else if (item.type === "boar") rig = buildBoarRig();
      else if (item.type === "bison") rig = buildBisonRig();
      else if (item.type === "bear") rig = buildBearRig();
      else rig = buildHareRig();
      this.scene.add(rig.root);
      this._entityRigs.set(item.id, rig);
    }

    for (const rival of st.rivals) {
      const rig = buildWolfRig({
        primaryColor: rival.isBoss ? 0x3b1f22 : 0x353237,
        secondaryColor: rival.isBoss ? 0x8d4c49 : 0x6f686a,
        darkColor: 0x151316,
        eyeColor: 0xff3b3b,
        auraColor: rival.isBoss ? 0xff4040 : 0,
        isRival: true,
        scale: rival.isBoss ? 1.34 : 1.05,
      });
      this.scene.add(rig.root);
      this._entityRigs.set(rival.id, rig);
      this._attachOptionalGlb(rig, "wolf", rival.isBoss ? 1.44 : 1.12, rival.isBoss ? 0xb46868 : 0x8e868c);

      const tRing = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.5, 28),
        new THREE.MeshBasicMaterial({ color: 0xff4040, side: THREE.DoubleSide, transparent: true, opacity: 0 })
      );
      tRing.rotation.x = -Math.PI / 2;
      tRing.position.y = 0.08;
      rig.root.add(tRing);
      this._telegraphRings.set(rival.id, tRing);
    }

    const herbStemMat = new THREE.MeshStandardMaterial({ color: 0x4fb37c, emissive: 0x1e5c3a, emissiveIntensity: 0.55 });
    for (const h of st.herbs) {
      const grp = new THREE.Group();
      grp.position.set(h.x, h.y, h.z);
      for (let k = 0; k < 4; k++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 5), herbStemMat);
        leaf.position.set(Math.cos((k * Math.PI) / 2) * 0.16, 0.24, Math.sin((k * Math.PI) / 2) * 0.16);
        grp.add(leaf);
      }
      this.scene.add(grp);
      this._herbMeshes.set(h.id, grp);
    }
  }

  _syncPlayerBreedCoat(breed) {
    if (!breed || breed.id === this._activeBreedId) return;
    this._activeBreedId = breed.id;
    applyWolfBreedMaterials(this._entityRigs.get("player"), breed);
    applyWolfBreedMaterials(this.denWolfRig, breed);
  }

  async _attachOptionalGlb(rig, typeKey, height, tintHex = null) {
    const parentScale = rig.root.scale?.y || 1;
    const custom = await tryLoadCustomCreatureGlb(this.gltfLoader, typeKey, height / parentScale);
    if (!custom) return;
    rig.body.visible = false;
    rig.customGlbRoot = custom.customGlbRoot;
    rig.mixer = custom.mixer;
    rig.actions = custom.actions;
    rig.activeActionName = custom.activeActionName;
    rig.neckBones = custom.neckBones;
    if (tintHex != null) {
      rig.customGlbRoot.traverse((child) => {
        if (child.isMesh && child.material && child.material.color) {
          child.material.color.setHex(tintHex);
        }
      });
    } else if (rig === this.denWolfRig || rig === this._entityRigs.get("player")) {
      const currentBreed = this.mechanic.getState().breed;
      if (currentBreed) applyWolfBreedMaterials(rig, currentBreed);
    }
    rig.root.add(custom.customGlbRoot);
  }

  _addInstancedGltf(template, matrices) {
    if (!matrices.length) return;
    template.updateMatrixWorld(true);
    const meshes = [];
    template.traverse((c) => {
      if (c.isMesh && c.geometry && c.material) {
        meshes.push(c);
      }
    });
    const combined = new THREE.Matrix4();
    for (const src of meshes) {
      const instMesh = new THREE.InstancedMesh(src.geometry, src.material, matrices.length);
      instMesh.castShadow = true;
      instMesh.receiveShadow = true;
      for (let i = 0; i < matrices.length; i++) {
        combined.multiplyMatrices(matrices[i], src.matrixWorld);
        instMesh.setMatrixAt(i, combined);
      }
      instMesh.instanceMatrix.needsUpdate = true;
      this.hdGroup.add(instMesh);
    }
  }

  async _enableHdWorld() {
    if (!this._openWorldBuilt || this._hdApplied || this._hdLoading) return;
    this._hdLoading = true;
    try {
      const diff = await this.textureLoader.loadAsync("assets/textures/forest_floor/forest_floor_diffuse_1k.jpg");
      const nor = await this.textureLoader.loadAsync("assets/textures/forest_floor/forest_floor_nor_gl_1k.jpg");
      const arm = await this.textureLoader.loadAsync("assets/textures/forest_floor/forest_floor_arm_1k.jpg");
      diff.colorSpace = THREE.SRGBColorSpace;
      for (const tex of [diff, nor, arm]) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(58, 58);
      }
      if (this.hdWorld && this.terrainMat) {
        this.terrainMat.map = diff;
        this.terrainMat.normalMap = nor;
        this.terrainMat.aoMap = arm;
        this.terrainMat.roughnessMap = arm;
        this.terrainMat.needsUpdate = true;
      }

      const rng = seededRandom(7741);
      const dummy = new THREE.Object3D();
      const specs = [
        { url: "assets/models/pine_tree_01/pine_tree_01_1k.gltf", count: 75, minR: 16, maxR: 200, scale: 1.05, kind: "tree" },
        { url: "assets/models/fir_tree_01/fir_tree_01_1k.gltf", count: 75, minR: 20, maxR: 215, scale: 1.15, kind: "tree" },
        { url: "assets/models/tree_small_02/tree_small_02_1k.gltf", count: 55, minR: 12, maxR: 165, scale: 1.05, kind: "tree" },
        { url: "assets/models/boulder_01/boulder_01_1k.gltf", count: 48, minR: 12, maxR: 210, scale: 1.35, kind: "rock" },
        { url: "assets/models/rock_09/rock_09_1k.gltf", count: 44, minR: 16, maxR: 225, scale: 1.6, kind: "rock" },
        { url: "assets/models/rock_face_01/rock_face_01_1k.gltf", count: 28, minR: 45, maxR: 185, scale: 2.35, kind: "canyonCliff" },
        { url: "assets/models/shrub_01/shrub_01_1k.gltf", count: 80, minR: 8, maxR: 155, scale: 1.15, kind: "shrub" },
        { url: "assets/models/grass_medium_01/grass_medium_01_1k.gltf", count: 220, minR: 4, maxR: 135, scale: 1.35, kind: "grass" },
      ];

      for (const spec of specs) {
        try {
          const gltf = await this.gltfLoader.loadAsync(spec.url);
          const mats = [];
          for (let i = 0; i < spec.count; i++) {
            let x, z;
            if (spec.kind === "canyonCliff") {
              z = -150 + rng() * 300;
              const side = i % 2 === 0 ? -1 : 1;
              x = canyonCenterXAt(z) + side * (16 + rng() * 8);
            } else {
              const angle = rng() * Math.PI * 2;
              const dist = spec.minR + Math.sqrt(rng()) * (spec.maxR - spec.minR);
              x = Math.cos(angle) * dist;
              z = Math.sin(angle) * dist;
            }
            if (distanceToRiver(x, z) < (spec.kind === "tree" ? 10 : 7)) continue;
            if (spec.kind === "tree" && distanceToCanyon(x, z) < 19) continue;
            if (Math.hypot(x - -18, z - 22) < 12 && spec.kind !== "grass") continue;

            const y = getTerrainHeight(x, z);
            if (spec.kind === "tree" && y > 24) continue;
            if ((spec.kind === "grass" || spec.kind === "shrub") && (y > 12 || distanceToCanyon(x, z) < 28)) continue;
            const slope = Math.max(Math.abs(getTerrainHeight(x + 1.5, z) - y), Math.abs(getTerrainHeight(x, z + 1.5) - y));
            if (spec.kind !== "tree" && spec.kind !== "canyonCliff" && slope > 0.65) continue;
            if (spec.kind === "canyonCliff" && slope > 1.4) continue;
            dummy.position.set(x, y - (spec.kind === "rock" ? 0.45 : spec.kind === "canyonCliff" ? 1.8 : 0.1), z);
            dummy.rotation.set(0, rng() * Math.PI * 2, 0);
            dummy.scale.setScalar(spec.scale * (0.8 + rng() * 0.55));
            dummy.updateMatrix();
            mats.push(dummy.matrix.clone());
          }
          this._addInstancedGltf(gltf.scene, mats);
        } catch {
          // Ignore single glTF load issue
        }
      }
      this._hdApplied = true;
      this.hdGroup.visible = this.hdWorld;
    } catch {
      // Ignore
    } finally {
      this._hdLoading = false;
    }
  }

  setHdWorld(enabled) {
    this.hdWorld = !!enabled;
    if (!this._openWorldBuilt) return;
    if (this.hdWorld) {
      this.hdGroup.visible = true;
      if (!this._hdApplied) this._enableHdWorld();
      this.applyWeather(this.mechanic.getState().weatherIndex, true);
    } else {
      this.hdGroup.visible = false;
      this.scene.environment = null;
      this.terrainMat.map = null;
      this.terrainMat.normalMap = null;
      this.terrainMat.aoMap = null;
      this.terrainMat.roughnessMap = null;
      this.terrainMat.needsUpdate = true;
    }
  }

  applyWeather(weatherIdx, force = false) {
    if (!this._openWorldBuilt) return;
    const idx = weatherIdx % WEATHER_LIGHTING.length;
    if (!force && idx === this._activeWeatherIndex) return;
    this._activeWeatherIndex = idx;

    const cfg = WEATHER_LIGHTING[idx];
    this.scene.background.setHex(cfg.sky);
    this.scene.fog.color.setHex(cfg.fog);
    this.scene.fog.density = cfg.fogDensity;
    this.sunLight.color.setHex(cfg.sunColor);
    this.sunLight.intensity = cfg.sunInt;
    this.hemiLight.color.setHex(cfg.hemiSky);
    this.hemiLight.groundColor.setHex(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiInt;

    if (this.hdWorld && HDRI_PATHS[idx]) {
      this.rgbeLoader
        .loadAsync(HDRI_PATHS[idx])
        .then((hdrTex) => {
          if (!this.hdWorld || this._activeWeatherIndex !== idx) return;
          hdrTex.mapping = THREE.EquirectangularReflectionMapping;
          this.scene.environment = hdrTex;
          this.scene.environmentIntensity = idx === 3 ? 0.45 : 0.72;
        })
        .catch(() => {});
    }
  }

  setReducedMotion(flag) {
    this.feedback.setReducedMotion(flag);
  }

  setHapticsEnabled(flag) {
    this.feedback.setHapticsEnabled(flag);
  }

  setCameraSensitivity(val) {
    this.cameraSensitivity = THREE.MathUtils.clamp(Number(val) || 1.0, 0.35, 2.2);
  }

  getCameraYaw() {
    return this.cameraRig.yaw;
  }

  _bindCameraControls() {
    let dragging = false;
    let draggingDen = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e) => {
      if (e.target === this.denCanvas) {
        draggingDen = true;
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }
      if (e.target !== this.canvas) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onMove = (e) => {
      if (draggingDen) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        lastY = e.clientY;
        this._denYaw += dx * 0.012;
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      const sens = 0.0055 * this.cameraSensitivity;
      this.cameraRig.rotate(dx * sens, dy * sens * 0.75);
    };

    const onUp = () => {
      dragging = false;
      draggingDen = false;
    };

    const onWheel = (e) => {
      if (e.target !== this.canvas) return;
      this.cameraRig.adjustZoom(e.deltaY * 0.0008);
    };

    this.canvas.addEventListener("pointerdown", onDown);
    if (this.denCanvas) this.denCanvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("blur", () => {
      dragging = false;
      draggingDen = false;
      this.feedback.clear();
    });
    this.canvas.addEventListener("wheel", onWheel, { passive: true });
  }

  _bindMechanicEvents() {
    this.mechanic.on("hitConfirmed", (ev) => {
      const color = ev.style === "frost" ? 0x6ce8ff : ev.style === "thunder" ? 0xffeb6e : 0xffc670;
      this.feedback.addShake(ev.isPounce ? 0.48 : 0.24);
      this.feedback.addFovKick(ev.isPounce ? 4.0 : 1.6);
      this.feedback.triggerHitStop(ev.isPounce ? 0.05 : 0.025);
      this.feedback.pulse(ev.isPounce ? [20, 25, 25] : 14);
      this._spawnBurst(ev.x, ev.y, ev.z, color, 12);
      if (ev.style === "claw") {
        const p = this.mechanic.getState().player;
        this._spawnClawArc(p.x, p.y + 0.9, p.z, p.yaw);
      }
      this._emitScreenText(ev.x, ev.y + 0.5, ev.z, `-${ev.damage}`, ev.style === "claw" ? "damage" : "crit");
    });

    this.mechanic.on("biteSwung", (ev) => {
      this._spawnClawArc(ev.x, ev.y + 0.9, ev.z, ev.yaw);
    });

    this.mechanic.on("pounceImpact", (ev) => {
      this.feedback.addShake(0.32);
      this._spawnRingWave(ev.x, ev.y + 0.16, ev.z, 0x5de6ff, 6);
      this._spawnBurst(ev.x, ev.y + 0.4, ev.z, 0x99f0ff, 12);
    });

    this.mechanic.on("thunderStruck", (ev) => {
      this.feedback.addShake(0.55);
      this.feedback.addFovKick(4.5);
      this.feedback.pulse([24, 30, 24]);
      this._spawnRingWave(ev.x, ev.y + 0.2, ev.z, 0xffe066, 9);
      this._spawnLightningBolt(ev.x, ev.y, ev.z);
    });

    this.mechanic.on("wolfDodged", (ev) => {
      this.feedback.addFovKick(2.2);
      this.feedback.pulse(10);
      this._spawnBurst(ev.x, ev.y + 0.25, ev.z, 0xbfd8e6, 8);
    });

    this.mechanic.on("wolfDamaged", (ev) => {
      this.feedback.addShake(0.42);
      this.feedback.pulse([22, 32]);
      this._spawnBurst(ev.x, ev.y, ev.z, 0xff5a5a, 10);
      this._emitScreenText(ev.x, ev.y + 0.6, ev.z, `-${ev.damage}`, "hurt");
    });

    this.mechanic.on("howlTriggered", (ev) => {
      this.feedback.addFovKick(-3.2);
      this.feedback.addShake(0.16);
      this.feedback.pulse([16, 40, 16]);
      this._spawnRingWave(ev.x, ev.y + 0.2, ev.z, 0xf4c462, 16);
    });

    this.mechanic.on("entityDefeated", (ev) => {
      this._emitScreenText(ev.x, ev.y + 1.5, ev.z, `+${ev.xp} XP`, "xp");
    });

    this.mechanic.on("gamePaused", () => this.feedback.clear());

    this.mechanic.on("gameStarted", () => {
      this._ensureOpenWorldBuilt();
      const st = this.mechanic.getState();
      this.cameraRig.snapToTarget(new THREE.Vector3(st.player.x, st.player.y, st.player.z), getTerrainHeight);
    });
  }

  _emitScreenText(x, y, z, text, tone) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    if (v.z > 1) return;
    this.onFloatingText({
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
      text,
      tone,
    });
  }

  _spawnBurst(x, y, z, color, count) {
    const geo = new THREE.SphereGeometry(0.09, 5, 5);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 3.8;
      this._particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 1.5 + Math.random() * 3.2,
        vz: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }

  _spawnRingWave(x, y, z, color, expandScale = 12) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 1.05, 42),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y, z);
    this.scene.add(ring);
    this._vfxRings.push({ mesh: ring, age: 0, maxAge: 0.85, expandScale });
  }

  _spawnClawArc(x, y, z, yaw) {
    const grp = new THREE.Group();
    grp.position.set(x + Math.sin(yaw) * 1.4, y, z + Math.cos(yaw) * 1.4);
    grp.rotation.y = yaw;
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe4a0, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    for (let i = -1; i <= 1; i++) {
      const blade = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 16, 1, -0.7, 1.4), mat);
      blade.rotation.x = Math.PI / 2;
      blade.rotation.z = -Math.PI / 2;
      blade.position.y = i * 0.16;
      grp.add(blade);
    }
    this.scene.add(grp);
    this._slashArcs.push({ grp, mat, age: 0, maxAge: 0.26 });
  }

  _spawnLightningBolt(x, y, z) {
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.42, 16, 6),
      new THREE.MeshBasicMaterial({ color: 0x99ecff, transparent: true, opacity: 0.92 })
    );
    bolt.position.set(x, y + 8, z);
    this.scene.add(bolt);
    this._lightningBolts.push({ mesh: bolt, age: 0, maxAge: 0.34 });
  }

  resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.renderer) {
      this.renderer.setSize(w, h, false);
    }
    if (this.denRenderer && this.denCanvas && this.denCamera) {
      const dw = Math.max(1, this.denCanvas.clientWidth || 420);
      const dh = Math.max(1, this.denCanvas.clientHeight || 340);
      this.denCamera.aspect = dw / dh;
      this.denCamera.updateProjectionMatrix();
      this.denRenderer.setSize(dw, dh, false);
    }
  }

  update(nowMs) {
    if (!this._lastTime) this._lastTime = nowMs;
    const rawDt = Math.min(0.05, Math.max(0.001, (nowMs - this._lastTime) / 1000));
    this._lastTime = nowMs;

    const state = this.mechanic.getState();
    this._syncPlayerBreedCoat(state.breed);

    const timeSec = nowMs * 0.001;
    this._windUniform.value = timeSec;

    if (state.screen === "den") {
      if (this._denStudioVisible && this.denRenderer && this.denScene && this.denWolfRig) {
        this.setDenPlatform(state.equippedPlatform || "stone_runic");
        this.denWolfRig.root.position.set(0, 0, 0);
        this.denWolfRig.root.rotation.y = this._denYaw;
        if (this.denPlatformGroup) this.denPlatformGroup.rotation.y = this._denYaw;
        animateQuadrupedRig(this.denWolfRig, { speed: 0, time: timeSec, dt: rawDt });
        this.denCamera.position.set(0, 1.15, 3.85);
        this.denCamera.lookAt(0, 0.46, 0);
        this.denRenderer.render(this.denScene, this.denCamera);
      }
      return;
    }

    if (state.screen !== "play") {
      return;
    }

    this._ensureOpenWorldBuilt();
    this.applyWeather(state.weatherIndex);
    const p = state.player;
    this.renderer.setClearColor(this.scene.background, 1);
    const cameraTarget = new THREE.Vector3(p.x, p.y, p.z);
    const speedRatio = Math.min(1, p.speed / Math.max(1, p.moveSpeed));
    const feedbackState = this.cameraRig.update(rawDt, {
      targetPos: cameraTarget,
      speedRatio,
      isSprinting: p.isSprinting,
      isPouncing: p.pouncing,
      groundYFn: getTerrainHeight,
    });

    const simDt = !state.paused ? feedbackState.simDt : 0;
    if (simDt > 0) this.mechanic.step(simDt, nowMs);

    const updated = this.mechanic.getState();
    this._syncSceneEntities(updated, timeSec, rawDt);
    this._stepParticles(rawDt);
    this.riverMat.emissiveIntensity = 0.28 + Math.sin(timeSec * 1.8) * 0.08;
    this.renderer.render(this.scene, this.camera);
  }

  _syncSceneEntities(state, timeSec, dt) {
    const p = state.player;
    const playerRig = this._entityRigs.get("player");
    if (playerRig) {
      playerRig.root.position.set(p.x, p.y, p.z);
      playerRig.root.rotation.y = p.yaw;
      animateQuadrupedRig(playerRig, {
        speed: p.speed,
        time: timeSec,
        dt,
        resting: p.resting,
        howlTimer: p.howlTimer,
        pouncing: p.pouncing,
        biteAnim: p.biteAnimTimer,
      });

      this.furyRing.material.opacity = p.furyRemaining > 0 ? 0.35 + Math.sin(timeSec * 7) * 0.15 : 0;
      this.furyRing.rotation.z = timeSec * 1.2;

      if (p.isMoving && Math.random() < (p.isSprinting ? 0.35 : 0.12)) {
        const splash = distanceToRiver(p.x, p.z) < 6.2;
        this._spawnBurst(p.x, p.y + 0.08, p.z, splash ? 0x99d9ff : 0x7c7058, 1);
      }
    }

    for (const mate of state.pack) {
      const rig = this._entityRigs.get(mate.id);
      if (!rig) continue;
      rig.root.position.set(mate.x, mate.y, mate.z);
      rig.root.rotation.y = mate.yaw;
      animateQuadrupedRig(rig, { speed: mate.speed, time: timeSec + 0.4, dt });
    }

    for (const item of state.prey) {
      const rig = this._entityRigs.get(item.id);
      if (!rig) continue;
      rig.root.visible = item.alive;
      if (!item.alive) continue;
      rig.root.position.set(item.x, item.y, item.z);
      rig.root.rotation.y = item.yaw;
      animateQuadrupedRig(rig, { speed: item.speed, time: timeSec + item.x * 0.1, dt });
    }

    for (const rival of state.rivals) {
      const rig = this._entityRigs.get(rival.id);
      if (!rig) continue;
      rig.root.visible = rival.alive;
      if (!rival.alive) continue;
      rig.root.position.set(rival.x, rival.y, rival.z);
      rig.root.rotation.y = rival.yaw;
      animateQuadrupedRig(rig, { speed: rival.speed, time: timeSec + 0.7, dt });

      const tRing = this._telegraphRings.get(rival.id);
      if (tRing) {
        tRing.material.opacity = rival.aiState === "windup" ? 0.75 : 0;
        const pulse = 1 + Math.sin(timeSec * 18) * 0.18;
        tRing.scale.set(pulse, pulse, 1);
      }
    }

    for (const h of state.herbs) {
      const mesh = this._herbMeshes.get(h.id);
      if (mesh) {
        mesh.visible = h.active;
        mesh.rotation.y = timeSec * 0.7;
      }
    }

    // Active Healing Totem
    if (state.activeTotem) {
      this.totemGroup.visible = true;
      this.totemGroup.position.set(state.activeTotem.x, state.activeTotem.y, state.activeTotem.z);
      this.totemGroup.rotation.y = timeSec * 1.4;
    } else {
      this.totemGroup.visible = false;
    }

    // Domination Beacons
    const showBeacons = state.gameMode === "domination";
    for (const b of state.domination.beacons) {
      const entry = this._beaconMeshes.get(b.id);
      if (!entry) continue;
      entry.grp.visible = showBeacons;
      if (!showBeacons) continue;
      entry.spire.rotation.y = timeSec * 1.5;
      const colorHex = b.owner === "blue" ? 0x4cc9ff : b.owner === "red" ? 0xff4e5e : 0xd0d8e0;
      entry.ringMat.color.setHex(colorHex);
      entry.gemMat.color.setHex(colorHex);
      entry.gemMat.emissive.setHex(colorHex);
    }

    // Scent Marks
    const activeIds = new Set(state.scentMarks.map((m) => m.id));
    for (const [id, mesh] of this._scentMeshes) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this._scentMeshes.delete(id);
      }
    }
    for (const mark of state.scentMarks) {
      if (!this._scentMeshes.has(mark.id)) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.08, 1.35, 6),
          new THREE.MeshStandardMaterial({ color: 0xf0be59, emissive: 0xd99226, emissiveIntensity: 0.7 })
        );
        post.position.set(mark.x, mark.y + 0.65, mark.z);
        this.scene.add(post);
        this._scentMeshes.set(mark.id, post);
      }
    }
  }

  _stepParticles(dt) {
    for (let i = this._particles.length - 1; i >= 0; i--) {
      const pt = this._particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this._particles.splice(i, 1);
        continue;
      }
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.vy -= 7.5 * dt;
      pt.mesh.scale.setScalar(Math.max(0.2, pt.life / pt.maxLife));
    }

    for (let i = this._vfxRings.length - 1; i >= 0; i--) {
      const w = this._vfxRings[i];
      w.age += dt;
      if (w.age >= w.maxAge) {
        this.scene.remove(w.mesh);
        this._vfxRings.splice(i, 1);
        continue;
      }
      const p = w.age / w.maxAge;
      w.mesh.scale.setScalar(1 + p * w.expandScale);
      w.mesh.material.opacity = (1 - p) * 0.8;
    }

    for (let i = this._slashArcs.length - 1; i >= 0; i--) {
      const s = this._slashArcs[i];
      s.age += dt;
      if (s.age >= s.maxAge) {
        this.scene.remove(s.grp);
        this._slashArcs.splice(i, 1);
        continue;
      }
      const p = s.age / s.maxAge;
      s.grp.scale.setScalar(1 + p * 0.7);
      s.mat.opacity = 1 - p;
    }

    for (let i = this._lightningBolts.length - 1; i >= 0; i--) {
      const b = this._lightningBolts[i];
      b.age += dt;
      if (b.age >= b.maxAge) {
        this.scene.remove(b.mesh);
        this._lightningBolts.splice(i, 1);
        continue;
      }
      b.mesh.material.opacity = 1 - b.age / b.maxAge;
    }
  }
}
