import * as THREE from "three";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

const SHADOW_CAST = true;

function markShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = SHADOW_CAST;
      child.receiveShadow = true;
    }
  });
  return obj;
}

function makeFurMat(color, roughness = 0.84, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function createLegRig(matUpper, matPaw, upperLen, lowerLen, radius, pawColor) {
  const hip = new THREE.Group();
  const upper = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius, upperLen, 5, 10),
    matUpper
  );
  upper.position.y = -upperLen * 0.5;
  hip.add(upper);

  const knee = new THREE.Group();
  knee.position.y = -upperLen;
  const lower = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius * 0.72, lowerLen, 5, 8),
    matUpper
  );
  lower.position.y = -lowerLen * 0.5;
  knee.add(lower);

  const paw = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.95, 8, 6),
    new THREE.MeshStandardMaterial({ color: pawColor, roughness: 0.85 })
  );
  paw.scale.set(1.05, 0.58, 1.38);
  paw.position.set(0, -lowerLen - radius * 0.25, radius * 0.25);
  knee.add(paw);

  hip.add(knee);
  return { hip, knee, upperMesh: upper, lowerMesh: lower, pawMesh: paw };
}

export function buildWolfRig(options = {}) {
  const primary = options.primaryColor ?? 0x626b78;
  const secondary = options.secondaryColor ?? 0xd9dfe6;
  const dark = options.darkColor ?? 0x262b33;
  const eyeColor = options.eyeColor ?? 0xf4bd48;
  const scale = options.scale ?? 1.0;

  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.84;
  root.add(body);

  const matMain = makeFurMat(primary, 0.82);
  const matBelly = makeFurMat(secondary, 0.88);
  const matDark = makeFurMat(dark, 0.8);
  const matNose = new THREE.MeshStandardMaterial({ color: 0x151517, roughness: 0.35 });
  const matEye = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: eyeColor,
    emissiveIntensity: options.isRival ? 1.15 : 0.75,
    roughness: 0.25,
  });
  const matScar = new THREE.MeshStandardMaterial({
    color: options.auraColor || 0x4de3ff,
    emissive: options.auraColor || 0x4de3ff,
    emissiveIntensity: options.auraColor ? 0.9 : 0,
    transparent: true,
    opacity: options.auraColor ? 0.75 : 0,
  });

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.37, 14, 10), matMain);
  chest.scale.set(0.92, 1.02, 1.28);
  chest.position.set(0, 0.03, 0.32);
  body.add(chest);

  const ruff = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.5, 10), matBelly);
  ruff.rotation.x = Math.PI * 0.46;
  ruff.scale.set(0.92, 1.0, 0.88);
  ruff.position.set(0, 0.06, 0.46);
  body.add(ruff);

  const waist = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.54, 6, 12), matMain);
  waist.rotation.x = Math.PI * 0.5;
  waist.position.set(0, 0.01, -0.04);
  body.add(waist);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.62, 5, 10), matBelly);
  belly.rotation.x = Math.PI * 0.5;
  belly.position.set(0, -0.1, 0.05);
  body.add(belly);

  const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10), matMain);
  haunch.scale.set(0.9, 0.96, 1.18);
  haunch.position.set(0, 0.02, -0.4);
  body.add(haunch);

  const spineCrest = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.72, 4, 8), matDark);
  spineCrest.rotation.x = Math.PI * 0.5;
  spineCrest.position.set(0, 0.25, 0.06);
  body.add(spineCrest);

  // Subtle shoulder rune/scar strips (illuminated on Frost Wolf / Silver Alpha)
  for (const side of [-1, 1]) {
    const scar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.32), matScar);
    scar.position.set(side * 0.345, 0.09, 0.24);
    scar.rotation.z = side * 0.22;
    body.add(scar);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.2, 0.62);
  body.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.3, 6, 10), matMain);
  neck.rotation.x = 0.65;
  neck.position.set(0, 0.08, 0.12);
  headPivot.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), matMain);
  skull.scale.set(0.92, 0.88, 1.15);
  skull.position.set(0, 0.22, 0.3);
  headPivot.add(skull);

  const cheeks = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), matBelly);
  cheeks.scale.set(1.12, 0.72, 0.85);
  cheeks.position.set(0, 0.15, 0.28);
  headPivot.add(cheeks);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.135, 0.3, 10), matBelly);
  snout.rotation.x = Math.PI * 0.52;
  snout.position.set(0, 0.16, 0.52);
  headPivot.add(snout);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.24), matBelly);
  jaw.position.set(0, 0.1, 0.5);
  headPivot.add(jaw);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), matNose);
  nose.scale.set(1.1, 0.8, 0.9);
  nose.position.set(0, 0.175, 0.67);
  headPivot.add(nose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.21, 6), matDark);
    ear.position.set(side * 0.12, 0.39, 0.22);
    ear.rotation.z = -side * 0.18;
    ear.rotation.x = 0.12;
    headPivot.add(ear);

    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 5), matBelly);
    earInner.position.set(side * 0.12, 0.38, 0.25);
    earInner.rotation.copy(ear.rotation);
    headPivot.add(earInner);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), matEye);
    eye.position.set(side * 0.11, 0.25, 0.44);
    headPivot.add(eye);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.12, -0.62);
  body.add(tailPivot);

  const tailBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.38, 5, 8), matMain);
  tailBase.rotation.x = -0.82;
  tailBase.position.set(0, -0.1, -0.2);
  tailPivot.add(tailBase);

  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 8), matDark);
  tailTip.rotation.x = -Math.PI * 0.64;
  tailTip.position.set(0, -0.26, -0.44);
  tailPivot.add(tailTip);

  const fl = createLegRig(matMain, matBelly, 0.32, 0.3, 0.082, secondary);
  fl.hip.position.set(-0.2, -0.06, 0.38);
  const fr = createLegRig(matMain, matBelly, 0.32, 0.3, 0.082, secondary);
  fr.hip.position.set(0.2, -0.06, 0.38);
  const bl = createLegRig(matMain, matBelly, 0.34, 0.31, 0.09, secondary);
  bl.hip.position.set(-0.21, -0.04, -0.42);
  const br = createLegRig(matMain, matBelly, 0.34, 0.31, 0.09, secondary);
  br.hip.position.set(0.21, -0.04, -0.42);
  body.add(fl.hip, fr.hip, bl.hip, br.hip);

  root.scale.setScalar(scale);
  markShadows(root);

  return {
    root,
    body,
    headPivot,
    tailPivot,
    legs: { fl, fr, bl, br },
    baseBodyY: 0.84,
    materials: { matMain, matBelly, matDark, matEye, matScar },
  };
}

