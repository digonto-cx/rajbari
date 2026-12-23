import * as THREE from 'three';
import { CharacterPose } from '../types/game';
import { ProceduralTextureSet } from './textures';

export interface CharacterRig {
  name: 'ali' | 'tuba';
  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  contactShadow: THREE.Mesh;
  // Ali proposal ring box props (only on Ali)
  ringBox?: THREE.Group;
  ringLidPivot?: THREE.Group;
  ringGem?: THREE.Mesh;
  ringLight?: THREE.PointLight;
  // Animation state
  pose: CharacterPose;
  walkSpeed: number;
  walkCycle: number;
  blinkTimer: number;
  kneelProgress: number;
  boxOpenProgress: number;
  blushMesh?: THREE.Group;
  dispose: () => void;
}

const HIP_HEIGHT = 0.86;

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.damp(current, target, lambda, dt);
}

function createCharacterJoint(x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  return g;
}

export function createAliCharacter(textures: ProceduralTextureSet): CharacterRig {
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

  const root = new THREE.Group();
  root.name = 'AliHosen';

  // Soft contact shadow at feet
  const shadowGeo = regGeo(new THREE.PlaneGeometry(1.15, 1.15));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = regMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    })
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  // Materials
  const skinMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xc9926b,
      roughness: 0.62,
      metalness: 0.02,
    })
  );
  const hairMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b1615,
      roughness: 0.72,
      metalness: 0.06,
    })
  );
  const sherwaniMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.sherwaniColor,
      roughness: 0.66,
      metalness: 0.14,
      color: 0xffffff,
    })
  );
  const pajamaMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf2e8d5,
      roughness: 0.78,
      metalness: 0.02,
    })
  );
  const goldMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0b052,
      roughness: 0.24,
      metalness: 0.92,
    })
  );
  const shawlMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x7d1c30,
      roughness: 0.74,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  const shoeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x422414,
      roughness: 0.35,
      metalness: 0.12,
    })
  );
  const eyeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x141010,
      roughness: 0.12,
      metalness: 0.15,
    })
  );
  const velvetBoxMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x781026,
      roughness: 0.82,
      metalness: 0.06,
    })
  );
  const boxLiningMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbf2e8,
      roughness: 0.9,
    })
  );
  const diamondMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff3c4,
      emissiveIntensity: 1.65,
      roughness: 0.05,
      metalness: 0.3,
    })
  );

  // Pelvis pivot
  const pelvis = createCharacterJoint(0, HIP_HEIGHT, 0);
  root.add(pelvis);

  // Smooth tailored royal Sherwani skirt (flares gracefully with natural hips)
  const skirtPts = [
    new THREE.Vector2(0.01, -0.36),
    new THREE.Vector2(0.245, -0.35),
    new THREE.Vector2(0.23, -0.2),
    new THREE.Vector2(0.195, -0.05),
    new THREE.Vector2(0.175, 0.04),
  ];
  const skirtGeo = regGeo(new THREE.LatheGeometry(skirtPts, 20));
  const skirt = new THREE.Mesh(skirtGeo, sherwaniMat);
  skirt.scale.set(1.06, 1, 0.84);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  pelvis.add(skirt);

  // Gold embroidered lower hem trim
  const hemGeo = regGeo(new THREE.TorusGeometry(0.242, 0.012, 8, 22));
  hemGeo.rotateX(Math.PI / 2);
  const hem = new THREE.Mesh(hemGeo, goldMat);
  hem.position.set(0, -0.34, 0);
  hem.scale.set(1.06, 0.84, 1);
  pelvis.add(hem);

  // Spine & Chest (smooth rounded athletic torso + sloped shoulders)
  const spine = createCharacterJoint(0, 0.05, 0);
  pelvis.add(spine);

  const waistPts = [
    new THREE.Vector2(0.172, 0.0),
    new THREE.Vector2(0.178, 0.1),
    new THREE.Vector2(0.192, 0.22),
  ];
  const waistGeo = regGeo(new THREE.LatheGeometry(waistPts, 20));
  const waist = new THREE.Mesh(waistGeo, sherwaniMat);
  waist.scale.set(1.04, 1, 0.82);
  waist.castShadow = true;
  spine.add(waist);

  const chest = createCharacterJoint(0, 0.2, 0);
  spine.add(chest);

  const torsoPts = [
    new THREE.Vector2(0.188, 0.0),
    new THREE.Vector2(0.225, 0.14),
    new THREE.Vector2(0.232, 0.27),
    new THREE.Vector2(0.205, 0.34),
    new THREE.Vector2(0.125, 0.385),
    new THREE.Vector2(0.088, 0.4),
  ];
  const torsoGeo = regGeo(new THREE.LatheGeometry(torsoPts, 22));
  const torso = new THREE.Mesh(torsoGeo, sherwaniMat);
  torso.scale.set(1.06, 1, 0.78);
  torso.castShadow = true;
  torso.receiveShadow = true;
  chest.add(torso);

  // Gold mandarin collar seated cleanly around neck
  const collarGeo = regGeo(new THREE.CylinderGeometry(0.082, 0.098, 0.068, 16));
  const collar = new THREE.Mesh(collarGeo, goldMat);
  collar.position.y = 0.415;
  chest.add(collar);

  // Embroidered gold front placket & buttons following chest contour
  const placketGeo = regGeo(new THREE.BoxGeometry(0.036, 0.34, 0.022));
  const placket = new THREE.Mesh(placketGeo, goldMat);
  placket.position.set(0, 0.2, 0.172);
  placket.rotation.x = -0.09;
  chest.add(placket);

  const btnGeo = regGeo(new THREE.SphereGeometry(0.013, 8, 8));
  for (let b = 0; b < 4; b++) {
    const btn = new THREE.Mesh(btnGeo, goldMat);
    btn.position.set(0, 0.07 + b * 0.085, 0.185 - b * 0.004);
    chest.add(btn);
  }

  // Softly draped crimson-gold royal shawl hugging the sloped left shoulder
  const shawlCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.185, 0.365, 0.02),
    new THREE.Vector3(-0.12, 0.27, 0.172),
    new THREE.Vector3(0.11, 0.15, 0.188),
    new THREE.Vector3(0.205, 0.26, 0.02),
    new THREE.Vector3(0.14, 0.33, -0.15),
  ]);
  const shawlGeo = regGeo(new THREE.TubeGeometry(shawlCurve, 22, 0.038, 10, false));
  const shawl = new THREE.Mesh(shawlGeo, shawlMat);
  shawl.scale.set(1, 0.85, 0.68);
  shawl.castShadow = true;
  chest.add(shawl);

  // Neck & Head
  const neckGeo = regGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 10));
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, 0.42, 0);
  chest.add(neck);

  const head = createCharacterJoint(0, 0.56, 0.01);
  chest.add(head);

  const headGeo = regGeo(new THREE.SphereGeometry(0.145, 18, 16));
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(0.92, 1.06, 0.96);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Neatly styled dark hair sitting cleanly ABOVE the forehead & eyebrows
  const hairCapGeo = regGeo(new THREE.SphereGeometry(0.146, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.045, -0.018);
  hairCap.scale.set(0.95, 1.02, 1.0);
  hairCap.rotation.x = -0.32;
  hairCap.castShadow = true;
  head.add(hairCap);

  const quiffGeo = regGeo(new THREE.SphereGeometry(0.082, 14, 10));
  const quiff = new THREE.Mesh(quiffGeo, hairMat);
  quiff.position.set(0.015, 0.138, 0.042);
  quiff.scale.set(1.22, 0.58, 0.92);
  quiff.rotation.x = -0.18;
  head.add(quiff);

  // Back hair rounding out the crown
  const backHairAli = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.125, 14, 12)), hairMat);
  backHairAli.position.set(0, 0.015, -0.062);
  backHairAli.scale.set(0.94, 0.95, 0.72);
  head.add(backHairAli);

  // Ears
  const earGeo = regGeo(new THREE.SphereGeometry(0.028, 8, 8));
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(s * 0.13, 0.002, -0.005);
    ear.scale.set(0.55, 1, 0.75);
    head.add(ear);
  }

  // Facial features (sculpted nose, soft sclera eyes, brows, gentle smile, neat trimmed beard)
  const nose = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.018, 0.048, 8)), skinMat);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, -0.002, 0.14);
  head.add(nose);

  const scleraGeo = regGeo(new THREE.SphereGeometry(0.021, 10, 8));
  const scleraMat = regMat(new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.3 }));
  const eyeGeo = regGeo(new THREE.SphereGeometry(0.014, 10, 8));
  const glintGeo = regGeo(new THREE.SphereGeometry(0.0042, 6, 6));
  const glintMat = regMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const leftEye = new THREE.Mesh(scleraGeo, scleraMat);
  leftEye.scale.set(1.05, 0.78, 0.65);
  leftEye.position.set(-0.046, 0.028, 0.123);
  const lIris = new THREE.Mesh(eyeGeo, eyeMat);
  lIris.position.set(0, 0, 0.011);
  const lGlint = new THREE.Mesh(glintGeo, glintMat);
  lGlint.position.set(0.0045, 0.005, 0.011);
  lIris.add(lGlint);
  leftEye.add(lIris);
  head.add(leftEye);

  const rightEye = new THREE.Mesh(scleraGeo, scleraMat);
  rightEye.scale.set(1.05, 0.78, 0.65);
  rightEye.position.set(0.046, 0.028, 0.123);
  const rIris = new THREE.Mesh(eyeGeo, eyeMat);
  rIris.position.set(0, 0, 0.011);
  const rGlint = new THREE.Mesh(glintGeo, glintMat);
  rGlint.position.set(0.0045, 0.005, 0.011);
  rIris.add(rGlint);
  rightEye.add(rIris);
  head.add(rightEye);

  const browGeo = regGeo(new THREE.BoxGeometry(0.042, 0.0085, 0.01));
  const lBrow = new THREE.Mesh(browGeo, hairMat);
  lBrow.position.set(-0.046, 0.056, 0.129);
  lBrow.rotation.z = 0.07;
  head.add(lBrow);
  const rBrow = new THREE.Mesh(browGeo, hairMat);
  rBrow.position.set(0.046, 0.056, 0.129);
  rBrow.rotation.z = -0.07;
  head.add(rBrow);

  // Subtle neat trimmed beard framing ONLY the lower chin/jawline
  const beardGeo = regGeo(new THREE.SphereGeometry(0.112, 16, 10, 0, Math.PI * 2, Math.PI * 0.65, Math.PI * 0.32));
  const beard = new THREE.Mesh(beardGeo, hairMat);
  beard.position.set(0, -0.036, 0.026);
  beard.scale.set(0.88, 0.72, 0.88);
  head.add(beard);

  const stacheGeo = regGeo(new THREE.BoxGeometry(0.058, 0.01, 0.014));
  const stache = new THREE.Mesh(stacheGeo, hairMat);
  stache.position.set(0, -0.03, 0.132);
  head.add(stache);

  const smileGeo = regGeo(new THREE.TorusGeometry(0.024, 0.0055, 6, 12, Math.PI));
  const smile = new THREE.Mesh(
    smileGeo,
    regMat(new THREE.MeshStandardMaterial({ color: 0x9b4d42, roughness: 0.5 }))
  );
  smile.position.set(0, -0.046, 0.126);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // Helper to build articulated arm cleanly tucked into sloped shoulder silhouette
  const buildArm = (side: -1 | 1) => {
    const shoulder = createCharacterJoint(side * 0.228, 0.285, 0);
    chest.add(shoulder);

    const upperArmGeo = regGeo(new THREE.CylinderGeometry(0.056, 0.047, 0.28, 12));
    const upperArm = new THREE.Mesh(upperArmGeo, sherwaniMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const shoulderCap = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.06, 12, 10)), sherwaniMat);
    shoulder.add(shoulderCap);

    const elbow = createCharacterJoint(0, -0.29, 0);
    shoulder.add(elbow);

    const forearmGeo = regGeo(new THREE.CylinderGeometry(0.048, 0.038, 0.27, 10));
    const forearm = new THREE.Mesh(forearmGeo, sherwaniMat);
    forearm.position.y = -0.135;
    forearm.castShadow = true;
    elbow.add(forearm);

    // Gold cuff
    const cuff = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.042, 0.04, 0.04, 10)), goldMat);
    cuff.position.y = -0.255;
    elbow.add(cuff);

    // Hand
    const hand = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.042, 10, 8)), skinMat);
    hand.position.y = -0.3;
    hand.scale.set(0.85, 1.15, 0.72);
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // === ROMANTIC VELVET RING BOX attached to Ali's right hand ===
  const ringBox = new THREE.Group();
  ringBox.position.set(0, -0.33, 0.075);
  ringBox.visible = false;
  rightArm.elbow.add(ringBox);

  const boxBase = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.115, 0.045, 0.115)), velvetBoxMat);
  boxBase.castShadow = true;
  ringBox.add(boxBase);

  const cushion = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.095, 0.018, 0.095)), boxLiningMat);
  cushion.position.y = 0.022;
  ringBox.add(cushion);

  // Gold ring band
  const band = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.023, 0.0055, 8, 18)), goldMat);
  band.position.set(0, 0.048, 0);
  band.rotation.x = Math.PI / 2 - 0.5;
  ringBox.add(band);

  // Sparkling diamond solitaire with subtle additive gleam halo
  const ringGem = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.017, 0)), diamondMat);
  ringGem.position.set(0, 0.068, 0.012);
  const gemHalo = new THREE.Sprite(
    regMat(
      new THREE.SpriteMaterial({
        map: textures.petalGlow,
        color: 0xfff4d0,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  gemHalo.scale.setScalar(0.18);
  ringGem.add(gemHalo);
  ringBox.add(ringGem);

  // Hinged lid pivot at rear edge of box
  const ringLidPivot = new THREE.Group();
  ringLidPivot.position.set(0, 0.022, -0.056);
  const lid = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.115, 0.032, 0.115)), velvetBoxMat);
  lid.position.set(0, 0.016, 0.056);
  ringLidPivot.add(lid);
  const lidTrim = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.118, 0.008, 0.118)), goldMat);
  lidTrim.position.set(0, 0.004, 0.056);
  ringLidPivot.add(lidTrim);
  ringBox.add(ringLidPivot);

  // Warm golden diamond gleam light (only active while ring box is open)
  const ringLight = new THREE.PointLight(0xffe096, 0, 3.2, 1.8);
  ringLight.position.set(0, 0.14, 0.05);
  ringBox.add(ringLight);

  // Helper to build articulated leg
  const buildLeg = (side: -1 | 1) => {
    const hip = createCharacterJoint(side * 0.11, -0.02, 0);
    pelvis.add(hip);

    const thighGeo = regGeo(new THREE.CylinderGeometry(0.075, 0.062, 0.41, 10));
    const thigh = new THREE.Mesh(thighGeo, pajamaMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = createCharacterJoint(0, -0.4, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.062, 8, 8)), pajamaMat);
    knee.add(kneeCap);

    const shinGeo = regGeo(new THREE.CylinderGeometry(0.06, 0.048, 0.4, 10));
    const shin = new THREE.Mesh(shinGeo, pajamaMat);
    shin.position.y = -0.2;
    shin.castShadow = true;
    knee.add(shin);

    // Royal Nagrai/Jutti shoe
    const shoe = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.095, 0.06, 0.19)), shoeMat);
    shoe.position.set(0, -0.41, 0.045);
    shoe.castShadow = true;
    knee.add(shoe);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    name: 'ali',
    root,
    pelvis,
    spine,
    chest,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftEye,
    rightEye,
    contactShadow,
    ringBox,
    ringLidPivot,
    ringGem,
    ringLight,
    pose: 'idle',
    walkSpeed: 0,
    walkCycle: 0,
    blinkTimer: 2.2,
    kneelProgress: 0,
    boxOpenProgress: 0,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}

