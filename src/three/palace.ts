import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface PalaceRig {
  group: THREE.Group;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  lanternLights: THREE.PointLight[];
  lanternBulbs: THREE.Mesh[];
  interiorGlow: THREE.PointLight;
  roofAndFrontGroup: THREE.Group;
  setInteriorViewFade: (inside: boolean, dt: number) => void;
  dispose: () => void;
}

function createOnionDomeGeometry(radius: number, height: number, segments = 28): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r: number;
    if (t < 0.22) {
      r = radius * (0.86 + Math.sin((t / 0.22) * Math.PI * 0.5) * 0.14);
    } else {
      const u = (t - 0.22) / 0.78;
      r = radius * Math.pow(Math.cos(u * Math.PI * 0.5), 0.78) * (1 - 0.18 * u * u);
    }
    pts.push(new THREE.Vector2(Math.max(0.01, r), t * height));
  }
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

function createKalashFinialGeometry(scale = 1): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18 * scale, 0.05 * scale),
    new THREE.Vector2(0.09 * scale, 0.18 * scale),
    new THREE.Vector2(0.2 * scale, 0.34 * scale),
    new THREE.Vector2(0.07 * scale, 0.52 * scale),
    new THREE.Vector2(0.12 * scale, 0.65 * scale),
    new THREE.Vector2(0.04 * scale, 0.85 * scale),
    new THREE.Vector2(0.006 * scale, 1.15 * scale),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createFlutedColumnGeometry(height: number, radius: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(radius * 1.45, 0),
    new THREE.Vector2(radius * 1.45, height * 0.07),
    new THREE.Vector2(radius * 1.25, height * 0.11),
    new THREE.Vector2(radius * 1.0, height * 0.15),
    new THREE.Vector2(radius * 0.94, height * 0.5),
    new THREE.Vector2(radius * 0.88, height * 0.82),
    new THREE.Vector2(radius * 1.15, height * 0.88),
    new THREE.Vector2(radius * 1.38, height * 0.94),
    new THREE.Vector2(radius * 1.42, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createArchWallGeometry(
  width: number,
  height: number,
  archWidth: number,
  archHeight: number,
  depth: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();

  const hole = new THREE.Path();
  const hw = archWidth / 2;
  const springY = archHeight * 0.56;
  hole.moveTo(-hw, 0);
  hole.lineTo(hw, 0);
  hole.lineTo(hw, springY);
  hole.quadraticCurveTo(hw * 0.92, archHeight * 0.86, 0, archHeight);
  hole.quadraticCurveTo(-hw * 0.92, archHeight * 0.86, -hw, springY);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createPalace(textures: ProceduralTextureSet): PalaceRig {
  const group = new THREE.Group();
  group.name = 'Rajprashad';
  // Palace sits on the north side (negative Z), facing south (+Z) toward the village pond
  group.position.set(0, 0, -14);

  // Separate group for upper facade & roof so camera looking inside remains unobstructed
  const roofAndFrontGroup = new THREE.Group();
  group.add(roofAndFrontGroup);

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
  const lanternLights: THREE.PointLight[] = [];

  const sandstoneMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.sandstoneColor,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.045,
      roughness: 0.84,
      metalness: 0.04,
      color: 0xf4dec5,
    })
  );

  const innerWallMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.sandstoneColor,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.03,
      roughness: 0.86,
      metalness: 0.02,
      color: 0xf8e7d3,
    })
  );

  const terracottaAccentMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.sandstoneColor,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.035,
      roughness: 0.78,
      metalness: 0.05,
      color: 0xc97656,
    })
  );

  const creamMarbleMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.creamPlasterColor,
      roughness: 0.42,
      metalness: 0.08,
      color: 0xfbf3e6,
    })
  );

  const plinthMarbleMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.marbleFloorColor,
      bumpMap: textures.marbleFloorBump,
      bumpScale: 0.025,
      roughness: 0.34,
      metalness: 0.08,
      color: 0xf4ebdc,
    })
  );

  const domeMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.creamPlasterColor,
      bumpMap: textures.domeRibsBump,
      bumpScale: 0.085,
      roughness: 0.34,
      metalness: 0.07,
      color: 0xfef6e6,
    })
  );

  const goldMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xdfb04f,
      roughness: 0.22,
      metalness: 0.92,
    })
  );

  const brassMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x926c2d,
      roughness: 0.34,
      metalness: 0.85,
    })
  );

  const woodDoorMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.woodDoorColor,
      bumpMap: textures.woodDoorBump,
      bumpScale: 0.06,
      roughness: 0.62,
      metalness: 0.08,
    })
  );

  const darkWoodMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x4d2d1a,
      roughness: 0.62,
      metalness: 0.08,
    })
  );

  const cushionMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b223b,
      roughness: 0.82,
      metalness: 0.04,
    })
  );

  const windowGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.jaliWindow,
      emissiveMap: textures.jaliWindow,
      color: 0xffffff,
      emissive: 0xffba5c,
      emissiveIntensity: 1.55,
      roughness: 0.25,
      metalness: 0.12,
    })
  );

  const carpetMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.carpetColor,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.015,
      roughness: 0.92,
      metalness: 0.02,
      color: 0xffffff,
    })
  );

  const bronzeCageMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x382818,
      roughness: 0.42,
      metalness: 0.85,
    })
  );

  const urnPalmMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x28542a,
      roughness: 0.72,
      side: THREE.DoubleSide,
    })
  );

  const terracottaUrnMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xa65336,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.025,
      roughness: 0.74,
    })
  );

  const glowHaloMat = regMat(
    new THREE.SpriteMaterial({
      map: textures.petalGlow,
      color: 0xffb85c,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  // 1. Raised Marble Plinth spanning all 3 connected explorable rooms (top at y = 1.2)
  const plinth = new THREE.Mesh(regGeo(new THREE.BoxGeometry(34.6, 1.2, 12.2)), plinthMarbleMat);
  plinth.position.set(0, 0.6, 0.0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const plinthTrim = new THREE.Mesh(regGeo(new THREE.BoxGeometry(35.1, 0.18, 12.7)), terracottaAccentMat);
  plinthTrim.position.set(0, 1.15, 0.0);
  plinthTrim.receiveShadow = true;
  group.add(plinthTrim);

  // 2. Grand Sweeping Staircase descending from z = 6.0 (world -8.0) down to courtyard (world -4.5)
  const stepCount = 6;
  const stairDepth = 3.6;
  for (let i = 0; i < stepCount; i++) {
    const h = 1.2 * ((stepCount - i) / stepCount);
    const d = (stairDepth / stepCount) * (i + 1);
    const w = 6.4 + i * 0.45;
    const step = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(w, 0.22, stairDepth / stepCount + 0.08)),
      i % 2 === 0 ? plinthMarbleMat : creamMarbleMat
    );
    step.position.set(0, h - 0.11, 5.9 + d - stairDepth / stepCount / 2);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
  }

  const cheekGeo = regGeo(new THREE.BoxGeometry(0.55, 1.35, 4.1));
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, sandstoneMat);
    cheek.position.set(side * 4.5, 0.62, 7.65);
    cheek.rotation.x = 0.24;
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    group.add(cheek);

    const postBase = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.76, 1.2, 0.76)), creamMarbleMat);
    postBase.position.set(side * 4.7, 0.6, 9.65);
    postBase.castShadow = true;
    postBase.receiveShadow = true;
    group.add(postBase);

    const postCap = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.9, 0.14, 0.9)), terracottaAccentMat);
    postCap.position.set(side * 4.7, 1.24, 9.65);
    group.add(postCap);

    // Carved terracotta urns with fanned royal palms flanking the staircase base
    const urn = new THREE.Group();
    urn.position.set(side * 5.75, 0.02, 9.3);
    const urnBody = new THREE.Mesh(
      regGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.01, 0),
            new THREE.Vector2(0.24, 0.02),
            new THREE.Vector2(0.18, 0.16),
            new THREE.Vector2(0.36, 0.42),
            new THREE.Vector2(0.34, 0.64),
            new THREE.Vector2(0.4, 0.72),
            new THREE.Vector2(0.32, 0.78),
          ],
          14
        )
      ),
      terracottaUrnMat
    );
    urnBody.castShadow = true;
    urn.add(urnBody);

    const leafGeo = regGeo(new THREE.PlaneGeometry(0.26, 0.95, 1, 3));
    const lPos = leafGeo.attributes.position as THREE.BufferAttribute;
    for (let vi = 0; vi < lPos.count; vi++) {
      const ly = lPos.getY(vi) + 0.475;
      lPos.setY(vi, ly);
      lPos.setZ(vi, -(ly * ly) * 0.34);
    }
    leafGeo.computeVertexNormals();
    for (let li = 0; li < 7; li++) {
      const lf = new THREE.Mesh(leafGeo, urnPalmMat);
      lf.position.y = 0.74;
      lf.rotation.order = 'YXZ';
      lf.rotation.y = (li / 7) * Math.PI * 2;
      lf.rotation.x = 0.52 + (li % 2) * 0.25;
      lf.castShadow = true;
      urn.add(lf);
    }
    group.add(urn);
  }

  // 3. === EXPLORABLE HOLLOW ROYAL HALL (অন্দরমহল) ===
  // Interior walkable bounds: local x in [-6.8, 6.8], local z in [-4.5, 3.3] (world z in [-18.5, -10.7])
  const hallFloor = new THREE.Mesh(regGeo(new THREE.BoxGeometry(15.2, 0.06, 9.0)), plinthMarbleMat);
  hallFloor.position.set(0, 1.22, -0.7);
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  // Ornate royal medallion carpet inside the hall with fringe edges
  const hallCarpet = new THREE.Mesh(regGeo(new THREE.BoxGeometry(3.8, 0.032, 7.8)), carpetMat);
  hallCarpet.position.set(0, 1.26, -0.5);
  hallCarpet.receiveShadow = true;
  group.add(hallCarpet);

  const fringeMat = regMat(new THREE.MeshStandardMaterial({ color: 0xe6c888, roughness: 0.9 }));
  const fringeGeo = regGeo(new THREE.BoxGeometry(3.75, 0.018, 0.14));
  for (const fz of [-4.45, 3.45]) {
    const fringe = new THREE.Mesh(fringeGeo, fringeMat);
    fringe.position.set(0, 1.255, fz);
    group.add(fringe);
  }

  // Back wall spanning Grand Hall + West Bedroom + East Library (local z = -5.0, world z = -19.0)
  const backWall = new THREE.Mesh(regGeo(new THREE.BoxGeometry(32.8, 8.8, 0.6)), innerWallMat);
  backWall.position.set(0, 1.2 + 4.4, -5.0);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Decorative central arched niche on back wall with warm glowing backdrop
  const backArch = new THREE.Mesh(
    regGeo(createArchWallGeometry(4.4, 4.6, 2.6, 3.3, 0.35)),
    creamMarbleMat
  );
  backArch.position.set(0, 1.2, -4.55);
  group.add(backArch);
  const backGlowPane = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(2.5, 3.2)), windowGlowMat);
  backGlowPane.position.set(0, 1.2 + 1.65, -4.68);
  group.add(backGlowPane);

  // Interior partition walls WITH WIDE OPEN ARCHED DOORWAYS into the West Bedroom & East Library!
  const partitionArchGeo = regGeo(createArchWallGeometry(8.6, 8.6, 2.8, 4.1, 0.55));
  const dadoRailGeo = regGeo(new THREE.BoxGeometry(0.14, 0.09, 2.6));
  for (const s of [-1, 1]) {
    const partWall = new THREE.Mesh(partitionArchGeo, innerWallMat);
    partWall.rotation.y = Math.PI / 2;
    partWall.position.set(s * 7.6, 1.2, -0.7);
    partWall.castShadow = true;
    partWall.receiveShadow = true;
    group.add(partWall);

    // Trim framing the archway entry inside the grand hall
    const archTrim = new THREE.Mesh(
      regGeo(createArchWallGeometry(3.5, 4.6, 2.8, 4.1, 0.66)),
      goldMat
    );
    archTrim.rotation.y = Math.PI / 2;
    archTrim.position.set(s * 7.6, 1.2, -0.7);
    group.add(archTrim);

    // Subtle dado rail accent flanking archway
    for (const dz of [-3.4, 2.0]) {
      const dadoRail = new THREE.Mesh(dadoRailGeo, goldMat);
      dadoRail.position.set(s * 7.27, 2.42, dz);
      group.add(dadoRail);
    }

    // Ornate caged interior wall sconce lantern beside archway
    const sconceArm = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.26, 0.05, 0.05)), brassMat);
    sconceArm.position.set(s * 7.18, 3.9, 1.2);
    group.add(sconceArm);
    const sconce = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.11, 0.09, 0.24, 8)),
      regMat(
        new THREE.MeshStandardMaterial({
          color: 0xffe49a,
          emissive: 0xffaa44,
          emissiveIntensity: 2.1,
          roughness: 0.2,
        })
      )
    );
    sconce.position.set(s * 7.05, 4.02, 1.2);
    group.add(sconce);
    const sHalo = new THREE.Sprite(glowHaloMat);
    sHalo.position.set(s * 7.05, 4.02, 1.2);
    sHalo.scale.setScalar(1.3);
    group.add(sHalo);
  }

  // === WEST ROYAL BEDROOM (রানীমহল: local x in [-15.8, -7.9], z in [-4.5, 3.3]) ===
  const wingFloorGeo = regGeo(new THREE.BoxGeometry(8.6, 0.06, 9.0));
  const westFloor = new THREE.Mesh(wingFloorGeo, plinthMarbleMat);
  westFloor.position.set(-11.8, 1.22, -0.7);
  westFloor.receiveShadow = true;
  group.add(westFloor);

  const westRug = new THREE.Mesh(regGeo(new THREE.BoxGeometry(4.4, 0.032, 5.2)), carpetMat);
  westRug.position.set(-11.8, 1.26, -0.7);
  westRug.receiveShadow = true;
  group.add(westRug);

  // Royal Four-Poster Canopy Bed (পালঙ্ক) in West Bedroom
  const bed = new THREE.Group();
  bed.position.set(-12.6, 1.24, -2.5);
  const bedFrame = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.8, 0.45, 2.1)), darkWoodMat);
  bedFrame.position.y = 0.25;
  bedFrame.castShadow = true;
  bed.add(bedFrame);
  const mattress = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.55, 0.26, 1.88)), creamMarbleMat);
  mattress.position.y = 0.56;
  bed.add(mattress);
  const quilt = new THREE.Mesh(regGeo(new THREE.BoxGeometry(1.75, 0.28, 1.9)), cushionMat);
  quilt.position.set(0.4, 0.57, 0);
  bed.add(quilt);
  for (const pz of [-0.46, 0.46]) {
    const pillow = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.58, 10)), goldMat);
    pillow.rotation.x = Math.PI / 2;
    pillow.position.set(-0.88, 0.78, pz);
    bed.add(pillow);
  }
  const postGeo = regGeo(new THREE.CylinderGeometry(0.065, 0.08, 2.9, 10));
  for (const [px, pz] of [[-1.3, -0.95], [1.3, -0.95], [-1.3, 0.95], [1.3, 0.95]]) {
    const post = new THREE.Mesh(postGeo, darkWoodMat);
    post.position.set(px, 1.48, pz);
    bed.add(post);
  }
  const canopyTop = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.85, 0.12, 2.15)), cushionMat);
  canopyTop.position.set(0, 2.92, 0);
  bed.add(canopyTop);
  const canopyValance = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.9, 0.18, 2.2)), goldMat);
  canopyValance.position.set(0, 2.86, 0);
  bed.add(canopyValance);
  group.add(bed);

  // Dressing mirror & bedside warm lamp inside West Bedroom
  const vanity = new THREE.Mesh(regGeo(new THREE.BoxGeometry(1.4, 0.85, 0.55)), darkWoodMat);
  vanity.position.set(-14.6, 1.66, 0.9);
  group.add(vanity);
  const vanityMirror = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.1, 1.15, 0.85)), goldMat);
  vanityMirror.position.set(-15.15, 2.55, 0.9);
  group.add(vanityMirror);

  const westLampLight = new THREE.PointLight(0xffb96c, 4.8, 12, 1.45);
  westLampLight.position.set(-11.8, 3.8, -0.8);
  group.add(westLampLight);
  lanternLights.push(westLampLight);

  // === EAST ROYAL LIBRARY (রাজকীয় পাঠাগার: local x in [7.9, 15.8], z in [-4.5, 3.3]) ===
  const eastFloor = new THREE.Mesh(wingFloorGeo, plinthMarbleMat);
  eastFloor.position.set(11.8, 1.22, -0.7);
  eastFloor.receiveShadow = true;
  group.add(eastFloor);

  const eastRug = new THREE.Mesh(regGeo(new THREE.BoxGeometry(4.4, 0.032, 5.2)), carpetMat);
  eastRug.position.set(11.8, 1.26, -0.7);
  eastRug.receiveShadow = true;
  group.add(eastRug);

  // Tall Carved Teakwood Bookshelves lining the East Library back wall
  const bookColors = [0x8c2335, 0x1b4d3e, 0x263a6b, 0x8a5d22, 0x5c2c52, 0x3f4e32];
  for (const bx of [10.4, 13.4]) {
    const shelfFrame = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.3, 3.8, 0.55)), darkWoodMat);
    shelfFrame.position.set(bx, 3.14, -4.35);
    shelfFrame.castShadow = true;
    group.add(shelfFrame);
    for (let row = 0; row < 4; row++) {
      const sy = 1.9 + row * 0.78;
      for (let bi = -3; bi <= 3; bi++) {
        const bMat = regMat(
          new THREE.MeshStandardMaterial({
            color: bookColors[(Math.abs(bi) + row + Math.floor(bx)) % bookColors.length],
            roughness: 0.78,
          })
        );
        const book = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.24, 0.52 + (bi % 2) * 0.06, 0.36)), bMat);
        book.position.set(bx + bi * 0.28, sy, -4.2);
        group.add(book);
      }
    }
  }

  // Antique Reading Desk + Brass Lamp + Crimson Velvet Chair
  const desk = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.2, 0.85, 1.05)), darkWoodMat);
  desk.position.set(12.2, 1.66, -0.2);
  desk.castShadow = true;
  group.add(desk);
  const scroll = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.55, 0.03, 0.4)), creamMarbleMat);
  scroll.position.set(12.1, 2.1, -0.15);
  scroll.rotation.y = 0.2;
  group.add(scroll);
  const deskLamp = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.26, 8)),
    regMat(new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffaa44, emissiveIntensity: 2.2 }))
  );
  deskLamp.position.set(12.9, 2.24, -0.35);
  group.add(deskLamp);

  const chair = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.76, 0.55, 0.74)), cushionMat);
  chair.position.set(12.2, 1.52, -1.25);
  group.add(chair);
  const chairBack = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.76, 0.85, 0.16)), darkWoodMat);
  chairBack.position.set(12.2, 2.1, -1.56);
  group.add(chairBack);

  const eastLampLight = new THREE.PointLight(0xffb96c, 4.8, 12, 1.45);
  eastLampLight.position.set(12.2, 3.8, -0.6);
  group.add(eastLampLight);
  lanternLights.push(eastLampLight);

  // Interior Royal Furniture: Wooden Diwan Sofa (left) & Table + Flower Vase (right)
  const diwan = new THREE.Group();
  diwan.position.set(-4.6, 1.24, -1.8);
  diwan.rotation.y = Math.PI * 0.42;
  const diwanBase = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.4, 0.42, 0.95)), darkWoodMat);
  diwanBase.position.y = 0.21;
  diwanBase.castShadow = true;
  diwanBase.receiveShadow = true;
  diwan.add(diwanBase);
  const diwanSeat = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.26, 0.18, 0.86)), cushionMat);
  diwanSeat.position.y = 0.49;
  diwan.add(diwanSeat);
  const diwanBack = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.34, 0.56, 0.18)), darkWoodMat);
  diwanBack.position.set(0, 0.72, -0.38);
  diwan.add(diwanBack);
  for (const bx of [-0.95, 0.95]) {
    const bolster = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.65, 10)), goldMat);
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(bx, 0.65, 0.02);
    diwan.add(bolster);
  }
  group.add(diwan);

  // Side carved table with brass vase & crimson roses
  const table = new THREE.Group();
  table.position.set(4.5, 1.24, -1.6);
  const tTop = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 16)), darkWoodMat);
  tTop.position.y = 0.68;
  tTop.castShadow = true;
  table.add(tTop);
  const tLeg = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.12, 0.22, 0.66, 12)), darkWoodMat);
  tLeg.position.y = 0.33;
  table.add(tLeg);
  const vase = new THREE.Mesh(regGeo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.12, 0.02),
    new THREE.Vector2(0.18, 0.18),
    new THREE.Vector2(0.08, 0.36),
    new THREE.Vector2(0.11, 0.44),
  ], 14)), brassMat);
  vase.position.y = 0.72;
  table.add(vase);
  const flowerMat = regMat(new THREE.MeshStandardMaterial({ color: 0xd93053, roughness: 0.5 }));
  const marigoldMat = regMat(new THREE.MeshStandardMaterial({ color: 0xf4a836, roughness: 0.55 }));
  for (let f = 0; f < 5; f++) {
    const a = (f / 5) * Math.PI * 2;
    const fl = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.075, 8, 8)),
      f % 2 === 0 ? flowerMat : marigoldMat
    );
    fl.position.set(Math.cos(a) * 0.11, 1.22 + (f % 2) * 0.04, Math.sin(a) * 0.11);
    table.add(fl);
  }
  group.add(table);

  // Tiered Royal Brass & Crystal Chandelier inside the hall
  const chandelier = new THREE.Group();
  chandelier.position.set(0, 6.25, -0.8);
  const chain = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.25, 8)), goldMat);
  chain.position.y = 1.45;
  chandelier.add(chain);
  const stem = new THREE.Mesh(regGeo(new THREE.LatheGeometry([
    new THREE.Vector2(0.02, -0.58),
    new THREE.Vector2(0.18, -0.35),
    new THREE.Vector2(0.09, -0.05),
    new THREE.Vector2(0.24, 0.15),
    new THREE.Vector2(0.08, 0.45),
    new THREE.Vector2(0.04, 0.72),
  ], 14)), goldMat);
  chandelier.add(stem);

  const hoop = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.95, 0.042, 8, 28)), goldMat);
  hoop.rotation.x = Math.PI / 2;
  chandelier.add(hoop);
  const upperHoop = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.56, 0.032, 8, 24)), goldMat);
  upperHoop.rotation.x = Math.PI / 2;
  upperHoop.position.y = 0.42;
  chandelier.add(upperHoop);

  const crystalMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffe4aa,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.4,
      transparent: true,
      opacity: 0.85,
    })
  );
  const globeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe8a8,
      emissive: 0xffb34d,
      emissiveIntensity: 2.3,
      roughness: 0.15,
    })
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const arm = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.95, 0.028, 0.028)), goldMat);
    arm.position.set(Math.cos(a) * 0.47, 0.0, Math.sin(a) * 0.47);
    arm.rotation.y = -a;
    chandelier.add(arm);

    const shade = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.085, 0.06, 0.17, 10)), globeMat);
    shade.position.set(Math.cos(a) * 0.95, 0.14, Math.sin(a) * 0.95);
    chandelier.add(shade);

    const drop = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.055, 0)), crystalMat);
    drop.position.set(Math.cos(a) * 0.95, -0.18, Math.sin(a) * 0.95);
    drop.scale.set(0.65, 1.8, 0.65);
    chandelier.add(drop);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const g = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.065, 0.05, 0.14, 8)), globeMat);
    g.position.set(Math.cos(a) * 0.56, 0.52, Math.sin(a) * 0.56);
    chandelier.add(g);
  }
  const chandelierHalo = new THREE.Sprite(glowHaloMat);
  chandelierHalo.position.y = 0.2;
  chandelierHalo.scale.setScalar(3.4);
  chandelier.add(chandelierHalo);
  roofAndFrontGroup.add(chandelier);

  // Warm interior hall glow light (illuminates Tuba warmly inside the palace!)
  const interiorGlow = new THREE.PointLight(0xffc275, 6.5, 16, 1.35);
  interiorGlow.position.set(0, 5.2, -0.8);
  group.add(interiorGlow);

  // 4. Outer Left & Right Hollow Palace Wing Enclosures (West Bedroom & East Library!)
  const outerEndWallGeo = regGeo(new THREE.BoxGeometry(0.65, 8.8, 9.2));
  const outerFrontWingGeo = regGeo(new THREE.BoxGeometry(8.6, 8.8, 0.7));
  for (const side of [-1, 1]) {
    // Far outer end wall (x = ±16.0)
    const endWall = new THREE.Mesh(outerEndWallGeo, sandstoneMat);
    endWall.position.set(side * 16.0, 1.2 + 4.4, -0.7);
    endWall.castShadow = true;
    endWall.receiveShadow = true;
    group.add(endWall);

    // Front exterior facade wall enclosing bedroom/library (z = 3.65)
    const frontWing = new THREE.Mesh(outerFrontWingGeo, sandstoneMat);
    frontWing.position.set(side * 11.8, 1.2 + 4.4, 3.65);
    frontWing.castShadow = true;
    frontWing.receiveShadow = true;
    roofAndFrontGroup.add(frontWing);

    // Glowing arched jali windows on exterior facade AND inside outer wall
    const wingArch = regGeo(createArchWallGeometry(3.2, 4.1, 1.65, 2.85, 0.45));
    const frame = new THREE.Mesh(wingArch, creamMarbleMat);
    frame.position.set(side * 11.8, 1.3, 4.1);
    frame.castShadow = true;
    roofAndFrontGroup.add(frame);

    const pane = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(1.6, 2.75)), windowGlowMat);
    pane.position.set(side * 11.8, 2.72, 3.92);
    roofAndFrontGroup.add(pane);
    const sill = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.3, 0.16, 0.46)), creamMarbleMat);
    sill.position.set(side * 11.8, 1.32, 4.25);
    roofAndFrontGroup.add(sill);

    const upperFrame = new THREE.Mesh(wingArch, terracottaAccentMat);
    upperFrame.position.set(side * 11.8, 5.75, 4.1);
    upperFrame.scale.set(0.88, 0.85, 0.9);
    roofAndFrontGroup.add(upperFrame);

    const upperPane = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(1.5, 2.5)), windowGlowMat);
    upperPane.position.set(side * 11.8, 7.0, 3.92);
    roofAndFrontGroup.add(upperPane);
    const chhajja = new THREE.Mesh(regGeo(new THREE.BoxGeometry(2.7, 0.12, 0.65)), terracottaAccentMat);
    chhajja.position.set(side * 11.8, 9.05, 4.4);
    chhajja.rotation.x = 0.28;
    roofAndFrontGroup.add(chhajja);

    // Interior glowing window on far side wall of bedroom/library
    const sidePane = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(1.9, 2.8)), windowGlowMat);
    sidePane.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    sidePane.position.set(side * 15.62, 3.4, -0.7);
    group.add(sidePane);

    const band = new THREE.Mesh(regGeo(new THREE.BoxGeometry(8.8, 0.36, 9.4)), terracottaAccentMat);
    band.position.set(side * 11.8, 5.65, -0.7);
    roofAndFrontGroup.add(band);

    const roofCornice = new THREE.Mesh(regGeo(new THREE.BoxGeometry(8.95, 0.38, 9.55)), creamMarbleMat);
    roofCornice.position.set(side * 11.8, 9.95, -0.7);
    roofAndFrontGroup.add(roofCornice);

    // Solid roof slab over each side wing room
    const wingRoof = new THREE.Mesh(regGeo(new THREE.BoxGeometry(8.8, 0.5, 9.4)), creamMarbleMat);
    wingRoof.position.set(side * 11.8, 10.1, -0.7);
    wingRoof.castShadow = true;
    roofAndFrontGroup.add(wingRoof);

    // Carved Mughal roofline merlons (kangura battlements) across wing front
    const merlonGeo = regGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.56, 6));
    merlonGeo.scale(1.15, 1, 0.55);
    for (let mi = -3; mi <= 3; mi++) {
      const m = new THREE.Mesh(merlonGeo, creamMarbleMat);
      m.position.set(side * 11.8 + mi * 1.12, 10.35, 4.12);
      roofAndFrontGroup.add(m);
    }
  }

  // Front connecting walls flanking the central doorway (hollow gap in middle for Tuba!)
  const frontSideWallGeo = regGeo(new THREE.BoxGeometry(5.2, 8.8, 0.8));
  for (const s of [-1, 1]) {
    const fsw = new THREE.Mesh(frontSideWallGeo, sandstoneMat);
    fsw.position.set(s * 4.5, 1.2 + 4.4, 3.65);
    fsw.castShadow = true;
    fsw.receiveShadow = true;
    roofAndFrontGroup.add(fsw);

    const fArch = new THREE.Mesh(
      regGeo(createArchWallGeometry(2.8, 3.6, 1.35, 2.5, 0.38)),
      creamMarbleMat
    );
    fArch.position.set(s * 4.6, 1.3, 4.15);
    roofAndFrontGroup.add(fArch);
    const fPane = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(1.3, 2.4)), windowGlowMat);
    fPane.position.set(s * 4.6, 2.55, 4.02);
    roofAndFrontGroup.add(fPane);
  }

  // Central Grand Arched Portal (iwan) — clear walkable opening beneath arch!
  const portalWall = new THREE.Mesh(
    regGeo(createArchWallGeometry(8.2, 10.6, 3.6, 5.2, 1.1)),
    creamMarbleMat
  );
  portalWall.position.set(0, 1.2, 4.15);
  portalWall.castShadow = true;
  portalWall.receiveShadow = true;
  roofAndFrontGroup.add(portalWall);

  // Flat Palace Roof Slab covering the explorable hall
  const roofSlab = new THREE.Mesh(regGeo(new THREE.BoxGeometry(15.6, 0.5, 9.4)), creamMarbleMat);
  roofSlab.position.set(0, 10.1, -0.7);
  roofSlab.castShadow = true;
  roofAndFrontGroup.add(roofSlab);

  const portalCrown = new THREE.Mesh(regGeo(new THREE.BoxGeometry(8.95, 0.65, 1.75)), terracottaAccentMat);
  portalCrown.position.set(0, 11.85, 4.15);
  roofAndFrontGroup.add(portalCrown);

  // Ornamental roofline merlons crowning the central iwan portal
  const portalMerlonGeo = regGeo(new THREE.CylinderGeometry(0.2, 0.27, 0.68, 6));
  portalMerlonGeo.scale(1.15, 1, 0.55);
  for (let mi = -4; mi <= 4; mi++) {
    const pm = new THREE.Mesh(portalMerlonGeo, creamMarbleMat);
    pm.position.set(mi * 0.96, 12.42, 4.78);
    roofAndFrontGroup.add(pm);
  }

  // Upper central Jharokha balcony with carved balustrade & corbel brackets
  const jharokha = new THREE.Mesh(
    regGeo(createArchWallGeometry(3.8, 3.2, 1.9, 2.35, 0.55)),
    terracottaAccentMat
  );
  jharokha.position.set(0, 8.1, 4.9);
  roofAndFrontGroup.add(jharokha);
  const jharokhaGlass = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(1.9, 2.3)), windowGlowMat);
  jharokhaGlass.position.set(0, 9.3, 4.78);
  roofAndFrontGroup.add(jharokhaGlass);
  const jharokhaLedge = new THREE.Mesh(regGeo(new THREE.BoxGeometry(4.55, 0.3, 1.48)), creamMarbleMat);
  jharokhaLedge.position.set(0, 8.0, 4.95);
  roofAndFrontGroup.add(jharokhaLedge);
  const jharokhaEave = new THREE.Mesh(regGeo(new THREE.BoxGeometry(4.6, 0.14, 0.95)), terracottaAccentMat);
  jharokhaEave.position.set(0, 11.2, 5.15);
  jharokhaEave.rotation.x = 0.26;
  roofAndFrontGroup.add(jharokhaEave);
  // Decorative carved corbels supporting the jharokha overhang
  const corbelGeo = regGeo(new THREE.BoxGeometry(0.24, 0.44, 0.62));
  for (const cx of [-1.65, -0.82, 0, 0.82, 1.65]) {
    const corbel = new THREE.Mesh(corbelGeo, creamMarbleMat);
    corbel.position.set(cx, 7.68, 5.18);
    roofAndFrontGroup.add(corbel);
  }
  // Balustrade rail & spindles
  const balRail = new THREE.Mesh(regGeo(new THREE.BoxGeometry(4.35, 0.08, 0.12)), goldMat);
  balRail.position.set(0, 8.76, 5.56);
  roofAndFrontGroup.add(balRail);
  const spindleGeo = regGeo(new THREE.CylinderGeometry(0.04, 0.055, 0.6, 8));
  for (let bx = -1.95; bx <= 1.96; bx += 0.48) {
    const sp = new THREE.Mesh(spindleGeo, creamMarbleMat);
    sp.position.set(bx, 8.44, 5.56);
    roofAndFrontGroup.add(sp);
  }

  // 5. Swinging Double Teakwood Palace Doors (auto-open as Tuba walks near!)
  const doorWidth = 1.68;
  const doorHeight = 3.95;
  const doorGeo = regGeo(new THREE.BoxGeometry(doorWidth, doorHeight, 0.16));

  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.72, 1.2, 3.65);
  const leftDoorMesh = new THREE.Mesh(doorGeo, woodDoorMat);
  leftDoorMesh.position.set(doorWidth / 2, doorHeight / 2, 0);
  leftDoorMesh.castShadow = true;
  leftDoorPivot.add(leftDoorMesh);
  const handleGeo = regGeo(new THREE.TorusGeometry(0.11, 0.025, 10, 18));
  const leftHandle = new THREE.Mesh(handleGeo, goldMat);
  leftHandle.position.set(doorWidth - 0.25, 1.45, 0.12);
  leftDoorPivot.add(leftHandle);
  group.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.72, 1.2, 3.65);
  const rightDoorMesh = new THREE.Mesh(doorGeo, woodDoorMat);
  rightDoorMesh.position.set(-doorWidth / 2, doorHeight / 2, 0);
  rightDoorMesh.castShadow = true;
  rightDoorPivot.add(rightDoorMesh);
  const rightHandle = new THREE.Mesh(handleGeo, goldMat);
  rightHandle.position.set(-doorWidth + 0.25, 1.45, 0.12);
  rightDoorPivot.add(rightHandle);
  group.add(rightDoorPivot);

  // 6. Fluted Columns across the grand veranda facade
  const colGeo = regGeo(createFlutedColumnGeometry(5.1, 0.34));
  const colPositionsX = [-15.2, -4.3, -2.55, 2.55, 4.3, 15.2];
  for (const cx of colPositionsX) {
    const col = new THREE.Mesh(colGeo, creamMarbleMat);
    col.position.set(cx, 1.2, 5.2);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);
  }

  const canopy = new THREE.Mesh(regGeo(new THREE.BoxGeometry(8.9, 0.32, 2.2)), terracottaAccentMat);
  canopy.position.set(0, 6.45, 5.2);
  roofAndFrontGroup.add(canopy);

  // 7. Majestic Onion Domes & Gilded Kalash Finials
  const mainDomeGeo = regGeo(createOnionDomeGeometry(3.6, 4.7, 32));
  const mainKalashGeo = regGeo(createKalashFinialGeometry(1.25));
  const sideDomeGeo = regGeo(createOnionDomeGeometry(1.9, 2.8, 24));
  const sideKalashGeo = regGeo(createKalashFinialGeometry(0.8));

  const mainDomeDrum = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(3.2, 3.32, 1.25, 28)), terracottaAccentMat);
  mainDomeDrum.position.set(0, 12.1, 0.8);
  roofAndFrontGroup.add(mainDomeDrum);
  const mainDrumTrim = new THREE.Mesh(regGeo(new THREE.TorusGeometry(3.3, 0.08, 8, 36)), goldMat);
  mainDrumTrim.rotation.x = Math.PI / 2;
  mainDrumTrim.position.set(0, 12.7, 0.8);
  roofAndFrontGroup.add(mainDrumTrim);
  const mainDome = new THREE.Mesh(mainDomeGeo, domeMat);
  mainDome.position.set(0, 12.6, 0.8);
  mainDome.castShadow = true;
  roofAndFrontGroup.add(mainDome);
  // Gilded lotus petal collar (padmakosha) crowning main onion dome
  const mainLotusBase = new THREE.Mesh(regGeo(new THREE.ConeGeometry(1.12, 0.65, 16)), goldMat);
  mainLotusBase.position.set(0, 17.0, 0.8);
  roofAndFrontGroup.add(mainLotusBase);
  const mainFinial = new THREE.Mesh(mainKalashGeo, goldMat);
  mainFinial.position.set(0, 17.22, 0.8);
  roofAndFrontGroup.add(mainFinial);

  const minaretGeo = regGeo(new THREE.CylinderGeometry(0.65, 0.88, 12.2, 16));
  const minaretCapGeo = regGeo(createOnionDomeGeometry(0.95, 1.5, 18));
  const minaretFinialGeo = regGeo(createKalashFinialGeometry(0.45));
  const slitGeo = regGeo(new THREE.PlaneGeometry(0.24, 0.72));

  for (const side of [-1, 1]) {
    const drum = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(1.7, 1.78, 0.85, 22)), terracottaAccentMat);
    drum.position.set(side * 11.8, 10.35, 1.0);
    roofAndFrontGroup.add(drum);
    const drumTrim = new THREE.Mesh(regGeo(new THREE.TorusGeometry(1.74, 0.06, 8, 28)), goldMat);
    drumTrim.rotation.x = Math.PI / 2;
    drumTrim.position.set(side * 11.8, 10.74, 1.0);
    roofAndFrontGroup.add(drumTrim);
    const sDome = new THREE.Mesh(sideDomeGeo, domeMat);
    sDome.position.set(side * 11.8, 10.7, 1.0);
    roofAndFrontGroup.add(sDome);
    const sLotus = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.62, 0.42, 12)), goldMat);
    sLotus.position.set(side * 11.8, 13.34, 1.0);
    roofAndFrontGroup.add(sLotus);
    const sFinial = new THREE.Mesh(sideKalashGeo, goldMat);
    sFinial.position.set(side * 11.8, 13.48, 1.0);
    roofAndFrontGroup.add(sFinial);

    const min = new THREE.Mesh(minaretGeo, sandstoneMat);
    min.position.set(side * 16.4, 7.3, 4.1);
    min.castShadow = true;
    group.add(min);
    // Mid-shaft decorative stone band & lower balcony
    const midBalcony = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(1.08, 0.92, 0.28, 16)), terracottaAccentMat);
    midBalcony.position.set(side * 16.4, 8.2, 4.1);
    group.add(midBalcony);
    const midRail = new THREE.Mesh(regGeo(new THREE.TorusGeometry(1.04, 0.055, 8, 20)), goldMat);
    midRail.rotation.x = Math.PI / 2;
    midRail.position.set(side * 16.4, 8.65, 4.1);
    group.add(midRail);
    // Warm glowing recessed arched slits on minaret front
    for (const sy of [6.0, 10.4]) {
      const slit = new THREE.Mesh(slitGeo, windowGlowMat);
      slit.position.set(side * 16.4, sy, 4.94);
      group.add(slit);
    }

    const minRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.95, 0.14, 8, 20)), creamMarbleMat);
    minRing.rotation.x = Math.PI / 2;
    minRing.position.set(side * 16.4, 13.1, 4.1);
    group.add(minRing);
    const minBand = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(1.02, 0.85, 0.26, 16)), terracottaAccentMat);
    minBand.position.set(side * 16.4, 13.0, 4.1);
    group.add(minBand);
    const minCap = new THREE.Mesh(minaretCapGeo, domeMat);
    minCap.position.set(side * 16.4, 13.25, 4.1);
    group.add(minCap);
    const minFin = new THREE.Mesh(minaretFinialGeo, goldMat);
    minFin.position.set(side * 16.4, 14.68, 4.1);
    group.add(minFin);
  }

  // 8. Hanging & Pillar Brass Lanterns
  const lanternBulbs: THREE.Mesh[] = [];
  const lanternCapGeo = regGeo(new THREE.ConeGeometry(0.28, 0.24, 6));
  const lanternBulbGeo = regGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 8));
  const lanternBulbMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffaa3b,
      emissiveIntensity: 2.3,
      roughness: 0.15,
    })
  );

  const lanternPositions: Array<[number, number, number, boolean]> = [
    [-4.7, 1.68, 9.65, true],
    [4.7, 1.68, 9.65, true],
    [-2.55, 5.15, 5.6, false],
    [2.55, 5.15, 5.6, false],
  ];

  const cageBarGeo = regGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5));
  for (const [lx, ly, lz, withLight] of lanternPositions) {
    const lGroup = new THREE.Group();
    lGroup.position.set(lx, ly, lz);
    const base = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 6)), brassMat);
    base.position.y = -0.18;
    lGroup.add(base);
    const bulb = new THREE.Mesh(lanternBulbGeo, lanternBulbMat);
    lGroup.add(bulb);
    lanternBulbs.push(bulb);
    // Hexagonal bronze cage bars enclosing warm lantern glass
    for (let bi = 0; bi < 6; bi++) {
      const ba = (bi / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(cageBarGeo, bronzeCageMat);
      bar.position.set(Math.cos(ba) * 0.165, 0.0, Math.sin(ba) * 0.165);
      lGroup.add(bar);
    }
    const cap = new THREE.Mesh(lanternCapGeo, brassMat);
    cap.position.y = 0.24;
    lGroup.add(cap);
    const finial = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.06, 8, 8)), goldMat);
    finial.position.y = 0.4;
    lGroup.add(finial);
    // Subtle atmospheric warm halo around each lantern
    const lHalo = new THREE.Sprite(glowHaloMat);
    lHalo.scale.setScalar(1.9);
    lGroup.add(lHalo);
    group.add(lGroup);

    if (withLight) {
      const pLight = new THREE.PointLight(0xffb55c, 2.8, 13, 1.5);
      pLight.position.set(lx, ly + 0.15, lz + 0.2);
      group.add(pLight);
      lanternLights.push(pLight);
    }
  }

  // Smoothly toggle front wall/roof visibility when Tuba walks deep inside so phone camera sees her clearly!
  const setInteriorViewFade = (inside: boolean, dt: number) => {
    const targetScale = inside ? 0.0 : 1.0;
    if (inside) {
      roofAndFrontGroup.visible = false;
    } else if (dt >= 0 && targetScale === 1.0) {
      roofAndFrontGroup.visible = true;
    }
  };

  return {
    group,
    leftDoorPivot,
    rightDoorPivot,
    lanternLights,
    lanternBulbs,
    interiorGlow,
    roofAndFrontGroup,
    setInteriorViewFade,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