export function applyWolfBreedMaterials(rig, breed) {
  if (!rig || !rig.materials || !breed) return;
  const { matMain, matBelly, matDark, matEye, matScar } = rig.materials;
  matMain.color.setHex(breed.primary);
  matBelly.color.setHex(breed.secondary);
  matDark.color.setHex(breed.dark);
  matEye.color.setHex(breed.eye);
  matEye.emissive.setHex(breed.eye);
  if (breed.auraColor) {
    matScar.color.setHex(breed.auraColor);
    matScar.emissive.setHex(breed.auraColor);
    matScar.emissiveIntensity = 1.05;
    matScar.opacity = 0.85;
  } else {
    matScar.emissiveIntensity = 0;
    matScar.opacity = 0;
  }

  if (rig.customGlbRoot && breed.primary != null) {
    const blendTint = new THREE.Color(0xffffff).lerp(new THREE.Color(breed.primary), 0.34);
    rig.customGlbRoot.traverse((child) => {
      if (child.isMesh && child.material && child.material.color) {
        child.material.color.copy(blendTint);
        if (child.material.emissive) {
          if (breed.auraColor) {
            child.material.emissive.setHex(breed.auraColor);
            child.material.emissiveIntensity = 0.05;
          } else {
            child.material.emissive.setHex(0x000000);
            child.material.emissiveIntensity = 0;
          }
        }
      }
    });
  }
}