export function createTubaCharacter(textures: ProceduralTextureSet): CharacterRig {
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

  const root = new THREE.Group();
  root.name = 'Tuba';

  // Soft contact shadow at feet
  const shadowGeo = regGeo(new THREE.PlaneGeometry(1.12, 1.12));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = regMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    })
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  // Materials
  const skinMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2b08d,
      roughness: 0.58,
      metalness: 0.02,
    })
  );
  const hairMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x161112,
      roughness: 0.65,
      metalness: 0.08,
    })
  );
  const sareeMat = regMat(
    new THREE.MeshStandardMaterial({
      map: textures.sareeColor,
      roughness: 0.56,
      metalness: 0.16,
      color: 0xffffff,
      side: THREE.DoubleSide,
    })
  );
  const blouseMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c152e,
      roughness: 0.52,
      metalness: 0.18,
    })
  );
  const goldMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xe8bc5b,
      roughness: 0.22,
      metalness: 0.94,
    })
  );
  const gajraMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8ed,
      roughness: 0.72,
    })
  );
  const eyeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x140d0e,
      roughness: 0.1,
      metalness: 0.18,
    })
  );
  const lipMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xb8364e,
      roughness: 0.42,
    })
  );
  const blushMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xf27b94,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );

  // Pelvis pivot
  const pelvis = createCharacterJoint(0, HIP_HEIGHT - 0.04, 0);
  root.add(pelvis);

  // Flowing pleated Saree skirt (floor-grazing royal silhouette)
  const skirtGeo = regGeo(new THREE.CylinderGeometry(0.18, 0.36, 0.84, 18));
  const skirt = new THREE.Mesh(skirtGeo, sareeMat);
  skirt.position.set(0, -0.39, 0);
  skirt.scale.set(1.06, 1, 0.94);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  pelvis.add(skirt);

  // Gold zari waist belt (komorbandh)
  const beltGeo = regGeo(new THREE.TorusGeometry(0.178, 0.015, 8, 22));
  beltGeo.rotateX(Math.PI / 2);
  const belt = new THREE.Mesh(beltGeo, goldMat);
  belt.position.set(0, 0.03, 0);
  belt.scale.set(1.05, 0.88, 1);
  pelvis.add(belt);

  // Spine & Chest
  const spine = createCharacterJoint(0, 0.04, 0);
  pelvis.add(spine);

  const waistGeo = regGeo(new THREE.CylinderGeometry(0.165, 0.155, 0.2, 12));
  const waist = new THREE.Mesh(waistGeo, skinMat);
  waist.position.y = 0.09;
  waist.scale.set(1.05, 1, 0.78);
  spine.add(waist);

  const chest = createCharacterJoint(0, 0.18, 0);
  spine.add(chest);

  const bodiceGeo = regGeo(new THREE.CylinderGeometry(0.195, 0.165, 0.3, 14));
  const bodice = new THREE.Mesh(bodiceGeo, blouseMat);
  bodice.position.y = 0.15;
  bodice.scale.set(1.08, 1, 0.82);
  bodice.castShadow = true;
  chest.add(bodice);

  // Flowing Saree Anchal / Pallu draped gracefully from right waist across left shoulder
  const anchalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.16, -0.02, 0.14),
    new THREE.Vector3(0.02, 0.16, 0.175),
    new THREE.Vector3(-0.14, 0.3, 0.11),
    new THREE.Vector3(-0.18, 0.28, -0.14),
    new THREE.Vector3(-0.16, 0.0, -0.22),
  ]);
  const anchalGeo = regGeo(new THREE.TubeGeometry(anchalCurve, 24, 0.068, 8, false));
  const anchal = new THREE.Mesh(anchalGeo, sareeMat);
  anchal.scale.set(1.05, 0.9, 0.55);
  anchal.castShadow = true;
  chest.add(anchal);

  // Gold Necklace
  const necklaceGeo = regGeo(new THREE.TorusGeometry(0.09, 0.011, 8, 20));
  necklaceGeo.rotateX(Math.PI / 2 - 0.32);
  const necklace = new THREE.Mesh(necklaceGeo, goldMat);
  necklace.position.set(0, 0.295, 0.045);
  chest.add(necklace);

  const pendant = new THREE.Mesh(regGeo(new THREE.OctahedronGeometry(0.022, 0)), goldMat);
  pendant.position.set(0, 0.245, 0.132);
  chest.add(pendant);

  // Neck & Head
  const neck = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.052, 0.062, 0.12, 10)), skinMat);
  neck.position.set(0, 0.36, 0);
  chest.add(neck);

  const head = createCharacterJoint(0, 0.49, 0.01);
  chest.add(head);

  const headMesh = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.138, 18, 16)), skinMat);
  headMesh.scale.set(0.92, 1.05, 0.95);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Long dark hair + royal bun with jasmine Gajra flowers
  const hairCap = new THREE.Mesh(
    regGeo(new THREE.SphereGeometry(0.145, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat
  );
  hairCap.position.set(0, 0.025, -0.016);
  hairCap.scale.set(0.98, 1.08, 1.03);
  hairCap.rotation.x = -0.18;
  hairCap.castShadow = true;
  head.add(hairCap);

  // Flowing back hair drape
  const backHair = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.115, 0.145, 0.34, 12)), hairMat);
  backHair.position.set(0, -0.14, -0.095);
  backHair.scale.set(1.05, 1, 0.56);
  backHair.castShadow = true;
  head.add(backHair);

  // Hair bun + white jasmine gajra wreath
  const bun = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.072, 12, 10)), hairMat);
  bun.position.set(0, -0.02, -0.145);
  head.add(bun);

  const gajra = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.068, 0.018, 8, 16)), gajraMat);
  gajra.position.set(0, -0.02, -0.128);
  head.add(gajra);

  // Gold earrings (jhumka)
  for (const s of [-1, 1]) {
    const earDrop = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.018, 0.042, 8)), goldMat);
    earDrop.position.set(s * 0.132, -0.025, 0.005);
    head.add(earDrop);
  }

  // Tikli forehead jewel
  const tikli = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.013, 8, 8)), goldMat);
  tikli.position.set(0, 0.088, 0.128);
  head.add(tikli);

  // Face features (eyes, brows, nose, sweet smile, rosy blush)
  const nose = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.016, 0.045, 8)), skinMat);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, -0.005, 0.136);
  head.add(nose);

  const eyeGeo = regGeo(new THREE.SphereGeometry(0.02, 10, 8));
  const glintGeo = regGeo(new THREE.SphereGeometry(0.0058, 6, 6));
  const glintMat = regMat(new THREE.MeshBasicMaterial({ color: 0xfff8e8 }));
  const lashGeo = regGeo(new THREE.TorusGeometry(0.021, 0.0038, 6, 12, Math.PI));
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.046, 0.026, 0.122);
  const lGlint = new THREE.Mesh(glintGeo, glintMat);
  lGlint.position.set(0.006, 0.007, 0.017);
  leftEye.add(lGlint);
  const lLash = new THREE.Mesh(lashGeo, hairMat);
  lLash.position.set(0, 0.004, 0.008);
  leftEye.add(lLash);
  head.add(leftEye);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.046, 0.026, 0.122);
  const rGlint = new THREE.Mesh(glintGeo, glintMat);
  rGlint.position.set(0.006, 0.007, 0.017);
  rightEye.add(rGlint);
  const rLash = new THREE.Mesh(lashGeo, hairMat);
  rLash.position.set(0, 0.004, 0.008);
  rightEye.add(rLash);
  head.add(rightEye);

  const browGeo = regGeo(new THREE.BoxGeometry(0.04, 0.007, 0.01));
  const lBrow = new THREE.Mesh(browGeo, hairMat);
  lBrow.position.set(-0.046, 0.056, 0.124);
  lBrow.rotation.z = 0.09;
  head.add(lBrow);
  const rBrow = new THREE.Mesh(browGeo, hairMat);
  rBrow.position.set(0.046, 0.056, 0.124);
  rBrow.rotation.z = -0.09;
  head.add(rBrow);

  const smile = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.026, 0.0065, 6, 12, Math.PI)), lipMat);
  smile.position.set(0, -0.042, 0.122);
  smile.rotation.z = Math.PI;
  head.add(smile);

  const blushMesh = new THREE.Group();
  const cheekGeo = regGeo(new THREE.CircleGeometry(0.028, 10));
  for (const s of [-1, 1]) {
    const ch = new THREE.Mesh(cheekGeo, blushMat);
    ch.position.set(s * 0.072, -0.015, 0.118);
    ch.rotation.y = s * 0.55;
    blushMesh.add(ch);
  }
  head.add(blushMesh);

  // Arms with gold bangles
  const buildArm = (side: -1 | 1) => {
    const shoulder = createCharacterJoint(side * 0.228, 0.26, 0);
    chest.add(shoulder);

    const sleeve = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.05, 0.044, 0.14, 10)), blouseMat);
    sleeve.position.y = -0.07;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.04, 0.035, 0.17, 10)), skinMat);
    upperArm.position.y = -0.19;
    shoulder.add(upperArm);

    const elbow = createCharacterJoint(0, -0.265, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.036, 0.029, 0.25, 10)), skinMat);
    forearm.position.y = -0.125;
    forearm.castShadow = true;
    elbow.add(forearm);

    // Pair of gold bangles
    for (let b = 0; b < 2; b++) {
      const bangle = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.034, 0.006, 6, 14)), goldMat);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.y = -0.215 - b * 0.018;
      elbow.add(bangle);
    }

    const hand = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.036, 10, 8)), skinMat);
    hand.position.y = -0.275;
    hand.scale.set(0.82, 1.15, 0.68);
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Legs (subtly visible beneath floor-length saree for walk swing grounding)
  const buildLeg = (side: -1 | 1) => {
    const hip = createCharacterJoint(side * 0.09, -0.05, 0);
    pelvis.add(hip);
    const knee = createCharacterJoint(0, -0.38, 0);
    hip.add(knee);
    const shoe = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.08, 0.045, 0.15)),
      regMat(new THREE.MeshStandardMaterial({ color: 0xb48436, roughness: 0.35, metalness: 0.55 }))
    );
    shoe.position.set(0, -0.37, 0.04);
    knee.add(shoe);
    return { hip, knee };
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    name: 'tuba',
    root,
    pelvis,
    spine,
    chest,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftEye,
    rightEye,
    contactShadow,
    blushMesh,
    pose: 'idle',
    walkSpeed: 0,
    walkCycle: 0,
    blinkTimer: 1.8,
    kneelProgress: 0,
    boxOpenProgress: 0,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}

