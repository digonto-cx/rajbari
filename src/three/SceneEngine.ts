import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraPreset,
  CharacterPose,
  GamePhase,
  LightingPreset,
} from '../types/game';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import { createPalace, PalaceRig } from './palace';
import { createEnvironment, EnvironmentRig } from './environment';
import {
  CharacterRig,
  createAliCharacter,
  createTubaCharacter,
  updateCharacterAnimation,
} from './characters';
import { RomanticAudioEngine } from './audio';

// Module-level scratch objects to prevent per-frame GC allocation
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _ndc2 = new THREE.Vector2();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _tmpColor = new THREE.Color();

interface LightingProfile {
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  fog: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  lanternIntensity: number;
  exposure: number;
  sunVisible: boolean;
}

const ALI_STROLL_BASE_Z = 3.25;
const ALI_HIDE_CENTER_X = 8.6;
const ALI_HIDE_Z = 2.6;
const TUBA_SPAWN_X = -10.8;
const TUBA_SPAWN_Y = 1.24;
const TUBA_SPAWN_Z = -14.5;
const TUBA_SPAWN_YAW = Math.PI * 0.62;

const LIGHTING_PROFILES: Record<LightingPreset, LightingProfile> = {
  moonlight: {
    skyTop: 0x030816,
    skyMid: 0x091834,
    skyHorizon: 0x163058,
    fog: 0x0b1c36,
    fogDensity: 0.013,
    sunColor: 0xa4c8fa,
    sunIntensity: 1.05,
    sunPos: [12, 22, 26],
    hemiSky: 0x2c508a,
    hemiGround: 0x070d14,
    hemiIntensity: 0.34,
    rimColor: 0x90bcf8,
    rimIntensity: 0.72,
    lanternIntensity: 8.6,
    exposure: 0.96,
    sunVisible: false,
  },
  twilight: {
    skyTop: 0x181c42,
    skyMid: 0x6f3c63,
    skyHorizon: 0xf4a16f,
    fog: 0x603f5a,
    fogDensity: 0.0115,
    sunColor: 0xff9d68,
    sunIntensity: 1.48,
    sunPos: [-22, 9, 14],
    hemiSky: 0x6a72a8,
    hemiGround: 0x3d2a33,
    hemiIntensity: 0.74,
    rimColor: 0xffb38a,
    rimIntensity: 0.85,
    lanternIntensity: 4.5,
    exposure: 1.13,
    sunVisible: true,
  },
  golden: {
    skyTop: 0x3b6ca8,
    skyMid: 0xd48e7b,
    skyHorizon: 0xffcf94,
    fog: 0xe6be96,
    fogDensity: 0.0095,
    sunColor: 0xffd194,
    sunIntensity: 2.35,
    sunPos: [-22, 16, 22],
    hemiSky: 0x9ec0ea,
    hemiGround: 0x5c4e36,
    hemiIntensity: 0.96,
    rimColor: 0xffc88a,
    rimIntensity: 0.65,
    lanternIntensity: 2.0,
    exposure: 1.09,
    sunVisible: true,
  },
};

export interface EngineCallbacks {
  onProximityChange: (nearAli: boolean, locationLabel: string) => void;
  onKneelSequenceReady: () => void;
  onTapAli: () => void;
  onContextLostChange: (lost: boolean) => void;
}

function groundHeightAt(x: number, z: number): number {
  // Palace plinth spanning all 3 connected explorable rooms & veranda
  if (Math.abs(x) <= 16.5 && z <= -8.0 && z >= -19.2) {
    return 1.24;
  }
  // Sweeping palace grand staircase (z from -8.0 down to -4.4)
  if (Math.abs(x) <= 4.4 && z > -8.0 && z < -4.4) {
    const t = (-4.4 - z) / 3.6;
    return 0.06 + t * 1.18;
  }
  // Marble courtyard walkway & pondside terrace
  if (Math.abs(x) <= 8.2 && z >= -4.5 && z <= 4.95) {
    return 0.06;
  }
  // Shallow ghat step descending slightly by pond edge
  if (Math.abs(x) <= 4.4 && z > 4.95 && z <= 5.55) {
    return -0.02;
  }
  return 0.0;
}

function getLocationLabel(x: number, z: number): string {
  if (z < -10.55) {
    if (x < -7.6) return 'রানীমহল';
    if (x > 7.6) return 'রাজকীয় পাঠাগার';
    return 'দরবার হল';
  }
  if (z <= -8.0) return 'প্রাসাদের বারান্দা';
  if (z >= 1.5 && Math.abs(x) < 8.5) return 'পুকুরঘাট';
  if (Math.abs(x) > 8.5) return 'গ্রামের মেঠোপথ';
  return 'উঠান';
}

function smoothTurnToward(currentYaw: number, targetYaw: number, lambda: number, dt: number): number {
  let diff = targetYaw - currentYaw;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return currentYaw + diff * (1 - Math.exp(-lambda * dt));
}

