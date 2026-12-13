/* ==========================================================================
   Bluesail Costa Brava — Hero 3D Component
   Three.js WebGL scene with GPU governor, GLTF loader + procedural fallback
   Dynamic import for code-splitting (Three.js core loaded on demand)
   ========================================================================== */

import { GLTFLoader, createProceduralCatamaran } from './GLTFLoader.js';
export { createProceduralCatamaran };

let THREE = null;

async function loadThree() {
  if (!THREE) {
    const module = await import('three');
    THREE = module;
  }
  return THREE;
}

export class Hero3D {
  constructor(appState) {
    this.appState = appState;
    this.container = $('#hero-webgl');
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.catamaran = null;
    this.gltfLoader = null;
    this.ocean = null;
    this.animationId = null;
    this.currentCamera = 'aerial';
    this.gpuProfile = 'auto';
    this.fps = 60;
    this.lastTime = performance.now();
    this.frameCount = 0;
    this.lastAnimationTime = performance.now();

    // Camera positions
    this.cameras = {
      aerial: { position: [0, 50, 80], target: [0, 0, 0], fov: 45 },
      bow: { position: [0, 15, 30], target: [0, 2, -10], fov: 35 },
      deck: { position: [0, 12, 20], target: [0, 1, 0], fov: 50 },
      rigging: { position: [0, 30, 10], target: [0, 5, 0], fov: 40 }
    };

    this.init();
  }

  async init() {
    // Initialize GPU detector for adaptive quality
    this.gpuDetector = {
      isLowEnd: navigator.hardwareConcurrency <= 4 ||
                navigator.deviceMemory <= 4 ||
                /mobile/i.test(navigator.userAgent)
    };
    if (!this.container) return;

    // Check for WebGL support
    if (!this.supportsWebGL()) {
      this.showFallback();
      return;
    }

    // Check prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.showFallback();
      return;
    }

