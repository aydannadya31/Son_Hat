import * as THREE from 'three';
import {
  AMMO_DEFS,
  ATTACHMENT_DEFS,
  CONSUMABLE_DEFS,
  type InventoryItem,
  getTierColorHex,
} from '../inventory';
import type { EnemyVisual } from './characters';

type TrackFn = <T extends { dispose: () => void }>(item: T) => T;

export interface OriginalGroundLootVisual {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  ringMesh: THREE.Mesh;
  dispose: () => void;
}

/**
 * Builds an authentic, recognizable composite 3D model for every dropped item on the ground
 * (distinct 3D weapons, helmet, armored vest, rucksack, shield core, medkit, bandages,
 * energy drink can, adrenaline syringe, battery pack, ammo mags/shells, and weapon attachments).
 * Never uses generic loot boxes!
 */
export function createOriginalGroundLootVisual(
  item: InventoryItem,
  isAirdrop: boolean,
): OriginalGroundLootVisual {
  const disposables: Array<{ dispose: () => void }> = [];
  const t = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const group = new THREE.Group();
  const tierHex = isAirdrop ? 0xfbbf24 : getTierColorHex(item.tier);

  // Subtle ground highlight ring (makes real 3D equipment easy to spot on any terrain)
  const ringMat = t(
    new THREE.MeshBasicMaterial({
      color: tierHex,
      transparent: true,
      opacity: isAirdrop ? 0.92 : 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const ringMesh = new THREE.Mesh(
    t(new THREE.RingGeometry(0.42, isAirdrop ? 0.66 : 0.54, 24)).rotateX(-Math.PI / 2),
    ringMat,
  );
  ringMesh.position.y = 0.04;
  group.add(ringMesh);

  if (isAirdrop) {
    const beamMat = t(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const beam = new THREE.Mesh(t(new THREE.CylinderGeometry(0.16, 0.36, 11, 14, 1, true)), beamMat);
    beam.position.y = 5.5;
    group.add(beam);
  }

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.44;
  group.add(bodyGroup);

  // Shared per-item calibrated PBR materials
  const gunmetalMat = t(
    new THREE.MeshStandardMaterial({
      color: 0x2a3342,
      roughness: 0.34,
      metalness: 0.72,
    }),
  );
  const darkPolymerMat = t(
    new THREE.MeshStandardMaterial({
      color: 0x1b2230,
      roughness: 0.62,
      metalness: 0.25,
    }),
  );
  const ceramicLightMat = t(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.32,
      metalness: 0.16,
    }),
  );
  const tierPaintMat = t(
    new THREE.MeshStandardMaterial({
      color: item.tier === 3 ? 0xd99a26 : item.tier === 2 ? 0x2d6cb5 : 0x5c6b7f,
      roughness: 0.36,
      metalness: 0.38,
    }),
  );
  const glowAccentHex =
    item.category === 'consumable' && item.consumableKind
      ? CONSUMABLE_DEFS[item.consumableKind].accentHex
      : item.category === 'ammo' && item.ammoType
        ? AMMO_DEFS[item.ammoType].accentHex
        : item.category === 'attachment' && item.attachmentId
          ? ATTACHMENT_DEFS[item.attachmentId].accentHex
          : tierHex;
  const glowMat = t(
    new THREE.MeshStandardMaterial({
      color: glowAccentHex,
      emissive: glowAccentHex,
      emissiveIntensity: 1.55,
      roughness: 0.22,
      metalness: 0.2,
    }),
  );

  // ---- 1. ORIGINAL 3D WEAPON SILHOUETTES ----
  if (item.category === 'weapon') {
    const wGroup = new THREE.Group();
    wGroup.rotation.z = 0.14; // subtle tactical display cant
    bodyGroup.add(wGroup);

    const wId = item.weaponId || 'ar_pulse';
    if (wId === 'dmr_sniper') {
      // S-44 Long-Barrel Scoped Sniper Rifle
      const receiver = new THREE.Mesh(t(new THREE.BoxGeometry(0.11, 0.14, 0.56)), gunmetalMat);
      wGroup.add(receiver);
      const stock = new THREE.Mesh(t(new THREE.BoxGeometry(0.09, 0.15, 0.34)), darkPolymerMat);
      stock.position.set(0, -0.02, 0.42);
      wGroup.add(stock);
      const cheekRest = new THREE.Mesh(t(new THREE.BoxGeometry(0.1, 0.05, 0.18)), tierPaintMat);
      cheekRest.position.set(0, 0.075, 0.38);
      wGroup.add(cheekRest);
      const barrel = new THREE.Mesh(
        t(new THREE.CylinderGeometry(0.028, 0.036, 0.72, 10)).rotateX(Math.PI / 2),
        gunmetalMat,
      );
      barrel.position.set(0, 0.02, -0.58);
      wGroup.add(barrel);
      const muzzleBrake = new THREE.Mesh(t(new THREE.BoxGeometry(0.07, 0.06, 0.14)), darkPolymerMat);
      muzzleBrake.position.set(0, 0.02, -0.94);
      wGroup.add(muzzleBrake);
      const scopeTube = new THREE.Mesh(
        t(new THREE.CylinderGeometry(0.044, 0.04, 0.38, 12)).rotateX(Math.PI / 2),
        darkPolymerMat,
      );
      scopeTube.position.set(0, 0.15, -0.04);
      wGroup.add(scopeTube);
      const scopeLens = new THREE.Mesh(
        t(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 10)).rotateX(Math.PI / 2),
        glowMat,
      );
      scopeLens.position.set(0, 0.15, -0.23);
      wGroup.add(scopeLens);
      const mag = new THREE.Mesh(t(new THREE.BoxGeometry(0.07, 0.19, 0.11)), darkPolymerMat);
      mag.position.set(0, -0.14, -0.04);
      mag.rotation.x = -0.16;
      wGroup.add(mag);
      const grip = new THREE.Mesh(t(new THREE.BoxGeometry(0.065, 0.15, 0.08)), darkPolymerMat);
      grip.position.set(0, -0.12, 0.18);
      grip.rotation.x = 0.28;
      wGroup.add(grip);
      const railGlow = new THREE.Mesh(t(new THREE.BoxGeometry(0.12, 0.028, 0.44)), glowMat);
      railGlow.position.set(0, 0.02, -0.16);
      wGroup.add(railGlow);
    } else if (wId === 'shotgun_scatter') {
      // V-90 Heavy Tactical Pump Shotgun
      const receiver = new THREE.Mesh(t(new THREE.BoxGeometry(0.14, 0.16, 0.48)), gunmetalMat);
      wGroup.add(receiver);
      const stock = new THREE.Mesh(t(new THREE.BoxGeometry(0.11, 0.17, 0.32)), darkPolymerMat);
      stock.position.set(0, -0.04, 0.36);
      stock.rotation.x = -0.12;
      wGroup.add(stock);
      const topBarrel = new THREE.Mesh(
        t(new THREE.CylinderGeometry(0.042, 0.046, 0.56, 10)).rotateX(Math.PI / 2),
        gunmetalMat,
      );
      topBarrel.position.set(0, 0.04, -0.46);
      wGroup.add(topBarrel);
      const underTube = new THREE.Mesh(
        t(new THREE.CylinderGeometry(0.036, 0.036, 0.5, 10)).rotateX(Math.PI / 2),
        darkPolymerMat,
      );
      underTube.position.set(0, -0.045, -0.42);
      wGroup.add(underTube);
      const pumpGrip = new THREE.Mesh(t(new THREE.BoxGeometry(0.14, 0.11, 0.24)), tierPaintMat);
      pumpGrip.position.set(0, -0.05, -0.42);
      wGroup.add(pumpGrip);
      const shellGlow = new THREE.Mesh(t(new THREE.BoxGeometry(0.15, 0.05, 0.14)), glowMat);
      shellGlow.position.set(0, 0.02, -0.04);
      wGroup.add(shellGlow);
    } else if (wId === 'smg_rapid') {
      // MP-X Compact Rapid SMG
      const receiver = new THREE.Mesh(t(new THREE.BoxGeometry(0.12, 0.15, 0.42)), gunmetalMat);
      wGroup.add(receiver);
      const shroud = new THREE.Mesh(t(new THREE.BoxGeometry(0.135, 0.075, 0.28)), tierPaintMat);
      shroud.position.set(0, 0.05, -0.05);
      wGroup.add(shroud);
      const barrel = new THREE.Mesh(
        t(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 10)).rotateX(Math.PI / 2),
        darkPolymerMat,
      );
      barrel.position.set(0, 0.02, -0.3);
      wGroup.add(barrel);
      const stickMag = new THREE.Mesh(t(new THREE.BoxGeometry(0.055, 0.3, 0.07)), darkPolymerMat);
      stickMag.position.set(0, -0.2, -0.09);
      stickMag.rotation.x = -0.18;
      wGroup.add(stickMag);
      const foregrip = new THREE.Mesh(t(new THREE.BoxGeometry(0.055, 0.14, 0.06)), darkPolymerMat);
      foregrip.position.set(0, -0.12, -0.22);
      wGroup.add(foregrip);
      const wireStock = new THREE.Mesh(t(new THREE.BoxGeometry(0.08, 0.12, 0.2)), gunmetalMat);
      wireStock.position.set(0, -0.01, 0.28);
      wGroup.add(wireStock);
      const coil = new THREE.Mesh(t(new THREE.BoxGeometry(0.13, 0.035, 0.24)), glowMat);
      coil.position.set(0, 0.01, -0.1);
      wGroup.add(coil);
    } else {
      // MK-07 Sci-Fi Pulse Assault Rifle
      const receiver = new THREE.Mesh(t(new THREE.BoxGeometry(0.12, 0.16, 0.56)), gunmetalMat);
      wGroup.add(receiver);
      const topShroud = new THREE.Mesh(t(new THREE.BoxGeometry(0.14, 0.09, 0.36)), ceramicLightMat);
      topShroud.position.set(0, 0.06, -0.08);
      wGroup.add(topShroud);
      const stock = new THREE.Mesh(t(new THREE.BoxGeometry(0.1, 0.15, 0.26)), darkPolymerMat);
      stock.position.set(0, -0.02, 0.36);
      wGroup.add(stock);
      const barrel = new THREE.Mesh(
        t(new THREE.CylinderGeometry(0.036, 0.044, 0.36, 10)).rotateX(Math.PI / 2),
        gunmetalMat,
      );
      barrel.position.set(0, 0.01, -0.44);
      wGroup.add(barrel);
      const mag = new THREE.Mesh(t(new THREE.BoxGeometry(0.075, 0.24, 0.11)), darkPolymerMat);
      mag.position.set(0, -0.16, -0.08);
      mag.rotation.x = -0.22;
      wGroup.add(mag);
      const grip = new THREE.Mesh(t(new THREE.BoxGeometry(0.065, 0.16, 0.08)), darkPolymerMat);
      grip.position.set(0, -0.13, 0.14);
      grip.rotation.x = 0.25;
      wGroup.add(grip);
      const coil = new THREE.Mesh(t(new THREE.BoxGeometry(0.145, 0.04, 0.32)), glowMat);
      coil.position.set(0, 0.01, -0.15);
      wGroup.add(coil);
    }
  } else if (item.category === 'helmet') {
    // ---- 2. ORIGINAL 3D TACTICAL COMBAT HELMET ----
    const dome = new THREE.Mesh(
      t(new THREE.SphereGeometry(0.27, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.64)),
      tierPaintMat,
    );
    dome.position.y = 0.02;
    dome.scale.set(1.0, 0.96, 1.08);
    bodyGroup.add(dome);

    const lowerRim = new THREE.Mesh(t(new THREE.CylinderGeometry(0.24, 0.26, 0.12, 16)), darkPolymerMat);
    lowerRim.position.set(0, -0.07, 0.03);
    bodyGroup.add(lowerRim);

    const visor = new THREE.Mesh(
      t(new THREE.CylinderGeometry(0.275, 0.265, 0.12, 16, 1, true, -Math.PI * 0.34, Math.PI * 0.68)),
      glowMat,
    );
    visor.position.set(0, 0.01, -0.01);
    visor.rotation.y = Math.PI;
    bodyGroup.add(visor);

    const peak = new THREE.Mesh(t(new THREE.BoxGeometry(0.32, 0.04, 0.14)), darkPolymerMat);
    peak.position.set(0, 0.1, -0.23);
    peak.rotation.x = 0.16;
    bodyGroup.add(peak);

    for (const sx of [-0.25, 0.25]) {
      const earPod = new THREE.Mesh(
        t(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 12)).rotateZ(Math.PI / 2),
        gunmetalMat,
      );
      earPod.position.set(sx, -0.03, 0.02);
      bodyGroup.add(earPod);
    }
  } else if (item.category === 'vest') {
    // ---- 3. ORIGINAL 3D BALLISTIC PLATE CARRIER VEST ----
    const vestCore = new THREE.Mesh(t(new THREE.BoxGeometry(0.46, 0.44, 0.22)), darkPolymerMat);
    bodyGroup.add(vestCore);

    const frontPlate = new THREE.Mesh(t(new THREE.BoxGeometry(0.34, 0.34, 0.07)), tierPaintMat);
    frontPlate.position.set(0, 0.02, -0.125);
    bodyGroup.add(frontPlate);

    const backPlate = new THREE.Mesh(t(new THREE.BoxGeometry(0.34, 0.34, 0.07)), tierPaintMat);
    backPlate.position.set(0, 0.02, 0.125);
    bodyGroup.add(backPlate);

    // Shoulder straps
    for (const sx of [-0.15, 0.15]) {
      const strap = new THREE.Mesh(t(new THREE.BoxGeometry(0.09, 0.14, 0.24)), gunmetalMat);
      strap.position.set(sx, 0.25, 0);
      bodyGroup.add(strap);
    }
    // Front tactical mag pouches
    for (const px of [-0.1, 0, 0.1]) {
      const pouch = new THREE.Mesh(t(new THREE.BoxGeometry(0.08, 0.13, 0.06)), gunmetalMat);
      pouch.position.set(px, -0.09, -0.16);
      bodyGroup.add(pouch);
    }
    // Glowing armor tier chest badge
    const badge = new THREE.Mesh(t(new THREE.BoxGeometry(0.18, 0.045, 0.02)), glowMat);
    badge.position.set(0, 0.12, -0.165);
    bodyGroup.add(badge);
  } else if (item.category === 'backpack') {
    // ---- 4. ORIGINAL 3D MILITARY TACTICAL RUCKSACK ----
    const mainPack = new THREE.Mesh(t(new THREE.BoxGeometry(0.38, 0.48, 0.24)), tierPaintMat);
    bodyGroup.add(mainPack);

    const topFlap = new THREE.Mesh(t(new THREE.BoxGeometry(0.4, 0.14, 0.27)), darkPolymerMat);
    topFlap.position.set(0, 0.22, -0.01);
    bodyGroup.add(topFlap);

    const frontPocket = new THREE.Mesh(t(new THREE.BoxGeometry(0.28, 0.22, 0.1)), gunmetalMat);
    frontPocket.position.set(0, -0.08, -0.15);
    bodyGroup.add(frontPocket);

    for (const sx of [-0.23, 0.23]) {
      const sidePouch = new THREE.Mesh(t(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 10)), darkPolymerMat);
      sidePouch.position.set(sx, -0.06, 0);
      bodyGroup.add(sidePouch);
    }
    // Straps on back
    for (const sx of [-0.12, 0.12]) {
      const strap = new THREE.Mesh(t(new THREE.BoxGeometry(0.06, 0.42, 0.05)), darkPolymerMat);
      strap.position.set(sx, 0, 0.14);
      bodyGroup.add(strap);
    }
    const statusStrip = new THREE.Mesh(t(new THREE.BoxGeometry(0.18, 0.04, 0.03)), glowMat);
    statusStrip.position.set(0, 0.06, -0.16);
    bodyGroup.add(statusStrip);
  } else if (item.category === 'shield_core') {
    // ---- 5. ORIGINAL 3D HEXAGONAL ENERGY SHIELD REACTOR CORE ----
    const reactor = new THREE.Mesh(t(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 6)), glowMat);
    bodyGroup.add(reactor);

    for (const ry of [-0.21, 0.21]) {
      const cap = new THREE.Mesh(t(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 6)), gunmetalMat);
      cap.position.y = ry;
      bodyGroup.add(cap);
    }
    const midRing = new THREE.Mesh(
      t(new THREE.TorusGeometry(0.24, 0.025, 8, 18)).rotateX(Math.PI / 2),
      ceramicLightMat,
    );
    bodyGroup.add(midRing);

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const fin = new THREE.Mesh(t(new THREE.BoxGeometry(0.05, 0.36, 0.08)), darkPolymerMat);
      fin.position.set(Math.sin(a) * 0.21, 0, Math.cos(a) * 0.21);
      fin.rotation.y = a;
      bodyGroup.add(fin);
    }
  } else if (item.category === 'consumable') {
    // ---- 6. ORIGINAL 3D CONSUMABLES ----
    const kind = item.consumableKind || 'medkit';
    if (kind === 'medkit') {
      // White medical case with handle and raised cross emblem
      const caseBody = new THREE.Mesh(t(new THREE.BoxGeometry(0.46, 0.34, 0.18)), ceramicLightMat);
      bodyGroup.add(caseBody);
      const handle = new THREE.Mesh(t(new THREE.TorusGeometry(0.09, 0.022, 8, 14, Math.PI)), gunmetalMat);
      handle.position.set(0, 0.17, 0);
      bodyGroup.add(handle);
      for (const side of [-0.095, 0.095]) {
        const crossH = new THREE.Mesh(t(new THREE.BoxGeometry(0.18, 0.055, 0.02)), glowMat);
        crossH.position.set(0, 0, side);
        const crossV = new THREE.Mesh(t(new THREE.BoxGeometry(0.055, 0.18, 0.02)), glowMat);
        crossV.position.set(0, 0, side);
        bodyGroup.add(crossH, crossV);
      }
    } else if (kind === 'bandage') {
      // Bundle of 3 rolled white sterile gauze cylinders
      const positions: Array<[number, number, number]> = [
        [-0.09, -0.04, 0],
        [0.09, -0.04, 0],
        [0, 0.09, 0],
      ];
      for (const [bx, by, bz] of positions) {
        const roll = new THREE.Mesh(
          t(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 12)).rotateX(Math.PI / 2),
          ceramicLightMat,
        );
        roll.position.set(bx, by, bz);
        bodyGroup.add(roll);
      }
      const band = new THREE.Mesh(t(new THREE.BoxGeometry(0.32, 0.26, 0.05)), glowMat);
      bodyGroup.add(band);
    } else if (kind === 'energy_drink') {
      // Metallic beverage can with silver rim, pull-tab & amber glow band
      const can = new THREE.Mesh(t(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 16)), darkPolymerMat);
      bodyGroup.add(can);
      const topRim = new THREE.Mesh(t(new THREE.CylinderGeometry(0.095, 0.11, 0.045, 16)), ceramicLightMat);
      topRim.position.y = 0.185;
      bodyGroup.add(topRim);
      const botRim = new THREE.Mesh(t(new THREE.CylinderGeometry(0.11, 0.095, 0.04, 16)), ceramicLightMat);
      botRim.position.y = -0.18;
      bodyGroup.add(botRim);
      const glowBand = new THREE.Mesh(t(new THREE.CylinderGeometry(0.116, 0.116, 0.13, 16)), glowMat);
      bodyGroup.add(glowBand);
      const tab = new THREE.Mesh(t(new THREE.BoxGeometry(0.05, 0.015, 0.09)), gunmetalMat);
      tab.position.set(0, 0.215, -0.02);
      bodyGroup.add(tab);
    } else if (kind === 'adrenaline') {
      // Tactical auto-injector syringe tilted cleanly
      const syr = new THREE.Group();
      syr.rotation.z = -0.58;
      bodyGroup.add(syr);
      const barrel = new THREE.Mesh(t(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 12)), ceramicLightMat);
      syr.add(barrel);
      const fluid = new THREE.Mesh(t(new THREE.CylinderGeometry(0.064, 0.064, 0.2, 12)), glowMat);
      fluid.position.y = -0.02;
      syr.add(fluid);
      const flange = new THREE.Mesh(t(new THREE.BoxGeometry(0.2, 0.025, 0.08)), gunmetalMat);
      flange.position.y = 0.17;
      syr.add(flange);
      const plunger = new THREE.Mesh(t(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8)), gunmetalMat);
      plunger.position.y = 0.24;
      syr.add(plunger);
      const cap = new THREE.Mesh(t(new THREE.CylinderGeometry(0.05, 0.05, 0.025, 10)), glowMat);
      cap.position.y = 0.31;
      syr.add(cap);
      const needle = new THREE.Mesh(t(new THREE.ConeGeometry(0.028, 0.14, 8)), gunmetalMat);
      needle.rotation.x = Math.PI;
      needle.position.y = -0.24;
      syr.add(needle);
    } else if (kind === 'shield_cell') {
      // Twin cyan capacitor battery pack
      for (const sx of [-0.09, 0.09]) {
        const cell = new THREE.Mesh(t(new THREE.CylinderGeometry(0.075, 0.075, 0.32, 12)), darkPolymerMat);
        cell.position.x = sx;
        bodyGroup.add(cell);
        const coreStrip = new THREE.Mesh(t(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12)), glowMat);
        coreStrip.position.x = sx;
        bodyGroup.add(coreStrip);
        const terminal = new THREE.Mesh(t(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8)), ceramicLightMat);
        terminal.position.set(sx, 0.19, 0);
        bodyGroup.add(terminal);
      }
      const bridge = new THREE.Mesh(t(new THREE.BoxGeometry(0.22, 0.06, 0.12)), gunmetalMat);
      bridge.position.y = 0.12;
      bodyGroup.add(bridge);
    } else {
      // Relay repair tool module + wrench silhouette
      const moduleBase = new THREE.Mesh(t(new THREE.BoxGeometry(0.32, 0.22, 0.18)), gunmetalMat);
      bodyGroup.add(moduleBase);
      const screen = new THREE.Mesh(t(new THREE.BoxGeometry(0.22, 0.11, 0.03)), glowMat);
      screen.position.set(0, 0.02, -0.095);
      bodyGroup.add(screen);
      const antenna = new THREE.Mesh(t(new THREE.CylinderGeometry(0.015, 0.02, 0.2, 8)), ceramicLightMat);
      antenna.position.set(0.11, 0.2, 0);
      bodyGroup.add(antenna);
    }
  } else if (item.category === 'ammo') {
    // ---- 7. ORIGINAL 3D MAGAZINES / SHOTGUN SHELLS / SNIPER ROUNDS ----
    const aType = item.ammoType || 'energy_cell';
    if (aType === 'plasma_shell') {
      // 5 Standing 12G Shotgun Shells with brass bases
      const brassMat = t(new THREE.MeshStandardMaterial({ color: 0xd4a537, roughness: 0.25, metalness: 0.85 }));
      const coords: Array<[number, number]> = [
        [0, 0],
        [-0.12, -0.08],
        [0.12, -0.08],
        [-0.08, 0.11],
        [0.08, 0.11],
      ];
      for (const [sx, sz] of coords) {
        const hull = new THREE.Mesh(t(new THREE.CylinderGeometry(0.044, 0.044, 0.22, 10)), glowMat);
        hull.position.set(sx, 0.03, sz);
        const brass = new THREE.Mesh(t(new THREE.CylinderGeometry(0.048, 0.048, 0.08, 10)), brassMat);
        brass.position.set(sx, -0.11, sz);
        bodyGroup.add(hull, brass);
      }
    } else if (aType === 'heavy_core') {
      // 4 Tall 7.62 Heavy Sniper Cartridges
      const brassMat = t(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.22, metalness: 0.88 }));
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.105;
        const casing = new THREE.Mesh(t(new THREE.CylinderGeometry(0.038, 0.042, 0.24, 10)), brassMat);
        casing.position.set(x, -0.04, 0);
        const tip = new THREE.Mesh(t(new THREE.ConeGeometry(0.038, 0.13, 10)), glowMat);
        tip.position.set(x, 0.145, 0);
        bodyGroup.add(casing, tip);
      }
    } else {
      // 2 Curved 5.56 Rifle Energy Magazines crossed cleanly
      for (const dir of [-1, 1]) {
        const mag = new THREE.Group();
        mag.position.set(dir * 0.08, 0, dir * 0.03);
        mag.rotation.z = dir * 0.24;
        const shell = new THREE.Mesh(t(new THREE.BoxGeometry(0.09, 0.34, 0.14)), darkPolymerMat);
        const windowStrip = new THREE.Mesh(t(new THREE.BoxGeometry(0.098, 0.18, 0.045)), glowMat);
        const basePlate = new THREE.Mesh(t(new THREE.BoxGeometry(0.11, 0.045, 0.16)), gunmetalMat);
        basePlate.position.y = -0.17;
        mag.add(shell, windowStrip, basePlate);
        bodyGroup.add(mag);
      }
    }
  } else {
    // ---- 8. ORIGINAL 3D WEAPON ATTACHMENTS ----
    const attId = item.attachmentId || 'extended_mag';
    if (attId === 'holo_sight') {
      // Holographic Optic Sight with open rectangular hood & glowing reticle glass
      const baseMount = new THREE.Mesh(t(new THREE.BoxGeometry(0.16, 0.07, 0.34)), gunmetalMat);
      baseMount.position.y = -0.1;
      bodyGroup.add(baseMount);
      const hoodL = new THREE.Mesh(t(new THREE.BoxGeometry(0.03, 0.2, 0.22)), darkPolymerMat);
      hoodL.position.set(-0.085, 0.03, 0);
      const hoodR = new THREE.Mesh(t(new THREE.BoxGeometry(0.03, 0.2, 0.22)), darkPolymerMat);
      hoodR.position.set(0.085, 0.03, 0);
      const hoodTop = new THREE.Mesh(t(new THREE.BoxGeometry(0.2, 0.03, 0.22)), darkPolymerMat);
      hoodTop.position.set(0, 0.13, 0);
      const reticleGlass = new THREE.Mesh(t(new THREE.BoxGeometry(0.13, 0.14, 0.015)), glowMat);
      reticleGlass.position.set(0, 0.03, 0);
      bodyGroup.add(hoodL, hoodR, hoodTop, reticleGlass);
    } else if (attId === 'compensator') {
      // Ported Muzzle Brake Compensator Cylinder
      const tube = new THREE.Mesh(
        t(new THREE.CylinderGeometry(0.075, 0.085, 0.36, 12)).rotateX(Math.PI / 2),
        gunmetalMat,
      );
      bodyGroup.add(tube);
      for (const rz of [-0.1, 0, 0.1]) {
        const ventRing = new THREE.Mesh(t(new THREE.TorusGeometry(0.085, 0.018, 8, 16)), glowMat);
        ventRing.position.z = rz;
        bodyGroup.add(ventRing);
      }
    } else if (attId === 'laser_grip') {
      // Tactical Laser Stabilizer Module
      const rail = new THREE.Mesh(t(new THREE.BoxGeometry(0.14, 0.09, 0.32)), darkPolymerMat);
      bodyGroup.add(rail);
      const laserPod = new THREE.Mesh(
        t(new THREE.CylinderGeometry(0.048, 0.048, 0.28, 12)).rotateX(Math.PI / 2),
        gunmetalMat,
      );
      laserPod.position.set(0.08, 0.01, -0.02);
      bodyGroup.add(laserPod);
      const lens = new THREE.Mesh(t(new THREE.SphereGeometry(0.042, 10, 8)), glowMat);
      lens.position.set(0.08, 0.01, -0.16);
      bodyGroup.add(lens);
      const grip = new THREE.Mesh(t(new THREE.BoxGeometry(0.08, 0.18, 0.1)), darkPolymerMat);
      grip.position.set(0, -0.12, 0.04);
      grip.rotation.x = 0.22;
      bodyGroup.add(grip);
    } else {
      // Extended Dual-Stack Magazine
      const body = new THREE.Mesh(t(new THREE.BoxGeometry(0.11, 0.42, 0.16)), darkPolymerMat);
      body.rotation.z = 0.16;
      bodyGroup.add(body);
      const strip = new THREE.Mesh(t(new THREE.BoxGeometry(0.12, 0.26, 0.05)), glowMat);
      strip.rotation.z = 0.16;
      bodyGroup.add(strip);
      const base = new THREE.Mesh(t(new THREE.BoxGeometry(0.14, 0.06, 0.19)), gunmetalMat);
      base.position.set(0.04, -0.21, 0);
      bodyGroup.add(base);
    }
  }

  return {
    group,
    bodyGroup,
    ringMesh,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

// ============================================================
// 3 NEW ELITE ENEMY 3D MODELS (Exploder, Shield Heavy, Repair Drone)
// ============================================================

export function createEliteEnemyVisual(
  kind: 'exploder' | 'shield_heavy' | 'repair_drone',
  shadowTex: THREE.Texture,
  track: TrackFn,
): EnemyVisual & { repairBeam?: THREE.Mesh; riotShieldMesh?: THREE.Mesh } {
  const localDisposables: Array<{ dispose: () => void }> = [];
  const d = <T extends { dispose: () => void }>(x: T): T => {
    localDisposables.push(x);
    return x;
  };

  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(kind === 'shield_heavy' ? 1.95 : 1.35, kind === 'shield_heavy' ? 1.95 : 1.35)).rotateX(-Math.PI / 2),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.52,
      }),
    ),
  );
  shadow.position.y = 0.025;
  root.add(shadow);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const darkArmor = d(new THREE.MeshStandardMaterial({ color: 0x262f3d, roughness: 0.4, metalness: 0.62 }));
  const plateMat = d(
    new THREE.MeshStandardMaterial({
      color: kind === 'exploder' ? 0x3b2222 : kind === 'repair_drone' ? 0xdbe7f5 : 0x4b5563,
      roughness: 0.36,
      metalness: 0.35,
    }),
  );

  if (kind === 'exploder') {
    // İntihar Dronu: Spiked volatile plasma bomb sphere rushing targets
    bodyGroup.position.y = 1.05;
    const coreMat = d(
      new THREE.MeshStandardMaterial({
        color: 0xff8833,
        emissive: 0xff3b14,
        emissiveIntensity: 3.0,
        roughness: 0.16,
      }),
    );

    const sphere = new THREE.Mesh(d(new THREE.IcosahedronGeometry(0.42, 1)), coreMat);
    sphere.castShadow = true;
    bodyGroup.add(sphere);

    const cageRing1 = new THREE.Mesh(d(new THREE.TorusGeometry(0.49, 0.045, 8, 18)), darkArmor);
    const cageRing2 = new THREE.Mesh(d(new THREE.TorusGeometry(0.49, 0.045, 8, 18)), darkArmor);
    cageRing2.rotation.y = Math.PI / 2;
    bodyGroup.add(cageRing1, cageRing2);

    // 4 volatile plasma spikes
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const spike = new THREE.Mesh(d(new THREE.ConeGeometry(0.11, 0.34, 6)), plateMat);
      spike.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55);
      spike.rotation.z = -Math.cos(a) * (Math.PI / 2);
      spike.rotation.x = Math.sin(a) * (Math.PI / 2);
      bodyGroup.add(spike);
    }

    const telegraphMat = d(
      new THREE.MeshBasicMaterial({
        color: 0xff4518,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const telegraphMesh = new THREE.Mesh(
      d(new THREE.RingGeometry(0.6, 0.95, 22)).rotateX(-Math.PI / 2),
      telegraphMat,
    );
    telegraphMesh.position.y = -0.96;
    bodyGroup.add(telegraphMesh);

    const updateAnim: EnemyVisual['updateAnim'] = (dt, time, _speed, flinch, telegraph) => {
      cageRing1.rotation.x += dt * 4.5;
      cageRing2.rotation.z -= dt * 5.2;
      bodyGroup.position.y = 1.0 + Math.sin(time * 8.5) * 0.14;
      const pulse = 1 + Math.sin(time * (12 + telegraph * 16)) * 0.08;
      sphere.scale.setScalar(pulse);
      coreMat.emissiveIntensity = 2.6 + Math.sin(time * 14) * 0.9 + flinch * 2.4;
      telegraphMat.opacity = 0.25 + telegraph * 0.55;
      telegraphMesh.scale.setScalar(1 + telegraph * 1.4);
    };

    return {
      root,
      bodyGroup,
      coreMat,
      telegraphMesh,
      updateAnim,
      dispose: () => localDisposables.forEach((x) => x.dispose()),
    };
  }

  if (kind === 'shield_heavy') {
    // Kalkanlı Ağır Makine: Bulky mech with physical front energy riot shield!
    bodyGroup.position.y = 0.84;
    const coreMat = d(
      new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        emissive: 0xf97316,
        emissiveIntensity: 2.5,
        roughness: 0.2,
      }),
    );

    const torso = new THREE.Mesh(d(new THREE.BoxGeometry(0.84, 0.72, 0.56)), darkArmor);
    torso.position.y = 0.32;
    torso.castShadow = true;
    bodyGroup.add(torso);

    const chestArmor = new THREE.Mesh(d(new THREE.BoxGeometry(0.74, 0.44, 0.62)), plateMat);
    chestArmor.position.y = 0.36;
    bodyGroup.add(chestArmor);

    // Head weakspot (prominent glowing amber visor above shield!)
    const head = new THREE.Mesh(d(new THREE.BoxGeometry(0.46, 0.34, 0.42)), darkArmor);
    head.position.set(0, 0.88, -0.02);
    head.castShadow = true;
    bodyGroup.add(head);

    const visor = new THREE.Mesh(d(new THREE.BoxGeometry(0.36, 0.12, 0.06)), coreMat);
    visor.position.set(0, 0.9, -0.23);
    bodyGroup.add(visor);

    // Heavy shoulders
    for (const sx of [-0.56, 0.56]) {
      const shoulder = new THREE.Mesh(d(new THREE.BoxGeometry(0.28, 0.32, 0.38)), plateMat);
      shoulder.position.set(sx, 0.54, 0);
      shoulder.castShadow = true;
      bodyGroup.add(shoulder);
    }

    // Thick articulated legs
    const buildHeavyLeg = (sx: -1 | 1): THREE.Group => {
      const lg = new THREE.Group();
      lg.position.set(sx * 0.26, -0.02, 0);
      const thigh = new THREE.Mesh(d(new THREE.BoxGeometry(0.24, 0.42, 0.28)), darkArmor);
      thigh.position.y = -0.22;
      const shin = new THREE.Mesh(d(new THREE.BoxGeometry(0.28, 0.42, 0.34)), plateMat);
      shin.position.y = -0.58;
      lg.add(thigh, shin);
      return lg;
    };
    const leftLeg = buildHeavyLeg(-1);
    const rightLeg = buildHeavyLeg(1);
    bodyGroup.add(leftLeg, rightLeg);

    // Large Front Energy Riot Shield (blocks 75% frontal shots)
    const shieldFrame = new THREE.Mesh(d(new THREE.BoxGeometry(1.18, 1.24, 0.1)), darkArmor);
    shieldFrame.position.set(0, 0.22, -0.58);
    bodyGroup.add(shieldFrame);

    const riotShieldMat = d(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    const riotShieldMesh = new THREE.Mesh(d(new THREE.BoxGeometry(1.06, 1.12, 0.13)), riotShieldMat);
    riotShieldMesh.position.set(0, 0.22, -0.6);
    bodyGroup.add(riotShieldMesh);

    let step = Math.random() * Math.PI * 2;
    const updateAnim: EnemyVisual['updateAnim'] = (dt, time, speed, flinch) => {
      if (speed > 0.15) {
        step += dt * 6.5;
        leftLeg.rotation.x = Math.sin(step) * 0.42;
        rightLeg.rotation.x = -Math.sin(step) * 0.42;
        bodyGroup.position.y = 0.84 + Math.abs(Math.cos(step)) * 0.04;
      }
      bodyGroup.rotation.x = flinch * 0.2;
      riotShieldMat.opacity = 0.36 + Math.sin(time * 5) * 0.08 + flinch * 0.28;
      coreMat.emissiveIntensity = 2.3 + flinch * 2.5;
    };

    return {
      root,
      bodyGroup,
      coreMat,
      leftLeg,
      rightLeg,
      riotShieldMesh,
      updateAnim,
      dispose: () => localDisposables.forEach((x) => x.dispose()),
    };
  }

  // Onarım Dronu: Support hover unit that beams green repair rays to injured enemies
  bodyGroup.position.y = 2.35;
  const coreMat = d(
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 2.6,
      roughness: 0.16,
    }),
  );

  const saucer = new THREE.Mesh(d(new THREE.CylinderGeometry(0.46, 0.34, 0.24, 14)), plateMat);
  saucer.castShadow = true;
  bodyGroup.add(saucer);

  const haloRing = new THREE.Mesh(
    d(new THREE.TorusGeometry(0.58, 0.04, 8, 22)).rotateX(Math.PI / 2),
    coreMat,
  );
  bodyGroup.add(haloRing);

  const eyeOrb = new THREE.Mesh(d(new THREE.SphereGeometry(0.2, 12, 10)), coreMat);
  eyeOrb.position.y = -0.12;
  bodyGroup.add(eyeOrb);

  // Repair laser beam cylinder (oriented dynamically from engine)
  const repairBeamMat = d(
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const repairBeam = new THREE.Mesh(
    d(new THREE.CylinderGeometry(0.045, 0.045, 1, 8)).rotateX(Math.PI / 2).translate(0, 0, 0.5),
    repairBeamMat,
  );
  repairBeam.visible = false;
  root.add(repairBeam);

  const updateAnim: EnemyVisual['updateAnim'] = (dt, time, _speed, flinch) => {
    haloRing.rotation.z += dt * 3.8;
    bodyGroup.position.y = 2.35 + Math.sin(time * 3.4) * 0.2;
    coreMat.emissiveIntensity = 2.4 + flinch * 2.5;
  };

  return {
    root,
    bodyGroup,
    coreMat,
    repairBeam,
    updateAnim,
    dispose: () => localDisposables.forEach((x) => x.dispose()),
  };
}