export class SceneEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextureSet;
  private palace: PalaceRig;
  private env: EnvironmentRig;
  private ali: CharacterRig;
  private tuba: CharacterRig;
  private audio: RomanticAudioEngine;
  private callbacks: EngineCallbacks;

  private isSoftwareGl: boolean;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyUniforms: {
    uTopColor: { value: THREE.Color };
    uMidColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
  };
  private fog: THREE.FogExp2;

  private resizeObserver: ResizeObserver;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;

  private phase: GamePhase = 'title';
  private activeCamera: CameraPreset = 'cinematic';
  private activeLighting: LightingPreset = 'moonlight';
  private targetLightingProfile: LightingProfile = LIGHTING_PROFILES.moonlight;
  private exploreViewMode: 'fpp' | 'tpp' | 'high' = 'fpp';
  private fppYaw = TUBA_SPAWN_YAW; // Starts inside রানীমহল facing toward the golden hall archway
  private fppPitch = -0.02;
  private fppBobPhase = 0;
  private lookPointerId: number | null = null;
  private lookLastPos = { x: 0, y: 0 };
  private userOverrideCamera = false;
  private cameraSettleActive = true;

  private doorOpenTarget = 0;
  private doorOpenCurrent = 0;
  private kneelIntroTimer = 0;
  private kneelIntroFired = false;

  private aliTargetPos = new THREE.Vector3(-1.05, 0.06, 3.05);
  private tubaTargetPos = new THREE.Vector3(1.05, 0.06, 3.05);
  private aliTargetYaw = Math.PI / 2;
  private tubaTargetYaw = -Math.PI / 2;
  private aliDialogueBasePose: CharacterPose = 'talk';
  private tubaDialogueBasePose: CharacterPose = 'listen';

  // Input state (desktop keys + mobile thumb joystick)
  private keys = new Set<string>();
  private joystickInput = { x: 0, y: 0 };
  private lastNearAli = false;
  private lastLocation = '';

  // Raycaster for tapping Ali Hosen directly on mobile screen
  private raycaster = new THREE.Raycaster();
  private pointerDownPos = { x: 0, y: 0 };

  private handleKeyDown: (e: KeyboardEvent) => void;
  private handleKeyUp: (e: KeyboardEvent) => void;
  private handlePointerDown: (e: PointerEvent) => void;
  private handlePointerMove: (e: PointerEvent) => void;
  private handlePointerUp: (e: PointerEvent) => void;
  private handleContextLost: (e: Event) => void;
  private handleContextRestored: () => void;

  constructor(container: HTMLElement, audio: RomanticAudioEngine, callbacks: EngineCallbacks) {
    this.container = container;
    this.audio = audio;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = LIGHTING_PROFILES.moonlight.exposure;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(LIGHTING_PROFILES.moonlight.fog, LIGHTING_PROFILES.moonlight.fogDensity);
    this.scene.fog = this.fog;

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    // CRITICAL: Keep studio IBL very low at night so moonlight & warm lanterns create real mood!
    this.scene.environmentIntensity = 0.12;
    pmremGenerator.dispose();

    // Gradient sky dome
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(LIGHTING_PROFILES.moonlight.skyTop) },
      uMidColor: { value: new THREE.Color(LIGHTING_PROFILES.moonlight.skyMid) },
      uHorizonColor: { value: new THREE.Color(LIGHTING_PROFILES.moonlight.skyHorizon) },
    };
    const skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(130, 32, 20),
      new THREE.ShaderMaterial({
        uniforms: this.skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          varying vec3 vWorldPos;
          void main() {
            vec3 dir = normalize(vWorldPos);
            float h = clamp(dir.y, 0.0, 1.0);
            vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.3, h));
            col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
            // Radiant silver-blue lunar glow halo bleeding softly across night sky around the moon!
            vec3 moonDir = normalize(vec3(12.0, 18.5, 58.0));
            float mGlow = pow(max(dot(dir, moonDir), 0.0), 10.0);
            float mSoft = pow(max(dot(dir, moonDir), 0.0), 2.8);
            col += vec3(0.45, 0.62, 0.90) * mSoft * 0.24 + vec3(0.75, 0.86, 1.0) * mGlow * 0.38;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    this.scene.add(skyMesh);

    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.15, 230);
    // Start directly inside the warmly lit palace interior (অন্দরমহল) on frame 0
    this.camera.position.set(-1.95, 2.75, -10.95);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minPolarAngle = 0.22;
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 36;
    this.controls.target.set(0.25, 3.85, -16.4);
    this.controls.update();

    this.controls.addEventListener('start', () => {
      if (this.phase !== 'explore') {
        this.userOverrideCamera = true;
        this.cameraSettleActive = false;
      }
    });

    // Luminous moonlit outdoor lighting rig
    this.sunLight = new THREE.DirectionalLight(
      LIGHTING_PROFILES.moonlight.sunColor,
      LIGHTING_PROFILES.moonlight.sunIntensity
    );
    this.sunLight.position.set(...LIGHTING_PROFILES.moonlight.sunPos);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.left = -24;
    this.sunLight.shadow.camera.right = 24;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -24;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 70;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight(
      LIGHTING_PROFILES.moonlight.hemiSky,
      LIGHTING_PROFILES.moonlight.hemiGround,
      LIGHTING_PROFILES.moonlight.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(
      LIGHTING_PROFILES.moonlight.rimColor,
      LIGHTING_PROFILES.moonlight.rimIntensity
    );
    this.rimLight.position.set(-18, 12, -20);
    this.scene.add(this.rimLight);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.palace = createPalace(this.textures);
    this.scene.add(this.palace.group);

    this.env = createEnvironment(this.textures);
    this.env.setNightMode(true);
    this.scene.add(this.env.group);

    // Characters: Ali waits off-axis by the far east pond bend; Tuba starts deep inside রানীমহল (অন্দরমহল)
    this.ali = createAliCharacter(this.textures);
    this.ali.root.position.set(ALI_HIDE_CENTER_X, groundHeightAt(ALI_HIDE_CENTER_X, ALI_HIDE_Z), ALI_HIDE_Z);
    this.ali.root.rotation.y = Math.PI * 0.5;
    this.ali.pose = 'walk';
    this.ali.root.visible = false; // Hidden during title so the palace interior stays spoiler-free
    this.scene.add(this.ali.root);

    this.tuba = createTubaCharacter(this.textures);
    this.tuba.root.position.set(TUBA_SPAWN_X, TUBA_SPAWN_Y, TUBA_SPAWN_Z);
    this.tuba.root.rotation.y = TUBA_SPAWN_YAW;
    this.scene.add(this.tuba.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.keys.add(k);
      }
    };
    this.handleKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.handlePointerDown = (e: PointerEvent) => {
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
      if (this.phase === 'explore' && this.exploreViewMode === 'fpp' && this.lookPointerId === null) {
        this.lookPointerId = e.pointerId;
        this.lookLastPos.x = e.clientX;
        this.lookLastPos.y = e.clientY;
      }
    };
    this.handlePointerMove = (e: PointerEvent) => {
      if (
        this.phase !== 'explore' ||
        this.exploreViewMode !== 'fpp' ||
        this.lookPointerId !== e.pointerId
      ) {
        return;
      }
      const dx = e.clientX - this.lookLastPos.x;
      const dy = e.clientY - this.lookLastPos.y;
      this.lookLastPos.x = e.clientX;
      this.lookLastPos.y = e.clientY;
      // Smooth mobile FPP look sensitivity
      this.fppYaw -= dx * 0.0052;
      this.fppPitch = THREE.MathUtils.clamp(this.fppPitch - dy * 0.0042, -0.58, 0.52);
    };
    this.handlePointerUp = (e: PointerEvent) => {
      if (this.lookPointerId === e.pointerId) {
        this.lookPointerId = null;
      }
      if (this.phase !== 'explore') return;
      const moveDist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (moveDist > 8) return; // Was a look/orbit drag, not a tap

      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(_ndc2.set(ndcX, ndcY), this.camera);
      const hits = this.raycaster.intersectObject(this.ali.root, true);
      if (hits.length > 0 && this.tuba.root.position.distanceTo(this.ali.root.position) < 5.0) {
        this.callbacks.onTapAli();
      }
    };
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerUp);

    this.handleContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLostChange(true);
    };
    this.handleContextRestored = () => {
      this.callbacks.onContextLostChange(false);
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.tick();
  }

  private handleResize() {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  setMoveInput(x: number, y: number) {
    this.joystickInput.x = x;
    this.joystickInput.y = y;
  }

  setPhase(phase: GamePhase) {
    this.phase = phase;

    if (phase === 'title') {
      this.palace.setInteriorViewFade(false, 0);
      this.doorOpenTarget = 0.0;
      this.doorOpenCurrent = 0.0;
      this.ali.root.visible = false;
      this.tuba.root.visible = false;
      this.controls.enabled = true;
      this.ali.root.position.set(ALI_HIDE_CENTER_X, groundHeightAt(ALI_HIDE_CENTER_X, ALI_HIDE_Z), ALI_HIDE_Z);
      this.ali.root.rotation.y = -Math.PI * 0.5;
      this.ali.pose = 'idle';
      this.tuba.root.position.set(TUBA_SPAWN_X, TUBA_SPAWN_Y, TUBA_SPAWN_Z);
      this.tuba.root.rotation.y = TUBA_SPAWN_YAW;
      this.tuba.pose = 'idle';
      this.setCameraPreset('cinematic');
    } else if (phase === 'explore') {
      this.userOverrideCamera = false;
      this.cameraSettleActive = true;
      this.ali.root.visible = true;
      this.doorOpenTarget = 0.0;
      this.activeCamera = this.exploreViewMode;
      this.applyExploreViewMode();
    } else if (phase === 'dialogue') {
      this.palace.setInteriorViewFade(false, 0);
      this.ali.root.visible = true;
      this.tuba.root.visible = true;
      this.controls.enabled = true;
      this.doorOpenTarget = 0.45;
      this.tubaTargetPos.set(1.05, 0.06, ALI_STROLL_BASE_Z);
      this.aliTargetPos.set(-1.05, 0.06, ALI_STROLL_BASE_Z);
      this.tubaTargetYaw = -Math.PI / 2;
      this.aliTargetYaw = Math.PI / 2;
      // Frame cleanly on the moonlit pondside ghat terrace when transitioning from discovering Ali off-axis
      if (this.ali.root.position.distanceTo(this.aliTargetPos) > 4.2) {
        this.ali.root.position.copy(this.aliTargetPos);
        this.ali.root.rotation.y = this.aliTargetYaw;
        this.tuba.root.position.copy(this.tubaTargetPos);
        this.tuba.root.rotation.y = this.tubaTargetYaw;
      }
    } else if (phase === 'kneeling_intro') {
      this.palace.setInteriorViewFade(false, 0);
      this.tuba.root.visible = true;
      this.controls.enabled = true;
      this.kneelIntroTimer = 0;
      this.kneelIntroFired = false;
      this.aliTargetPos.set(-0.22, 0.06, 3.05);
      this.tubaTargetPos.set(1.02, 0.06, 3.05);
      this.aliTargetYaw = Math.PI / 2;
      this.tubaTargetYaw = -Math.PI / 2;
      this.ali.pose = 'greet';
      this.tuba.pose = 'surprised';
      this.setCameraPreset('proposal');
      this.setLightingPreset('moonlight');
      this.env.spawnPetalBurst(_vA.set(0.35, 1.25, 3.05), 34, 2.0);
    } else if (phase === 'proposal') {
      this.palace.setInteriorViewFade(false, 0);
      this.tuba.root.visible = true;
      this.controls.enabled = true;
      this.aliTargetPos.set(-0.22, 0.06, 3.05);
      this.tubaTargetPos.set(1.02, 0.06, 3.05);
      this.aliTargetYaw = Math.PI / 2;
      this.tubaTargetYaw = -Math.PI / 2;
      this.ali.pose = 'kneel';
      this.tuba.pose = 'surprised';
      this.setCameraPreset('proposal');
    } else if (phase === 'celebration') {
      this.palace.setInteriorViewFade(false, 0);
      this.tuba.root.visible = true;
      this.controls.enabled = true;
      this.aliTargetPos.set(0.18, 0.06, 3.05);
      this.tubaTargetPos.set(0.98, 0.06, 3.05);
      this.aliTargetYaw = Math.PI / 2;
      this.tubaTargetYaw = -Math.PI / 2;
      this.ali.pose = 'celebrate';
      this.tuba.pose = 'celebrate';
      this.env.spawnPetalBurst(_vA.set(0.55, 1.4, 3.05), 78, 2.6);
    }
  }

  private applyExploreViewMode() {
    const tp = this.tuba.root.position;
    if (this.exploreViewMode === 'fpp') {
      this.tuba.root.visible = false;
      this.controls.enabled = false;
      this.palace.setInteriorViewFade(false, 0);
      this.camera.position.set(tp.x, tp.y + 1.56, tp.z);
    } else if (this.exploreViewMode === 'tpp') {
      this.tuba.root.visible = true;
      this.controls.enabled = true;
      this.camera.position.set(tp.x + 1.8, tp.y + 2.8, tp.z - 5.4);
      this.controls.target.set(tp.x, tp.y + 1.25, tp.z + 1.2);
      this.controls.update();
    } else {
      this.tuba.root.visible = true;
      this.controls.enabled = true;
      this.camera.position.set(tp.x + 6.4, tp.y + 9.4, tp.z - 11.2);
      this.controls.target.set(tp.x, tp.y + 0.8, tp.z + 2.5);
      this.controls.update();
    }
  }

  resetForExploration() {
    this.tuba.root.position.set(TUBA_SPAWN_X, TUBA_SPAWN_Y, TUBA_SPAWN_Z);
    this.tuba.root.rotation.y = TUBA_SPAWN_YAW;
    this.tuba.pose = 'idle';
    this.fppYaw = TUBA_SPAWN_YAW;
    this.fppPitch = -0.02;
    this.doorOpenTarget = 0.0;
    this.doorOpenCurrent = 0.0;
    this.ali.root.position.set(ALI_HIDE_CENTER_X, groundHeightAt(ALI_HIDE_CENTER_X, ALI_HIDE_Z), ALI_HIDE_Z);
    this.ali.root.rotation.y = Math.PI * 0.5;
    this.ali.pose = 'walk';
    this.ali.root.visible = true;
    this.lastNearAli = false;
    this.lastLocation = 'রানীমহল';
    this.exploreViewMode = 'fpp';
    this.setLightingPreset('moonlight');
    this.setPhase('explore');
    this.callbacks.onProximityChange(false, 'রানীমহল');
  }

  setPoses(aliPose: CharacterPose, tubaPose: CharacterPose) {
    this.ali.pose = aliPose;
    this.tuba.pose = tubaPose;
    this.aliDialogueBasePose = aliPose;
    this.tubaDialogueBasePose = tubaPose;
    if (aliPose === 'kneel') {
      this.aliTargetPos.set(-0.22, 0.06, 3.05);
      this.tubaTargetPos.set(1.02, 0.06, 3.05);
      this.aliTargetYaw = Math.PI / 2;
      this.tubaTargetYaw = -Math.PI / 2;
    } else if (this.phase === 'dialogue') {
      this.aliTargetPos.set(-1.05, 0.06, ALI_STROLL_BASE_Z);
      this.tubaTargetPos.set(1.05, 0.06, ALI_STROLL_BASE_Z);
      this.aliTargetYaw = Math.PI / 2;
      this.tubaTargetYaw = -Math.PI / 2;
    }
  }

  setCameraPreset(preset: CameraPreset) {
    this.activeCamera = preset;
    this.userOverrideCamera = false;
    this.cameraSettleActive = true;
  }

  setLightingPreset(preset: LightingPreset) {
    this.activeLighting = preset;
    this.targetLightingProfile = LIGHTING_PROFILES[preset];
    this.env.setNightMode(preset === 'moonlight');
  }

  cycleExploreView(): 'fpp' | 'tpp' | 'high' {
    const order: Array<'fpp' | 'tpp' | 'high'> = ['fpp', 'tpp', 'high'];
    const nextIdx = (order.indexOf(this.exploreViewMode) + 1) % order.length;
    this.exploreViewMode = order[nextIdx];
    this.activeCamera = this.exploreViewMode;
    this.applyExploreViewMode();
    return this.exploreViewMode;
  }

  spawnPetals(count: number) {
    this.env.spawnPetalBurst(_vA.set(0.25, 1.3, 3.05), count, 2.2);
  }

  private computeCameraGoal(outPos: THREE.Vector3, outLook: THREE.Vector3) {
    if (this.phase === 'title') {
      const sway = Math.sin(this.elapsed * 0.22) * 0.72;
      // Show the grand royal palace interior (অন্দরমহল) — chandelier, carpet, diwan, glowing arched niche & wing arches
      outPos.set(-1.95 + sway, 2.75, -10.95);
      outLook.set(0.25 + sway * 0.14, 3.85, -16.4);
      return;
    }

    switch (this.activeCamera) {
      case 'palace':
        outPos.set(0.8, 5.6, 13.5);
        outLook.set(0, 3.8, -11.5);
        break;
      case 'pond':
        outPos.set(-6.8, 2.65, 9.6);
        outLook.set(-1.6, 1.15, 3.5);
        break;
      case 'closeup': {
        const midX = (this.ali.root.position.x + this.tuba.root.position.x) * 0.5;
        const midZ = (this.ali.root.position.z + this.tuba.root.position.z) * 0.5;
        outPos.set(midX * 0.65, 2.05, midZ + 4.55);
        outLook.set(midX, 1.32, midZ);
        break;
      }
      case 'proposal': {
        const arc = Math.sin(this.elapsed * 0.25) * 0.75;
        outPos.set(0.35 + arc, 1.52, 6.85);
        outLook.set(0.38, 1.02, 3.05);
        break;
      }
      case 'cinematic':
      default: {
        const gentle = Math.sin(this.elapsed * 0.2) * 1.4;
        outPos.set(6.4 + gentle, 3.4, 12.2);
        outLook.set(-0.2, 1.6, -1.2);
        break;
      }
    }
  }

  private updateLighting(dt: number) {
    const p = this.targetLightingProfile;
    const lam = 1.6;

    _tmpColor.setHex(p.skyTop);
    this.skyUniforms.uTopColor.value.lerp(_tmpColor, 1 - Math.exp(-lam * dt));
    _tmpColor.setHex(p.skyMid);
    this.skyUniforms.uMidColor.value.lerp(_tmpColor, 1 - Math.exp(-lam * dt));
    _tmpColor.setHex(p.skyHorizon);
    this.skyUniforms.uHorizonColor.value.lerp(_tmpColor, 1 - Math.exp(-lam * dt));

    _tmpColor.setHex(p.fog);
    this.fog.color.lerp(_tmpColor, 1 - Math.exp(-lam * dt));
    this.fog.density = THREE.MathUtils.damp(this.fog.density, p.fogDensity, lam, dt);

    _tmpColor.setHex(p.sunColor);
    this.sunLight.color.lerp(_tmpColor, 1 - Math.exp(-lam * dt));
    this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, p.sunIntensity, lam, dt);
    this.sunLight.position.set(
      THREE.MathUtils.damp(this.sunLight.position.x, p.sunPos[0], lam, dt),
      THREE.MathUtils.damp(this.sunLight.position.y, p.sunPos[1], lam, dt),
      THREE.MathUtils.damp(this.sunLight.position.z, p.sunPos[2], lam, dt)
    );

    _tmpColor.setHex(p.hemiSky);
    this.hemiLight.color.lerp(_tmpColor, 1 - Math.exp(-lam * dt));
    _tmpColor.setHex(p.hemiGround);
    this.hemiLight.groundColor.lerp(_tmpColor, 1 - Math.exp(-lam * dt));
    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, p.hemiIntensity, lam, dt);

    _tmpColor.setHex(p.rimColor);
    this.rimLight.color.lerp(_tmpColor, 1 - Math.exp(-lam * dt));
    this.rimLight.intensity = THREE.MathUtils.damp(this.rimLight.intensity, p.rimIntensity, lam, dt);

    this.env.setNightMode(this.activeLighting === 'moonlight');

    this.renderer.toneMappingExposure = THREE.MathUtils.damp(
      this.renderer.toneMappingExposure,
      p.exposure,
      lam,
      dt
    );

    const targetEnvInt = this.activeLighting === 'moonlight' ? 0.14 : this.activeLighting === 'twilight' ? 0.34 : 0.65;
    this.scene.environmentIntensity = THREE.MathUtils.damp(this.scene.environmentIntensity, targetEnvInt, lam, dt);

    const flicker = 1 + Math.sin(this.elapsed * 5.2) * 0.06 + Math.cos(this.elapsed * 3.7) * 0.04;
    const li = p.lanternIntensity * flicker;
    for (const l of this.palace.lanternLights) {
      l.intensity = THREE.MathUtils.damp(l.intensity, li, 3, dt);
    }
    for (const l of this.env.pondLanternLights) {
      l.intensity = THREE.MathUtils.damp(l.intensity, li * 0.92, 3, dt);
    }
    this.palace.interiorGlow.intensity = THREE.MathUtils.damp(
      this.palace.interiorGlow.intensity,
      this.phase === 'title' ? 8.2 : this.activeLighting === 'golden' ? 6.5 : 5.4,
      2,
      dt
    );
  }

  private updateTubaExplore(dt: number) {
    let moveX = this.joystickInput.x;
    let moveY = this.joystickInput.y;

    if (this.keys.has('w') || this.keys.has('arrowup')) moveY -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) moveY += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) moveX -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) moveX += 1;

    const mag = Math.hypot(moveX, moveY);
    const curX = this.tuba.root.position.x;
    const curZ = this.tuba.root.position.z;
    const isFpp = this.exploreViewMode === 'fpp';

    if (mag > 0.08) {
      const clampedMag = Math.min(1, mag);
      moveX = (moveX / mag) * clampedMag;
      moveY = (moveY / mag) * clampedMag;

      if (isFpp) {
        // Forward direction from FPP yaw (yaw=0 looks along +Z toward the moonlit pond!)
        _vA.set(Math.sin(this.fppYaw), 0, Math.cos(this.fppYaw));
        _vB.set(-_vA.z, 0, _vA.x);
      } else {
        this.camera.getWorldDirection(_vA);
        _vA.y = 0;
        if (_vA.lengthSq() < 0.001) _vA.set(0, 0, 1);
        _vA.normalize();
        _vB.set(-_vA.z, 0, _vA.x);
      }

      const speed = 3.9;
      const dx = (_vB.x * moveX - _vA.x * moveY) * speed * dt;
      const dz = (_vB.z * moveX - _vA.z * moveY) * speed * dt;

      let nx = THREE.MathUtils.clamp(curX + dx, -15.0, 15.0);
      let nz = THREE.MathUtils.clamp(curZ + dz, -17.8, 5.25);

      // Front palace exterior doorway wall collision: wall lies around z = -10.35
      const wasInside = curZ < -10.35;
      const nowInside = nz < -10.35;
      if (wasInside !== nowInside && Math.abs(nx) > 1.45) {
        nz = wasInside ? -10.7 : -9.95;
      }

      // Multi-room interior arched doorway collision between Grand Hall (|x|<7.6), West Bedroom (x<-7.6), and East Library (x>7.6)
      if (nz < -10.55) {
        const inArchGap = nz > -16.1 && nz < -13.3;
        for (const wallX of [-7.6, 7.6]) {
          if (!inArchGap) {
            if (curX < wallX && nx > wallX - 0.52) nx = wallX - 0.52;
            if (curX > wallX && nx < wallX + 0.52) nx = wallX + 0.52;
          }
        }
        nx = THREE.MathUtils.clamp(nx, -14.8, 14.8);
      }

      if (nz >= -10.55 && nz < -8.0) nx = THREE.MathUtils.clamp(nx, -15.0, 15.0);
      if (nz > 4.65 && Math.abs(nx) > 4.35) nz = 4.65;

      const prevX = curX;
      const prevZ = curZ;
      this.tuba.root.position.x = nx;
      this.tuba.root.position.z = nz;
      const targetY = groundHeightAt(nx, nz);
      this.tuba.root.position.y = THREE.MathUtils.damp(this.tuba.root.position.y, targetY, 14, dt);

      const moveDx = nx - prevX;
      const moveDz = nz - prevZ;
      const moved = Math.hypot(moveDx, moveDz);
      if (moved > 0.002) {
        this.tuba.root.rotation.y = smoothTurnToward(
          this.tuba.root.rotation.y,
          Math.atan2(moveDx, moveDz),
          11,
          dt
        );
        if (isFpp) {
          const prevSin = Math.sin(this.fppBobPhase);
          this.fppBobPhase += dt * 7.8;
          const curSin = Math.sin(this.fppBobPhase);
          if ((prevSin < 0 && curSin >= 0) || (prevSin > 0 && curSin <= 0)) {
            const surface = Math.abs(nx) > 8.2 ? 'grass' : 'marble';
            this.audio.playFootstep(surface);
          }
        }
      }
      this.tuba.pose = 'walk';

      if (!isFpp) {
        this.camera.position.x += moveDx;
        this.camera.position.z += moveDz;
        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, nx, 7, dt);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, nz, 7, dt);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.tuba.root.position.y + 1.25, 7, dt);
      }
    } else if (this.tuba.pose === 'walk') {
      this.tuba.pose = 'idle';
    }

    if (isFpp) {
      // Keep palace ceiling/chandelier/walls solid and immersive in FPP!
      this.palace.setInteriorViewFade(false, dt);
      const bobY = this.tuba.pose === 'walk' ? Math.sin(this.fppBobPhase * 2) * 0.032 : 0;
      const eyeX = this.tuba.root.position.x;
      const eyeY = this.tuba.root.position.y + 1.56 + bobY;
      const eyeZ = this.tuba.root.position.z;
      this.camera.position.set(eyeX, eyeY, eyeZ);

      const cp = Math.cos(this.fppPitch);
      _camTargetLook.set(
        eyeX + Math.sin(this.fppYaw) * cp * 4.0,
        eyeY + Math.sin(this.fppPitch) * 4.0,
        eyeZ + Math.cos(this.fppYaw) * cp * 4.0
      );
      this.camera.lookAt(_camTargetLook);
    } else {
      const isInsideHall = this.tuba.root.position.z < -10.85;
      this.palace.setInteriorViewFade(isInsideHall, dt);
    }

    // Keep massive double teakwood doors closed until Tuba walks right up to them!
    const doorDist = Math.hypot(this.tuba.root.position.x, this.tuba.root.position.z - -10.35);
    this.doorOpenTarget = doorDist < 3.6 ? 1.0 : 0.0;

    // Ali Hosen strolls quietly along the far east pond bend, hidden from the palace front doorway!
    const aliDist = this.tuba.root.position.distanceTo(this.ali.root.position);
    if (aliDist < 4.4 && this.tuba.root.position.z > -1.0) {
      this.ali.pose = 'idle';
      const lookYaw = Math.atan2(
        this.tuba.root.position.x - this.ali.root.position.x,
        this.tuba.root.position.z - this.ali.root.position.z
      );
      this.ali.root.rotation.y = smoothTurnToward(this.ali.root.rotation.y, lookYaw, 3.2, dt);
    } else {
      const patrolTargetX = ALI_HIDE_CENTER_X + Math.sin(this.elapsed * 0.34) * 1.85;
      const stepDx = patrolTargetX - this.ali.root.position.x;
      if (Math.abs(stepDx) > 0.08) {
        this.ali.root.position.x += Math.sign(stepDx) * Math.min(Math.abs(stepDx), 0.92 * dt);
        this.ali.root.position.z = THREE.MathUtils.damp(this.ali.root.position.z, ALI_HIDE_Z, 2.5, dt);
        this.ali.root.position.y = groundHeightAt(this.ali.root.position.x, this.ali.root.position.z);
        this.ali.pose = 'walk';
        this.ali.root.rotation.y = smoothTurnToward(
          this.ali.root.rotation.y,
          stepDx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
          4.5,
          dt
        );
      } else {
        this.ali.pose = 'idle';
        this.ali.root.rotation.y = smoothTurnToward(this.ali.root.rotation.y, -Math.PI * 0.25, 2.0, dt);
      }
    }

    const nearAli = aliDist < 4.2 && this.tuba.root.position.z > -1.0;
    const locLabel = getLocationLabel(this.tuba.root.position.x, this.tuba.root.position.z);
    if (nearAli !== this.lastNearAli || locLabel !== this.lastLocation) {
      this.lastNearAli = nearAli;
      this.lastLocation = locLabel;
      this.callbacks.onProximityChange(nearAli, locLabel);
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    this.doorOpenCurrent = THREE.MathUtils.damp(this.doorOpenCurrent, this.doorOpenTarget, 3.0, dt);
    this.palace.leftDoorPivot.rotation.y = -this.doorOpenCurrent * 1.48;
    this.palace.rightDoorPivot.rotation.y = this.doorOpenCurrent * 1.48;

    if (this.phase === 'explore') {
      this.updateTubaExplore(dt);
    } else if (this.phase === 'kneeling_intro') {
      this.kneelIntroTimer += dt;
      this.ali.root.position.x = THREE.MathUtils.damp(this.ali.root.position.x, this.aliTargetPos.x, 2.4, dt);
      this.ali.root.position.z = THREE.MathUtils.damp(this.ali.root.position.z, this.aliTargetPos.z, 2.4, dt);
      this.ali.root.position.y = groundHeightAt(this.ali.root.position.x, this.ali.root.position.z);
      this.ali.root.rotation.y = smoothTurnToward(this.ali.root.rotation.y, this.aliTargetYaw, 6, dt);

      this.tuba.root.position.x = THREE.MathUtils.damp(this.tuba.root.position.x, this.tubaTargetPos.x, 3, dt);
      this.tuba.root.position.z = THREE.MathUtils.damp(this.tuba.root.position.z, this.tubaTargetPos.z, 3, dt);
      this.tuba.root.rotation.y = smoothTurnToward(this.tuba.root.rotation.y, this.tubaTargetYaw, 6, dt);

      if (this.kneelIntroTimer > 0.72) {
        this.ali.pose = 'kneel';
        this.tuba.pose = 'surprised';
      }
      if (this.kneelIntroTimer > 2.35 && !this.kneelIntroFired) {
        this.kneelIntroFired = true;
        this.env.spawnPetalBurst(_vA.set(-0.4, 1.5, 3.05), 40, 2.0);
        this.callbacks.onKneelSequenceReady();
      }
    } else if (this.phase === 'dialogue') {
      // Gentle walk-and-talk pacing along the moonlit pond promenade while conversing!
      const tStroll = this.elapsed * 0.34;
      const strollOffsetX = Math.sin(tStroll) * 1.35;
      const strollOffsetZ = Math.sin(tStroll * 2) * 0.28;
      const aliGoalX = this.aliTargetPos.x + strollOffsetX;
      const tubaGoalX = this.tubaTargetPos.x + strollOffsetX;
      const aliGoalZ = this.aliTargetPos.z + strollOffsetZ;
      const tubaGoalZ = this.tubaTargetPos.z - strollOffsetZ * 0.6;

      const aliDx = aliGoalX - this.ali.root.position.x;
      const aliDz = aliGoalZ - this.ali.root.position.z;
      const tubaDx = tubaGoalX - this.tuba.root.position.x;
      const tubaDz = tubaGoalZ - this.tuba.root.position.z;
      const aliDistGoal = Math.hypot(aliDx, aliDz);
      const tubaDistGoal = Math.hypot(tubaDx, tubaDz);

      this.ali.root.position.x = THREE.MathUtils.damp(this.ali.root.position.x, aliGoalX, 1.5, dt);
      this.ali.root.position.z = THREE.MathUtils.damp(this.ali.root.position.z, aliGoalZ, 2.0, dt);
      this.ali.root.position.y = THREE.MathUtils.damp(
        this.ali.root.position.y,
        groundHeightAt(this.ali.root.position.x, this.ali.root.position.z),
        8,
        dt
      );

      this.tuba.root.position.x = THREE.MathUtils.damp(this.tuba.root.position.x, tubaGoalX, 1.5, dt);
      this.tuba.root.position.z = THREE.MathUtils.damp(this.tuba.root.position.z, tubaGoalZ, 2.0, dt);
      this.tuba.root.position.y = THREE.MathUtils.damp(
        this.tuba.root.position.y,
        groundHeightAt(this.tuba.root.position.x, this.tuba.root.position.z),
        8,
        dt
      );

      // Keep both warmly facing each other with subtle drift angle matching their walking path
      const aliFacePartner = Math.atan2(
        this.tuba.root.position.x - this.ali.root.position.x,
        this.tuba.root.position.z - this.ali.root.position.z
      );
      const tubaFacePartner = Math.atan2(
        this.ali.root.position.x - this.tuba.root.position.x,
        this.ali.root.position.z - this.tuba.root.position.z
      );
      this.ali.root.rotation.y = smoothTurnToward(
        this.ali.root.rotation.y,
        aliFacePartner - THREE.MathUtils.clamp(aliDx * 0.25, -0.35, 0.35),
        4.2,
        dt
      );
      this.tuba.root.rotation.y = smoothTurnToward(
        this.tuba.root.rotation.y,
        tubaFacePartner + THREE.MathUtils.clamp(tubaDx * 0.25, -0.35, 0.35),
        4.2,
        dt
      );

      const aliCanWalk =
        this.aliDialogueBasePose !== 'greet' &&
        this.aliDialogueBasePose !== 'comfort' &&
        this.aliDialogueBasePose !== 'kneel' &&
        this.aliDialogueBasePose !== 'celebrate';
      if (aliCanWalk) {
        this.ali.pose = aliDistGoal > 0.16 ? 'walk' : this.aliDialogueBasePose === 'walk' ? 'talk' : this.aliDialogueBasePose;
      }

      const tubaCanWalk =
        this.tubaDialogueBasePose !== 'shy' &&
        this.tubaDialogueBasePose !== 'surprised' &&
        this.tubaDialogueBasePose !== 'celebrate';
      if (tubaCanWalk) {
        this.tuba.pose = tubaDistGoal > 0.16 ? 'walk' : this.tubaDialogueBasePose === 'walk' ? 'listen' : this.tubaDialogueBasePose;
      }
    } else if (this.phase === 'proposal' || this.phase === 'celebration') {
      this.ali.root.position.x = THREE.MathUtils.damp(this.ali.root.position.x, this.aliTargetPos.x, 3.0, dt);
      this.ali.root.position.z = THREE.MathUtils.damp(this.ali.root.position.z, this.aliTargetPos.z, 3.0, dt);
      this.ali.root.position.y = THREE.MathUtils.damp(
        this.ali.root.position.y,
        groundHeightAt(this.ali.root.position.x, this.ali.root.position.z),
        8,
        dt
      );
      this.ali.root.rotation.y = smoothTurnToward(this.ali.root.rotation.y, this.aliTargetYaw, 4.5, dt);

      this.tuba.root.position.x = THREE.MathUtils.damp(this.tuba.root.position.x, this.tubaTargetPos.x, 3.0, dt);
      this.tuba.root.position.z = THREE.MathUtils.damp(this.tuba.root.position.z, this.tubaTargetPos.z, 3.0, dt);
      this.tuba.root.position.y = THREE.MathUtils.damp(
        this.tuba.root.position.y,
        groundHeightAt(this.tuba.root.position.x, this.tuba.root.position.z),
        8,
        dt
      );
      this.tuba.root.rotation.y = smoothTurnToward(this.tuba.root.rotation.y, this.tubaTargetYaw, 4.5, dt);
    }

    const aliStepped = updateCharacterAnimation(this.ali, this.elapsed, dt);
    const tubaStepped = updateCharacterAnimation(this.tuba, this.elapsed, dt);
    if (
      (aliStepped || (tubaStepped && !(this.phase === 'explore' && this.exploreViewMode === 'fpp')))
    ) {
      const surface = Math.abs(this.tuba.root.position.x) > 8.2 ? 'grass' : 'marble';
      this.audio.playFootstep(surface);
    }

    this.env.update(this.elapsed, dt, this.phase === 'celebration');
    this.updateLighting(dt);

    if (!this.userOverrideCamera && this.phase !== 'explore' && this.cameraSettleActive) {
      this.computeCameraGoal(_camTargetPos, _camTargetLook);
      const camLam = this.activeCamera === 'proposal' ? 2.2 : 2.8;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, camLam, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, camLam, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, camLam, dt);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camTargetLook.x, camLam, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camTargetLook.y, camLam, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camTargetLook.z, camLam, dt);
    }

    if (!(this.phase === 'explore' && this.exploreViewMode === 'fpp')) {
      this.controls.update();
    }
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.palace.dispose();
    this.env.dispose();
    this.ali.dispose();
    this.tuba.dispose();
    this.textures.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