export function buildDeerRig() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.05;
  root.add(body);

  const matCoat = makeFurMat(0x9a643d, 0.82);
  const matBelly = makeFurMat(0xe5d7c4, 0.88);
  const matAntler = makeFurMat(0xd5c7ab, 0.65);
  const matDark = new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.5 });

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.72, 6, 12), matCoat);
  chest.rotation.x = Math.PI * 0.5;
  body.add(chest);

  const underbelly = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.62, 5, 10), matBelly);
  underbelly.rotation.x = Math.PI * 0.5;
  underbelly.position.set(0, -0.1, 0.02);
  body.add(underbelly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.16, 0.44);
  body.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.54, 10), matCoat);
  neck.rotation.x = 0.42;
  neck.position.set(0, 0.22, 0.12);
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), matCoat);
  head.scale.set(0.86, 0.88, 1.35);
  head.position.set(0, 0.48, 0.3);
  headPivot.add(head);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.19, 5), matCoat);
    ear.position.set(side * 0.13, 0.61, 0.21);
    ear.rotation.z = -side * 0.55;
    headPivot.add(ear);

    const antlerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.52, 6), matAntler);
    antlerStem.position.set(side * 0.12, 0.78, 0.22);
    antlerStem.rotation.z = -side * 0.35;
    antlerStem.rotation.x = -0.2;
    headPivot.add(antlerStem);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.08, -0.5);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), matBelly);
  tail.rotation.x = -Math.PI * 0.65;
  tailPivot.add(tail);
  body.add(tailPivot);

  const fl = createLegRig(matCoat, matDark, 0.42, 0.42, 0.058, 0x1b1714);
  fl.hip.position.set(-0.16, -0.08, 0.36);
  const fr = createLegRig(matCoat, matDark, 0.42, 0.42, 0.058, 0x1b1714);
  fr.hip.position.set(0.16, -0.08, 0.36);
  const bl = createLegRig(matCoat, matDark, 0.44, 0.44, 0.064, 0x1b1714);
  bl.hip.position.set(-0.17, -0.05, -0.36);
  const br = createLegRig(matCoat, matDark, 0.44, 0.44, 0.064, 0x1b1714);
  br.hip.position.set(0.17, -0.05, -0.36);
  body.add(fl.hip, fr.hip, bl.hip, br.hip);

  markShadows(root);
  return { root, body, headPivot, tailPivot, legs: { fl, fr, bl, br }, baseBodyY: 1.05 };
}

export function buildBoarRig() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.58;
  root.add(body);

  const matBristle = makeFurMat(0x46362c, 0.9);
  const matDark = makeFurMat(0x281e19, 0.92);
  const matTusk = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.35 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), matBristle);
  torso.scale.set(0.95, 0.96, 1.42);
  body.add(torso);

  const mane = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.56, 4, 8), matDark);
  mane.rotation.x = Math.PI * 0.5;
  mane.position.set(0, 0.28, 0.08);
  body.add(mane);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.02, 0.48);
  body.add(headPivot);

  const skull = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 9), matBristle);
  skull.rotation.x = Math.PI * 0.52;
  skull.position.set(0, 0.02, 0.16);
  headPivot.add(skull);

  for (const side of [-1, 1]) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.22, 6), matTusk);
    tusk.position.set(side * 0.11, 0.02, 0.33);
    tusk.rotation.z = -side * 0.45;
    tusk.rotation.x = 0.25;
    headPivot.add(tusk);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.1, -0.5);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 6), matDark);
  tail.rotation.x = -0.6;
  tailPivot.add(tail);
  body.add(tailPivot);

  const fl = createLegRig(matBristle, matDark, 0.2, 0.2, 0.068, 0x1a1512);
  fl.hip.position.set(-0.2, -0.08, 0.26);
  const fr = createLegRig(matBristle, matDark, 0.2, 0.2, 0.068, 0x1a1512);
  fr.hip.position.set(0.2, -0.08, 0.26);
  const bl = createLegRig(matBristle, matDark, 0.21, 0.21, 0.072, 0x1a1512);
  bl.hip.position.set(-0.2, -0.08, -0.26);
  const br = createLegRig(matBristle, matDark, 0.21, 0.21, 0.072, 0x1a1512);
  br.hip.position.set(0.2, -0.08, -0.26);
  body.add(fl.hip, fr.hip, bl.hip, br.hip);

  markShadows(root);
  return { root, body, headPivot, tailPivot, legs: { fl, fr, bl, br }, baseBodyY: 0.58 };
}

