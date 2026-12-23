import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface EnvironmentRig {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  waterUniforms: {
    uTime: { value: number };
    uIsNight: { value: number };
  };
  lotusGroups: THREE.Group[];
  fireflies: THREE.Points;
  petalPoints: THREE.Points;
  pondLanternLights: THREE.PointLight[];
  sunDisc: THREE.Mesh;
  moonGroup: THREE.Group;
  starPoints: THREE.Points;
  moonReflection: THREE.Mesh;
  setNightMode: (isNight: boolean) => void;
  spawnPetalBurst: (origin: THREE.Vector3, count: number, spread?: number) => void;
  update: (elapsed: number, dt: number, celebrationMode: boolean) => void;
  dispose: () => void;
}

interface PetalState {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  life: number;
  maxLife: number;
}

function createLotusOrShapla(
  petalGeo: THREE.BufferGeometry,
  petalMat: THREE.Material,
  innerPetalMat: THREE.Material,
  centerMat: THREE.Material,
  padGeo: THREE.BufferGeometry,
  padMat: THREE.Material,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.scale.setScalar(scale * 1.25);
  pad.position.y = 0.01;
  g.add(pad);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.position.set(Math.cos(a) * 0.14 * scale, 0.05 * scale, Math.sin(a) * 0.14 * scale);
    p.rotation.y = -a + Math.PI / 2;
    p.rotation.x = 0.94;
    p.scale.setScalar(scale);
    g.add(p);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const p = new THREE.Mesh(petalGeo, innerPetalMat);
    p.position.set(Math.cos(a) * 0.08 * scale, 0.09 * scale, Math.sin(a) * 0.08 * scale);
    p.rotation.y = -a + Math.PI / 2;
    p.rotation.x = 0.54;
    p.scale.setScalar(scale * 0.78);
    g.add(p);
  }
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.065 * scale, 10, 8), centerMat);
  center.position.y = 0.085 * scale;
  g.add(center);
  return g;
}

function createPalmTree(
  trunkMat: THREE.Material,
  frondMat: THREE.Material,
  height: number,
  leanX: number,
  leanZ: number,
  geos: THREE.BufferGeometry[]
): THREE.Group {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.35, height * 0.42, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.78, height * 0.76, leanZ * 0.78),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.19, 8, false);
  geos.push(trunkGeo);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(leanX, height, leanZ);
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.42, 1.3, 0, 3.1);
  frondShape.quadraticCurveTo(-0.42, 1.3, 0, 0);
  const frondGeo = new THREE.ShapeGeometry(frondShape, 6);
  // Subtle natural droop curve along the palm frond
  const pos = frondGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setZ(i, -(y * y) * 0.15);
  }
  frondGeo.computeVertexNormals();
  geos.push(frondGeo);

  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const f = new THREE.Mesh(frondGeo, frondMat);
    const angle = (i / frondCount) * Math.PI * 2;
    f.rotation.order = 'YXZ';
    f.rotation.y = angle;
    f.rotation.x = 1.05 + (i % 2) * 0.22;
    f.castShadow = true;
    crown.add(f);
  }
  g.add(crown);
  g.userData.crown = crown;
  return g;
}

function createVillageCottage(
  mudWallMat: THREE.Material,
  thatchMat: THREE.Material,
  bambooMat: THREE.Material,
  glowMat: THREE.Material,
  haloMat: THREE.SpriteMaterial,
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[]
): THREE.Group {
  const g = new THREE.Group();

  const plinthGeo = new THREE.BoxGeometry(5.8, 0.4, 4.6);
  geos.push(plinthGeo);
  const plinth = new THREE.Mesh(plinthGeo, mudWallMat);
  plinth.position.y = 0.2;
  plinth.receiveShadow = true;
  g.add(plinth);

  const wallGeo = new THREE.BoxGeometry(4.6, 2.25, 3.2);
  geos.push(wallGeo);
  const walls = new THREE.Mesh(wallGeo, mudWallMat);
  walls.position.set(0, 1.5, -0.2);
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Dark carved wood door & window trim frames
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x362013, roughness: 0.85 });
  mats.push(frameMat);
  const doorFrameGeo = new THREE.BoxGeometry(1.12, 1.72, 0.12);
  geos.push(doorFrameGeo);
  const doorFrame = new THREE.Mesh(doorFrameGeo, frameMat);
  doorFrame.position.set(0, 1.24, 1.39);
  g.add(doorFrame);

  // Warm glowing lattice doorway opening
  const doorGeo = new THREE.PlaneGeometry(0.95, 1.55);
  geos.push(doorGeo);
  const door = new THREE.Mesh(doorGeo, glowMat);
  door.position.set(0, 1.24, 1.46);
  g.add(door);

  const winFrameGeo = new THREE.BoxGeometry(0.84, 0.78, 0.1);
  geos.push(winFrameGeo);
  const winGeo = new THREE.PlaneGeometry(0.7, 0.65);
  geos.push(winGeo);
  for (const wx of [-1.45, 1.45]) {
    const wf = new THREE.Mesh(winFrameGeo, frameMat);
    wf.position.set(wx, 1.58, 1.39);
    g.add(wf);
    const win = new THREE.Mesh(winGeo, glowMat);
    win.position.set(wx, 1.58, 1.45);
    g.add(win);
  }

  // Curved Bengali Chouchala thatched roof with layered overhang ridge
  const roofGeo = new THREE.ConeGeometry(4.05, 2.25, 4);
  roofGeo.rotateY(Math.PI / 4);
  roofGeo.scale(1.22, 1, 0.92);
  geos.push(roofGeo);
  const roof = new THREE.Mesh(roofGeo, thatchMat);
  roof.position.set(0, 3.55, 0.05);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Bamboo verandah pillars + horizontal crossbeam
  const postGeo = new THREE.CylinderGeometry(0.06, 0.072, 2.28, 6);
  geos.push(postGeo);
  for (const px of [-2.15, -0.95, 0.95, 2.15]) {
    const post = new THREE.Mesh(postGeo, bambooMat);
    post.position.set(px, 1.48, 1.9);
    post.castShadow = true;
    g.add(post);
  }
  const eaveBeamGeo = new THREE.CylinderGeometry(0.05, 0.05, 4.6, 6);
  eaveBeamGeo.rotateZ(Math.PI / 2);
  geos.push(eaveBeamGeo);
  const eaveBeam = new THREE.Mesh(eaveBeamGeo, bambooMat);
  eaveBeam.position.set(0, 2.55, 1.9);
  g.add(eaveBeam);

  // Warm glowing hanging porch lantern & terracotta yard pot
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 2.15, 1.9);
  halo.scale.setScalar(1.65);
  g.add(halo);

  const potGeo = new THREE.SphereGeometry(0.2, 10, 8);
  geos.push(potGeo);
  const potMat = new THREE.MeshStandardMaterial({ color: 0xa65836, roughness: 0.78 });
  mats.push(potMat);
  const pot = new THREE.Mesh(potGeo, potMat);
  pot.position.set(-1.65, 0.56, 1.82);
  pot.scale.set(1.0, 0.85, 1.0);
  g.add(pot);

  return g;
}