export function updateCharacterAnimation(
  rig: CharacterRig,
  elapsed: number,
  dt: number
): boolean {
  let stepped = false;
  const isAli = rig.name === 'ali';
  const baseHipY = isAli ? HIP_HEIGHT : HIP_HEIGHT - 0.04;

  // Natural blinking
  rig.blinkTimer -= dt;
  let eyeScaleY = 1;
  if (rig.blinkTimer <= 0) {
    if (rig.blinkTimer > -0.14) {
      eyeScaleY = 0.12;
    } else {
      rig.blinkTimer = 2.4 + Math.random() * 2.8;
    }
  }
  rig.leftEye.scale.y = eyeScaleY;
  rig.rightEye.scale.y = eyeScaleY;

  // Target joint angles
  let tPelvisY = baseHipY + Math.sin(elapsed * 1.8 + (isAli ? 0 : 1.2)) * 0.01;
  let tPelvisRotX = 0;
  let tPelvisRotY = 0;
  let tSpineRotX = 0;
  let tSpineRotY = 0;
  let tChestRotX = 0;
  let tChestRotZ = 0;
  let tHeadRotX = 0;
  let tHeadRotY = 0;
  let tHeadRotZ = 0;

  let tLShX = 0.06;
  let tLShZ = 0.12;
  let tLElX = -0.16;
  let tRShX = 0.06;
  let tRShZ = -0.12;
  let tRElX = -0.16;

  let tLHipX = 0;
  let tLKneeX = 0;
  let tRHipX = 0;
  let tRKneeX = 0;

  let targetKneel = 0;
  let targetBoxOpen = 0;

  const breath = Math.sin(elapsed * 2.0 + (isAli ? 0.2 : 1.4));

  switch (rig.pose) {
    case 'walk': {
      const prevSin = Math.sin(rig.walkCycle);
      rig.walkCycle += dt * 7.2;
      const curSin = Math.sin(rig.walkCycle);
      if ((prevSin < 0 && curSin >= 0) || (prevSin > 0 && curSin <= 0)) {
        stepped = true;
      }
      const swing = curSin;
      const legAmp = isAli ? 0.52 : 0.34;
      const armAmp = isAli ? 0.44 : 0.26;
      tPelvisY = baseHipY + Math.abs(Math.sin(rig.walkCycle)) * 0.032;
      tPelvisRotY = swing * (isAli ? 0.08 : 0.11);
      tSpineRotX = 0.04;
      tLHipX = -swing * legAmp;
      tRHipX = swing * legAmp;
      tLKneeX = Math.max(0, swing) * 0.42;
      tRKneeX = Math.max(0, -swing) * 0.42;
      tLShX = swing * armAmp;
      tRShX = -swing * armAmp;
      tLElX = -0.25 - Math.max(0, -swing) * 0.25;
      tRElX = -0.25 - Math.max(0, swing) * 0.25;
      tHeadRotX = -0.02 + Math.sin(rig.walkCycle * 2) * 0.02;
      break;
    }

    case 'sit': {
      // Relaxed natural seated posture on the stone pondside bench (seat top y = 0.50)
      tPelvisY = 0.525 + breath * 0.004;
      tPelvisRotX = -0.04;
      tSpineRotX = 0.09;
      tChestRotX = breath * 0.015;
      tHeadRotY = Math.sin(elapsed * 0.55) * 0.14; // Peacefully admiring moonlit pond
      tHeadRotX = 0.04 + Math.cos(elapsed * 0.48) * 0.03;

      // Thighs horizontal forward, shins straight down flush to ground
      tLHipX = -1.52;
      tLKneeX = 1.5;
      tRHipX = -1.52;
      tRKneeX = 1.5;

      // Hands resting calmly on thighs/knees
      tLShX = -0.58;
      tLShZ = 0.14;
      tLElX = -0.78;
      tRShX = -0.58;
      tRShZ = -0.14;
      tRElX = -0.78;
      break;
    }

    case 'greet': {
      // Warm hand-to-heart greeting & slight respectful bow
      tSpineRotX = 0.09;
      tHeadRotX = 0.06;
      tRShX = -0.88;
      tRShZ = -0.45;
      tRElX = -1.35;
      tLShX = 0.08;
      tLShZ = 0.16;
      tLElX = -0.22;
      break;
    }

    case 'talk': {
      tChestRotX = breath * 0.02;
      tHeadRotY = Math.sin(elapsed * 1.4) * 0.08;
      tHeadRotX = Math.sin(elapsed * 2.1) * 0.04;
      tRShX = -0.52 + Math.sin(elapsed * 3.1) * 0.16;
      tRShZ = -0.24;
      tRElX = -0.85 + Math.cos(elapsed * 2.8) * 0.18;
      tLShX = -0.26 + Math.cos(elapsed * 2.4) * 0.09;
      tLShZ = 0.18;
      tLElX = -0.48;
      break;
    }

    case 'listen': {
      tHeadRotZ = 0.06;
      tHeadRotX = Math.sin(elapsed * 1.5) * 0.035;
      tLShX = -0.18;
      tLElX = -0.55;
      tRShX = -0.18;
      tRElX = -0.55;
      break;
    }

    case 'shy': {
      // Cute modest shy sway with clasped hands
      tPelvisRotY = -0.24 + Math.sin(elapsed * 1.3) * 0.06;
      tSpineRotY = 0.14;
      tHeadRotY = 0.18;
      tHeadRotZ = -0.11;
      tHeadRotX = 0.1;
      tLShX = -0.48;
      tLShZ = -0.14;
      tLElX = -0.95;
      tRShX = -0.48;
      tRShZ = 0.14;
      tRElX = -0.95;
      break;
    }

    case 'surprised': {
      // Hands gently raised toward heart in joyful surprise!
      tSpineRotX = -0.06;
      tHeadRotX = -0.05;
      tLShX = -0.95;
      tLShZ = -0.28;
      tLElX = -1.42;
      tRShX = -0.95;
      tRShZ = 0.28;
      tRElX = -1.42;
      break;
    }

    case 'comfort': {
      tSpineRotX = 0.08;
      tHeadRotZ = -0.06;
      tRShX = -0.72;
      tRShZ = -0.16;
      tRElX = -0.48;
      tLShX = -0.35;
      tLElX = -0.6;
      break;
    }

    case 'kneel': {
      targetKneel = 1;
      targetBoxOpen = 1;
      // Gracefully drop onto right knee, left leg bent 90° forward flush with floor
      tPelvisY = 0.465;
      tPelvisRotX = 0.03;
      tSpineRotX = 0.04;
      tChestRotX = breath * 0.015;
      tHeadRotX = -0.24; // Looking warmly up at Tuba
      tHeadRotY = Math.sin(elapsed * 0.9) * 0.04;

      // Left leg forward, shin straight down to floor
      tLHipX = -1.5;
      tLKneeX = 1.5;
      // Right leg straight down to knee on floor, shin tucked back
      tRHipX = 0.04;
      tRKneeX = 1.52;

      // Right arm smoothly extends forward holding the open velvet ring box!
      tRShX = -1.26;
      tRShZ = 0.05;
      tRElX = -0.26;

      // Left arm dignified rest near heart/knee
      tLShX = -0.64;
      tLShZ = -0.2;
      tLElX = -0.95;
      break;
    }

    case 'celebrate': {
      const sway = Math.sin(elapsed * 3.0 + (isAli ? 0 : 0.8));
      tPelvisY = baseHipY + Math.abs(Math.sin(elapsed * 3.2)) * 0.028;
      tSpineRotX = -0.03;
      tChestRotZ = sway * 0.06;
      tHeadRotZ = -sway * 0.05;
      tHeadRotX = -0.04;
      if (isAli) {
        tRShX = -0.92 + Math.sin(elapsed * 3.6) * 0.1;
        tRShZ = -0.18;
        tRElX = -0.78;
        tLShX = -0.92 + Math.cos(elapsed * 3.6) * 0.1;
        tLShZ = 0.18;
        tLElX = -0.78;
      } else {
        tRShX = -0.98 + Math.sin(elapsed * 5.2) * 0.08;
        tRShZ = 0.22;
        tRElX = -1.35;
        tLShX = -0.98 + Math.sin(elapsed * 5.2) * 0.08;
        tLShZ = -0.22;
        tLElX = -1.35;
      }
      break;
    }

    case 'idle':
    default: {
      tChestRotX = breath * 0.018;
      tHeadRotY = Math.sin(elapsed * 0.7 + (isAli ? 0 : 2.1)) * 0.07;
      tLShX = 0.05 + breath * 0.015;
      tRShX = 0.05 + breath * 0.015;
      if (!isAli) {
        tLShX = -0.22;
        tLShZ = -0.12;
        tLElX = -0.58;
        tRShX = -0.22;
        tRShZ = 0.12;
        tRElX = -0.58;
      }
      break;
    }
  }

  // Smooth exponential damping across all joints
  const lam = rig.pose === 'walk' ? 12 : 6.2;
  const kneeLam = rig.pose === 'kneel' ? 3.2 : 6.5;

  rig.pelvis.position.y = dampAngle(rig.pelvis.position.y, tPelvisY, kneeLam, dt);
  rig.pelvis.rotation.x = dampAngle(rig.pelvis.rotation.x, tPelvisRotX, lam, dt);
  rig.pelvis.rotation.y = dampAngle(rig.pelvis.rotation.y, tPelvisRotY, lam, dt);
  rig.spine.rotation.x = dampAngle(rig.spine.rotation.x, tSpineRotX, lam, dt);
  rig.spine.rotation.y = dampAngle(rig.spine.rotation.y, tSpineRotY, lam, dt);
  rig.chest.rotation.x = dampAngle(rig.chest.rotation.x, tChestRotX, lam, dt);
  rig.chest.rotation.z = dampAngle(rig.chest.rotation.z, tChestRotZ, lam, dt);
  rig.head.rotation.x = dampAngle(rig.head.rotation.x, tHeadRotX, lam, dt);
  rig.head.rotation.y = dampAngle(rig.head.rotation.y, tHeadRotY, lam, dt);
  rig.head.rotation.z = dampAngle(rig.head.rotation.z, tHeadRotZ, lam, dt);

  rig.leftShoulder.rotation.x = dampAngle(rig.leftShoulder.rotation.x, tLShX, lam, dt);
  rig.leftShoulder.rotation.z = dampAngle(rig.leftShoulder.rotation.z, tLShZ, lam, dt);
  rig.leftElbow.rotation.x = dampAngle(rig.leftElbow.rotation.x, tLElX, lam, dt);
  rig.rightShoulder.rotation.x = dampAngle(rig.rightShoulder.rotation.x, tRShX, lam, dt);
  rig.rightShoulder.rotation.z = dampAngle(rig.rightShoulder.rotation.z, tRShZ, lam, dt);
  rig.rightElbow.rotation.x = dampAngle(rig.rightElbow.rotation.x, tRElX, lam, dt);

  rig.leftHip.rotation.x = dampAngle(rig.leftHip.rotation.x, tLHipX, kneeLam, dt);
  rig.leftKnee.rotation.x = dampAngle(rig.leftKnee.rotation.x, tLKneeX, kneeLam, dt);
  rig.rightHip.rotation.x = dampAngle(rig.rightHip.rotation.x, tRHipX, kneeLam, dt);
  rig.rightKnee.rotation.x = dampAngle(rig.rightKnee.rotation.x, tRKneeX, kneeLam, dt);

  // Proposal velvet ring box & diamond gleam animation (Ali)
  if (rig.ringBox && rig.ringLidPivot && rig.ringGem && rig.ringLight) {
    rig.kneelProgress = dampAngle(rig.kneelProgress, targetKneel, 2.8, dt);
    const shouldOpen = targetBoxOpen > 0.5 && rig.kneelProgress > 0.55 ? 1 : 0;
    rig.boxOpenProgress = dampAngle(rig.boxOpenProgress, shouldOpen, 4.5, dt);

    rig.ringBox.visible = rig.kneelProgress > 0.25;
    // Counter-rotate box so it remains level while Ali's arm raises it upward!
    rig.ringBox.rotation.x = -(rig.rightShoulder.rotation.x + rig.rightElbow.rotation.x + rig.spine.rotation.x);
    rig.ringLidPivot.rotation.x = -rig.boxOpenProgress * 1.72;
    rig.ringGem.rotation.y = elapsed * 2.2;
    rig.ringLight.intensity = rig.boxOpenProgress * (2.6 + Math.sin(elapsed * 4.5) * 0.45);
  }

  // Blush warmth intensifies on Tuba when shy or celebrating
  if (rig.blushMesh) {
    const targetOp = rig.pose === 'shy' || rig.pose === 'celebrate' || rig.pose === 'surprised' ? 0.58 : 0.2;
    rig.blushMesh.children.forEach((child) => {
      const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.opacity = dampAngle(m.opacity, targetOp, 3.5, dt);
    });
  }

  // Keep contact shadow slightly wider when kneeling
  const targetShadowScale = rig.pose === 'kneel' ? 1.28 : 1.0;
  rig.contactShadow.scale.setScalar(
    dampAngle(rig.contactShadow.scale.x, targetShadowScale, 4, dt)
  );

  return stepped;
}