export function buildHareRig() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.24;
  root.add(body);

  const matFur = makeFurMat(0x8a7968, 0.88);
  const matCream = makeFurMat(0xe7dfd2, 0.9);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), matFur);
  torso.scale.set(0.86, 0.92, 1.35);
  body.add(torso);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.1, 0.18);
  body.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), matFur);
  headPivot.add(head);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.19, 4, 6), matFur);
    ear.position.set(side * 0.05, 0.22, 0.02);
    ear.rotation.z = -side * 0.14;
    headPivot.add(ear);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.02, -0.21);
  tailPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 6), matCream));
  body.add(tailPivot);

  const fl = createLegRig(matFur, matCream, 0.1, 0.09, 0.032, 0xd8cfc2);
  fl.hip.position.set(-0.08, -0.05, 0.13);
  const fr = createLegRig(matFur, matCream, 0.1, 0.09, 0.032, 0xd8cfc2);
  fr.hip.position.set(0.08, -0.05, 0.13);
  const bl = createLegRig(matFur, matCream, 0.12, 0.11, 0.042, 0xd8cfc2);
  bl.hip.position.set(-0.1, -0.05, -0.13);
  const br = createLegRig(matFur, matCream, 0.12, 0.11, 0.042, 0xd8cfc2);
  br.hip.position.set(0.1, -0.05, -0.13);
  body.add(fl.hip, fr.hip, bl.hip, br.hip);

  markShadows(root);
  return { root, body, headPivot, tailPivot, legs: { fl, fr, bl, br }, baseBodyY: 0.24 };
}

export function buildBisonRig() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.18;
  root.add(body);

  const matShag = makeFurMat(0x412c1d, 0.92);
  const matRear = makeFurMat(0x573f2d, 0.88);
  const matHorn = new THREE.MeshStandardMaterial({ color: 0xe6dcc5, roughness: 0.35 });

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.64, 12, 10), matShag);
  hump.scale.set(0.95, 1.12, 1.15);
  hump.position.set(0, 0.18, 0.42);
  body.add(hump);

  const rear = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.72, 6, 10), matRear);
  rear.rotation.x = Math.PI * 0.5;
  rear.position.set(0, 0.0, -0.25);
  body.add(rear);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, -0.02, 0.88);
  body.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), matShag);
  head.scale.set(1.0, 1.08, 1.05);
  head.position.set(0, 0, 0.16);
  headPivot.add(head);

  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.38, 7), matHorn);
    horn.position.set(side * 0.34, 0.24, 0.14);
    horn.rotation.z = -side * 0.8;
    horn.rotation.x = 0.35;
    headPivot.add(horn);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.1, -0.78);
  tailPivot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 5), matRear));
  body.add(tailPivot);

  const fl = createLegRig(matShag, matRear, 0.46, 0.42, 0.13, 0x1c1713);
  fl.hip.position.set(-0.34, -0.18, 0.46);
  const fr = createLegRig(matShag, matRear, 0.46, 0.42, 0.13, 0x1c1713);
  fr.hip.position.set(0.34, -0.18, 0.46);
  const bl = createLegRig(matRear, matRear, 0.48, 0.42, 0.12, 0x1c1713);
  bl.hip.position.set(-0.32, -0.15, -0.5);
  const br = createLegRig(matRear, matRear, 0.48, 0.42, 0.12, 0x1c1713);
  br.hip.position.set(0.32, -0.15, -0.5);
  body.add(fl.hip, fr.hip, bl.hip, br.hip);

  markShadows(root);
  return { root, body, headPivot, tailPivot, legs: { fl, fr, bl, br }, baseBodyY: 1.18 };
}