function createCountryBoat(
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  bambooMat: THREE.Material,
  haloMat: THREE.SpriteMaterial,
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[]
): THREE.Group {
  const g = new THREE.Group();

  // Curved traditional Bengali Nouka hull using Cylinder profile
  const hullGeo = new THREE.CylinderGeometry(0.72, 0.42, 4.1, 12, 1, false, 0, Math.PI);
  hullGeo.rotateZ(Math.PI / 2);
  hullGeo.rotateX(Math.PI);
  hullGeo.scale(1, 0.55, 1.1);
  geos.push(hullGeo);
  const hull = new THREE.Mesh(hullGeo, darkWoodMat);
  hull.position.y = 0.22;
  hull.castShadow = true;
  g.add(hull);

  // Carved timber gunwale rim rails along left & right sides
  const railGeo = new THREE.BoxGeometry(3.9, 0.055, 0.07);
  geos.push(railGeo);
  for (const sz of [-0.74, 0.74]) {
    const rail = new THREE.Mesh(railGeo, woodMat);
    rail.position.set(0, 0.24, sz);
    g.add(rail);
  }

  // Pointed curved bow & stern prows
  const prowGeo = new THREE.ConeGeometry(0.32, 0.94, 8);
  geos.push(prowGeo);
  for (const s of [-1, 1]) {
    const prow = new THREE.Mesh(prowGeo, darkWoodMat);
    prow.position.set(s * 2.25, 0.43, 0);
    prow.rotation.z = s * -1.12;
    g.add(prow);
  }

  // Planked timber floor deck inside the boat
  const floorGeo = new THREE.BoxGeometry(3.55, 0.045, 0.96);
  geos.push(floorGeo);
  const floorMesh = new THREE.Mesh(floorGeo, woodMat);
  floorMesh.position.set(0, 0.14, 0);
  g.add(floorMesh);

  // Plank benches across boat
  const benchGeo = new THREE.BoxGeometry(0.36, 0.06, 1.18);
  geos.push(benchGeo);
  for (const bx of [-0.95, 0.0, 0.95]) {
    const b = new THREE.Mesh(benchGeo, woodMat);
    b.position.set(bx, 0.3, 0);
    g.add(b);
  }

  // Cozy crimson silk seat cloth & gold bolster pillow inside the canopy
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x8f1d35, roughness: 0.85 });
  mats.push(clothMat);
  const clothGeo = new THREE.BoxGeometry(1.18, 0.055, 0.86);
  geos.push(clothGeo);
  const cloth = new THREE.Mesh(clothGeo, clothMat);
  cloth.position.set(-0.36, 0.19, 0);
  g.add(cloth);

  const goldPillowMat = new THREE.MeshStandardMaterial({ color: 0xd9a74c, roughness: 0.65 });
  mats.push(goldPillowMat);
  const bolsterGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.54, 10);
  geos.push(bolsterGeo);
  const bolster = new THREE.Mesh(bolsterGeo, goldPillowMat);
  bolster.rotation.x = Math.PI / 2;
  bolster.position.set(-0.82, 0.3, 0);
  g.add(bolster);

  // Arched bamboo canopy (chhoi) on half of the boat for authentic village charm
  const chhoiGeo = new THREE.CylinderGeometry(0.66, 0.66, 1.62, 14, 1, true, 0, Math.PI);
  chhoiGeo.rotateZ(Math.PI / 2);
  geos.push(chhoiGeo);
  const chhoi = new THREE.Mesh(chhoiGeo, bambooMat);
  chhoi.position.set(-0.35, 0.34, 0);
  chhoi.castShadow = true;
  g.add(chhoi);

  // Dark bamboo rib hoops framing the chhoi edges
  const ribGeo = new THREE.TorusGeometry(0.62, 0.025, 6, 16, Math.PI);
  geos.push(ribGeo);
  for (const rx of [-1.1, -0.35, 0.4]) {
    const rib = new THREE.Mesh(ribGeo, darkWoodMat);
    rib.rotation.y = Math.PI / 2;
    rib.position.set(rx, 0.34, 0);
    g.add(rib);
  }

  // Resting wooden oar with paddle blade
  const oarGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.25, 6);
  geos.push(oarGeo);
  const oar = new THREE.Mesh(oarGeo, woodMat);
  oar.rotation.z = Math.PI / 2 - 0.14;
  oar.rotation.y = 0.25;
  oar.position.set(0.65, 0.38, 0.22);
  g.add(oar);
  const paddleGeo = new THREE.BoxGeometry(0.46, 0.022, 0.16);
  geos.push(paddleGeo);
  const paddle = new THREE.Mesh(paddleGeo, woodMat);
  paddle.position.set(1.62, 0.5, -0.02);
  paddle.rotation.y = 0.25;
  g.add(paddle);

  // Warm glowing hurricane lantern (হারিকেন/কুপি) hanging at the bow of the bamboo chhoi
  const hookGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.24, 6);
  geos.push(hookGeo);
  const hook = new THREE.Mesh(hookGeo, darkWoodMat);
  hook.position.set(0.32, 0.9, 0.0);
  g.add(hook);
  const glassGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.18, 10);
  geos.push(glassGeo);
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xffd682 });
  mats.push(glassMat);
  const lGlass = new THREE.Mesh(glassGeo, glassMat);
  lGlass.position.set(0.32, 0.72, 0.0);
  g.add(lGlass);
  const capGeo = new THREE.ConeGeometry(0.11, 0.09, 8);
  geos.push(capGeo);
  const lCap = new THREE.Mesh(capGeo, darkWoodMat);
  lCap.position.set(0.32, 0.83, 0.0);
  g.add(lCap);
  const lHalo = new THREE.Sprite(haloMat);
  lHalo.position.set(0.32, 0.72, 0.0);
  lHalo.scale.setScalar(1.55);
  g.add(lHalo);
  const boatLight = new THREE.PointLight(0xffb454, 4.6, 12, 1.45);
  boatLight.position.set(0.32, 0.72, 0.0);
  g.add(boatLight);

  return g;
}

