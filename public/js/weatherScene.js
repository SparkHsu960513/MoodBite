/**
 * 低彩度天氣背景引擎（Three.js + 離線 2D 視差備援）
 * 支援 7 種環境：sunny / cloudy / rainy / storm / hot / cold / night
 */

const MOOD_PRESETS = {
  sunny: {
    top: '#aab8aa',
    mid: '#d4cfb9',
    horizon: '#eee7d7',
    fog: '#e5dfcf',
    fogDensity: 0.012,
    sunColor: '#ded0ad',
    sunGlow: '#c5ac83',
    sunVisible: 1.0,
    sunPos: [10, 10, -28],
    cloudColor: '#f0eee5',
    cloudTint: '#d8d4c5',
    hillColors: ['#a5aa93', '#bdbaa1', '#d2cab1'],
    orbColors: ['#87947f', '#c1ac84', '#a98270', '#9b9b85', '#b1a58d'],
    ambient: 0.72,
    dirColor: '#e9e1cd',
    rainOpacity: 0,
    snowOpacity: 0,
    starOpacity: 0,
    lanternOpacity: 0.15,
    heatOpacity: 0,
    dustOpacity: 0.85,
    isDark: false,
  },
  cloudy: {
    top: '#9ca99f',
    mid: '#c9c5b7',
    horizon: '#e8e1d3',
    fog: '#d9d5c9',
    fogDensity: 0.02,
    sunColor: '#d8c7a5',
    sunGlow: '#c4a995',
    sunVisible: 0.55,
    sunPos: [6, 9, -32],
    cloudColor: '#e9e6dd',
    cloudTint: '#d1ccbf',
    hillColors: ['#989c8d', '#b4b2a1', '#ccc5b3'],
    orbColors: ['#87947f', '#c1ac84', '#a98270', '#9b9b85', '#b1a58d'],
    ambient: 0.68,
    dirColor: '#e1ded2',
    rainOpacity: 0,
    snowOpacity: 0,
    starOpacity: 0.08,
    lanternOpacity: 0.25,
    heatOpacity: 0,
    dustOpacity: 0.65,
    isDark: false,
  },
  rainy: {
    top: '#454f4c',
    mid: '#737a70',
    horizon: '#aaa18d',
    fog: '#666d65',
    fogDensity: 0.024,
    sunColor: '#cdbd9d',
    sunGlow: '#a98e7d',
    sunVisible: 0.25,
    sunPos: [-9, 7, -34],
    cloudColor: '#717a73',
    cloudTint: '#898577',
    hillColors: ['#48564d', '#596659', '#77786a'],
    orbColors: ['#b19273', '#889488', '#c1ac84', '#9b9b85', '#87938e'],
    ambient: 0.52,
    dirColor: '#c5c8b8',
    rainOpacity: 0.92,
    snowOpacity: 0,
    starOpacity: 0.15,
    lanternOpacity: 0.6,
    heatOpacity: 0,
    dustOpacity: 0.3,
    isDark: true,
  },
  storm: {
    top: '#303635',
    mid: '#4f5750',
    horizon: '#817565',
    fog: '#414944',
    fogDensity: 0.028,
    sunColor: '#b6a58a',
    sunGlow: '#8e746a',
    sunVisible: 0.12,
    sunPos: [0, 12, -38],
    cloudColor: '#464d48',
    cloudTint: '#716b5d',
    hillColors: ['#303c35', '#404a3f', '#5d5d4f'],
    orbColors: ['#b7a276', '#9c7669', '#7c9286', '#93877c', '#ad8b70'],
    ambient: 0.42,
    dirColor: '#b9b7a7',
    rainOpacity: 1.0,
    snowOpacity: 0,
    starOpacity: 0.1,
    lanternOpacity: 0.5,
    heatOpacity: 0,
    dustOpacity: 0.2,
    isDark: true,
  },
  hot: {
    top: '#c28f72',
    mid: '#d6b38c',
    horizon: '#eee0bd',
    fog: '#e1c9a4',
    fogDensity: 0.015,
    sunColor: '#e4d09d',
    sunGlow: '#c28b68',
    sunVisible: 1.15,
    sunPos: [0, 11, -26],
    cloudColor: '#f0e6d4',
    cloudTint: '#ddc3a1',
    hillColors: ['#aa826b', '#c09b78', '#d3b38b'],
    orbColors: ['#849082', '#c6ae7d', '#ac8067', '#8b9990', '#c1a078'],
    ambient: 0.75,
    dirColor: '#f0dfbd',
    rainOpacity: 0,
    snowOpacity: 0,
    starOpacity: 0,
    lanternOpacity: 0.1,
    heatOpacity: 0.95,
    dustOpacity: 0.8,
    isDark: false,
  },
  cold: {
    top: '#899b9b',
    mid: '#b8bdb1',
    horizon: '#e5dfd1',
    fog: '#d0d2c7',
    fogDensity: 0.018,
    sunColor: '#e2ddc9',
    sunGlow: '#c8b5a8',
    sunVisible: 0.72,
    sunPos: [-10, 9, -30],
    cloudColor: '#e9e8df',
    cloudTint: '#d3cec0',
    hillColors: ['#829188', '#a0a99a', '#c0bca9'],
    orbColors: ['#a37f69', '#9a8b7c', '#c1ac84', '#879a94', '#aaa18b'],
    ambient: 0.7,
    dirColor: '#e2e2d5',
    rainOpacity: 0,
    snowOpacity: 0.95,
    starOpacity: 0.25,
    lanternOpacity: 0.88,
    heatOpacity: 0,
    dustOpacity: 0.45,
    isDark: false,
  },
  night: {
    top: '#292f31',
    mid: '#434b48',
    horizon: '#827565',
    fog: '#343b39',
    fogDensity: 0.018,
    sunColor: '#d1c29e',
    sunGlow: '#9a8070',
    sunVisible: 0.9,
    sunPos: [11, 10, -34],
    cloudColor: '#454b47',
    cloudTint: '#716c60',
    hillColors: ['#282f2b', '#384039', '#55564b'],
    orbColors: ['#b7a276', '#9c7669', '#7c9286', '#93877c', '#ad8b70'],
    ambient: 0.48,
    dirColor: '#d5cbb3',
    rainOpacity: 0,
    snowOpacity: 0,
    starOpacity: 1.0,
    lanternOpacity: 1.0,
    heatOpacity: 0,
    dustOpacity: 0.55,
    isDark: true,
  },
};

export function isMoodDark(mood) {
  return Boolean((MOOD_PRESETS[mood] || MOOD_PRESETS.sunny).isDark);
}