export function buildBearRig() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.05;
  root.add(body);

  const matFur = makeFurMat(0x523926, 0.9);
  const matMuzzle = makeFurMat(0x826045, 0.85);
  const matDark = makeFurMat(0x281c12, 0.9);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 0.92, 7, 12), matFur);
  torso.rotation.x = Math.PI * 0.5;
  body.add(torso);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.22, 0.72);
  body.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 11, 9), matFur);
  head.position.set(0, 0.04, 0.2);
  headPivot.add(head);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.26, 8), matMuzzle);
  snout.rotation.x = Math.PI * 0.5;
  snout.position.set(0, -0.02, 0.46);
  headPivot.add(snout);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), matDark);
    ear.position.set(side * 0.22, 0.28, 0.12);
    headPivot.add(ear);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.1, -0.74);
  tailPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), matFur));
  body.add(tailPivot);

  const fl = createLegRig(matFur, matDark, 0.42, 0.36, 0.15, 0x1c140e);
  fl.hip.position.set(-0.34, -0.14, 0.45);
  const fr = createLegRig(matFur, matDark, 0.42, 0.36, 0.15, 0x1c140e);
  fr.hip.position.set(0.34, -0.14, 0.45);
  const bl = createLegRig(matFur, matDark, 0.44, 0.36, 0.15, 0x1c140e);
  bl.hip.position.set(-0.34, -0.14, -0.45);
  const br = createLegRig(matFur, matDark, 0.44, 0.36, 0.15, 0x1c140e);
  br.hip.position.set(0.34, -0.14, -0.45);
  body.add(fl.hip, fr.hip, bl.hip, br.hip);

  markShadows(root);
  return { root, body, headPivot, tailPivot, legs: { fl, fr, bl, br }, baseBodyY: 1.05 };
}

let _manifestPromise = null;
const _glbTemplateCache = new Map();

async function getCreatureGlbManifestSet() {
  if (_manifestPromise) return _manifestPromise;
  _manifestPromise = (async () => {
    const paths = new Set();
    try {
      const resp = await fetch("assets/manifest.json");
      if (!resp.ok) return paths;
      const text = await resp.text();
      const matches = text.match(/models\/creatures\/[a-zA-Z0-9_-]+\.glb/g);
      if (matches) matches.forEach((m) => paths.add(m));
    } catch {
      // Ignore
    }
    return paths;
  })();
  return _manifestPromise;
}

const CREATURE_BONE_PROFILES = {
  wolf: {
    neck: ["bone_8", "bone_9", "bone_10"],
    head: ["bone_11"],
    tail: ["bone_38", "bone_39", "bone_40"],
    pitchAxis: "x",
    pitchSign: 1,
  },
  bear: {
    neck: ["bone_19"],
    head: ["bone_20"],
    tail: ["bone_27", "bone_28"],
    pitchAxis: "x",
    pitchSign: 1,
  },
  deer: {
    neck: ["bone_4", "bone_5", "bone_6"],
    head: ["bone_7"],
    tail: ["bone_45"],
    pitchAxis: "z",
    pitchSign: -1,
  },
};

const _tmpDeltaQ = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();