export function createEnvironment(textures: ProceduralTextureSet): EnvironmentRig {
  const group = new THREE.Group();
  group.name = 'BengaliVillageAndPond';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Sprawling lush village ground WITH A REAL ELLIPTICAL POND BASIN HOLE cut out!
  // Without this hole, flat grass covers the entire pond water below y = 0!
  const pondCenterZ = 12.6;
  const outerGround = new THREE.Shape();
  outerGround.absarc(0, 0, 125, 0, Math.PI * 2, false);
  const pondHole = new THREE.Path();
  // rotateX(-Math.PI / 2) maps local (x, y) -> world (x, -y)
  pondHole.absellipse(0, -pondCenterZ, 14.4, 8.3, 0, Math.PI * 2, true, 0);
  outerGround.holes.push(pondHole);

  const groundGeo = regGeo(new THREE.ShapeGeometry(outerGround, 64));
  groundGeo.rotateX(-Math.PI / 2);
  // Assign clean world-space UVs so meadow texture never stretches or smears diagonally!
  const gPos = groundGeo.attributes.position as THREE.BufferAttribute;
  const gUv = groundGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < gPos.count; i++) {
    gUv.setXY(i, gPos.getX(i) / 14.0, gPos.getZ(i) / 14.0);
  }
  gUv.needsUpdate = true;

  const groundMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.grassColor,
      bumpMap: textures.grassBump,
      bumpScale: 0.055,
      roughness: 0.96,
      metalness: 0.0,
      color: 0x8ea386,
    })
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  group.add(ground);

  // Distant softly-rolling nocturnal horizon mounds
  const hillGeo = regGeo(new THREE.SphereGeometry(16, 20, 12));
  const hillMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a2c22,
      roughness: 0.98,
    })
  );
  const hillCoords: Array<[number, number, number, number, number]> = [
    [-46, -4.0, -44, 2.3, 0.52],
    [45, -4.2, -45, 2.6, 0.58],
    [-58, -4.2, 8, 2.1, 0.45],
    [58, -4.2, 10, 2.2, 0.48],
    [0, -4.4, 54, 3.1, 0.5],
    [0, -4.4, -62, 3.2, 0.62],
  ];
  for (const [hx, hy, hz, sx, sy] of hillCoords) {
    const h = new THREE.Mesh(hillGeo, hillMat);
    h.position.set(hx, hy, hz);
    h.scale.set(sx, sy, 1.45);
    group.add(h);
  }

  // Golden sunset sun disc sitting peacefully above the far tree line
  const sunDisc = new THREE.Mesh(
    regGeo(new THREE.CircleGeometry(7.2, 32)),
    regMat(
      new THREE.MeshBasicMaterial({
        color: 0xffdf9e,
        fog: false,
      })
    )
  );
  sunDisc.position.set(-28, 17, 68);
  sunDisc.lookAt(0, 2, 0);
  group.add(sunDisc);

  // Soft moonlit marble courtyard walkway & pondside terrace
  const marbleMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.marbleFloorColor,
      bumpMap: textures.marbleFloorBump,
      bumpScale: 0.025,
      roughness: 0.44,
      metalness: 0.05,
      color: 0xc2cbd6,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const stoneBorderMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.sandstoneColor,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.05,
      roughness: 0.88,
      color: 0xb89675,
    })
  );
  const creamStoneMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.creamPlasterColor,
      roughness: 0.56,
      color: 0xc8c0b4,
    })
  );
  const mudPathMat = regMat(
    new THREE.MeshStandardMaterial({
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.035,
      color: 0x5c4b3c,
      roughness: 0.96,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  // Winding village earthen path (মেঠোপথ) connecting around the pond
  const pathPoints = [
    new THREE.Vector3(-15, 0.02, 2.5),
    new THREE.Vector3(-11.5, 0.02, 3.2),
    new THREE.Vector3(-7.0, 0.02, 3.4),
    new THREE.Vector3(7.0, 0.02, 3.4),
    new THREE.Vector3(12.2, 0.02, 4.0),
    new THREE.Vector3(15.5, 0.02, 8.2),
    new THREE.Vector3(15.8, 0.02, 16.5),
    new THREE.Vector3(11.0, 0.02, 21.5),
  ];
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const a = pathPoints[i];
    const b = pathPoints[i + 1];
    if (i === 2) continue; // courtyard already spans middle
    const len = a.distanceTo(b);
    const seg = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.3, 0.03, len + 0.8)), mudPathMat);
    seg.position.set((a.x + b.x) / 2, 0.015, (a.z + b.z) / 2);
    seg.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    seg.receiveShadow = true;
    group.add(seg);
  }

  // Main courtyard promenade connecting stairs (z=-4.5) to pond ghat (z=4.2)
  const walkway = new THREE.Mesh(regGeo(new THREE.BoxGeometry(11.4, 0.08, 10.6)), marbleMat);
  walkway.position.set(0, 0.02, -0.5);
  walkway.receiveShadow = true;
  group.add(walkway);

  // Raised carved stone curbing edging both sides of the courtyard promenade
  const curbGeo = regGeo(new THREE.BoxGeometry(0.28, 0.18, 10.2));
  for (const cx of [-5.78, 5.78]) {
    const curb = new THREE.Mesh(curbGeo, stoneBorderMat);
    curb.position.set(cx, 0.09, -0.5);
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);
  }

  const terrace = new THREE.Mesh(regGeo(new THREE.BoxGeometry(16.4, 0.14, 3.2)), marbleMat);
  terrace.position.set(0, 0.01, 3.35);
  terrace.receiveShadow = true;
  group.add(terrace);

  // Decorative brick runner down the courtyard with narrow sandstone edging strips
  const runnerMat = regMat(new THREE.MeshStandardMaterial({ color: 0x8d4233, bumpMap: textures.sandstoneBump, bumpScale: 0.02, roughness: 0.88 }));
  const runner = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.4, 0.03, 9.0)), runnerMat);
  runner.position.set(0, 0.075, -0.4);
  runner.receiveShadow = true;
  group.add(runner);
  const runnerTrimGeo = regGeo(new THREE.BoxGeometry(0.1, 0.034, 9.0));
  for (const rx of [-1.25, 1.25]) {
    const rt = new THREE.Mesh(runnerTrimGeo, creamStoneMat);
    rt.position.set(rx, 0.078, -0.4);
    group.add(rt);
  }

  // Scattered fallen jasmine & marigold petals near the ghat steps & Ali's bench
  const fallenGeo = regGeo(new THREE.CircleGeometry(0.055, 6));
  fallenGeo.rotateX(-Math.PI / 2);
  const fallenCount = 28;
  const fallenMat = regMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
  const fallenPetals = new THREE.InstancedMesh(fallenGeo, fallenMat, fallenCount);
  const fTmp = new THREE.Object3D();
  const fCol = new THREE.Color();
  const fColors = [0xf8ead6, 0xedb44a, 0xd86278, 0xfff3dc];
  for (let i = 0; i < fallenCount; i++) {
    const px = -3.8 + ((i * 7.3) % 7.6);
    const pz = 2.6 + ((i * 2.1) % 3.0);
    fTmp.position.set(px, 0.088, pz);
    fTmp.rotation.set(0, i * 1.1, 0);
    fTmp.scale.setScalar(0.7 + (i % 3) * 0.25);
    fTmp.updateMatrix();
    fallenPetals.setMatrixAt(i, fTmp.matrix);
    fCol.setHex(fColors[i % fColors.length]);
    fallenPetals.setColorAt(i, fCol);
  }
  fallenPetals.instanceMatrix.needsUpdate = true;
  if (fallenPetals.instanceColor) fallenPetals.instanceColor.needsUpdate = true;
  group.add(fallenPetals);

  // 2. === SCENIC BENGALI VILLAGE POND (গ্রামের পুকুর) ===
  // Recessed dark sandy-muddy shoreline slope wrapping inside the cut pond basin hole
  const shoreWallMat = regMat(
    new THREE.MeshStandardMaterial({
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.045,
      color: 0x453b31,
      roughness: 0.94,
      side: THREE.DoubleSide,
    })
  );
  const shoreRing = new THREE.Mesh(
    regGeo(new THREE.RingGeometry(13.3, 15.2, 64)),
    shoreWallMat
  );
  shoreRing.rotation.x = -Math.PI / 2;
  shoreRing.scale.set(1.045, 0.595, 1);
  shoreRing.position.set(0, -0.05, pondCenterZ);
  shoreRing.receiveShadow = true;
  group.add(shoreRing);

  // Dark deep-sapphire pond bed
  const bed = new THREE.Mesh(
    regGeo(new THREE.CircleGeometry(15.2, 48)),
    regMat(new THREE.MeshStandardMaterial({ color: 0x051824, roughness: 0.95 }))
  );
  bed.rotation.x = -Math.PI / 2;
  bed.scale.set(1.06, 0.62, 1);
  bed.position.set(0, -0.72, pondCenterZ);
  group.add(bed);

  // Natural mossy dark wet boulders framing the pond shoreline organically
  const rockGeo = regGeo(new THREE.DodecahedronGeometry(0.62, 2));
  const rockMat = regMat(
    new THREE.MeshStandardMaterial({
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.06,
      color: 0x3b4440,
      roughness: 0.88,
    })
  );
  const bankPoints = 36;
  for (let i = 0; i < bankPoints; i++) {
    const a = (i / bankPoints) * Math.PI * 2;
    const rx = Math.cos(a) * 14.3;
    const rz = pondCenterZ + Math.sin(a) * 8.25;
    if (rz < 6.75 && Math.abs(rx) < 5.75) continue;
    const rMesh = new THREE.Mesh(rockGeo, rockMat);
    const sc = 0.52 + (i % 4) * 0.18;
    rMesh.position.set(rx, -0.18 + (i % 3) * 0.05, rz);
    rMesh.scale.set(sc * 1.55, sc * 0.44, sc * 1.2);
    rMesh.rotation.set(i * 0.4, i * 1.1, 0);
    rMesh.receiveShadow = true;
    rMesh.castShadow = true;
    group.add(rMesh);
  }

  // Classic Stepped Bengali Pukur Ghat (ঘাট) descending clearly INTO the sparkling water
  for (let i = 0; i < 5; i++) {
    const step = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(9.6, 0.16, 0.72)),
      i % 2 === 0 ? creamStoneMat : stoneBorderMat
    );
    step.position.set(0, 0.01 - i * 0.125, 4.95 + i * 0.58);
    step.receiveShadow = true;
    step.castShadow = true;
    group.add(step);
  }

  // Carved low stone ghat parapet walls & corner pillars framing the pond entrance clearly!
  const parapetGeo = regGeo(new THREE.BoxGeometry(0.42, 0.58, 2.2));
  const pillarGeo = regGeo(new THREE.BoxGeometry(0.62, 1.55, 0.62));
  const pillarCapGeo = regGeo(new THREE.BoxGeometry(0.76, 0.18, 0.76));
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(parapetGeo, stoneBorderMat);
    wall.position.set(side * 4.88, 0.24, 5.45);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const pillar = new THREE.Mesh(pillarGeo, creamStoneMat);
    pillar.position.set(side * 4.88, 0.76, 6.45);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(pillarCapGeo, stoneBorderMat);
    cap.position.set(side * 4.88, 1.6, 6.45);
    group.add(cap);
  }

  // Two traditional terracotta clay Kolshi (মাটির কলসি) resting naturally on the ghat steps!
  const kolshiGeo = regGeo(
    new THREE.LatheGeometry([
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.11, 0.02),
      new THREE.Vector2(0.22, 0.18),
      new THREE.Vector2(0.19, 0.34),
      new THREE.Vector2(0.09, 0.43),
      new THREE.Vector2(0.13, 0.49),
    ], 16)
  );
  const terracottaPotMat = regMat(new THREE.MeshStandardMaterial({ color: 0xc26940, roughness: 0.76 }));
  const kolshi1 = new THREE.Mesh(kolshiGeo, terracottaPotMat);
  kolshi1.position.set(3.45, 0.08, 4.88);
  kolshi1.castShadow = true;
  group.add(kolshi1);
  const kolshi2 = new THREE.Mesh(kolshiGeo, terracottaPotMat);
  kolshi2.position.set(3.92, -0.05, 5.45);
  kolshi2.scale.setScalar(0.84);
  kolshi2.rotation.z = 0.18;
  kolshi2.castShadow = true;
  group.add(kolshi2);

  // Decorative warm brass lanterns on ghat pillars + guiding courtyard pathway bollards
  const pondLanternLights: THREE.PointLight[] = [];
  const lampPostGeo = regGeo(new THREE.CylinderGeometry(0.13, 0.21, 1.35, 10));
  const lampBulbGeo = regGeo(new THREE.SphereGeometry(0.18, 12, 10));
  const lampBulbMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe29a,
      emissive: 0xffaa3a,
      emissiveIntensity: 2.35,
      roughness: 0.15,
    })
  );
  const goldTrimMat = regMat(new THREE.MeshStandardMaterial({ color: 0xd4a448, roughness: 0.28, metalness: 0.88 }));
  const lampCapGeo = regGeo(new THREE.ConeGeometry(0.3, 0.26, 6));
  const lampCoords: Array<[number, number, number, boolean]> = [
    [-4.88, 6.45, 1.72, true],
    [4.88, 6.45, 1.72, true],
    [-4.2, 2.2, 0.08, false],
    [4.2, 2.2, 0.08, false],
    [-4.2, -1.2, 0.08, false],
    [4.2, -1.2, 0.08, false],
    [-4.2, -3.8, 0.08, true],
    [4.2, -3.8, 0.08, false],
  ];
  const lanternHaloMat = regMat(
    new THREE.SpriteMaterial({
      map: textures.petalGlow,
      color: 0xffb85c,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const cageGeo = regGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 5));
  const cageMat = regMat(new THREE.MeshStandardMaterial({ color: 0x352516, roughness: 0.45, metalness: 0.85 }));
  for (const [lx, lz, baseY, addLight] of lampCoords) {
    const post = new THREE.Group();
    post.position.set(lx, baseY, lz);
    const isPillarTop = baseY > 1.0;
    if (!isPillarTop) {
      const shaft = new THREE.Mesh(lampPostGeo, stoneBorderMat);
      shaft.position.y = 0.6;
      shaft.scale.set(0.85, 0.88, 0.85);
      shaft.castShadow = true;
      post.add(shaft);
    }
    const bulbY = isPillarTop ? 0.22 : 1.28;
    const bulb = new THREE.Mesh(lampBulbGeo, lampBulbMat);
    bulb.position.y = bulbY;
    post.add(bulb);
    for (let bi = 0; bi < 4; bi++) {
      const ba = (bi / 4) * Math.PI * 2 + 0.4;
      const bar = new THREE.Mesh(cageGeo, cageMat);
      bar.position.set(Math.cos(ba) * 0.2, bulbY, Math.sin(ba) * 0.2);
      post.add(bar);
    }
    const cap = new THREE.Mesh(lampCapGeo, goldTrimMat);
    cap.position.y = isPillarTop ? 0.44 : 1.5;
    post.add(cap);
    const halo = new THREE.Sprite(lanternHaloMat);
    halo.position.y = bulbY;
    halo.scale.setScalar(isPillarTop ? 2.1 : 1.45);
    post.add(halo);
    group.add(post);

    if (addLight) {
      const pl = new THREE.PointLight(0xffb55a, 4.4, 16, 1.4);
      pl.position.set(lx, baseY + (isPillarTop ? 0.35 : 1.38), lz + 0.15);
      group.add(pl);
      pondLanternLights.push(pl);
    }
  }

  // Carved stone pondside bench RIGHT BY THE GHAT where Ali Hosen sits peacefully!
  const aliBench = new THREE.Group();
  aliBench.position.set(-2.55, 0.08, 4.05);
  aliBench.rotation.y = 0.32;
  const benchTopGeo = regGeo(new THREE.BoxGeometry(2.0, 0.14, 0.68));
  const benchLegGeo = regGeo(new THREE.BoxGeometry(0.24, 0.44, 0.56));
  const aliBenchTop = new THREE.Mesh(benchTopGeo, creamStoneMat);
  aliBenchTop.position.y = 0.46;
  aliBenchTop.castShadow = true;
  aliBenchTop.receiveShadow = true;
  aliBench.add(aliBenchTop);
  for (const bx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(benchLegGeo, stoneBorderMat);
    leg.position.set(bx, 0.22, 0);
    leg.castShadow = true;
    aliBench.add(leg);
  }
  group.add(aliBench);

  // Subtle soft lantern beside Ali's bench so he is warmly backlit & unmistakable against the pond
  const benchLight = new THREE.PointLight(0xffba64, 5.2, 11, 1.45);
  benchLight.position.set(-3.45, 1.35, 3.85);
  group.add(benchLight);
  pondLanternLights.push(benchLight);

  // Secondary symmetrical pondside bench on east side
  const eastBench = new THREE.Group();
  eastBench.position.set(5.95, 0.08, 3.1);
  eastBench.rotation.y = -0.25;
  const ebTop = new THREE.Mesh(benchTopGeo, creamStoneMat);
  ebTop.position.y = 0.46;
  ebTop.castShadow = true;
  eastBench.add(ebTop);
  for (const bx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(benchLegGeo, stoneBorderMat);
    leg.position.set(bx, 0.22, 0);
    leg.castShadow = true;
    eastBench.add(leg);
  }
  group.add(eastBench);

  // === REALISTIC GLSL SHIMMERING POND WATER SHADER ===
  // Crystal clear waves, Fresnel sky reflection, sharp moonlight glitter path, warm lantern pools & shoreline rim!
  const waterUniforms = {
    uTime: { value: 0 },
    uIsNight: { value: 1.0 },
  };
  const waterGeo = regGeo(new THREE.CircleGeometry(14.7, 64));
  waterGeo.rotateX(-Math.PI / 2);
  waterGeo.scale(1.04, 1, 0.595);

  const waterMat = regMat(
    new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float w = sin(p.x * 0.72 + uTime * 1.4) * 0.025
                  + cos(p.z * 0.95 - uTime * 1.15) * 0.022
                  + sin((p.x + p.z) * 0.55 + uTime * 1.8) * 0.015;
          p.y += w;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIsNight;
        varying vec3 vWorldPos;
        varying vec2 vUv;

        void main() {
          vec3 V = normalize(cameraPosition - vWorldPos);

          // Procedural animated dual-octave ripple normals
          float nx = cos(vWorldPos.x * 1.8 + uTime * 1.65) * 0.06
                   + sin(vWorldPos.z * 2.9 - uTime * 1.25) * 0.045
                   + cos((vWorldPos.x - vWorldPos.z) * 3.7 + uTime * 2.1) * 0.025;
          float nz = sin(vWorldPos.z * 2.1 - uTime * 1.55) * 0.06
                   + cos(vWorldPos.x * 2.6 + uTime * 1.35) * 0.045
                   + sin((vWorldPos.x + vWorldPos.z) * 3.9 - uTime * 1.9) * 0.025;
          vec3 N = normalize(vec3(nx, 1.0, nz));

          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.6);

          // Night sapphire-indigo-teal luminous josna palette
          vec3 deepNight = vec3(0.04, 0.14, 0.27);
          vec3 skyReflNight = vec3(0.32, 0.56, 0.88);
          vec3 deepDay = vec3(0.09, 0.34, 0.40);
          vec3 skyReflDay = vec3(0.55, 0.74, 0.85);

          vec3 col = mix(
            mix(deepDay, deepNight, uIsNight),
            mix(skyReflDay, skyReflNight, uIsNight),
            clamp(fresnel * 1.2 + 0.14, 0.0, 1.0)
          );

          // Radiant silver-blue moonlight glitter river straight from full moon (12, 18.5, 58)
          vec3 moonDir = normalize(vec3(12.0, 18.5, 58.0) - vWorldPos);
          vec3 H = normalize(moonDir + V);
          float specSharp = pow(max(dot(N, H), 0.0), 76.0);
          float specSoft = pow(max(dot(N, H), 0.0), 11.0);
          // Sparkling ripple crests along moonlight corridor
          float glitter = smoothstep(0.54, 0.94, sin(vWorldPos.z * 5.0 - uTime * 2.5 + nx * 18.0) * 0.5 + 0.5);
          col += vec3(0.84, 0.92, 1.0) * (specSoft * 0.56 + specSharp * (1.25 + glitter * 0.85)) * mix(0.45, 1.28, uIsNight);

          // Warm golden-amber lantern reflection pools + subtle concentric ripple around the boat
          float dLeft = length(vWorldPos.xz - vec2(-4.88, 6.45));
          float dRight = length(vWorldPos.xz - vec2(4.88, 6.45));
          float dBoat = length(vWorldPos.xz - vec2(-3.9, 9.95));
          float dPalace = length((vWorldPos.xz - vec2(0.0, 5.2)) * vec2(0.42, 0.95));
          float rippleW = 0.84 + 0.28 * sin(vWorldPos.z * 4.5 + uTime * 2.8);
          float boatRing = sin(dBoat * 7.5 - uTime * 2.6) * exp(-dBoat * 0.55) * 0.18;
          col += vec3(0.68, 0.84, 0.98) * max(0.0, boatRing) * uIsNight;
          float warmGlow = (exp(-dLeft * 0.34) + exp(-dRight * 0.34) + exp(-dBoat * 0.32) * 1.28 + exp(-dPalace * 0.45) * 0.52) * rippleW;
          col += vec3(1.0, 0.68, 0.30) * warmGlow * mix(0.18, 0.58, uIsNight);

          // Natural wet-shore darkening + crisp pale shallow rim foam near the pond shoreline
          vec2 eUv = (vUv - 0.5) * 2.0;
          float rimDist = length(eUv);
          col *= mix(1.0, 0.74, smoothstep(0.76, 0.96, rimDist));
          float foam = smoothstep(0.86, 0.975, rimDist) * (0.4 + 0.35 * sin(vWorldPos.x * 2.6 + uTime * 1.6));
          col += vec3(0.66, 0.84, 0.96) * foam * 0.4;

          // Subtle gentle translucent shore edge alpha
          float alpha = mix(0.86, 0.97, 1.0 - smoothstep(0.88, 1.0, rimDist));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  );
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, -0.22, pondCenterZ);
  group.add(waterMesh);

  // Subtle moonlight reflection placeholder (shader handles real sharp glitter trail now)
  const moonReflectionMat = regMat(
    new THREE.MeshBasicMaterial({
      map: textures.moonHalo,
      color: 0xdbeaff,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const moonReflection = new THREE.Mesh(
    regGeo(new THREE.PlaneGeometry(5.5, 11.5)),
    moonReflectionMat
  );
  moonReflection.rotation.x = -Math.PI / 2;
  moonReflection.position.set(2.8, -0.19, 13.5);
  group.add(moonReflection);

  // Floating clay Prodeep (মাটির প্রদীপ) drifting softly across the night pond!
  const prodeepGroups: THREE.Group[] = [];
  const diyaBowlGeo = regGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.11, 0.01),
        new THREE.Vector2(0.16, 0.07),
        new THREE.Vector2(0.14, 0.09),
      ],
      14
    )
  );
  const diyaMat = regMat(new THREE.MeshStandardMaterial({ color: 0xb85f3c, roughness: 0.82 }));
  const flameGeo = regGeo(new THREE.SphereGeometry(0.055, 8, 8));
  flameGeo.scale(0.65, 1.5, 0.65);
  const flameMat = regMat(new THREE.MeshBasicMaterial({ color: 0xffd98a }));
  const diyaHaloMat = regMat(
    new THREE.SpriteMaterial({
      map: textures.petalGlow,
      color: 0xffb34d,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const diyaCoords: Array<[number, number]> = [
    [-1.4, 7.8],
    [1.6, 8.9],
    [-3.4, 10.6],
    [0.5, 12.6],
    [4.4, 11.6],
    [-0.9, 14.4],
  ];
  for (let i = 0; i < diyaCoords.length; i++) {
    const [dx, dz] = diyaCoords[i];
    const dg = new THREE.Group();
    const bowl = new THREE.Mesh(diyaBowlGeo, diyaMat);
    dg.add(bowl);
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 0.125;
    dg.add(flame);
    const halo = new THREE.Sprite(diyaHaloMat);
    halo.position.y = 0.15;
    halo.scale.setScalar(1.05);
    dg.add(halo);
    dg.position.set(dx, -0.2, dz);
    dg.userData = { baseX: dx, baseZ: dz, phase: i * 1.35, flame };
    group.add(dg);
    prodeepGroups.push(dg);
  }

  // === FULL MOON (চাঁদ) placed RIGHT OVER THE FAR SIDE OF THE POND (+Z) ===
  // When Tuba walks OUT of the palace doorway in FPP, the giant glowing moon hangs right above the shimmering pond!
  const moonGroup = new THREE.Group();
  moonGroup.position.set(12, 18.5, 58);
  const moonDisc = new THREE.Mesh(
    regGeo(new THREE.CircleGeometry(5.8, 36)),
    regMat(
      new THREE.MeshBasicMaterial({
        map: textures.moonSurface,
        transparent: true,
        fog: false,
      })
    )
  );
  moonDisc.lookAt(0, 2, 0);
  moonGroup.add(moonDisc);

  const moonHaloSprite = new THREE.Sprite(
    regMat(
      new THREE.SpriteMaterial({
        map: textures.moonHalo,
        color: 0xdbeaff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    )
  );
  moonHaloSprite.scale.setScalar(34);
  moonGroup.add(moonHaloSprite);
  group.add(moonGroup);

  // Twinkling Starfield across the moonlit night sky
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = 0.14 + Math.random() * 1.15;
    const r = 108;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 14;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = regGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = regMat(
    new THREE.PointsMaterial({
      color: 0xeaf2ff,
      size: 0.75,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      fog: false,
      sizeAttenuation: true,
    })
  );
  const starPoints = new THREE.Points(starGeo, starMat);
  group.add(starPoints);

  // Soft translucent moonlit cloud wisps drifting across the sky
  const cloudMat = regMat(
    new THREE.SpriteMaterial({
      map: textures.moonHalo,
      color: 0x5c7aa6,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  const clouds: THREE.Sprite[] = [];
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Sprite(cloudMat);
    const cx = -38 + i * 16;
    const cy = 19 + (i % 3) * 4.2;
    const cz = 46 + (i % 2) * 12;
    c.position.set(cx, cy, cz);
    c.scale.set(22 + (i % 3) * 7, 5.5 + (i % 2) * 2.2, 1);
    c.userData = { speed: 0.35 + (i % 3) * 0.12 };
    group.add(c);
    clouds.push(c);
  }

  // Traditional Bengali Country Boat (নৌকা) with textured weathered timber & mooring rope
  const woodMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.barkColor,
      bumpMap: textures.barkBump,
      bumpScale: 0.03,
      color: 0xa67954,
      roughness: 0.82,
    })
  );
  const darkWoodMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.barkColor,
      bumpMap: textures.barkBump,
      bumpScale: 0.04,
      color: 0x61422e,
      roughness: 0.86,
    })
  );
  const bambooMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.thatchColor,
      bumpMap: textures.thatchBump,
      bumpScale: 0.035,
      color: 0xd0ae72,
      roughness: 0.84,
    })
  );
  const boat = createCountryBoat(woodMat, darkWoodMat, bambooMat, lanternHaloMat, geometries, materials);
  boat.position.set(-4.1, -0.22, 9.95);
  boat.rotation.y = 0.36;
  boat.scale.setScalar(1.08);
  group.add(boat);

  // Soft radiant moonlit mist veil hovering lightly over the shimmering pond center
  const mistMat = regMat(
    new THREE.SpriteMaterial({
      map: textures.moonHalo,
      color: 0x8bb4eb,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  for (const [mx, my, mz, ms] of [[-1.5, 0.45, 13.5, 16], [4.2, 0.4, 12.2, 13]]) {
    const mist = new THREE.Sprite(mistMat);
    mist.position.set(mx, my, mz);
    mist.scale.set(ms * 1.5, ms * 0.32, 1);
    group.add(mist);
  }

  // Bamboo mooring stake beside boat + natural draped mooring rope curve
  const stake = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.06, 0.075, 1.8, 6)), bambooMat);
  stake.position.set(-6.55, 0.25, 9.2);
  stake.rotation.z = -0.1;
  group.add(stake);

  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.5, 0.58, 9.22),
    new THREE.Vector3(-6.18, 0.14, 9.52),
    new THREE.Vector3(-5.85, 0.16, 10.12),
  ]);
  const ropeGeo = regGeo(new THREE.TubeGeometry(ropeCurve, 14, 0.022, 6, false));
  const ropeMat = regMat(new THREE.MeshStandardMaterial({ color: 0x8f744f, roughness: 0.96 }));
  group.add(new THREE.Mesh(ropeGeo, ropeMat));

  // 3. Blooming White & Pink Shapla (শাপলা) / Lotus flowers floating across the pond
  const padGeo = regGeo(new THREE.CircleGeometry(0.45, 16, 0.14, Math.PI * 1.86));
  padGeo.rotateX(-Math.PI / 2);
  const padMat = regMat(new THREE.MeshStandardMaterial({ color: 0x2e6d39, roughness: 0.58, side: THREE.DoubleSide }));

  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.11, 0.12, 0, 0.3);
  petalShape.quadraticCurveTo(-0.11, 0.12, 0, 0);
  const lotusPetalGeo = regGeo(new THREE.ShapeGeometry(petalShape, 8));

  const pinkOuterMat = regMat(new THREE.MeshStandardMaterial({ color: 0xf498b5, roughness: 0.46, side: THREE.DoubleSide }));
  const pinkInnerMat = regMat(new THREE.MeshStandardMaterial({ color: 0xffd0e0, roughness: 0.42, side: THREE.DoubleSide }));
  const whiteOuterMat = regMat(new THREE.MeshStandardMaterial({ color: 0xfff8f2, roughness: 0.46, side: THREE.DoubleSide }));
  const whiteInnerMat = regMat(new THREE.MeshStandardMaterial({ color: 0xffeff0, roughness: 0.42, side: THREE.DoubleSide }));
  const centerMat = regMat(new THREE.MeshStandardMaterial({ color: 0xf4c445, roughness: 0.55 }));

  const lotusGroups: THREE.Group[] = [];
  const lotusCoords: Array<[number, number, number, boolean]> = [
    [-2.8, 8.0, 1.0, false],
    [-1.6, 8.9, 0.85, true],
    [2.6, 8.2, 1.12, false],
    [4.2, 9.2, 0.9, true],
    [-8.6, 12.8, 1.16, true],
    [7.8, 11.4, 1.15, false],
    [0.2, 11.6, 1.02, false],
    [2.2, 13.8, 1.2, true],
    [-3.8, 15.2, 1.04, true],
    [5.8, 15.0, 1.08, false],
    [9.4, 14.2, 0.95, true],
    [-0.4, 16.4, 1.06, false],
  ];
  for (const [lx, lz, sc, isWhite] of lotusCoords) {
    const lotus = createLotusOrShapla(
      lotusPetalGeo,
      isWhite ? whiteOuterMat : pinkOuterMat,
      isWhite ? whiteInnerMat : pinkInnerMat,
      centerMat,
      padGeo,
      padMat,
      sc
    );
    lotus.position.set(lx, -0.2, lz);
    lotus.rotation.y = (lx + lz) * 0.65;
    lotus.userData = { baseY: -0.2, phase: lx * 0.5 + lz * 0.3 };
    group.add(lotus);
    lotusGroups.push(lotus);
  }

  // 4. Feathered Swaying Kashful / Pond Reeds (কাশফুল ও শরবন) along the far banks
  // Replaces primitive sharp cone spikes with soft translucent feathered alpha plumes!
  const reedStalkGeo = regGeo(new THREE.CylinderGeometry(0.012, 0.022, 1.5, 5));
  const reedStalkMat = regMat(new THREE.MeshStandardMaterial({ color: 0x2e4a28, roughness: 0.94 }));
  const plumeCardGeo = regGeo(new THREE.PlaneGeometry(0.46, 0.96));
  const plumeCardMat = regMat(
    new THREE.MeshBasicMaterial({
      map: textures.kashfulPlume,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      color: 0xd0dcec,
    })
  );
  const reedCount = 42;
  const stalks = new THREE.InstancedMesh(reedStalkGeo, reedStalkMat, reedCount);
  const plumesA = new THREE.InstancedMesh(plumeCardGeo, plumeCardMat, reedCount);
  const plumesB = new THREE.InstancedMesh(plumeCardGeo, plumeCardMat, reedCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < reedCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const angle = side * (0.72 + (i / reedCount) * 1.85);
    const rx = Math.sin(angle) * (13.9 + (i % 3) * 0.45);
    const rz = pondCenterZ + Math.cos(angle) * (8.1 + (i % 3) * 0.35);
    const hScale = 0.78 + (i % 5) * 0.14;
    const rotY = i * 0.85;
    const leanZ = ((i % 4) - 1.5) * 0.09;

    dummy.position.set(rx, 0.56 * hScale, rz);
    dummy.rotation.set(0.06, rotY, leanZ);
    dummy.scale.set(1, hScale, 1);
    dummy.updateMatrix();
    stalks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(rx + Math.sin(leanZ) * 0.08, 1.48 * hScale, rz);
    dummy.rotation.set(0.06, rotY, leanZ);
    dummy.scale.set(0.95, 0.95, 1);
    dummy.updateMatrix();
    plumesA.setMatrixAt(i, dummy.matrix);

    dummy.rotation.set(0.06, rotY + Math.PI * 0.5, leanZ);
    dummy.updateMatrix();
    plumesB.setMatrixAt(i, dummy.matrix);
  }
  stalks.instanceMatrix.needsUpdate = true;
  plumesA.instanceMatrix.needsUpdate = true;
  plumesB.instanceMatrix.needsUpdate = true;
  stalks.computeBoundingSphere();
  plumesA.computeBoundingSphere();
  plumesB.computeBoundingSphere();
  group.add(stalks);
  group.add(plumesA);
  group.add(plumesB);

  // 5. Bengali Earthen Thatched Cottage (গ্রাম্য কুড়েঘর) tucked across the pond!
  const mudWallMat = regMat(
    new THREE.MeshStandardMaterial({
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.04,
      color: 0xb6946c,
      roughness: 0.95,
    })
  );
  const thatchMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.thatchColor,
      bumpMap: textures.thatchBump,
      bumpScale: 0.08,
      color: 0xc2a165,
      roughness: 0.98,
    })
  );
  const cottageGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.jaliWindow,
      emissiveMap: textures.jaliWindow,
      color: 0xffffff,
      emissive: 0xffa63d,
      emissiveIntensity: 1.5,
      roughness: 0.28,
    })
  );
  const cottage = createVillageCottage(
    mudWallMat,
    thatchMat,
    bambooMat,
    cottageGlowMat,
    lanternHaloMat,
    geometries,
    materials
  );
  cottage.position.set(13.5, 0, 24.5);
  cottage.rotation.y = -2.35;
  group.add(cottage);

  // Rustic Bamboo Fence along outer village lane
  const fenceGeo = regGeo(new THREE.BoxGeometry(2.6, 0.1, 0.08));
  const fPostGeo = regGeo(new THREE.CylinderGeometry(0.05, 0.055, 1.15, 6));
  for (let i = 0; i < 6; i++) {
    const fx = -19.5 + i * 2.55;
    const fz = 19.5 + i * 0.55;
    const post = new THREE.Mesh(fPostGeo, bambooMat);
    post.position.set(fx, 0.55, fz);
    group.add(post);
    if (i < 5) {
      for (const ry of [0.35, 0.72, 1.0]) {
        const rail = new THREE.Mesh(fenceGeo, bambooMat);
        rail.position.set(fx + 1.28, ry, fz + 0.27);
        rail.rotation.y = -0.21;
        group.add(rail);
      }
    }
  }

  // 6. Graceful Swaying Coconut & Betel-Nut Palm Trees (নারকেল ও সুপারি গাছ)
  const palmTrunkMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.barkColor,
      bumpMap: textures.barkBump,
      bumpScale: 0.075,
      color: 0x8f745c,
      roughness: 0.94,
    })
  );
  const palmFrondMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0x3f7537, roughness: 0.78, side: THREE.DoubleSide })
  );
  const palms: THREE.Group[] = [];
  const palmSpecs: Array<[number, number, number, number, number]> = [
    [-14.8, 12.2, 11.2, 1.4, -0.8],
    [-16.8, 16.5, 9.8, 1.1, 0.6],
    [14.6, 13.8, 11.8, -1.6, -0.4],
    [16.8, 18.2, 9.6, -1.0, 0.8],
    [8.2, 23.5, 10.6, -0.8, -1.2],
    [-9.4, 24.0, 11.4, 1.2, -1.0],
    [-18.2, -5.5, 10.8, 1.2, 0.5],
    [18.5, -5.2, 11.0, -1.1, 0.7],
  ];
  for (const [px, pz, h, lx, lz] of palmSpecs) {
    const p = createPalmTree(palmTrunkMat, palmFrondMat, h, lx, lz, geometries);
    p.position.set(px, 0, pz);
    p.userData.phase = px * 0.3 + pz * 0.2;
    group.add(p);
    palms.push(p);
  }

  // 7. Instanced Mango & Banyan Trees forming lush green village canopy
  const treeCoords: Array<[number, number, number]> = [
    [-17.2, -12.5, 1.25],
    [-21.0, 2.5, 1.18],
    [-22.5, 19.0, 1.35],
    [17.5, -12.0, 1.2],
    [21.2, 3.0, 1.18],
    [21.5, 22.0, 1.3],
    [-28, -22, 1.48],
    [28, -22, 1.42],
    [-15, -28, 1.36],
    [15, -29, 1.32],
    [-29, 11, 1.38],
    [30, 12, 1.34],
    [-2, 28, 1.28],
    [0, -35, 1.5],
  ];

  const trunkGeo = regGeo(new THREE.CylinderGeometry(0.28, 0.52, 3.8, 10));
  const trunkMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.barkColor,
      bumpMap: textures.barkBump,
      bumpScale: 0.08,
      color: 0x7c6049,
      roughness: 0.94,
    })
  );
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  const canopyGeo = regGeo(new THREE.DodecahedronGeometry(2.25, 1));
  const canopyMat = regMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }));
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length * 2);
  canopies.castShadow = true;
  canopies.receiveShadow = true;

  const cTmp = new THREE.Color();
  const leafShades = [0x2d5c33, 0x3a7038, 0x457c3b, 0x264f2c, 0x51833f];
  treeCoords.forEach(([tx, tz, sc], i) => {
    dummy.position.set(tx, 1.85 * sc, tz);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.15 * sc, tz);
    dummy.rotation.set(i * 0.4, i * 0.9, 0.1);
    dummy.scale.set(sc * 1.2, sc * 0.88, sc * 1.12);
    dummy.updateMatrix();
    canopies.setMatrixAt(i * 2, dummy.matrix);
    cTmp.setHex(leafShades[i % leafShades.length]);
    canopies.setColorAt(i * 2, cTmp);

    dummy.position.set(tx + (i % 2 === 0 ? 0.5 : -0.5), 5.3 * sc, tz + 0.25);
    dummy.rotation.set(0.2, i * 1.4, -0.15);
    dummy.scale.set(sc * 0.84, sc * 0.72, sc * 0.88);
    dummy.updateMatrix();
    canopies.setMatrixAt(i * 2 + 1, dummy.matrix);
    cTmp.setHex(leafShades[(i + 2) % leafShades.length]).offsetHSL(0.01, 0.02, 0.04);
    canopies.setColorAt(i * 2 + 1, cTmp);
  });
  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  group.add(trunks);
  group.add(canopies);

  // Multi-cluster textured shrubs with night jasmine & rose blooms flanking courtyard
  const flowerBedCoords: Array<[number, number]> = [
    [-7.4, -3.5],
    [-7.4, 0.2],
    [7.4, -3.5],
    [7.4, 0.2],
  ];
  const bushGeo = regGeo(new THREE.IcosahedronGeometry(0.42, 1));
  const bushMat = regMat(
    new THREE.MeshStandardMaterial({
      bumpMap: textures.grassBump,
      bumpScale: 0.05,
      color: 0x1e3f22,
      roughness: 0.92,
    })
  );
  const bloomGeo = regGeo(new THREE.SphereGeometry(0.068, 7, 6));
  const bloomColors = [0xd63a5c, 0xf2d9e4, 0xf5c869];
  for (const [fx, fz] of flowerBedCoords) {
    for (let k = -1; k <= 1; k++) {
      const baseZ = fz + k * 0.9;
      const puffs: Array<[number, number, number, number]> = [
        [0, 0.32, 0, 1.15],
        [-0.32, 0.26, 0.22, 0.82],
        [0.32, 0.24, -0.18, 0.85],
        [0.08, 0.52, 0.08, 0.72],
      ];
      for (const [ox, oy, oz, sc] of puffs) {
        const puff = new THREE.Mesh(bushGeo, bushMat);
        puff.position.set(fx + ox, oy, baseZ + oz);
        puff.scale.set(sc * 1.15, sc * 0.88, sc);
        puff.castShadow = true;
        group.add(puff);
      }
      for (let b = 0; b < 5; b++) {
        const bloom = new THREE.Mesh(
          bloomGeo,
          regMat(
            new THREE.MeshStandardMaterial({
              color: bloomColors[(b + Math.abs(k)) % 3],
              roughness: 0.65,
            })
          )
        );
        bloom.position.set(
          fx + Math.cos(b * 1.3) * 0.36,
          0.52 + (b % 2) * 0.16,
          baseZ + Math.sin(b * 1.3) * 0.34
        );
        group.add(bloom);
      }
    }
  }

  // Soft crossed curved grass blades tucked ONLY along the natural pond rocks & far banks (zero harsh spikes near marble!)
  const tuftGeo = regGeo(new THREE.PlaneGeometry(0.45, 0.36, 1, 2));
  const tPos = tuftGeo.attributes.position as THREE.BufferAttribute;
  for (let vi = 0; vi < tPos.count; vi++) {
    const ty = tPos.getY(vi) + 0.18;
    tPos.setY(vi, ty);
    tPos.setZ(vi, -(ty * ty) * 0.65);
  }
  tuftGeo.computeVertexNormals();
  const tuftMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.kashfulPlume,
      color: 0x2b5a2f,
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.95,
      side: THREE.DoubleSide,
    })
  );
  const tuftCount = 64;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  for (let i = 0; i < tuftCount; i++) {
    const a = (i / tuftCount) * Math.PI * 2;
    const radMod = 1.03 + (i % 4) * 0.03;
    const tx = Math.cos(a) * 14.5 * radMod;
    const tz = pondCenterZ + Math.sin(a) * 8.45 * radMod;
    if (tz < 7.6 && Math.abs(tx) < 7.6) {
      // Skip the entire front marble terrace & ghat area completely
      dummy.position.set(0, -10, 0);
      dummy.scale.setScalar(0.001);
    } else {
      const h = 0.8 + (i % 3) * 0.25;
      dummy.position.set(tx, -0.02, tz);
      dummy.rotation.set(0, i * 1.15, 0);
      dummy.scale.set(h, h, 1);
    }
    dummy.updateMatrix();
    tufts.setMatrixAt(i, dummy.matrix);
  }
  tufts.instanceMatrix.needsUpdate = true;
  tufts.computeBoundingSphere();
  group.add(tufts);

  // 8. Gentle gliding village birds high above the Rajprashad & pond
  const birds: THREE.Group[] = [];
  const wingGeo = regGeo(new THREE.PlaneGeometry(0.55, 0.16));
  const birdMat = regMat(new THREE.MeshBasicMaterial({ color: 0x2a2124, side: THREE.DoubleSide }));
  for (let i = 0; i < 6; i++) {
    const bird = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat);
    lw.position.x = -0.26;
    const rw = new THREE.Mesh(wingGeo, birdMat);
    rw.position.x = 0.26;
    bird.add(lw, rw);
    bird.userData = { lw, rw, angle: (i / 6) * Math.PI * 2, radius: 14 + (i % 3) * 4, height: 15 + (i % 3) * 2.5, speed: 0.18 + (i % 3) * 0.04 };
    group.add(bird);
    birds.push(bird);
  }

  // 9. Golden Fireflies around pond & palace garden
  const fireflyCount = 80;
  const ffPositions = new Float32Array(fireflyCount * 3);
  const ffBase = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const x = (Math.random() - 0.5) * 30;
    const y = 0.5 + Math.random() * 5.0;
    const z = -6 + Math.random() * 28;
    ffPositions[i * 3] = ffBase[i * 3] = x;
    ffPositions[i * 3 + 1] = ffBase[i * 3 + 1] = y;
    ffPositions[i * 3 + 2] = ffBase[i * 3 + 2] = z;
  }
  const ffGeo = regGeo(new THREE.BufferGeometry());
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  const ffMat = regMat(
    new THREE.PointsMaterial({
      map: textures.petalGlow,
      color: 0xffe694,
      size: 0.26,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })
  );
  const fireflies = new THREE.Points(ffGeo, ffMat);
  group.add(fireflies);

  // 10. Rose Petal Pool (dormant until the surprise reveal!)
  const petalPoolSize = 190;
  const petalPositions = new Float32Array(petalPoolSize * 3);
  const petalColors = new Float32Array(petalPoolSize * 3);
  const petals: PetalState[] = [];
  const palette = [
    new THREE.Color(0xe63956),
    new THREE.Color(0xff7d9c),
    new THREE.Color(0xffb5c8),
    new THREE.Color(0xf6c465),
  ];
  for (let i = 0; i < petalPoolSize; i++) {
    petalPositions[i * 3 + 1] = -99;
    const col = palette[i % palette.length];
    petalColors[i * 3] = col.r;
    petalColors[i * 3 + 1] = col.g;
    petalColors[i * 3 + 2] = col.b;
    petals.push({ active: false, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, phase: Math.random() * Math.PI * 2, life: 0, maxLife: 4 });
  }
  const petalGeo = regGeo(new THREE.BufferGeometry());
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPositions, 3));
  petalGeo.setAttribute('color', new THREE.BufferAttribute(petalColors, 3));
  const petalMat = regMat(
    new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, sizeAttenuation: true })
  );
  const petalPoints = new THREE.Points(petalGeo, petalMat);
  petalPoints.frustumCulled = false;
  group.add(petalPoints);

  let nextPetalCursor = 0;
  let celebrationEmitTimer = 0;

  const spawnPetalBurst = (origin: THREE.Vector3, count: number, spread = 1.6) => {
    for (let i = 0; i < count; i++) {
      const p = petals[nextPetalCursor];
      nextPetalCursor = (nextPetalCursor + 1) % petalPoolSize;
      p.active = true;
      p.x = origin.x + (Math.random() - 0.5) * spread * 2.1;
      p.y = origin.y + 0.6 + Math.random() * 2.6;
      p.z = origin.z + (Math.random() - 0.5) * spread * 1.5;
      p.vx = (Math.random() - 0.5) * 0.7;
      p.vy = 0.25 + Math.random() * 0.55;
      p.vz = (Math.random() - 0.5) * 0.7;
      p.life = 0;
      p.maxLife = 4.2 + Math.random() * 2.8;
    }
  };

  const update = (elapsed: number, dt: number, celebrationMode: boolean) => {
    waterUniforms.uTime.value = elapsed;
    textures.waterNormal.offset.x = (elapsed * 0.025) % 1;
    textures.waterNormal.offset.y = (elapsed * 0.018) % 1;

    // Gentle boat rocking on village pond
    boat.position.y = -0.22 + Math.sin(elapsed * 0.9) * 0.03;
    boat.rotation.z = Math.sin(elapsed * 0.75) * 0.035;
    boat.rotation.x = Math.cos(elapsed * 0.65) * 0.02;

    // Swaying palm crowns in warm breeze
    for (const p of palms) {
      const crown = p.userData.crown as THREE.Group;
      const ph = p.userData.phase as number;
      crown.rotation.z = Math.sin(elapsed * 0.75 + ph) * 0.045;
      crown.rotation.x = Math.cos(elapsed * 0.58 + ph) * 0.03;
    }

    // Bobbing shapla & lotus flowers
    for (const lotus of lotusGroups) {
      const phase = lotus.userData.phase as number;
      const baseY = lotus.userData.baseY as number;
      lotus.position.y = baseY + Math.sin(elapsed * 1.1 + phase) * 0.025;
      lotus.rotation.z = Math.sin(elapsed * 0.7 + phase) * 0.035;
    }

    // Gliding birds circling peacefully
    for (const bird of birds) {
      const d = bird.userData;
      d.angle += dt * d.speed;
      bird.position.set(
        Math.cos(d.angle) * d.radius,
        d.height + Math.sin(elapsed * 0.8 + d.angle) * 0.6,
        Math.sin(d.angle) * (d.radius * 0.72) + 2
      );
      bird.rotation.y = -d.angle;
      const flap = Math.sin(elapsed * 5.2 + d.angle * 3) * 0.42;
      d.lw.rotation.z = flap;
      d.rw.rotation.z = -flap;
    }

    // Fireflies drifting softly
    const fAttr = ffGeo.getAttribute('position') as THREE.BufferAttribute;
    const fArr = fAttr.array as Float32Array;
    for (let i = 0; i < fireflyCount; i++) {
      fArr[i * 3] = ffBase[i * 3] + Math.sin(elapsed * 0.52 + i * 1.7) * 0.78;
      fArr[i * 3 + 1] = ffBase[i * 3 + 1] + Math.sin(elapsed * 0.78 + i * 0.9) * 0.36;
      fArr[i * 3 + 2] = ffBase[i * 3 + 2] + Math.cos(elapsed * 0.48 + i * 1.3) * 0.78;
    }
    fAttr.needsUpdate = true;

    // Bobbing floating prodeep (water oil lamps)
    for (const dg of prodeepGroups) {
      const ph = dg.userData.phase as number;
      const bx = dg.userData.baseX as number;
      const bz = dg.userData.baseZ as number;
      const flame = dg.userData.flame as THREE.Mesh;
      dg.position.x = bx + Math.sin(elapsed * 0.32 + ph) * 0.24;
      dg.position.z = bz + Math.cos(elapsed * 0.26 + ph) * 0.18;
      dg.position.y = -0.21 + Math.sin(elapsed * 1.4 + ph) * 0.02;
      const flScale = 0.88 + Math.sin(elapsed * 8.5 + ph * 3) * 0.18;
      flame.scale.set(0.65 * flScale, 1.45 * flScale, 0.65 * flScale);
    }

    // Drifting moonlit night clouds
    for (const c of clouds) {
      c.position.x += (c.userData.speed as number) * dt;
      if (c.position.x > 65) c.position.x = -65;
    }

    // Gentle twinkle on starfield & subtle moon shimmer on pond
    starMat.opacity = 0.74 + Math.sin(elapsed * 1.1) * 0.16;
    moonReflectionMat.opacity = moonGroup.visible ? 0.08 + Math.sin(elapsed * 1.4) * 0.025 : 0;

    if (celebrationMode) {
      celebrationEmitTimer += dt;
      if (celebrationEmitTimer > 0.14) {
        celebrationEmitTimer = 0;
        spawnPetalBurst(new THREE.Vector3(-0.4, 2.2, 3.05), 3, 2.6);
      }
    }

    const pAttr = petalGeo.getAttribute('position') as THREE.BufferAttribute;
    const pArr = pAttr.array as Float32Array;
    for (let i = 0; i < petalPoolSize; i++) {
      const p = petals[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife || p.y < 0.05) {
        p.active = false;
        pArr[i * 3 + 1] = -99;
        continue;
      }
      p.vy -= 0.18 * dt;
      p.x += (p.vx + Math.sin(elapsed * 1.8 + p.phase) * 0.38) * dt;
      p.y += Math.max(-0.55, p.vy) * dt;
      p.z += (p.vz + Math.cos(elapsed * 1.4 + p.phase) * 0.32) * dt;
      pArr[i * 3] = p.x;
      pArr[i * 3 + 1] = p.y;
      pArr[i * 3 + 2] = p.z;
    }
    pAttr.needsUpdate = true;
  };

  const setNightMode = (isNight: boolean) => {
    waterUniforms.uIsNight.value = isNight ? 1.0 : 0.0;
    moonGroup.visible = isNight;
    starPoints.visible = isNight;
    moonReflection.visible = isNight;
    for (const dg of prodeepGroups) dg.visible = isNight;
    for (const c of clouds) c.visible = isNight;
    sunDisc.visible = !isNight;
    ffMat.opacity = isNight ? 0.94 : 0.42;
    ffMat.size = isNight ? 0.32 : 0.2;
  };

  return {
    group,
    waterMesh,
    waterUniforms,
    lotusGroups,
    fireflies,
    petalPoints,
    pondLanternLights,
    sunDisc,
    moonGroup,
    starPoints,
    moonReflection,
    setNightMode,
    spawnPetalBurst,
    update,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