    try {
      await this.initThreeJS();
      this.createScene();
      await this.loadCatamaran();
      this.createOcean();
      this.setupLighting();
      this.setupEventListeners();
      this.startRenderLoop();
      this.updateFPSDisplay();
    } catch (error) {
      console.warn('[Hero3D] Initialization failed, showing fallback:', error);
      this.showFallback();
    }
  }

  supportsWebGL() {
    try {
      const canvas = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && canvas.getContext('webgl2'));
    } catch (e) {
      return false;
    }
  }

  async initThreeJS() {
    // Dynamic import for code-splitting: Three.js core loaded on demand
    await loadThree();
  }

  createScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x061324);

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      45,
      this.container.clientWidth / this.container.clientHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 50, 80);
    this.camera.lookAt(0, 0, 0);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.physicallyCorrectLights = true;
    this.container.appendChild(this.renderer.domElement);

    // Handle resize
    window.addEventListener('resize', this.handleResize.bind(this));
  }

  async loadCatamaran() {
    this.gltfLoader = new GLTFLoader(this.appState);
    
    // Load an optional supplied model; the bundled default is procedural.
    const modelUrl = this.container?.dataset.modelUrl;
    const modelLoaded = modelUrl ? await this.gltfLoader.loadModel(this.scene, modelUrl) : false;
    
    if (!modelLoaded) {
      console.log('[Hero3D] Using procedural catamaran');
      this.catamaran = await createProceduralCatamaran();
      if (this.catamaran) {
        this.scene.add(this.catamaran);
      }
    } else {
      this.catamaran = this.gltfLoader.getModel();
    }

    // Ensure catamaran is positioned correctly
    if (this.catamaran) {
      this.catamaran.position.set(0, 0, 0);
      this.catamaran.rotation.set(0, 0, 0);
    }
  }

  createOcean() {
    // Ocean plane with enhanced shader material
    // Features: Gerstner-like waves, foam, Fresnel, depth coloring
    const geometry = new THREE.PlaneGeometry(500, 500, 100, 100);

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorDeep: { value: new THREE.Color(0x061324) },
        uColorShallow: { value: new THREE.Color(0x0e7490) },
        uColorSurface: { value: new THREE.Color(0x06b6d4) }
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying float vElevation;

        float noise(vec2 p) {
          return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
        }

        float fbm(vec2 p) {
          float value = 0.0;
          float amplitude = 0.5;
          for (int i = 0; i < 4; i++) {
            value += amplitude * noise(p);
            p *= 2.0;
            amplitude *= 0.5;
          }
          return value;
        }

        void main() {
          vUv = uv;
          vec2 noisePos = uv * 10.0 + uTime * 0.1;
          float elevation = fbm(noisePos) * 2.0;
          vElevation = elevation;

          vec3 pos = position;
          pos.y += elevation;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorDeep;
        uniform vec3 uColorShallow;
        uniform vec3 uColorSurface;
        varying vec2 vUv;
        varying float vElevation;

        void main() {
          float depth = smoothstep(-1.0, 2.0, vElevation);
          vec3 color = mix(uColorDeep, uColorShallow, depth);
          color = mix(color, uColorSurface, smoothstep(1.5, 2.0, vElevation));

          // Fresnel effect for edge visibility
          float fresnel = pow(1.0 - abs(vUv.y - 0.5) * 2.0, 3.0);
          color += vec3(0.06, 0.72, 0.83) * fresnel * 0.3;

          // Simulated foam in shallow water
          float foam = smoothstep(0.0, 1.0, -vElevation);
          color = mix(color, vec3(0.95, 0.98, 1.0), foam * 0.2);

          gl_FragColor = vec4(color, 0.95);
        }
      `,
      transparent: true
    });

    this.ocean = new THREE.Mesh(geometry, material);
    this.ocean.rotation.x = -Math.PI / 2;
    this.ocean.position.y = -1;
    this.scene.add(this.ocean);
  }

  setupLighting() {
    // Sun light
    const sunLight = new THREE.DirectionalLight(0xffffee, 2);
    sunLight.position.set(100, 200, 50);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 500;
    sunLight.shadow.camera.left = -100;
    sunLight.shadow.camera.right = 100;
    sunLight.shadow.camera.top = 100;
    sunLight.shadow.camera.bottom = -100;
    sunLight.shadow.bias = -0.001;
    this.scene.add(sunLight);

    // Ambient light
    const ambientLight = new THREE.AmbientLight(0x406080, 0.5);
    this.scene.add(ambientLight);

    // Hemisphere light for sky/ground
    const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x1a1a2e, 0.8);
    this.scene.add(hemiLight);
  }

  setupEventListeners() {
    // Mouse drag to rotate
    let isDragging = false;
    let lastMouseX = 0;
    let targetRotationY = 0;
    let currentRotationY = 0;

    this.container.addEventListener('mousedown', (e) => {
      if (e.target === this.renderer.domElement) {
        isDragging = true;
        lastMouseX = e.clientX;
        this.container.style.cursor = 'grabbing';
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;

      const deltaX = e.clientX - lastMouseX;

      targetRotationY += deltaX * 0.005;

      lastMouseX = e.clientX;
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
      this.container.style.cursor = 'grab';
    });

    this.container.addEventListener('mouseleave', () => {
      isDragging = false;
      this.container.style.cursor = 'grab';
    });

    // Touch support
    this.container.addEventListener('touchstart', (e) => {
      if (e.target === this.renderer.domElement) {
        isDragging = true;
        lastMouseX = e.touches[0].clientX;
      }
    }, { passive: true });

    this.container.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      const deltaX = e.touches[0].clientX - lastMouseX;
      targetRotationY += deltaX * 0.005;
      lastMouseX = e.touches[0].clientX;
    }, { passive: true });

    this.container.addEventListener('touchend', () => {
      isDragging = false;
    });

    // Store rotation state for render loop
    this.dragState = {
      targetRotationY,
      currentRotationY,
      applyDrag: () => {
        currentRotationY += (targetRotationY - currentRotationY) * 0.05;
        if (this.catamaran) {
          this.catamaran.rotation.y = currentRotationY;
        }
      }
    };
  }

  handleResize() {
    if (!this.renderer || !this.camera || !this.container) return;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  startRenderLoop() {
    const animate = () => {
      this.animationId = requestAnimationFrame(animate);

      // Delta time for animations
      const now = performance.now();
      const delta = Math.min((now - this.lastAnimationTime) / 1000, 0.1);
      this.lastAnimationTime = now;

      // Update GLTF animations
      if (this.gltfLoader) {
        this.gltfLoader.update(delta);
      }

      // Update ocean shader time
      if (this.ocean && this.ocean.material.uniforms) {
        this.ocean.material.uniforms.uTime.value = performance.now() * 0.001;
      }

      // Apply drag rotation
      if (this.dragState) {
        this.dragState.applyDrag();
      }

      // Smooth camera transitions
      this.updateCamera();

      // Render — setup for future post-processing integration
      // Currently direct render, but postProcessor can wrap this
      this.renderer.render(this.scene, this.camera);

      // Update FPS counter
      this.updateFPS();
    };

    animate();
  }

  updateCamera() {
    if (!this.camera) return;

    const target = this.cameras[this.currentCamera];
    if (!target) return;

    // Smooth transition to target position
    const targetPos = new THREE.Vector3(...target.position);
    const currentPos = this.camera.position.clone();

    currentPos.lerp(targetPos, 0.03);
    this.camera.position.copy(currentPos);

    // Look at target
    const targetPoint = new THREE.Vector3(...target.target);
    this.camera.lookAt(targetPoint);

    // Smooth FOV transition
    this.camera.fov += (target.fov - this.camera.fov) * 0.05;
    this.camera.updateProjectionMatrix();
  }

  moveCamera(cameraName) {
    if (this.cameras[cameraName]) {
      this.currentCamera = cameraName;

      // Update button states
      $$('.cam3d-btn').forEach(btn => {
        const isActive = btn.id === `cam3d-${cameraName}`;
        btn.setAttribute('aria-pressed', String(isActive));
        if (isActive) {
          btn.classList.add('bg-cyan-400', 'text-[#061324]', 'shadow');
          btn.classList.remove('bg-white/10', 'text-white');
        } else {
          btn.classList.remove('bg-cyan-400', 'text-[#061324]', 'shadow');
          btn.classList.add('bg-white/10', 'text-white');
        }
      });
    }
  }

  setGpuProfile(profile) {
    this.gpuProfile = profile;

    // Update button states
    $$('[id^="gov-"]').forEach(btn => {
      const isActive = btn.id === `gov-${profile}`;
      btn.setAttribute('aria-pressed', String(isActive));
      if (isActive) {
        btn.classList.add('bg-cyan-500', 'text-slate-950');
        btn.classList.remove('text-slate-300');
      } else {
        btn.classList.remove('bg-cyan-500', 'text-slate-950');
        btn.classList.add('text-slate-300');
      }
    });

    if (!this.renderer) return;

    // Apply profile settings with GPU awareness
    const isLowEnd = this.gpuDetector && this.gpuDetector.isLowEnd;

    switch (profile) {
    case 'eco':
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      // Disable post-processing on low-end
      if (this.postProcessor) this.postProcessor.setEnabled(false);
      break;
    case 'balanced':
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isLowEnd ? 1.25 : 1.5));
      this.renderer.shadowMap.enabled = true;
      if (this.postProcessor && !isLowEnd) this.postProcessor.setEnabled(true);
      break;
    case 'ultra':
      this.renderer.setPixelRatio(window.devicePixelRatio);
      this.renderer.shadowMap.enabled = true;
      if (this.postProcessor) this.postProcessor.setEnabled(true);
      break;
    case 'auto':
    default: {
      // Auto-detect based on hardware
      const resolvedProfile = isLowEnd ? 'eco' : 'balanced';
      this.setGpuProfile(resolvedProfile);
      break;
    }
    }
  }

  updateFPS() {
    this.frameCount++;
    const now = performance.now();
    const elapsed = now - this.lastTime;

    if (elapsed >= 1000) {
      this.fps = Math.round((this.frameCount * 1000) / elapsed);
      this.frameCount = 0;
      this.lastTime = now;
      this.updateFPSDisplay();
    }
  }

  updateFPSDisplay() {
    const fpsVal = $('#gpu-fps-val');
    const fpsDot = $('#gpu-fps-dot');

    if (fpsVal) {
      fpsVal.textContent = `${this.fps} FPS`;
    }

    if (fpsDot) {
      if (this.fps >= 55) {
        fpsDot.style.backgroundColor = '#22C55E'; // green
      } else if (this.fps >= 30) {
        fpsDot.style.backgroundColor = '#F59E0B'; // amber
      } else {
        fpsDot.style.backgroundColor = '#EF4444'; // red
      }
    }
  }

  showFallback() {
    if (!this.container) return;

    this.container.innerHTML = `
      <div class="hero-fallback" role="status">
        <div class="hero-fallback-content">
          <svg class="hero-fallback-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M3 16.5L7.5 5l4.5 11.5H3z"/>
            <path d="M13 16.5L16.5 7.5 21 16.5h-8z"/>
            <path d="M2 20c2.5 1.1 4.5 1.1 7 0s4.5-1.1 7 0 4.5 1.1 6 0"/>
          </svg>
          <p class="hero-fallback-note">Vista 3D no disponible en este dispositivo.</p>
        </div>
      </div>
    `;
  }

  onLanguageChange(lang) {
    // Update camera button labels
    const t = this.appState.translations?.[lang];
    if (t) {
      $$('.cam3d-btn').forEach(btn => {
        const span = btn.querySelector('[data-i18n]');
        if (span) {
          const key = span.dataset.i18n;
          if (t[key]) span.textContent = t[key];
        }
      });
    }
  }

  onBrandChange(_brand) {
    // Could adjust lighting/colors based on brand
  }

  destroy() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }

    // Dispose GLTF loader
    if (this.gltfLoader) {
      this.gltfLoader.dispose();
    }

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }

    if (typeof window.removeEventListener === 'function') {
      window.removeEventListener('resize', this.handleResize);
    }
  }
}