function applyCreatureNeckAndTailMotion(rig, params) {
  const {
    speed = 0,
    time = 0,
    resting = false,
    howlTimer = 0,
    biteAnim = 0,
    aiState = "idle",
    isDen = false,
    phase = 0,
    lookYaw = 0,
  } = params;
  const ctrl = rig.boneControllers;
  if (!ctrl) return;

  let pitch = 0;
  let yaw = 0;

  if (ctrl.isWolf) {
    // Keep wolf neck rotation strictly stopped (zero yaw rotation in Den or world); only vertical pitch for howl/bite
    if (isDen) {
      pitch = 0;
      yaw = 0;
    } else if (howlTimer > 0) {
      pitch = -0.48;
      yaw = 0;
    } else if (biteAnim > 0) {
      pitch = Math.sin(biteAnim * 22) * 0.22;
      yaw = 0;
    } else {
      pitch = 0;
      yaw = 0;
    }
  } else {
    pitch = Math.sin(time * 1.9 + phase) * 0.038;
    if (howlTimer > 0) {
      pitch = -0.52;
      yaw = Math.sin(time * 3.4) * 0.08;
    } else if (biteAnim > 0) {
      pitch = Math.sin(biteAnim * 22) * 0.24;
      yaw = Math.sin(biteAnim * 16) * 0.1;
    } else if (resting) {
      pitch = 0.22 + Math.sin(time * 1.2 + phase) * 0.03;
      yaw = Math.sin(time * 0.55 + phase) * 0.08;
    } else if (aiState === "graze" && speed <= 2.4) {
      pitch = 0.26 + Math.sin(time * 2.2 + phase) * 0.075;
      yaw = Math.sin(time * 0.9 + phase) * 0.16;
    } else if (aiState === "chase" || aiState === "charge" || aiState === "windup") {
      pitch = 0.1 + Math.sin(time * 8 + phase) * 0.04;
      yaw = THREE.MathUtils.clamp(lookYaw, -0.35, 0.35);
    } else if (speed > 0.35) {
      const gaitFreq = speed > 6.5 ? 11.5 : 6.8;
      pitch = Math.sin(time * gaitFreq + phase) * 0.055;
      yaw = THREE.MathUtils.clamp(lookYaw, -0.32, 0.32) + Math.sin(time * 2.1 + phase) * 0.045;
    } else if (isDen) {
      pitch = 0;
      yaw = 0;
    } else {
      yaw = Math.sin(time * 0.85 + phase) * 0.16 + THREE.MathUtils.clamp(lookYaw, -0.28, 0.28);
    }
  }

  const neckCount = ctrl.neck.length;
  const totalChain = neckCount + ctrl.head.length;
  if (totalChain > 0 && (pitch !== 0 || yaw !== 0)) {
    const pSign = ctrl.pitchSign;
    for (let i = 0; i < neckCount; i++) {
      const b = ctrl.neck[i];
      const wPitch = (pitch * pSign) / Math.max(1.2, totalChain * 0.85);
      const wYaw = yaw / Math.max(1.2, totalChain * 0.9);
      if (ctrl.pitchAxis === "z") _tmpEuler.set(0, wYaw, wPitch, "YXZ");
      else _tmpEuler.set(wPitch, wYaw, 0, "YXZ");
      _tmpDeltaQ.setFromEuler(_tmpEuler);
      b.quaternion.multiply(_tmpDeltaQ);
    }
    for (let i = 0; i < ctrl.head.length; i++) {
      const b = ctrl.head[i];
      const hPitch = pitch * pSign * 0.42;
      const hYaw = yaw * 0.5;
      if (ctrl.pitchAxis === "z") _tmpEuler.set(0, hYaw, hPitch, "YXZ");
      else _tmpEuler.set(hPitch, hYaw, 0, "YXZ");
      _tmpDeltaQ.setFromEuler(_tmpEuler);
      b.quaternion.multiply(_tmpDeltaQ);
    }
  }

  const tailWag = Math.sin(time * (speed > 0.35 ? 7.2 : 2.6) + phase) * (howlTimer > 0 ? 0.22 : 0.14);
  for (let i = 0; i < ctrl.tail.length; i++) {
    const tb = ctrl.tail[i];
    _tmpEuler.set(0, tailWag * (0.45 + i * 0.22), 0, "YXZ");
    _tmpDeltaQ.setFromEuler(_tmpEuler);
    tb.quaternion.multiply(_tmpDeltaQ);
  }
}

