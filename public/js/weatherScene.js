/**
 * 溫暖五彩 3D 空間天氣背景引擎（Three.js + 離線 2D 視差備援）
 * 支援 7 種環境：sunny / cloudy / rainy / storm / hot / cold / night
 */

const MOOD_PRESETS = {
  sunny: {
    top: '#48a9ff',
    mid: '#ffd1a3',
    horizon: '#fff0d9',
    fog: '#ffe6cc',
    fogDensity: 0.014,
    sunColor: '#ffd966',
    sunGlow: '#ff9a76',
    sunVisible: 1.0,
    sunPos: [10, 10, -28],
    cloudColor: '#fff8f2',
    cloudTint: '#ffd6e0',
    hillColors: ['#f9a875', '#ffbe88', '#ffd9a8'],
    orbColors: ['#ff7f7f', '#ffd166', '#6ce5ce', '#b892ff', '#ff9ebb'],
    ambient: 0.85,
    dirColor: '#fff2cc',
    rainOpacity: 0,
    snowOpacity: 0,
    starOpacity: 0,
    lanternOpacity: 0.15,
    heatOpacity: 0,
    dustOpacity: 0.85,
    isDark: false,
  },
  cloudy: {
    top: '#7fa8e8',
    mid: '#e6c3dc',
    horizon: '#fff1e6',
    fog: '#ead9e6',
    fogDensity: 0.02,
    sunColor: '#ffe4b5',
    sunGlow: '#f6bdce',
    sunVisible: 0.55,
    sunPos: [6, 9, -32],
    cloudColor: '#faf5ff',
    cloudTint: '#e2d1f0',
    hillColors: ['#b89fc9', '#d2b7da', '#f0d8e8'],
    orbColors: ['#ffafcc', '#bde0fe', '#ffd6a5', '#c8b6ff', '#a2e1db'],
    ambient: 0.78,
    dirColor: '#f7e6f5',
    rainOpacity: 0,
    snowOpacity: 0,
    starOpacity: 0.08,
    lanternOpacity: 0.25,
    heatOpacity: 0,
    dustOpacity: 0.65,
    isDark: false,
  },
  rainy: {
    top: '#243a73',
    mid: '#5b6ba8',
    horizon: '#d89b9d',
    fog: '#4f5d8e',
    fogDensity: 0.024,
    sunColor: '#ffd4b8',
    sunGlow: '#ff96a8',
    sunVisible: 0.25,
    sunPos: [-9, 7, -34],
    cloudColor: '#6f7ca8',
    cloudTint: '#a07d9e',
    hillColors: ['#313e6b', '#444e7d', '#6e658f'],
    orbColors: ['#ff9a76', '#6ce5ce', '#ffd166', '#c59bff', '#7ad7f0'],
    ambient: 0.62,
    dirColor: '#b7c7ff',
    rainOpacity: 0.92,
    snowOpacity: 0,
    starOpacity: 0.15,
    lanternOpacity: 0.6,
    heatOpacity: 0,
    dustOpacity: 0.3,
    isDark: true,
  },
  storm: {
    top: '#181838',
    mid: '#3e2d63',
    horizon: '#9c527a',
    fog: '#2d244d',
    fogDensity: 0.028,
    sunColor: '#d9a7ff',
    sunGlow: '#ff6b9d',
    sunVisible: 0.12,
    sunPos: [0, 12, -38],
    cloudColor: '#483a69',
    cloudTint: '#7a4972',
    hillColors: ['#211a3b', '#2f244f', '#4e3566'],
    orbColors: ['#ffd166', '#ff6b9d', '#72efdd', '#b388eb', '#ff9f68'],
    ambient: 0.48,
    dirColor: '#b9a3ff',
    rainOpacity: 1.0,
    snowOpacity: 0,
    starOpacity: 0.1,
    lanternOpacity: 0.5,
    heatOpacity: 0,
    dustOpacity: 0.2,
    isDark: true,
  },
  hot: {
    top: '#ff6f59',
    mid: '#ffab5e',
    horizon: '#fff0a8',
    fog: '#ffd28e',
    fogDensity: 0.015,
    sunColor: '#fff099',
    sunGlow: '#ff6e40',
    sunVisible: 1.15,
    sunPos: [0, 11, -26],
    cloudColor: '#fff3db',
    cloudTint: '#ffc49b',
    hillColors: ['#f26a4b', '#ff9757', '#ffc971'],
    orbColors: ['#4ecdc4', '#fff07c', '#ff6b6b', '#a8f9ff', '#ffbe76'],
    ambient: 0.92,
    dirColor: '#fff0b3',
    rainOpacity: 0,
    snowOpacity: 0,
    starOpacity: 0,
    lanternOpacity: 0.1,
    heatOpacity: 0.95,
    dustOpacity: 0.8,
    isDark: false,
  },
  cold: {
    top: '#4e77b8',
    mid: '#b9c6ed',
    horizon: '#ffe1eb',
    fog: '#d9d8ee',
    fogDensity: 0.018,
    sunColor: '#fff4fa',
    sunGlow: '#ffb3c6',
    sunVisible: 0.72,
    sunPos: [-10, 9, -30],
    cloudColor: '#f7f9ff',
    cloudTint: '#ffdce8',
    hillColors: ['#8da9d4', '#b4c5e8', '#e8d7ea'],
    orbColors: ['#ff9f43', '#ff7b7b', '#ffd166', '#9bf6ff', '#d0bfff'],
    ambient: 0.82,
    dirColor: '#e8f0ff',
    rainOpacity: 0,
    snowOpacity: 0.95,
    starOpacity: 0.25,
    lanternOpacity: 0.88,
    heatOpacity: 0,
    dustOpacity: 0.45,
    isDark: false,
  },
  night: {
    top: '#161b40',
    mid: '#3b2868',
    horizon: '#c96f8c',
    fog: '#292150',
    fogDensity: 0.018,
    sunColor: '#fff3c4',
    sunGlow: '#f9a8d4',
    sunVisible: 0.9,
    sunPos: [11, 10, -34],
    cloudColor: '#4c3e73',
    cloudTint: '#a6638c',
    hillColors: ['#1e1b3a', '#312659', '#5e3c6b'],
    orbColors: ['#ffd166', '#ff8fa3', '#6ce5ce', '#ffafcc', '#c792ea'],
    ambient: 0.56,
    dirColor: '#ffd6e7',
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
    renderer.toneMappingExposure = 1.06;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(preset.fog, preset.fogDensity);
    this.scene = scene;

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
    const hemiLight = new THREE.HemisphereLight('#fff5f7', '#ffd6a5', preset.ambient);
    scene.add(hemiLight);
    this.hemiLight = hemiLight;

    const dirLight = new THREE.DirectionalLight(preset.dirColor, 1.1);
    dirLight.position.set(12, 18, 10);
    scene.add(dirLight);
    this.dirLight = dirLight;

    const rimLight = new THREE.PointLight('#ff9a76', 1.4, 70);
    rimLight.position.set(-14, 6, 8);
    scene.add(rimLight);
    this.rimLight = rimLight;

    const flashLight = new THREE.PointLight('#e5d4ff', 0, 140);
    flashLight.position.set(0, 20, -18);
    scene.add(flashLight);
    this.flashLight = flashLight;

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

    // 6. 五彩空間漂浮球體 / 療癒彩泡（前景到中景景深）
    this.orbs = [];
    const orbGeo = new THREE.SphereGeometry(1, 20, 20);
    for (let i = 0; i < 22; i++) {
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
      const r = 0.22 + Math.random() * 0.65;
      mesh.scale.setScalar(r);
      const baseX = (Math.random() - 0.5) * 34;
      const baseY = -6 + Math.random() * 16;
      const baseZ = -20 + Math.random() * 30;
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
    const lanternPalette = ['#ffd166', '#ff9a76', '#ffafcc', '#a8f9ff', '#ffcb77'];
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
    const sPalette = ['#ffffff', '#ffe6b3', '#ffc2e2', '#b8f2ff', '#d9c2ff'];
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
      const rx = (Math.random() - 0.5) * 44;
      const ry = -12 + Math.random() * 32;
      const rz = -22 + Math.random() * 34;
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
      color: '#d4f1ff',
      transparent: true,
      opacity: preset.rainOpacity * 0.65,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, this.rainMat);
    scene.add(this.rainLines);

    // 雨天漣漪光環
    this.ripples = [];
    const ripGeo = new THREE.RingGeometry(0.4, 0.52, 32);
    ripGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#72efdd' : '#ffb3c6',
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
    const dPalette = ['#ffd166', '#ff9a76', '#ffafcc', '#6ce5ce', '#b892ff'];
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
      const targetZ = this.isEntered ? 16.5 : 23.0;
      const targetY = this.isEntered ? 1.35 : 2.3;
      const camX = Math.sin(elapsed * 0.22) * 0.7 + this.pointer.x * 2.2;
      const camY = targetY + Math.cos(elapsed * 0.19) * 0.35 - this.pointer.y * 1.1;
      camera.position.x += (camX - camera.position.x) * Math.min(1, dt * 3.0);
      camera.position.y += (camY - camera.position.y) * Math.min(1, dt * 2.8);
      camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 2.2);
      camera.lookAt(this.pointer.x * 1.4, -0.8 - this.pointer.y * 0.5, -16);

      // 漸層天空與霧氣平滑切換
      skyUniforms.uTopColor.value.lerp(tmpColor.set(target.top), k);
      skyUniforms.uMidColor.value.lerp(tmpColor.set(target.mid), k);
      skyUniforms.uHorizonColor.value.lerp(tmpColor.set(target.horizon), k);
      skyUniforms.uSunGlow.value.lerp(tmpColor.set(target.sunGlow), k);
      skyUniforms.uSunStrength.value += (target.sunVisible - skyUniforms.uSunStrength.value) * k;
      skyUniforms.uSunDir.value.lerp(new THREE.Vector3(...target.sunPos).normalize(), k);

      scene.fog.color.lerp(tmpColor.set(target.fog), k);
      scene.fog.density += (target.fogDensity - scene.fog.density) * k;

      hemiLight.intensity += (target.ambient - hemiLight.intensity) * k;
      dirLight.color.lerp(tmpColor.set(target.dirColor), k);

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
            x = (Math.random() - 0.5) * 44;
          }
          rp.setXYZ(i * 2, x, y, z);
          rp.setXYZ(i * 2 + 1, x - slant, y - meta.len, z);
        }
        rp.needsUpdate = true;
      }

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

      // 粒子 / 雨 / 雪 / 彩球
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
    };
    this._raf = requestAnimationFrame(draw);
  }
}