// ============================================================
// DEPLOYABLE 3D AUTO-TURRET (Field Supply Terminal)
// ============================================================

export interface AutoTurretVisual {
  root: THREE.Group;
  headGroup: THREE.Group;
  muzzlePoint: THREE.Object3D;
  rangeRing: THREE.Mesh;
  updateAnim: (dt: number, time: number, targetYaw: number, fireFlash: number) => void;
  dispose: () => void;
}

export function createAutoTurretVisual(): AutoTurretVisual {
  const disposables: Array<{ dispose: () => void }> = [];
  const d = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const root = new THREE.Group();
  const metalMat = d(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.68 }));
  const accentMat = d(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38, metalness: 0.25 }));
  const glowMat = d(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 2.5,
      roughness: 0.16,
    }),
  );

  // 3 Tripod Legs
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const legHolder = new THREE.Group();
    legHolder.rotation.y = a;
    const leg = new THREE.Mesh(d(new THREE.BoxGeometry(0.11, 0.72, 0.12)), metalMat);
    leg.position.set(0.28, 0.3, 0);
    leg.rotation.z = 0.56;
    leg.castShadow = true;
    legHolder.add(leg);
    root.add(legHolder);
  }

  // Central Pedestal Collar
  const pedestal = new THREE.Mesh(d(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 10)), metalMat);
  pedestal.position.y = 0.62;
  root.add(pedestal);

  // Rotating Turret Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.96;
  root.add(headGroup);

  const housing = new THREE.Mesh(d(new THREE.BoxGeometry(0.44, 0.32, 0.56)), metalMat);
  housing.castShadow = true;
  headGroup.add(housing);

  const topPlate = new THREE.Mesh(d(new THREE.BoxGeometry(0.36, 0.08, 0.44)), accentMat);
  topPlate.position.y = 0.18;
  headGroup.add(topPlate);

  // Twin Plasma Barrels (-Z front)
  for (const bx of [-0.11, 0.11]) {
    const barrel = new THREE.Mesh(
      d(new THREE.CylinderGeometry(0.04, 0.048, 0.58, 10)).rotateX(Math.PI / 2),
      metalMat,
    );
    barrel.position.set(bx, 0, -0.48);
    headGroup.add(barrel);
  }

  // Optical Sensor Eye & Ammo Drum
  const sensor = new THREE.Mesh(d(new THREE.BoxGeometry(0.18, 0.09, 0.06)), glowMat);
  sensor.position.set(0, 0.07, -0.29);
  headGroup.add(sensor);

  const drum = new THREE.Mesh(
    d(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12)).rotateZ(Math.PI / 2),
    accentMat,
  );
  drum.position.set(0.28, -0.02, 0.04);
  headGroup.add(drum);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0, -0.8);
  headGroup.add(muzzlePoint);

  const rangeRing = new THREE.Mesh(
    d(new THREE.RingGeometry(0.62, 0.74, 24)).rotateX(-Math.PI / 2),
    d(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  rangeRing.position.y = 0.04;
  root.add(rangeRing);

  const updateAnim: AutoTurretVisual['updateAnim'] = (dt, time, targetYaw, fireFlash) => {
    const diff = Math.atan2(Math.sin(targetYaw - headGroup.rotation.y), Math.cos(targetYaw - headGroup.rotation.y));
    headGroup.rotation.y += diff * Math.min(1, dt * 11);
    glowMat.emissiveIntensity = 2.2 + fireFlash * 3.0;
    rangeRing.rotation.z = time * 1.4;
  };

  return {
    root,
    headGroup,
    muzzlePoint,
    rangeRing,
    updateAnim,
    dispose: () => disposables.forEach((x) => x.dispose()),
  };
}

// ============================================================
// PARACHUTE AIRDROP POD, PING BEACON & MELEE SLASH ARC
// ============================================================

export interface ParachuteAirdropVisual {
  root: THREE.Group;
  canopy: THREE.Group;
  dispose: () => void;
}

export function createAirdropParachuteVisual(): ParachuteAirdropVisual {
  const disposables: Array<{ dispose: () => void }> = [];
  const d = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const root = new THREE.Group();
  const podMat = d(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.6 }));
  const goldMat = d(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    }),
  );

  // Armored hexagonal drop pod (opens into original 3D loot items on landing!)
  const pod = new THREE.Mesh(d(new THREE.CylinderGeometry(0.52, 0.62, 0.95, 6)), podMat);
  pod.position.y = 0.5;
  pod.castShadow = true;
  root.add(pod);

  const band = new THREE.Mesh(d(new THREE.CylinderGeometry(0.58, 0.58, 0.16, 6)), goldMat);
  band.position.y = 0.52;
  root.add(band);

  // Parachute canopy + 4 cords
  const canopy = new THREE.Group();
  canopy.position.y = 3.2;
  root.add(canopy);

  const chuteMat = d(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.72,
      metalness: 0.05,
      side: THREE.DoubleSide,
    }),
  );
  const dome = new THREE.Mesh(
    d(new THREE.SphereGeometry(2.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    chuteMat,
  );
  canopy.add(dome);

  const cordMat = d(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const cord = new THREE.Mesh(d(new THREE.CylinderGeometry(0.015, 0.015, 2.7, 5)), cordMat);
    cord.position.set(Math.cos(a) * 0.9, -1.2, Math.sin(a) * 0.9);
    cord.rotation.z = Math.cos(a) * 0.34;
    cord.rotation.x = -Math.sin(a) * 0.34;
    canopy.add(cord);
  }

  return {
    root,
    canopy,
    dispose: () => disposables.forEach((x) => x.dispose()),
  };
}

export interface PingBeaconVisual {
  root: THREE.Group;
  diamond: THREE.Mesh;
  dispose: () => void;
}

export function createPingBeaconVisual(colorHex: number): PingBeaconVisual {
  const disposables: Array<{ dispose: () => void }> = [];
  const d = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const root = new THREE.Group();
  const beamMat = d(
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const beam = new THREE.Mesh(d(new THREE.CylinderGeometry(0.07, 0.16, 6.5, 10, 1, true)), beamMat);
  beam.position.y = 3.25;
  root.add(beam);

  const ring = new THREE.Mesh(
    d(new THREE.RingGeometry(0.45, 0.68, 22)).rotateX(-Math.PI / 2),
    d(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  ring.position.y = 0.06;
  root.add(ring);

  const diamond = new THREE.Mesh(
    d(new THREE.OctahedronGeometry(0.28, 0)),
    d(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
      }),
    ),
  );
  diamond.position.y = 2.2;
  root.add(diamond);

  return {
    root,
    diamond,
    dispose: () => disposables.forEach((x) => x.dispose()),
  };
}

export interface MeleeSlashVisual {
  group: THREE.Group;
  updateProgress: (progress: number) => void;
}

export function createMeleeSlashArcVisual(track: TrackFn): MeleeSlashVisual {
  const group = new THREE.Group();
  group.visible = false;

  const arcMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const arcMesh = new THREE.Mesh(
    track(new THREE.RingGeometry(1.05, 3.1, 24, 1, -Math.PI * 0.42, Math.PI * 0.84)).rotateX(-Math.PI / 2),
    arcMat,
  );
  arcMesh.rotation.y = Math.PI; // face forward (-Z)
  arcMesh.position.y = 1.15;
  group.add(arcMesh);

  const updateProgress = (progress: number) => {
    if (progress <= 0 || progress >= 1) {
      group.visible = false;
      return;
    }
    group.visible = true;
    const sweep = -0.65 + progress * 1.3;
    arcMesh.rotation.y = Math.PI + sweep;
    arcMesh.scale.setScalar(0.85 + progress * 0.35);
    arcMat.opacity = (1 - progress) * 0.92;
  };

  return { group, updateProgress };
}