export async function tryLoadCustomCreatureGlb(gltfLoader, key, targetHeight = 1.15) {
  if (!gltfLoader) return null;
  const relPath = `models/creatures/${key}.glb`;
  try {
    const available = await getCreatureGlbManifestSet();
    if (!available.has(relPath)) return null;

    if (!_glbTemplateCache.has(relPath)) {
      _glbTemplateCache.set(
        relPath,
        gltfLoader.loadAsync(`assets/${relPath}`).catch((err) => {
          _glbTemplateCache.delete(relPath);
          throw err;
        })
      );
    }
    const gltf = await _glbTemplateCache.get(relPath);
    const cloned = SkeletonUtils.clone(gltf.scene);

    // Clone materials per entity so breed/rival tinting stays independent
    cloned.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material = Array.isArray(child.material)
          ? child.material.map((m) => m.clone())
          : child.material.clone();
      }
    });

    // Align +X-facing quadrupeds onto Three.js +Z forward axis
    const rawBox = new THREE.Box3().setFromObject(cloned);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    if (rawSize.x > rawSize.z * 1.15) {
      cloned.rotation.y = -Math.PI * 0.5;
    }

    const wrapper = new THREE.Group();
    wrapper.add(cloned);
    wrapper.updateMatrixWorld(true);

    const orientedBox = new THREE.Box3().setFromObject(wrapper);
    const size = new THREE.Vector3();
    orientedBox.getSize(size);
    if (size.y > 0.01) {
      wrapper.scale.setScalar(targetHeight / size.y);
      wrapper.updateMatrixWorld(true);
    }

    const postBox = new THREE.Box3().setFromObject(wrapper);
    wrapper.position.y -= postBox.min.y;
    markShadows(wrapper);

    const profile = CREATURE_BONE_PROFILES[key];
    let boneControllers = null;
    if (profile) {
      const neck = profile.neck.map((n) => cloned.getObjectByName(n)).filter(Boolean);
      const head = profile.head.map((n) => cloned.getObjectByName(n)).filter(Boolean);
      const tail = profile.tail.map((n) => cloned.getObjectByName(n)).filter(Boolean);
      if (neck.length || head.length || tail.length) {
        boneControllers = {
          isWolf: key === "wolf",
          neck,
          head,
          tail,
          pitchAxis: profile.pitchAxis,
          pitchSign: profile.pitchSign,
        };
      }
    }

    const mixer = gltf.animations && gltf.animations.length ? new THREE.AnimationMixer(cloned) : null;
    const actions = {};
    if (mixer) {
      for (const clip of gltf.animations) {
        actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
      }
    }
    const initialName = actions.idle ? "idle" : Object.keys(actions)[0] || null;
    if (initialName && actions[initialName]) {
      actions[initialName].play();
      mixer.update(0);
    }

    return { customGlbRoot: wrapper, mixer, actions, activeActionName: initialName, boneControllers };
  } catch {
    return null;
  }
}