export class WeatherScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.mood = 'sunny';
    this.isEntered = false;
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    this.disposed = false;
    this.mode = 'init';
    this._raf = null;
    this._bindEvents();
  }

  _bindEvents() {
    this._onPointerMove = (e) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      this.pointer.tx = (e.clientX / w) * 2 - 1;
      this.pointer.ty = (e.clientY / h) * 2 - 1;
    };
    this._onTouchMove = (e) => {
      if (!e.touches || !e.touches[0]) return;
      const t = e.touches[0];
      this.pointer.tx = (t.clientX / (window.innerWidth || 1)) * 2 - 1;
      this.pointer.ty = (t.clientY / (window.innerHeight || 1)) * 2 - 1;
    };
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('touchmove', this._onTouchMove, { passive: true });
  }

  async init(initialMood = 'sunny') {
    this.mood = MOOD_PRESETS[initialMood] ? initialMood : 'sunny';
    try {
      const THREE = await import('three');
      if (this.disposed) return;
      this._initThree(THREE);
      this.mode = 'three';
    } catch (err) {
      console.warn('[WeatherScene] Three.js CDN 無法載入，切換至 2D 視差天氣備援引擎：', err);
      this._initFallback2D();
      this.mode = 'fallback2d';
    }
  }

  setMood(mood) {
    if (!MOOD_PRESETS[mood]) return;
    this.mood = mood;
    if (this.mode === 'three') {
      this._targetPreset = MOOD_PRESETS[mood];
      this._applyOrbPalette();
    }
  }

  setEntered(entered) {
    this.isEntered = Boolean(entered);
  }

  destroy() {
    this.disposed = true;
    if (this._raf) cancelAnimationFrame(this._raf);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('touchmove', this._onTouchMove);
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this.renderer) this.renderer.dispose();
  }

  // ============================================================================
  // Three.js 完整 3D 空間天氣場景
  // ============================================================================
  _initThree(THREE) {
    this.THREE = THREE;
    const preset = MOOD_PRESETS[this.mood];
    this._targetPreset = preset;

    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(preset.fog, preset.fogDensity);
    this.scene = scene;

    // 用 CanvasTexture 生成簡單程序紋理，無需載入外部貼圖檔。
    const makeTexture = (draw, repeatX, repeatY) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      draw(ctx, canvas.width, canvas.height);
      const texture = new THREE.CanvasTexture(canvas);
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeatX, repeatY);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      return texture;
    };
    const concreteTexture = makeTexture((ctx, width, height) => {
      ctx.fillStyle = '#8d8c85';
      ctx.fillRect(0, 0, width, height);
      for (let i = 0; i < 9500; i++) {
        const tone = Math.random() > 0.52 ? 'rgba(238,235,225,' : 'rgba(38,42,43,';
        ctx.fillStyle = `${tone}${0.018 + Math.random() * 0.075})`;
        const size = 0.5 + Math.random() * 2.8;
        ctx.fillRect(Math.random() * width, Math.random() * height, size, size * (0.5 + Math.random()));
      }
      ctx.strokeStyle = 'rgba(42,44,43,0.12)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 12; i++) {
        const x = Math.random() * width;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + (Math.random() - 0.5) * 14, height);
        ctx.stroke();
      }
    }, 2, 2);
    const woodTexture = makeTexture((ctx, width, height) => {
      ctx.fillStyle = '#76563a';
      ctx.fillRect(0, 0, width, height);
      const boardHeight = 64;
      for (let row = 0; row < height / boardHeight; row++) {
        const offset = row % 2 ? -54 : 0;
        ctx.fillStyle = ['#805f40', '#896746', '#755335', '#93704c'][row % 4];
        ctx.fillRect(0, row * boardHeight, width, boardHeight - 3);
        ctx.fillStyle = 'rgba(38,27,18,0.5)';
        ctx.fillRect(0, row * boardHeight + boardHeight - 3, width, 3);
        ctx.strokeStyle = 'rgba(222,181,126,0.14)';
        for (let line = 0; line < 9; line++) {
          const y = row * boardHeight + 5 + line * 6 + Math.random() * 3;
          ctx.beginPath();
          ctx.moveTo(offset, y);
          ctx.bezierCurveTo(width * 0.28, y - 5, width * 0.68, y + 5, width, y - 2);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(42,28,18,0.55)';
        ctx.fillRect((row % 2) * 180 + 170, row * boardHeight, 3, boardHeight - 3);
      }
    }, 3, 3);
    this.concreteTexture = concreteTexture;
    this.woodTexture = woodTexture;

    const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.5, 220);
    camera.position.set(0, 2.2, 23);
    this.camera = camera;

    // 1. 漸層天空穹頂（自訂 GLSL Shader）
    const skyUniforms = {
      uTopColor: { value: new THREE.Color(preset.top) },
      uMidColor: { value: new THREE.Color(preset.mid) },
      uHorizonColor: { value: new THREE.Color(preset.horizon) },
      uSunGlow: { value: new THREE.Color(preset.sunGlow) },
      uSunDir: { value: new THREE.Vector3(...preset.sunPos).normalize() },
      uSunStrength: { value: preset.sunVisible },
      uFlash: { value: 0.0 },
    };
    this.skyUniforms = skyUniforms;

    const skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunGlow;
        uniform vec3 uSunDir;
        uniform float uSunStrength;
        uniform float uFlash;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.32, 0.62, h));
          col = mix(col, uTopColor, smoothstep(0.56, 0.96, h));
          float sunAmt = max(dot(normalize(vWorldDir), normalize(uSunDir)), 0.0);
          col += uSunGlow * pow(sunAmt, 10.0) * 0.45 * uSunStrength;
          col += vec3(1.0, 0.95, 0.88) * pow(sunAmt, 96.0) * 0.55 * uSunStrength;
          col = mix(col, vec3(0.95, 0.88, 1.0), uFlash);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 24), skyMat);
    scene.add(skyMesh);

    // 2. 光源系統
    const hemiLight = new THREE.HemisphereLight('#f0eee5', '#b0a58e', preset.ambient);
    scene.add(hemiLight);
    this.hemiLight = hemiLight;

    const dirLight = new THREE.DirectionalLight(preset.dirColor, 1.1);
    dirLight.position.set(-3.3, 7.5, -8.5);
    dirLight.target.position.set(3.5, -5.8, 1.5);
    scene.add(dirLight);
    scene.add(dirLight.target);
    this.dirLight = dirLight;
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.left = -12;
    dirLight.shadow.camera.right = 12;
    dirLight.shadow.camera.top = 10;
    dirLight.shadow.camera.bottom = -10;
    dirLight.shadow.bias = -0.0003;

    const rimLight = new THREE.PointLight('#a89778', 0.8, 70);
    rimLight.position.set(-14, 6, 8);
    scene.add(rimLight);
    this.rimLight = rimLight;

    const flashLight = new THREE.PointLight('#d5d0bd', 0, 140);
    flashLight.position.set(0, 20, -18);
    scene.add(flashLight);
    this.flashLight = flashLight;

    // 房間視角：鏡頭站在室內，正前方略偏右是牆角；左側牆開窗，另一扇窗在鏡頭右後方。
    const room = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: '#aaa9a2', map: concreteTexture, roughness: 0.98, side: THREE.DoubleSide });
    const sideWallMat = new THREE.MeshStandardMaterial({ color: '#737b80', map: concreteTexture, roughness: 0.98, side: THREE.DoubleSide });
    const floorMat = new THREE.MeshStandardMaterial({ color: '#b49a76', map: woodTexture, roughness: 0.86 });
    // 左牆拆成窗洞四周的牆面，讓戶外天氣能從真正的開口露出。
    const wallSegments = [
      { size: [10.5, 4.2], pos: [-5.25, 8.6] },
      { size: [10.5, 2.7], pos: [-5.25, -5.65] },
      { size: [5.3, 8.8], pos: [-7.85, 0.1] },
      { size: [5.4, 8.8], pos: [-2.7, 0.1] },
    ];
    for (const segment of wallSegments) {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(...segment.size), wallMat);
      wall.position.set(segment.pos[0], segment.pos[1], -8);
      room.add(wall);
    }
    const backWallRight = new THREE.Mesh(new THREE.PlaneGeometry(10, 13), sideWallMat);
    backWallRight.rotation.y = Math.PI / 2;
    backWallRight.position.set(0, 0, -3);
    room.add(backWallRight);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -6.5, 1);
    room.add(floor);

    // 地上的暖光燈籠，作為暗室角落的主要室內光源。
    const lantern = new THREE.Group();
    lantern.position.set(-3.9, -6.45, 2.8);
    const lanternFrameMat = new THREE.MeshStandardMaterial({ color: '#4e3927', roughness: 0.65, metalness: 0.18 });
    const lanternGlassMat = new THREE.MeshBasicMaterial({ color: '#ffbd58', transparent: true, opacity: 0.88 });
    const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.74, 12, 1, true), lanternGlassMat);
    lanternBody.position.y = 0.48;
    lantern.add(lanternBody);
    const lanternTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.12, 12), lanternFrameMat);
    lanternTop.position.y = 0.91;
    lantern.add(lanternTop);
    const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.34, 0.12, 12), lanternFrameMat);
    lanternBase.position.y = 0.08;
    lantern.add(lanternBase);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.78, 0.035), lanternFrameMat);
      rib.position.set(Math.cos(angle) * 0.34, 0.49, Math.sin(angle) * 0.34);
      lantern.add(rib);
    }
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 20, Math.PI), lanternFrameMat);
    handle.position.y = 1.01;
    handle.rotation.z = Math.PI;
    lantern.add(handle);
    const lanternLight = new THREE.PointLight('#ffb347', 3.2, 13, 1.7);
    lanternLight.position.y = 0.52;
    lanternLight.castShadow = true;
    lanternLight.shadow.mapSize.set(512, 512);
    lantern.add(lanternLight);
    const lanternGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.64, 20, 16),
      new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.11, depthWrite: false }),
    );
    lanternGlow.position.y = 0.5;
    lantern.add(lanternGlow);
    scene.add(lantern);
    this.lanternLight = lanternLight;
    this.lanternGlow = lanternGlow;
    const lanternPool = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 40),
      new THREE.MeshBasicMaterial({ color: '#d58b3b', transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    lanternPool.rotation.x = -Math.PI / 2;
    lanternPool.position.set(-3.9, -6.43, 2.8);
    scene.add(lanternPool);
    // 左側牆窗戶：天空/戶外場景只在窗洞範圍可見。
    const windowFrameMat = new THREE.MeshStandardMaterial({ color: '#9a7048', map: woodTexture, roughness: 0.72 });
    const windowBars = [
      [[-5.1, 0.1, -7.76], [0.22, 8.8, 0.5]],
      [[-0.2, 0.1, -7.76], [0.22, 8.8, 0.5]],
      [[-2.65, 4.5, -7.76], [5.1, 0.22, 0.5]],
      [[-2.65, -4.3, -7.76], [5.1, 0.24, 0.5]],
      [[-2.65, 0.1, -7.8], [0.14, 8.6, 0.44]],
      [[-2.65, 0.1, -7.8], [4.9, 0.14, 0.44]],
    ];
    for (const [position, size] of windowBars) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(...size), windowFrameMat);
      bar.position.set(...position);
      room.add(bar);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.34, 1.1), windowFrameMat);
    sill.position.set(-2.65, -4.48, -7.42);
    room.add(sill);
    // 牆角旁的椅子，斜向房間中央。
    const chairMat = new THREE.MeshStandardMaterial({ color: '#936a43', map: woodTexture, roughness: 0.72 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 2.1), chairMat);
    seat.position.set(3.2, -3.5, 0.3);
    room.add(seat);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 0.25), chairMat);
    chairBack.position.set(3.2, -2.05, -0.62);
    chairBack.rotation.x = -0.1;
    room.add(chairBack);
    for (const x of [2.25, 4.15]) for (const z of [-0.35, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 0.14), chairMat);
      leg.position.set(x, -4.65, z);
      room.add(leg);
    }
    // 窗邊矮櫃和盆栽，增加近景遮擋與尺度感。
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 1.3), new THREE.MeshStandardMaterial({ color: '#c9c2b5', roughness: 0.82 }));
    cabinet.position.set(-7.9, -5.15, -1.2);
    room.add(cabinet);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.62, 12), new THREE.MeshStandardMaterial({ color: '#d7cbbb', roughness: 0.88 }));
    pot.position.set(-7.8, -3.75, -1.2);
    room.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: '#91a98d', roughness: 0.86 });
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), leafMat);
      leaf.scale.set(0.38, 1.2, 0.3);
      leaf.position.set(-7.8 + Math.cos(i * 1.25) * 0.36, -3.1 + (i % 2) * 0.16, -1.2 + Math.sin(i * 1.25) * 0.24);
      leaf.rotation.z = Math.cos(i * 1.25) * 0.48;
      room.add(leaf);
    }
    scene.add(room);

    const sunbeamGroup = new THREE.Group();
    const beamMaterial = new THREE.MeshBasicMaterial({
      color: '#ffd982', transparent: true, opacity: 0.19,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    for (let i = 0; i < 3; i++) {
      const x = -4.2 + i * 1.25;
      const beamGeo = new THREE.BufferGeometry();
      beamGeo.setAttribute('position', new THREE.Float32BufferAttribute([
        x, 3.4, -7.15,
        x + 0.58, 3.4, -7.12,
        x + 4.1, -5.9, 2.4,
        x + 2.1, -5.9, 2.4,
      ], 3));
      beamGeo.setIndex([0, 1, 2, 0, 2, 3]);
      beamGeo.computeVertexNormals();
      const beam = new THREE.Mesh(beamGeo, beamMaterial);
      sunbeamGroup.add(beam);
    }
    scene.add(sunbeamGroup);
    this.sunbeamMaterial = beamMaterial;
    const sunPatchMat = new THREE.MeshBasicMaterial({
      color: '#edc879', transparent: true, opacity: 0.16, depthWrite: false,
    });
    const sunPatch = new THREE.Mesh(new THREE.CircleGeometry(2.8, 40), sunPatchMat);
    sunPatch.rotation.x = -Math.PI / 2;
    sunPatch.position.set(0.8, -6.43, 0.2);
    scene.add(sunPatch);
    this.sunPatchMat = sunPatchMat;
    this.room = room;
    this.windowRoom = room;
    room.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    // 3. 太陽 / 月亮與立體光暈環
    const celestial = new THREE.Group();
    celestial.position.set(...preset.sunPos);
    const sunCoreMat = new THREE.MeshBasicMaterial({ color: preset.sunColor, transparent: true, opacity: 0.95 });
    const sunCore = new THREE.Mesh(new THREE.SphereGeometry(3.4, 32, 32), sunCoreMat);
    celestial.add(sunCore);

    const haloMat1 = new THREE.MeshBasicMaterial({
      color: preset.sunGlow,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const halo1 = new THREE.Mesh(new THREE.RingGeometry(4.2, 6.2, 48), haloMat1);
    celestial.add(halo1);

    const haloMat2 = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const halo2 = new THREE.Mesh(new THREE.RingGeometry(6.9, 7.6, 48), haloMat2);
    celestial.add(halo2);

    scene.add(celestial);
    this.celestial = celestial;
    this.sunCoreMat = sunCoreMat;
    this.haloMat1 = haloMat1;
    this.haloMat2 = haloMat2;
    this.halo1 = halo1;
    this.halo2 = halo2;

    // 4. 三層遠近柔和地形波浪（強烈空間層次感）
    this.hills = [];
    const hillConfigs = [
      { z: -46, y: -9.5, width: 140, depth: 28, amp: 3.4, freq: 0.08, phase: 0.2 },
      { z: -28, y: -10.8, width: 110, depth: 22, amp: 2.6, freq: 0.11, phase: 1.7 },
      { z: -12, y: -11.6, width: 90, depth: 18, amp: 1.8, freq: 0.15, phase: 3.1 },
    ];
    hillConfigs.forEach((cfg, idx) => {
      const geo = new THREE.PlaneGeometry(cfg.width, cfg.depth, 54, 16);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const h =
          Math.sin(x * cfg.freq + cfg.phase) * cfg.amp +
          Math.cos(x * cfg.freq * 0.55 - z * 0.16) * (cfg.amp * 0.55) +
          Math.sin(z * 0.25) * 0.6;
        pos.setY(i, h);
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        color: preset.hillColors[idx],
        roughness: 0.88,
        metalness: 0.04,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, cfg.y, cfg.z);
      scene.add(mesh);
      this.hills.push(mesh);
    });

    // 5. 多層立體雲朵群
    this.cloudGroup = new THREE.Group();
    this.clouds = [];
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: preset.cloudColor,
      emissive: preset.cloudTint,
      emissiveIntensity: 0.25,
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
    });
    const puffGeo = new THREE.SphereGeometry(1, 16, 14);
    for (let i = 0; i < 16; i++) {
      const cloud = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const m = new THREE.Mesh(puffGeo, this.cloudMat);
        const s = 1.4 + Math.random() * 1.6;
        m.scale.set(s * 1.25, s * 0.78, s * 0.9);
        m.position.set((p - (puffs - 1) / 2) * 2.1, (Math.random() - 0.3) * 0.9, (Math.random() - 0.5) * 1.1);
        cloud.add(m);
      }
      const depth = -36 + Math.random() * 34;
      cloud.position.set(-42 + Math.random() * 84, 3.5 + Math.random() * 10.5, depth);
      const scale = 0.7 + Math.random() * 1.2;
      cloud.scale.setScalar(scale);
      cloud.userData = {
        speed: 0.35 + Math.random() * 0.65,
        baseY: cloud.position.y,
        phase: Math.random() * Math.PI * 2,
      };
      this.cloudGroup.add(cloud);
      this.clouds.push(cloud);
    }
    scene.add(this.cloudGroup);

    // 6. 稀疏的柔焦光點，營造動畫遊戲大廳的空氣感與景深。
    this.orbs = [];
    const orbGeo = new THREE.SphereGeometry(1, 20, 20);
    for (let i = 0; i < 9; i++) {
      const col = preset.orbColors[i % preset.orbColors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.1,
        transparent: true,
        opacity: 0.5 + Math.random() * 0.28,
      });
      const mesh = new THREE.Mesh(orbGeo, mat);
      const r = 0.1 + Math.random() * 0.24;
      mesh.scale.setScalar(r);
      const baseX = (Math.random() - 0.5) * 26;
      const baseY = -4 + Math.random() * 12;
      const baseZ = -11 + Math.random() * 14;
      mesh.position.set(baseX, baseY, baseZ);
      mesh.userData = {
        baseX,
        baseY,
        baseZ,
        phase: Math.random() * Math.PI * 2,
        speed: 0.35 + Math.random() * 0.65,
        drift: 0.6 + Math.random() * 1.1,
      };
      scene.add(mesh);
      this.orbs.push(mesh);
    }

    // 7. 暖光漂浮天燈（夜晚、雨天、微涼模式特別療癒！）
    this.lanterns = [];
    const lanternGeo = new THREE.CylinderGeometry(0.28, 0.22, 0.52, 10);
    const lanternPalette = ['#c5ad7d', '#a8846e', '#a6a58e', '#87978b', '#c3b18d'];
    for (let i = 0; i < 28; i++) {
      const col = lanternPalette[i % lanternPalette.length];
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: preset.lanternOpacity * 0.85,
      });
      const m = new THREE.Mesh(lanternGeo, mat);
      m.position.set((Math.random() - 0.5) * 44, -8 + Math.random() * 20, -28 + Math.random() * 36);
      m.userData = {
        speed: 0.5 + Math.random() * 0.9,
        sway: Math.random() * Math.PI * 2,
        baseX: m.position.x,
      };
      scene.add(m);
      this.lanterns.push(m);
    }

    // 8. 星空（night / cold / cloudy）
    const starCount = 460;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const sPalette = ['#eee9dc', '#d9cfb3', '#d0c2b6', '#c3d0c5', '#d3cbbb'];
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.55;
      const rad = 60 + Math.random() * 35;
      starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
      starPos[i * 3 + 1] = Math.cos(phi) * rad * 0.72 + 2;
      starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad - 10;
      const c = new THREE.Color(sPalette[i % sPalette.length]);
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    this.starMat = new THREE.PointsMaterial({
      size: 0.58,
      vertexColors: true,
      transparent: true,
      opacity: preset.starOpacity,
      depthWrite: false,
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    scene.add(this.stars);

    // 9. 斜落雨絲系統 + 擴散水波漣漪
    const rainCount = 420;
    const rainVerts = new Float32Array(rainCount * 2 * 3);
    this.rainMeta = [];
    for (let i = 0; i < rainCount; i++) {
      const rx = -5.8 + Math.random() * 5.8;
      const ry = -12 + Math.random() * 32;
      const rz = -34 + Math.random() * 25;
      const len = 1.2 + Math.random() * 1.1;
      rainVerts[i * 6] = rx;
      rainVerts[i * 6 + 1] = ry;
      rainVerts[i * 6 + 2] = rz;
      rainVerts[i * 6 + 3] = rx - 0.35;
      rainVerts[i * 6 + 4] = ry - len;
      rainVerts[i * 6 + 5] = rz;
      this.rainMeta.push({ speed: 20 + Math.random() * 14, len });
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainVerts, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: '#c9d0c8',
      transparent: true,
      opacity: preset.rainOpacity * 0.65,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, this.rainMat);
    scene.add(this.rainLines);

    // 斜風雨從左側窗洞進入室內一小段距離。
    const indoorRainCount = 72;
    const indoorRainVerts = new Float32Array(indoorRainCount * 2 * 3);
    this.indoorRainMeta = [];
    for (let i = 0; i < indoorRainCount; i++) {
      const x = -5 + Math.random() * 4.5;
      const y = -5 + Math.random() * 10;
      const z = -7 + Math.random() * 7;
      const len = 0.45 + Math.random() * 0.75;
      indoorRainVerts.set([x, y, z, x - 0.12, y - len, z], i * 6);
      this.indoorRainMeta.push({ speed: 12 + Math.random() * 10, len, z });
    }
    const indoorRainGeo = new THREE.BufferGeometry();
    indoorRainGeo.setAttribute('position', new THREE.BufferAttribute(indoorRainVerts, 3));
    this.indoorRainMat = new THREE.LineBasicMaterial({ color: '#c5d9e2', transparent: true, opacity: 0, depthWrite: false });
    this.indoorRainLines = new THREE.LineSegments(indoorRainGeo, this.indoorRainMat);
    scene.add(this.indoorRainLines);

    // 雨天漣漪光環
    this.ripples = [];
    const ripGeo = new THREE.RingGeometry(0.4, 0.52, 32);
    ripGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#9eae9a' : '#b39a84',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const r = new THREE.Mesh(ripGeo, mat);
      r.position.set((Math.random() - 0.5) * 28, -9.2, -16 + Math.random() * 22);
      r.userData = { progress: Math.random(), speed: 0.45 + Math.random() * 0.35 };
      scene.add(r);
      this.ripples.push(r);
    }

    // 10. 雪花冰晶（cold 模式）
    const snowCount = 260;
    const snowPos = new Float32Array(snowCount * 3);
    this.snowMeta = [];
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 42;
      snowPos[i * 3 + 1] = -10 + Math.random() * 28;
      snowPos[i * 3 + 2] = -22 + Math.random() * 34;
      this.snowMeta.push({ speed: 1.4 + Math.random() * 1.8, phase: Math.random() * Math.PI * 2 });
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    this.snowMat = new THREE.PointsMaterial({
      color: '#fff9fc',
      size: 0.38,
      transparent: true,
      opacity: preset.snowOpacity * 0.9,
      depthWrite: false,
    });
    this.snowPoints = new THREE.Points(snowGeo, this.snowMat);
    scene.add(this.snowPoints);

    // 11. 暖彩光塵 / 上升熱氣微粒
    const dustCount = 220;
    const dustPos = new Float32Array(dustCount * 3);
    const dustCol = new Float32Array(dustCount * 3);
    const dPalette = ['#c4aa77', '#a98169', '#b69a87', '#809487', '#a49a86'];
    this.dustMeta = [];
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 38;
      dustPos[i * 3 + 1] = -9 + Math.random() * 22;
      dustPos[i * 3 + 2] = -18 + Math.random() * 30;
      const c = new THREE.Color(dPalette[i % dPalette.length]);
      dustCol[i * 3] = c.r;
      dustCol[i * 3 + 1] = c.g;
      dustCol[i * 3 + 2] = c.b;
      this.dustMeta.push({ speed: 0.4 + Math.random() * 0.85, phase: Math.random() * Math.PI * 2 });
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
    this.dustMat = new THREE.PointsMaterial({
      size: 0.36,
      vertexColors: true,
      transparent: true,
      opacity: preset.dustOpacity * 0.72,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(dustGeo, this.dustMat);
    scene.add(this.dustPoints);

    // Resize 處理
    this._onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', this._onResize);

    // 主動畫迴圈
    let last = performance.now();
    let elapsed = 0;
    let flashPower = 0;
    let nextFlashAt = 2.8 + Math.random() * 4.0;
    const tmpColor = new THREE.Color();

    const animate = (now) => {
      if (this.disposed) return;
      this._raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      const target = this._targetPreset;
      const k = Math.min(1, dt * 2.4);

      // 指標視差平滑插值
      this.pointer.x += (this.pointer.tx - this.pointer.x) * Math.min(1, dt * 4.5);
      this.pointer.y += (this.pointer.ty - this.pointer.y) * Math.min(1, dt * 4.5);

      // 歡迎畫面 vs 主操作畫面 鏡頭推近過場
      const targetZ = this.isEntered ? 11.5 : 14.0;
      const targetY = this.isEntered ? 1.5 : 1.8;
      const camX = Math.sin(elapsed * 0.22) * 0.7 + this.pointer.x * 2.2;
      const camY = targetY + Math.cos(elapsed * 0.19) * 0.35 - this.pointer.y * 1.1;
      camera.position.x += (camX - camera.position.x) * Math.min(1, dt * 3.0);
      camera.position.y += (camY - camera.position.y) * Math.min(1, dt * 2.8);
      camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 2.2);
      camera.lookAt(this.pointer.x * 0.5, -0.25 - this.pointer.y * 0.25, -8.5);

      // 漸層天空與霧氣平滑切換
      skyUniforms.uTopColor.value.lerp(tmpColor.set(target.top), k);
      skyUniforms.uMidColor.value.lerp(tmpColor.set(target.mid), k);
      skyUniforms.uHorizonColor.value.lerp(tmpColor.set(target.horizon), k);
      skyUniforms.uSunGlow.value.lerp(tmpColor.set(target.sunGlow), k);
      skyUniforms.uSunStrength.value += (target.sunVisible - skyUniforms.uSunStrength.value) * k;
      skyUniforms.uSunDir.value.lerp(new THREE.Vector3(...target.sunPos).normalize(), k);

      scene.fog.color.lerp(tmpColor.set(target.fog), k);
      scene.fog.density += (target.fogDensity - scene.fog.density) * k;

      hemiLight.intensity += ((this.mood === 'sunny' || this.mood === 'hot' ? 0.38 : 0.24) - hemiLight.intensity) * k;
      dirLight.color.lerp(tmpColor.set(target.dirColor), k);
      dirLight.intensity += ((this.mood === 'sunny' || this.mood === 'hot' ? 1.3 : 0.28) - dirLight.intensity) * k;
      dirLight.position.set(-3.3, 7.5, -8.5);
      this.sunbeamMaterial.opacity += ((this.mood === 'sunny' || this.mood === 'hot' ? 0.19 : 0.004) - this.sunbeamMaterial.opacity) * k;
      this.sunPatchMat.opacity += ((this.mood === 'sunny' || this.mood === 'hot' ? 0.2 : 0) - this.sunPatchMat.opacity) * k;
      const lanternFlicker = 2.9 + Math.sin(elapsed * 5.7) * 0.22 + Math.sin(elapsed * 11.3) * 0.1;
      this.lanternLight.intensity += (lanternFlicker - this.lanternLight.intensity) * Math.min(1, dt * 5);
      this.lanternGlow.material.opacity = 0.1 + (Math.sin(elapsed * 5.7) + 1) * 0.025;
      this.indoorRainMat.opacity += ((this.mood === 'rainy' || this.mood === 'storm' ? 0.82 : 0) - this.indoorRainMat.opacity) * k;
      floorMat.color.lerp(tmpColor.set(this.mood === 'sunny' || this.mood === 'hot' ? '#8b7859' : '#444b50'), k * 0.45);
      chairMat.color.lerp(tmpColor.set(this.mood === 'storm' || this.mood === 'rainy' ? '#75583c' : '#936a43'), k);

      // 雷陣雨偶發柔和閃電
      if (this.mood === 'storm') {
        if (elapsed >= nextFlashAt) {
          flashPower = 0.48 + Math.random() * 0.35;
          nextFlashAt = elapsed + 3.2 + Math.random() * 5.0;
        }
      }
      flashPower = Math.max(0, flashPower - dt * 1.9);
      skyUniforms.uFlash.value = flashPower * 0.55;
      flashLight.intensity = flashPower * 9.0;
      flashLight.position.set(-2.8, 2.4, -7.1);

      // 太陽/月亮位置與光環旋轉
      this.celestial.position.lerp(new THREE.Vector3(...target.sunPos), k);
      this.sunCoreMat.color.lerp(tmpColor.set(target.sunColor), k);
      this.sunCoreMat.opacity += (Math.min(1, target.sunVisible) - this.sunCoreMat.opacity) * k;
      this.haloMat1.color.lerp(tmpColor.set(target.sunGlow), k);
      this.haloMat1.opacity += (target.sunVisible * 0.28 - this.haloMat1.opacity) * k;
      this.haloMat2.opacity += (target.sunVisible * 0.16 - this.haloMat2.opacity) * k;
      this.halo1.scale.setScalar(1 + Math.sin(elapsed * 1.1) * 0.06);
      this.halo2.scale.setScalar(1 + Math.cos(elapsed * 0.8) * 0.08);
      this.celestial.lookAt(camera.position);

      // 地形顏色切換
      this.hills.forEach((h, idx) => {
        h.material.color.lerp(tmpColor.set(target.hillColors[idx]), k);
      });

      // 雲朵飄移與變色
      this.cloudMat.color.lerp(tmpColor.set(target.cloudColor), k);
      this.cloudMat.emissive.lerp(tmpColor.set(target.cloudTint), k);
      const windMult = this.mood === 'storm' ? 2.6 : this.mood === 'rainy' ? 1.5 : 1.0;
      for (const c of this.clouds) {
        c.position.x += c.userData.speed * windMult * dt;
        c.position.y = c.userData.baseY + Math.sin(elapsed * 0.6 + c.userData.phase) * 0.35;
        if (c.position.x > 46) c.position.x = -46;
      }

      // 彩色漂浮球體
      for (const orb of this.orbs) {
        const u = orb.userData;
        orb.position.y = u.baseY + Math.sin(elapsed * u.speed + u.phase) * u.drift;
        orb.position.x = u.baseX + Math.cos(elapsed * u.speed * 0.6 + u.phase) * (u.drift * 0.5);
      }

      // 暖光天燈緩慢升空
      for (const l of this.lanterns) {
        l.material.opacity += (target.lanternOpacity * 0.88 - l.material.opacity) * k;
        if (l.material.opacity > 0.03) {
          l.position.y += l.userData.speed * dt;
          l.position.x = l.userData.baseX + Math.sin(elapsed * 0.9 + l.userData.sway) * 0.9;
          if (l.position.y > 16) l.position.y = -9;
        }
      }

      // 星空
      this.starMat.opacity += (target.starOpacity - this.starMat.opacity) * k;
      this.stars.rotation.y += dt * 0.01;

      // 雨絲與漣漪
      this.rainMat.opacity += (target.rainOpacity * 0.68 - this.rainMat.opacity) * k;
      if (this.rainMat.opacity > 0.02) {
        const rp = this.rainLines.geometry.attributes.position;
        const slant = this.mood === 'storm' ? 0.85 : 0.38;
        const speedBoost = this.mood === 'storm' ? 1.55 : 1.0;
        for (let i = 0; i < this.rainMeta.length; i++) {
          const meta = this.rainMeta[i];
          let x = rp.getX(i * 2);
          let y = rp.getY(i * 2);
          const z = rp.getZ(i * 2);
          y -= meta.speed * speedBoost * dt;
          x -= meta.speed * speedBoost * slant * 0.16 * dt;
          if (y < -12) {
            y = 19 + Math.random() * 4;
            x = -5.8 + Math.random() * 5.8;
          }
          rp.setXYZ(i * 2, x, y, z);
          rp.setXYZ(i * 2 + 1, x - slant, y - meta.len, z);
        }
        rp.needsUpdate = true;
      }

      // 近窗雨滴被風吹進室內，雨停後逐漸淡出。
      const indoorRain = this.indoorRainLines.geometry.attributes.position;
      for (let i = 0; i < this.indoorRainMeta.length; i++) {
        const meta = this.indoorRainMeta[i];
        let x = indoorRain.getX(i * 2);
        let y = indoorRain.getY(i * 2) - meta.speed * dt;
        if (y < -5.8 || x < -7.2) {
          x = -4.9 + Math.random() * 3.8;
          y = 3.5 + Math.random() * 2.5;
        }
        x -= dt * (this.mood === 'storm' ? 1.4 : 0.55);
        indoorRain.setXYZ(i * 2, x, y, meta.z);
        indoorRain.setXYZ(i * 2 + 1, x - 0.12, y - meta.len, meta.z);
      }
      indoorRain.needsUpdate = true;

      for (const rip of this.ripples) {
        if (target.rainOpacity > 0.2) {
          rip.userData.progress += rip.userData.speed * dt;
          if (rip.userData.progress > 1) {
            rip.userData.progress = 0;
            rip.position.x = (Math.random() - 0.5) * 26;
            rip.position.z = -15 + Math.random() * 20;
          }
          const p = rip.userData.progress;
          rip.scale.setScalar(0.5 + p * 4.2);
          rip.material.opacity = (1 - p) * 0.42 * target.rainOpacity;
        } else {
          rip.material.opacity *= 0.9;
        }
      }

      // 雪花飄落
      this.snowMat.opacity += (target.snowOpacity * 0.9 - this.snowMat.opacity) * k;
      if (this.snowMat.opacity > 0.02) {
        const sp = this.snowPoints.geometry.attributes.position;
        for (let i = 0; i < this.snowMeta.length; i++) {
          const m = this.snowMeta[i];
          let x = sp.getX(i) + Math.sin(elapsed * 1.1 + m.phase) * dt * 0.65;
          let y = sp.getY(i) - m.speed * dt;
          if (y < -11) {
            y = 18;
            x = (Math.random() - 0.5) * 42;
          }
          sp.setXY(i, x, y);
        }
        sp.needsUpdate = true;
      }

      // 暖彩光塵 / 熱浪上升
      const dustTarget = Math.max(target.dustOpacity, target.heatOpacity) * 0.78;
      this.dustMat.opacity += (dustTarget - this.dustMat.opacity) * k;
      const riseDir = target.heatOpacity > 0.3 ? 2.4 : 0.45;
      const dp = this.dustPoints.geometry.attributes.position;
      for (let i = 0; i < this.dustMeta.length; i++) {
        const m = this.dustMeta[i];
        let x = dp.getX(i) + Math.sin(elapsed * 0.7 + m.phase) * dt * 0.35;
        let y = dp.getY(i) + m.speed * riseDir * dt;
        if (y > 14) {
          y = -9;
          x = (Math.random() - 0.5) * 38;
        }
        dp.setXY(i, x, y);
      }
      dp.needsUpdate = true;

      renderer.render(scene, camera);
    };

    this._raf = requestAnimationFrame(animate);
  }

  _applyOrbPalette() {
    if (!this.orbs || !this.THREE) return;
    const preset = MOOD_PRESETS[this.mood];
    this.orbs.forEach((orb, idx) => {
      const col = new this.THREE.Color(preset.orbColors[idx % preset.orbColors.length]);
      orb.material.color.copy(col);
      orb.material.emissive.copy(col);
    });
  }

  // ============================================================================
  // 2D Canvas 視差備援（當瀏覽器無法連至 CDN 載入 Three.js 時自動啟用）
  // ============================================================================
  _initFallback2D() {
    const ctx = this.canvas.getContext('2d');
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = window.innerWidth * dpr;
      this.canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    this._onResize = resize;
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 90 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 5,
      s: 0.04 + Math.random() * 0.14,
      p: Math.random() * Math.PI * 2,
      z: 0.3 + Math.random() * 0.7,
    }));
    const wallSpecks = Array.from({ length: 190 }, () => ({
      x: Math.random(), y: Math.random(), r: 0.4 + Math.random() * 1.6,
      light: Math.random() > 0.48,
    }));

    let last = performance.now();
    let t = 0;
    const draw = (now) => {
      if (this.disposed) return;
      this._raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      this.pointer.x += (this.pointer.tx - this.pointer.x) * Math.min(1, dt * 4);
      this.pointer.y += (this.pointer.ty - this.pointer.y) * Math.min(1, dt * 4);

      const w = window.innerWidth;
      const h = window.innerHeight;
      const pr = MOOD_PRESETS[this.mood] || MOOD_PRESETS.sunny;

      // 天空漸層
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, pr.top);
      grad.addColorStop(0.55, pr.mid);
      grad.addColorStop(1, pr.horizon);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 太陽/月亮光暈
      if (pr.sunVisible > 0.15) {
        const sx = w * 0.68 + this.pointer.x * -24;
        const sy = h * 0.28 + this.pointer.y * -14;
        const rg = ctx.createRadialGradient(sx, sy, 12, sx, sy, 220);
        rg.addColorStop(0, pr.sunColor);
        rg.addColorStop(0.4, pr.sunGlow + '66');
        rg.addColorStop(1, 'transparent');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(sx, sy, 220, 0, Math.PI * 2);
        ctx.fill();
      }

      // 視差山丘
      pr.hillColors.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        const baseY = h * (0.72 + i * 0.08) + this.pointer.y * (i + 1) * 8;
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 28) {
          const y = baseY + Math.sin(x * 0.004 + t * 0.15 * (i + 1) + i * 2 + this.pointer.x * 0.6) * (32 - i * 6);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      });

      // 2D 備援也保留房間構圖，避免 Three.js CDN 載入失敗時又回到全螢幕山丘。
      const wx = w * 0.09;
      const wy = h * 0.2;
      const ww = w * 0.43;
      const wh = h * 0.47;
      ctx.fillStyle = '#aaa9a2';
      ctx.fillRect(0, 0, w * 0.58, h);
      wallSpecks.forEach((speck) => {
        ctx.fillStyle = speck.light ? 'rgba(235,231,220,0.12)' : 'rgba(45,48,48,0.14)';
        ctx.beginPath();
        ctx.arc(speck.x * w * 0.58, speck.y * h, speck.r, 0, Math.PI * 2);
        ctx.fill();
      });
      // 左牆窗洞內重畫戶外天空，並讓雨雪粒子落在窗景上。
      ctx.clearRect(wx, wy, ww, wh);
      ctx.save();
      ctx.beginPath();
      ctx.rect(wx, wy, ww, wh);
      ctx.clip();
      const windowSky = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      windowSky.addColorStop(0, pr.top);
      windowSky.addColorStop(0.58, pr.mid);
      windowSky.addColorStop(1, pr.horizon);
      ctx.fillStyle = windowSky;
      ctx.fillRect(wx, wy, ww, wh);
      if (pr.sunVisible > 0.15) {
        const sx = wx + ww * 0.72;
        const sy = wy + wh * 0.3;
        const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, ww * 0.46);
        glow.addColorStop(0, pr.sunColor);
        glow.addColorStop(0.4, `${pr.sunGlow}88`);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.fillRect(wx, wy, ww, wh);
      }
      ctx.fillStyle = pr.hillColors[1];
      ctx.beginPath();
      ctx.moveTo(wx, wy + wh * 0.72);
      ctx.quadraticCurveTo(wx + ww * 0.48, wy + wh * 0.57, wx + ww, wy + wh * 0.7);
      ctx.lineTo(wx + ww, wy + wh);
      ctx.lineTo(wx, wy + wh);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // 牆角右側牆面與地板，形成室內透視面。
      ctx.fillStyle = '#737b80';
      ctx.beginPath();
      ctx.moveTo(w * 0.58, h * 0.13);
      ctx.lineTo(w, h * 0.25);
      ctx.lineTo(w, h * 0.82);
      ctx.lineTo(w * 0.58, h * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#625d56';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.lineTo(w * 0.58, h * 0.72);
      ctx.lineTo(w, h * 0.82);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      // 暗色木地板的板縫與細長木紋。
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.lineTo(w * 0.58, h * 0.72);
      ctx.lineTo(w, h * 0.82);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.clip();
      for (let row = 0; row < 8; row++) {
        const y = h * (0.73 + row * 0.045);
        ctx.strokeStyle = 'rgba(205,168,116,0.23)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + h * 0.025);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(36,29,23,0.35)';
        ctx.beginPath();
        ctx.moveTo(w * ((row % 2) * 0.18), y + h * 0.025);
        ctx.lineTo(w * ((row % 2) * 0.18), y + h * 0.07);
        ctx.stroke();
      }
      ctx.restore();
      if (pr.sunVisible > 0.65) {
        ctx.fillStyle = `rgba(255, 232, 177, ${Math.min(0.22, pr.sunVisible * 0.16)})`;
        ctx.beginPath();
        ctx.moveTo(wx + ww * 0.5, wy + wh);
        ctx.lineTo(wx + ww * 0.76, wy + wh);
        ctx.lineTo(w * 0.72, h * 0.92);
        ctx.lineTo(w * 0.34, h * 0.88);
        ctx.closePath();
        ctx.fill();
      }
      // 地板上的小燈籠與暖色光暈。
      const lx = w * 0.39;
      const ly = h * 0.86;
      const lanternAura = ctx.createRadialGradient(lx, ly, 3, lx, ly, w * 0.16);
      lanternAura.addColorStop(0, 'rgba(255,183,77,0.3)');
      lanternAura.addColorStop(1, 'rgba(255,164,58,0)');
      ctx.fillStyle = lanternAura;
      ctx.fillRect(lx - w * 0.16, ly - w * 0.16, w * 0.32, w * 0.32);
      ctx.fillStyle = '#513a25';
      ctx.fillRect(lx - w * 0.022, ly - h * 0.078, w * 0.044, h * 0.089);
      ctx.fillStyle = '#ffbd58';
      ctx.fillRect(lx - w * 0.012, ly - h * 0.06, w * 0.024, h * 0.052);
      // 淺色窗框和窗台。
      ctx.strokeStyle = '#9a7048';
      ctx.lineWidth = Math.max(8, w * 0.009);
      ctx.strokeRect(wx, wy, ww, wh);
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh / 2);
      ctx.lineTo(wx + ww, wy + wh / 2);
      ctx.stroke();
      ctx.fillStyle = '#9a7048';
      ctx.fillRect(wx - 10, wy + wh - 4, ww + 20, 18);
      // 牆角旁椅子剪影。
      const cx = w * 0.73;
      const cy = h * 0.69;
      ctx.fillStyle = '#936a43';
      ctx.beginPath();
      ctx.roundRect(cx, cy - h * 0.19, w * 0.12, h * 0.2, 10);
      ctx.fill();
      ctx.fillRect(cx - w * 0.015, cy, w * 0.16, h * 0.035);
      ctx.fillRect(cx, cy + h * 0.03, w * 0.016, h * 0.18);
      ctx.fillRect(cx + w * 0.13, cy + h * 0.03, w * 0.016, h * 0.18);

      // 粒子 / 雨 / 雪 / 彩球
      ctx.save();
      ctx.beginPath();
      ctx.rect(wx, wy, ww, wh);
      ctx.clip();
      particles.forEach((pt, idx) => {
        const color = pr.orbColors[idx % pr.orbColors.length];
        if (pr.rainOpacity > 0.2) {
          pt.y += dt * (0.65 + pt.z * 0.7);
          pt.x -= dt * 0.12;
          if (pt.y > 1.05) { pt.y = -0.05; pt.x = Math.random(); }
          if (pt.x < -0.05) pt.x = 1.05;
          ctx.strokeStyle = 'rgba(220,245,255,0.55)';
          ctx.lineWidth = 1.4 * pt.z;
          ctx.beginPath();
          ctx.moveTo(pt.x * w, pt.y * h);
          ctx.lineTo(pt.x * w - 6, pt.y * h + 22 * pt.z);
          ctx.stroke();
        } else if (pr.snowOpacity > 0.2) {
          pt.y += dt * (0.06 + pt.z * 0.08);
          if (pt.y > 1.05) pt.y = -0.05;
          const x = (pt.x * w + Math.sin(t + pt.p) * 24 + this.pointer.x * pt.z * 32 + w) % w;
          ctx.fillStyle = 'rgba(255,250,255,0.85)';
          ctx.beginPath();
          ctx.arc(x, pt.y * h, pt.r * 0.7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          pt.y -= dt * (pr.heatOpacity > 0.3 ? 0.1 : 0.025) * pt.z;
          if (pt.y < -0.05) pt.y = 1.05;
          const x = (pt.x * w + Math.sin(t * 0.8 + pt.p) * 18 + this.pointer.x * pt.z * 36 + w) % w;
          ctx.globalAlpha = pr.isDark ? 0.65 : 0.45;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x, pt.y * h, pt.r * 1.8 * pt.z, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      });
      ctx.restore();
    };
    this._raf = requestAnimationFrame(draw);
  }
}