export function animateQuadrupedRig(rig, params = {}) {
  const {
    speed = 0,
    time = 0,
    dt = 0,
    resting = false,
    howlTimer = 0,
    pouncing = false,
    biteAnim = 0,
    aiState = "idle",
    isDen = false,
    phase: entityPhase = 0,
    lookYaw = 0,
  } = params;
  if (!rig) return;
  if (rig.customGlbRoot) {
    const actions = rig.actions || {};
    let nextName = "idle";
    if (pouncing && actions.jump) nextName = "jump";
    else if (speed > 6.5 && actions.run) nextName = "run";
    else if (speed > 0.35 && actions.walk) nextName = "walk";
    else if (speed > 0.35 && actions.run) nextName = "run";

    if (!actions[nextName]) {
      nextName = actions.idle ? "idle" : Object.keys(actions)[0] || null;
    }

    if (nextName && nextName !== rig.activeActionName && actions[nextName]) {
      const prevAction = rig.activeActionName ? actions[rig.activeActionName] : null;
      const nextAction = actions[nextName];
      nextAction.reset();
      nextAction.setEffectiveWeight(1);
      nextAction.play();
      if (prevAction && prevAction !== nextAction) {
        prevAction.crossFadeTo(nextAction, 0.18, true);
      }
      rig.activeActionName = nextName;
    }

    const curAction = rig.activeActionName ? actions[rig.activeActionName] : null;
    if (curAction) {
      if (rig.activeActionName === "walk") {
        curAction.timeScale = Math.max(0.75, Math.min(1.8, speed * 0.24));
      } else if (rig.activeActionName === "run") {
        curAction.timeScale = Math.max(0.85, Math.min(1.65, speed * 0.12));
      } else {
        curAction.timeScale = resting ? 0.45 : 1.0;
      }
    }

    if (rig.mixer && dt > 0) {
      rig.mixer.update(dt);
    }
    applyCreatureNeckAndTailMotion(rig, {
      speed,
      time,
      resting,
      howlTimer,
      biteAnim,
      aiState,
      isDen,
      phase: entityPhase,
      lookYaw,
    });

    // Subtle procedural pose accents for howl, bite, and rest
    const baseTilt = howlTimer > 0 ? -0.18 : biteAnim > 0 ? Math.sin(biteAnim * 22) * 0.1 : resting ? 0.08 : 0;
    rig.customGlbRoot.rotation.x = THREE.MathUtils.lerp(rig.customGlbRoot.rotation.x, baseTilt, 0.22);
    return;
  }
  const { body, headPivot, tailPivot, legs, baseBodyY } = rig;

  if (resting) {
    body.position.y = baseBodyY * 0.45;
    body.rotation.x = 0;
    headPivot.rotation.x = 0.28;
    headPivot.rotation.y = Math.sin(time * 0.6 + entityPhase) * 0.1;
    tailPivot.rotation.y = Math.sin(time * 2.2) * 0.14;
    legs.fl.hip.rotation.x = -1.15;
    legs.fr.hip.rotation.x = -1.15;
    legs.bl.hip.rotation.x = 1.1;
    legs.br.hip.rotation.x = 1.1;
    return;
  }

  const phase = time * Math.max(4, speed * 1.45);
  const stride = Math.min(0.68, speed * 0.075);

  if (pouncing) {
    body.position.y = baseBodyY + 0.35;
    body.rotation.x = -0.18;
    legs.fl.hip.rotation.x = 0.85;
    legs.fr.hip.rotation.x = 0.85;
    legs.bl.hip.rotation.x = -0.85;
    legs.br.hip.rotation.x = -0.85;
  } else if (speed > 0.35) {
    body.position.y = baseBodyY + Math.abs(Math.sin(phase)) * (stride * 0.22);
    body.rotation.x = Math.cos(phase) * stride * 0.08;
    legs.fl.hip.rotation.x = Math.sin(phase) * stride;
    legs.fr.hip.rotation.x = Math.sin(phase + Math.PI) * stride;
    legs.bl.hip.rotation.x = Math.sin(phase + Math.PI * 0.85) * stride;
    legs.br.hip.rotation.x = Math.sin(phase + Math.PI * 1.85) * stride;

    legs.fl.knee.rotation.x = Math.max(0, -Math.cos(phase) * 0.55);
    legs.fr.knee.rotation.x = Math.max(0, -Math.cos(phase + Math.PI) * 0.55);
    legs.bl.knee.rotation.x = Math.max(0, -Math.cos(phase + Math.PI) * 0.45);
    legs.br.knee.rotation.x = Math.max(0, -Math.cos(phase) * 0.45);
  } else {
    body.position.y = baseBodyY + Math.sin(time * 2.2) * 0.018;
    body.rotation.x = 0;
    legs.fl.hip.rotation.x = 0;
    legs.fr.hip.rotation.x = 0;
    legs.bl.hip.rotation.x = 0;
    legs.br.hip.rotation.x = 0;
    legs.fl.knee.rotation.x = 0;
    legs.fr.knee.rotation.x = 0;
    legs.bl.knee.rotation.x = 0;
    legs.br.knee.rotation.x = 0;
  }

  if (howlTimer > 0) {
    headPivot.rotation.x = -0.78;
    headPivot.rotation.y = Math.sin(time * 3.4) * 0.1;
    tailPivot.rotation.y = Math.sin(time * 7) * 0.25;
  } else if (biteAnim > 0) {
    headPivot.rotation.x = Math.sin(biteAnim * 22) * 0.32;
    headPivot.rotation.y = Math.sin(biteAnim * 14) * 0.12;
    tailPivot.rotation.y = Math.sin(time * 9) * 0.3;
  } else if (aiState === "graze" && speed <= 2.4) {
    headPivot.rotation.x = 0.28 + Math.sin(time * 2.2 + entityPhase) * 0.08;
    headPivot.rotation.y = Math.sin(time * 0.9 + entityPhase) * 0.22;
    tailPivot.rotation.y = Math.sin(time * 3.2 + entityPhase) * 0.2;
  } else {
    headPivot.rotation.x = isDen ? 0 : Math.sin(time * 1.8 + entityPhase) * 0.055;
    headPivot.rotation.y = isDen
      ? 0
      : Math.sin(time * 0.95 + entityPhase) * 0.18 + THREE.MathUtils.clamp(lookYaw, -0.3, 0.3);
    tailPivot.rotation.y = Math.sin(time * (speed > 0.3 ? 6 : 2.8) + entityPhase) * 0.22;
  }
}
