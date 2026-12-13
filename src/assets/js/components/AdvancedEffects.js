/* ==========================================================================
   Bluesail Costa Brava — Advanced Three.js Effects
   Particle systems, post-processing, water simulation, atmospheric effects
   ========================================================================== */

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FilmPass } from 'three/examples/jsm/postprocessing/FilmPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RGBShiftShader } from 'three/examples/jsm/shaders/RGBShiftShader.js';
import { VignetteShader } from 'three/examples/jsm/shaders/VignetteShader.js';

export class AdvancedEffects {
  constructor(appState) {
    this.appState = appState;
    this.composer = null;
    this.effects = {};
    this.particles = null;
    this.waterSimulation = null;
    this.atmosphere = null;
    this.time = 0;
    this.isInitialized = false;
    this.quality = 'high';

    this.init();
  }

  async init() {
    // Wait for Three.js and Hero3D to be ready
    await this.waitForDependencies();
    this.setupPostProcessing();
    this.createParticleSystems();
    this.createWaterSimulation();
    this.createAtmosphere();
    this.bindEvents();
    this.isInitialized = true;
  }

  waitForDependencies() {
    return new Promise((resolve) => {
      const check = () => {
        if (window.THREE && this.appState.components.has('hero3D')) {
          this.hero3D = this.appState.components.get('hero3D');
          this.scene = this.hero3D.scene;
          this.camera = this.hero3D.camera;
          this.renderer = this.hero3D.renderer;
          resolve();
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    });
  }

  setupPostProcessing() {
    if (!this.renderer) return;

    // Create EffectComposer
    this.composer = new EffectComposer(this.renderer);
    this.composer.setSize(this.renderer.domElement.width, this.renderer.domElement.height);

    // Render pass
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    // Unreal Bloom Pass
    this.effects.bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.8,  // strength
      0.3,  // radius
      0.85  // threshold
    );
    this.composer.addPass(this.effects.bloom);

    // Chromatic Aberration
    this.effects.chromaticAberration = new ShaderPass(RGBShiftShader);
    this.effects.chromaticAberration.uniforms['amount'].value = 0.003;
    this.composer.addPass(this.effects.chromaticAberration);

    // Vignette
    this.effects.vignette = new ShaderPass(VignetteShader);
    this.effects.vignette.uniforms['offset'].value = 0.5;
    this.effects.vignette.uniforms['darkness'].value = 1.2;
    this.composer.addPass(this.effects.vignette);

    // Film Pass (grain)
    this.effects.film = new FilmPass(0.35, false);
    this.composer.addPass(this.effects.film);

    // FXAA (anti-aliasing)
    this.effects.fxaa = new ShaderPass(FXAAShader);
    const pixelRatio = this.renderer.getPixelRatio();
    this.effects.fxaa.material.uniforms['resolution'].value.set(
      1 / (window.innerWidth * pixelRatio),
      1 / (window.innerHeight * pixelRatio)
    );
    this.composer.addPass(this.effects.fxaa);

    // Custom shaders
    this.setupCustomShaders();
  }

  setupCustomShaders() {
    // God Rays / Volumetric Lighting
    this.effects.godRays = this.createGodRaysPass();
    this.composer.addPass(this.effects.godRays);

    // Underwater distortion
    this.effects.underwater = this.createUnderwaterPass();
    this.composer.addPass(this.effects.underwater);

    // Depth of Field
    this.effects.dof = this.createDepthOfFieldPass();
    this.composer.addPass(this.effects.dof);

    // Color grading / LUT
    this.effects.colorGrading = this.createColorGradingPass();
    this.composer.addPass(this.effects.colorGrading);
  }

  createGodRaysPass() {
    const godRaysShader = {
      uniforms: {
        tDiffuse: { value: null },
        lightPosition: { value: new THREE.Vector2(0.5, 0.5) },
        exposure: { value: 0.3 },
        decay: { value: 0.95 },
        density: { value: 0.8 },
        weight: { value: 0.4 },
        samples: { value: 32.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 lightPosition;
        uniform float exposure;
        uniform float decay;
        uniform float density;
        uniform float weight;
        uniform float samples;
        varying vec2 vUv;

        void main() {
          vec2 delta = vUv - lightPosition;
          delta *= 1.0 / samples;
          vec4 color = vec4(0.0);
          float illumination = 0.0;

          for (int i = 0; i < 100; i++) {
            if (float(i) >= samples) break;
            vec2 sampleUv = vUv - delta * float(i);
            vec4 sample = texture2D(tDiffuse, sampleUv);
            color += sample * weight * density;
            illumination += weight * density;
          }

          color *= exposure;
          gl_FragColor = color + texture2D(tDiffuse, vUv);
        }
      `,
    };

    const pass = new ShaderPass(godRaysShader);
    pass.renderToScreen = false;
    return pass;
  }

  createUnderwaterPass() {
    const underwaterShader = {
      uniforms: {
        tDiffuse: { value: null },
        time: { value: 0 },
        distortion: { value: 0.02 },
        color: { value: new THREE.Color(0x006994) },
        depth: { value: 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float time;
        uniform float distortion;
        uniform vec3 color;
        uniform float depth;
        varying vec2 vUv;

        float noise(vec2 p) {
          return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
        }

        void main() {
          vec2 distortedUv = vUv;
          distortedUv.x += sin(vUv.y * 20.0 + time * 0.5) * distortion * (1.0 - depth);
          distortedUv.y += cos(vUv.x * 20.0 + time * 0.3) * distortion * (1.0 - depth);

          vec4 baseColor = texture2D(tDiffuse, distortedUv);

          // Underwater color tint
          vec3 underwaterTint = mix(vec3(1.0), color, depth * 0.5);
          baseColor.rgb *= underwaterTint;

          // Caustics
          float caustic = noise(vUv * 10.0 + time * 0.2) * depth * 0.3;
          baseColor.rgb += vec3(caustic) * vec3(0.1, 0.3, 0.5);

          gl_FragColor = baseColor;
        }
      `,
    };

    const pass = new ShaderPass(underwaterShader);
    return pass;
  }

  createDepthOfFieldPass() {
    // Simplified DoF using bokeh shader
    const dofShader = {
      uniforms: {
        tDiffuse: { value: null },
        tDepth: { value: null },
        focus: { value: 1.0 },
        aperture: { value: 0.1 },
        maxblur: { value: 0.02 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform float focus;
        uniform float aperture;
        uniform float maxblur;
        varying vec2 vUv;

        void main() {
          float depth = texture2D(tDepth, vUv).r;
          float coc = abs(focus - depth) * aperture;
          coc = clamp(coc, 0.0, maxblur);

          vec4 color = vec4(0.0);
          float total = 0.0;

          // Simple box blur based on CoC
          const int samples = 9;
          float offsets[9] = float[](-1.0, -0.5, 0.0, 0.5, 1.0, -1.0, -0.5, 0.0, 0.5, 1.0);
          
          for (int i = 0; i < samples; i++) {
            for (int j = 0; j < samples; j++) {
              vec2 offset = vec2(offsets[i], offsets[j]) * coc;
              color += texture2D(tDiffuse, vUv + offset);
              total += 1.0;
            }
          }

          gl_FragColor = color / total;
        }
      `,
    };

    const pass = new ShaderPass(dofShader);
    return pass;
  }

  createColorGradingPass() {
    // Color grading using LUT or filmic curve
    const gradingShader = {
      uniforms: {
        tDiffuse: { value: null },
        exposure: { value: 1.0 },
        contrast: { value: 1.1 },
        saturation: { value: 1.15 },
        temperature: { value: 0.0 },
        tint: { value: 0.0 },
        lift: { value: new THREE.Vector3(0.0, 0.0, 0.0) },
        gamma: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
        gain: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float exposure;
        uniform float contrast;
        uniform float saturation;
        uniform float temperature;
        uniform float tint;
        uniform vec3 lift;
        uniform vec3 gamma;
        uniform vec3 gain;
        varying vec2 vUv;

        vec3 ACESFilm(vec3 x) {
          float a = 2.51;
          float b = 0.03;
          float c = 2.43;
          float d = 0.59;
          float e = 0.14;
          return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0.0, 1.0);
        }

        vec3 liftGammaGain(vec3 color) {
          color = max(color + lift, 0.0);
          color = pow(max(color, 0.0), vec3(1.0) / gamma);
          color = color * gain;
          return color;
        }

        vec3 temperatureTint(vec3 color, float temp, float tint) {
          vec3 result = color;
          result.r += temp;
          result.b -= temp;
          result.g += tint;
          return result;
        }

        vec3 saturate(vec3 color, float sat) {
          float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
          return mix(vec3(luminance), color, sat);
        }

        void main() {
          vec4 tex = texture2D(tDiffuse, vUv);
          vec3 color = tex.rgb;

          // Exposure
          color *= exposure;

          // Lift, Gamma, Gain
          color = liftGammaGain(color);

          // Temperature & Tint
          color = temperatureTint(color, temperature, tint);

          // Contrast
          color = mix(vec3(0.5), color, contrast);

          // Saturation
          color = saturate(color, saturation);

          // ACES Film
          color = ACESFilm(color);

          gl_FragColor = vec4(color, 1.0);
        }
      `,
    };

    const pass = new ShaderPass(gradingShader);
    return pass;
  }

  createParticleSystems() {
    // Sea foam particles
    this.createSeaFoamParticles();

    // Bioluminescence particles
    this.createBioluminescenceParticles();

    // Flying birds
    this.createBirdParticles();

    // Dust motes in light rays
    this.createDustMotes();

    // Water droplets
    this.createWaterDroplets();
  }

  createSeaFoamParticles() {
    const count = 2000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const lifetimes = new Float32Array(count);
    const ages = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Spawn near water surface
      positions[i * 3] = (Math.random() - 0.5) * 200;
      positions[i * 3 + 1] = Math.random() * 2 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 200;

      velocities[i * 3] = (Math.random() - 0.5) * 0.1;
      velocities[i * 3 + 1] = Math.random() * 0.5 + 0.1;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.1;

      sizes[i] = Math.random() * 0.3 + 0.1;
      lifetimes[i] = Math.random() * 3 + 1;
      ages[i] = Math.random() * lifetimes[i];
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('lifetime', new THREE.BufferAttribute(lifetimes, 1));
    geometry.setAttribute('age', new THREE.BufferAttribute(ages, 1));

    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      vertexColors: false,
    });

    // Custom shader for foam
    material.onBeforeCompile = (shader) => {
      shader.uniforms.time = { value: 0 };
      shader.uniforms.cameraPos = { value: new THREE.Vector3() };

      shader.vertexShader = `
        attribute float size;
        attribute float lifetime;
        attribute float age;
        attribute vec3 velocity;
        uniform float time;
        uniform vec3 cameraPos;
        varying float vAge;
        varying float vLifetime;
        varying vec3 vWorldPos;
        ${shader.vertexShader}
      `.replace(
    'void main() {',
    `void main() {
          vAge = age + time;
          vLifetime = lifetime;
          vec3 pos = position + velocity * time;
          if (vAge > lifetime) {
            pos.y = -100.0;
          }
          vWorldPos = pos;
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      `
  );

      shader.fragmentShader = `
        varying float vAge;
        varying float vLifetime;
        ${shader.fragmentShader}
      `.replace(
    'void main() {',
    `void main() {
          float ageRatio = vAge / vLifetime;
          float alpha = 1.0 - smoothstep(0.0, 1.0, ageRatio);
          alpha *= 0.6;
      `
  );
    };

    const foamParticles = new THREE.Points(
      geometry,
      material
    );

    this.scene.add(foamParticles);
    this.particles = this.particles || {};
    this.particles.seaFoam = foamParticles;
    this.particles.seaFoamData = { geometry, material, time: 0 };
  }

  createBioluminescenceParticles() {
    const count = 500;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const bioColors = [
      new THREE.Color(0x00ffff), // cyan
      new THREE.Color(0x00ff88), // green
      new THREE.Color(0x88ffff), // light blue
      new THREE.Color(0xff88ff), // pink
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 150;
      positions[i * 3 + 1] = -Math.random() * 10 - 1; // Underwater
      positions[i * 3 + 2] = (Math.random() - 0.5) * 150;

      const color = bioColors[Math.floor(Math.random() * bioColors.length)];
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      sizes[i] = Math.random() * 0.5 + 0.2;
      phases[i] = Math.random() * Math.PI * 2;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));

    const material = new THREE.PointsMaterial({
      size: 1,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    material.onBeforeCompile = (shader) => {
      shader.uniforms.time = { value: 0 };
      shader.vertexShader = `
        attribute float phase;
        uniform float time;
        varying float vPulse;
        ${shader.vertexShader}
      `.replace(
    'void main() {',
    `void main() {
          float pulse = sin(time * 3.0 + phase) * 0.5 + 0.5;
          float sizeMult = 1.0 + pulse * 0.5;
      `
  );
    };

    const bioParticles = new THREE.Points(geometry, material);
    this.scene.add(bioParticles);
    this.particles.bioluminescence = bioParticles;
    this.particles.bioluminescenceData = { material, time: 0 };
  }

  createBirdParticles() {
    // Flock of birds using boids algorithm
    const count = 50;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const accelerations = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 300;
      positions[i * 3 + 1] = Math.random() * 50 + 20;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 300;

      velocities[i * 3] = (Math.random() - 0.5) * 2;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 2;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute('acceleration', new THREE.BufferAttribute(accelerations, 3));

    // Bird geometry (simple triangle)
    const birdGeometry = new THREE.ConeGeometry(0.3, 1, 3);
    const birdMaterial = new THREE.MeshBasicMaterial({
      color: 0x1a1a2e,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });

    // Use InstancedMesh for performance
    const birds = new THREE.InstancedMesh(birdGeometry, birdMaterial, count);
    birds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    birds.instanceColor = null;

    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      dummy.position.set(
        positions[i * 3],
        positions[i * 3 + 1],
        positions[i * 3 + 2]
      );
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.rotation.x = -Math.PI / 2;
      dummy.scale.setScalar(0.5 + Math.random() * 0.5);
      dummy.updateMatrix();
      birds.setMatrixAt(i, dummy.matrix);
    }

    birds.instanceMatrix.needsUpdate = true;
    this.scene.add(birds);

    this.particles.birds = birds;
    this.particles.birdsData = { positions, velocities, accelerations, count };
  }

  createDustMotes() {
    const count = 1000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const opacities = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 200;
      positions[i * 3 + 1] = Math.random() * 80 + 5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 200;

      velocities[i * 3] = (Math.random() - 0.5) * 0.02;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.01;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;

      sizes[i] = Math.random() * 0.05 + 0.01;
      opacities[i] = Math.random() * 0.3 + 0.1;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('opacity', new THREE.BufferAttribute(opacities, 1));

    const material = new THREE.PointsMaterial({
      color: 0xffffee,
      size: 1,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    const dust = new THREE.Points(geometry, material);
    this.scene.add(dust);

    this.particles.dust = dust;
    this.particles.dustData = { geometry, material };
  }

  createWaterDroplets() {
    // Water droplets on camera lens effect
    const dropletCount = 50;
    const droplets = [];

    for (let i = 0; i < dropletCount; i++) {
      const droplet = {
        x: Math.random(),
        y: Math.random(),
        radius: Math.random() * 0.02 + 0.005,
        speed: Math.random() * 0.001 + 0.0005,
        trail: [],
      };
      droplets.push(droplet);
    }

    this.particles.waterDroplets = droplets;
  }

  createWaterSimulation() {
    // Advanced water simulation using compute shaders (WebGL 2)
    if (!this.renderer.capabilities.isWebGL2) return;

    const resolution = 256;
    const waterGeometry = new THREE.PlaneGeometry(200, 200, resolution - 1, resolution - 1);
    waterGeometry.rotateX(-Math.PI / 2);

    // Ping-pong render targets for height field simulation
    const rtOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.FloatType,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.waterSimulation = {
      heightMap: new THREE.WebGLRenderTarget(resolution, resolution, rtOptions),
      heightMapPrev: new THREE.WebGLRenderTarget(resolution, resolution, rtOptions),
      velocityMap: new THREE.WebGLRenderTarget(resolution, resolution, rtOptions),
      normalMap: new THREE.WebGLRenderTarget(resolution, resolution, rtOptions),
      resolution,
      time: 0,

      // Compute shader for wave simulation
      waveMaterial: new THREE.ShaderMaterial({
        uniforms: {
          heightMap: { value: null },
          heightMapPrev: { value: null },
          velocityMap: { value: null },
          time: { value: 0 },
          delta: { value: 0 },
          resolution: { value: new THREE.Vector2(resolution, resolution) },
          windDirection: { value: new THREE.Vector2(1, 0.3) },
          windSpeed: { value: 10 },
          choppiness: { value: 1.5 },
          damping: { value: 0.995 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D heightMap;
          uniform sampler2D heightMapPrev;
          uniform sampler2D velocityMap;
          uniform float time;
          uniform float delta;
          uniform vec2 resolution;
          uniform vec2 windDirection;
          uniform float windSpeed;
          uniform float choppiness;
          uniform float damping;

          float PI = 3.14159265359;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = hash(i);
            float b = hash(i + vec2(1.0, 0.0));
            float c = hash(i + vec2(0.0, 1.0));
            float d = hash(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }

          float fbm(vec2 p) {
            float value = 0.0;
            float amplitude = 0.5;
            for (int i = 0; i < 5; i++) {
              value += amplitude * noise(p);
              p *= 2.0;
              amplitude *= 0.5;
            }
            return value;
          }

          void main() {
            vec2 uv = gl_FragCoord.xy / resolution;
            vec2 texel = 1.0 / resolution;

            // Read previous height and velocity
            float height = texture2D(heightMap, uv).r;
            float prevHeight = texture2D(heightMapPrev, uv).r;
            vec2 velocity = texture2D(velocityMap, uv).rg;

            // Wave equation: h_tt = c^2 * nabla^2 h
            float laplacian = (
              texture2D(heightMap, uv + vec2(texel.x, 0.0)).r +
              texture2D(heightMap, uv - vec2(texel.x, 0.0)).r +
              texture2D(heightMap, uv + vec2(0.0, texel.y)).r +
              texture2D(heightMap, uv - vec2(0.0, texel.y)).r -
              4.0 * height
            ) / (texel.x * texel.y);

            // Wave propagation
            float acceleration = laplacian * 100.0 * delta * delta;

            // Wind forcing
            float windForce = dot(normalize(uv - 0.5), normalize(windDirection)) * windSpeed * 0.01;

            // Update velocity
            vec2 newVelocity = velocity + vec2(acceleration, 0.0) * delta;
            newVelocity *= damping;

            // Wind adds horizontal velocity
            newVelocity += windDirection * windForce * delta;

            // Choppiness (horizontal displacement)
            float choppinessFactor = choppiness * 0.1;

            // New height
            float newHeight = height + velocity.x * delta;

            // Boundary conditions (reflect at edges)
            if (uv.x < 0.01 || uv.x > 0.99 || uv.y < 0.01 || uv.y > 0.99) {
              newHeight = 0.0;
              newVelocity = vec2(0.0);
            }

            gl_FragColor = vec4(newHeight, newVelocity.x, newVelocity.y, 0.0);
          }
        `,
      }),

      // Normal map computation
      normalMaterial: new THREE.ShaderMaterial({
        uniforms: {
          heightMap: { value: null },
          resolution: { value: new THREE.Vector2(resolution, resolution) },
          scale: { value: 1.0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D heightMap;
          uniform vec2 resolution;
          uniform float scale;

          void main() {
            vec2 uv = gl_FragCoord.xy / resolution;
            vec2 texel = 1.0 / resolution;

            float hL = texture2D(heightMap, uv - vec2(texel.x, 0.0)).r;
            float hR = texture2D(heightMap, uv + vec2(texel.x, 0.0)).r;
            float hD = texture2D(heightMap, uv - vec2(0.0, texel.y)).r;
            float hU = texture2D(heightMap, uv + vec2(0.0, texel.y)).r;

            vec3 normal = normalize(vec3(
              (hL - hR) * scale,
              2.0 * texel.x,
              (hD - hU) * scale
            ));

            gl_FragColor = vec4(normal * 0.5 + 0.5, 1.0);
          }
        `,
      }),
    };

    // Water material using simulation data
    this.waterSimulation.waterMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x003366,
      metalness: 0.0,
      roughness: 0.1,
      transmission: 0.9,
      thickness: 2.0,
      ior: 1.333,
      envMapIntensity: 1.5,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      side: THREE.DoubleSide,
    });

    // Custom water shader with simulation data
    this.waterSimulation.waterMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.heightMap = { value: this.waterSimulation.heightMap.texture };
      shader.uniforms.normalMap = { value: this.waterSimulation.normalMap.texture };
      shader.uniforms.time = { value: 0 };
      shader.uniforms.windDirection = { value: new THREE.Vector2(1, 0.3) };
      shader.uniforms.windSpeed = { value: 10 };

      shader.vertexShader = `
        uniform sampler2D heightMap;
        uniform float time;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        varying vec3 vNormal;
        ${shader.vertexShader}
      `.replace(
    '#include <begin_vertex>',
    `
          #include <begin_vertex>
          vec2 uv = uv;
          float height = texture2D(heightMap, uv).r;
          float wave = sin(uv.x * 20.0 + time * 2.0) * 0.5 + sin(uv.y * 15.0 - time * 1.5) * 0.3;
          transformed.y += height * 2.0 + wave * 0.5;
        `
  );

      shader.fragmentShader = `
        uniform sampler2D normalMap;
        uniform float time;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        varying vec3 vNormal;
        ${shader.fragmentShader}
      `.replace(
    '#include <normalmap_pars_fragment>',
    `
          uniform sampler2D normalMap;
          varying vec3 vNormal;
        `
  ).replace(
    '#include <normalmap_fragment>',
    `
          vec3 normalMapColor = texture2D(normalMap, vUv).rgb;
          vec3 mapNormal = normalize(normalMapColor * 2.0 - 1.0);
          mapNormal.y = -mapNormal.y;
          vNormal = normalize(vNormal + mapNormal * 0.5);
        `
  );
    };
  }

  createAtmosphere() {
    // Sky atmosphere with volumetric clouds
    this.createVolumetricClouds();

    // Sun lens flare
    this.createSunFlare();

    // Fog
    this.setupFog();

    // Stars (for night mode)
    this.createStarField();
  }

  createVolumetricClouds() {
    // Using multiple layers of noise-based cloud planes
    const _cloudLayers = 5;

    for (let i = 0; i < _cloudLayers; i++) {
      const height = 30 + i * 15;

      const cloudMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.3 - i * 0.04,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      cloudMaterial.onBeforeCompile = (shader) => {
        shader.uniforms.time = { value: 0 };
        shader.uniforms.cloudSpeed = { value: 0.5 + i * 0.1 };
        shader.uniforms.cloudScale = { value: 0.002 + i * 0.0005 };

        shader.vertexShader = `
          uniform float time;
          uniform float cloudSpeed;
          uniform float cloudScale;
          varying vec2 vCloudUv;
          varying float vHeight;
          ${shader.vertexShader}
        `.replace(
    '#include <begin_vertex>',
    `
            #include <begin_vertex>
            vHeight = position.y;
            vCloudUv = vec2(position.x, position.z) * cloudScale + time * cloudSpeed * 0.01;
          `
  );

        shader.fragmentShader = `
          uniform float time;
          varying float vHeight;
          varying vec2 vCloudUv;
          ${shader.fragmentShader}
        `.replace(
    '#include <map_particle_fragment>',
    `
            // Procedural clouds
            float cloudNoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
              float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
              float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
              float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
              vec2 u = f * f * (3.0 - 2.0 * f);
              return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
            }

            float fbm(vec2 p) {
              float value = 0.0;
              float amp = 0.5;
              for (int i = 0; i < 5; i++) {
                value += amp * cloudNoise(p);
                p *= 2.0;
                amp *= 0.5;
              }
              return value;
            }

            vec2 uv = vCloudUv + time * 0.01;
            float cloud = fbm(uv * 2.0) * 0.5;
            cloud = smoothstep(0.4, 0.7, cloud);
            cloud *= smoothstep(0.0, 1.0, vHeight / 50.0) * (1.0 - smoothstep(80.0, 100.0, vHeight));
          `
  ).replace(
    'gl_FragColor = vec4(outgoingLight, diffuseColor.a);',
    `
            float cloudAlpha = fbm(vCloudUv * 3.0) * 0.8;
            cloudAlpha = smoothstep(0.3, 0.6, cloudAlpha);
            float finalAlpha = diffuseColor.a * cloudAlpha * 0.5;
            gl_FragColor = vec4(outgoingLight, finalAlpha);
          `
  );
      };

      const cloudMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(500, 500),
        cloudMaterial
      );
      cloudMesh.rotation.x = -Math.PI / 2;
      cloudMesh.position.y = height;
      cloudMesh.receiveShadow = true;
      this.scene.add(cloudMesh);

      if (!this.atmosphere) this.atmosphere = {};
      this.atmosphere.clouds = this.atmosphere.clouds || [];
      this.atmosphere.clouds.push({ mesh: cloudMesh, material: cloudMaterial, height, speed: 0.5 + i * 0.1 });
    }
  }

  createSunFlare() {
    // Lens flare using sprite-based approach

    // Create flare textures procedurally
    const createFlareTexture = (color, size) => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);

      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;
      return texture;
    };

    const flareColor = new THREE.Color(0xffffee);
    const flareTexture = createFlareTexture('#ffffdd', 128);

    const flareMaterial = new THREE.SpriteMaterial({
      map: flareTexture,
      color: flareColor,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.sunFlare = new THREE.Sprite(flareMaterial);
    this.sunFlare.scale.set(50, 50, 50);
    this.scene.add(this.sunFlare);

    // Additional flare elements
    this.flareElements = [];
    const flarePositions = [
      { distance: 0, scale: 1.0, opacity: 1.0 },
      { distance: 0.2, scale: 0.5, opacity: 0.6 },
      { distance: 0.4, scale: 0.3, opacity: 0.4 },
      { distance: 0.6, scale: 0.2, opacity: 0.3 },
      { distance: -0.2, scale: 0.4, opacity: 0.5 },
      { distance: -0.4, scale: 0.25, opacity: 0.3 },
    ];

    flarePositions.forEach(pos => {
      const sprite = new THREE.Sprite(this.sunFlare.material.clone());
      sprite.scale.setScalar(30 * pos.scale);
      this.flareElements.push({ sprite, distance: pos.distance, baseScale: pos.scale });
      this.scene.add(sprite);
    });
  }

  setupFog() {
    // Exponential squared fog for atmosphere
    this.scene.fog = new THREE.FogExp2(0x061324, 0.0015);

    // Fog color changes with time of day
    this.fogColor = new THREE.Color(0x061324);
  }

  createStarField() {
    const starCount = 5000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);

    for (let i = 0; i < starCount; i++) {
      // Spherical distribution
      const radius = 500 + Math.random() * 100;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      // Star colors (mostly white with slight variation)
      const temp = Math.random();
      if (temp < 0.6) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 1.0;
      } else if (temp < 0.8) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.9; colors[i * 3 + 2] = 0.7;
      } else {
        colors[i * 3] = 0.7; colors[i * 3 + 1] = 0.8; colors[i * 3 + 2] = 1.0;
      }

      sizes[i] = Math.random() * 2 + 0.5;
      phases[i] = Math.random() * Math.PI * 2;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));

    const material = new THREE.PointsMaterial({
      size: 1,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
    });

    material.onBeforeCompile = (shader) => {
      shader.uniforms.time = { value: 0 };
      shader.vertexShader = `
        attribute float phase;
        uniform float time;
        varying float vTwinkle;
        ${shader.vertexShader}
      `.replace(
    'void main() {',
    `void main() {
          float twinkle = sin(time * 2.0 + phase * 10.0) * 0.5 + 0.5;
          float sizeMult = 1.0 + twinkle * 0.5;
      `
  );
    };

    this.starField = new THREE.Points(geometry, material);
    this.starField.visible = false; // Only visible at night
    this.scene.add(this.starField);
  }

  bindEvents() {
    // Quality change
    document.addEventListener('bluesail:qualitychange', (e) => {
      this.setQuality(e.detail.quality);
    });

    // Brand change (day/night)
    document.addEventListener('bluesail:brandchange', (e) => {
      this.onBrandChange(e.detail.brand);
    });

    // Window resize
    window.addEventListener('resize', () => this.onResize());

    // Visibility change
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pause();
      } else {
        this.resume();
      }
    });
  }

  update(delta) {
    if (!this.isInitialized || this.paused) return;

    this.time += delta;
    this.updatePostProcessing(delta);
    this.updateParticles(delta);
    this.updateWaterSimulation(delta);
    this.updateAtmosphere(delta);
    this.updateSunFlare();
    this.updateStarField();
  }

  updatePostProcessing(delta) {
    if (!this.composer) return;

    this.effects.underwater.uniforms.time.value += delta;

    // Update FXAA resolution
    const pixelRatio = this.renderer.getPixelRatio();
    this.effects.fxaa.material.uniforms['resolution'].value.set(
      1 / (window.innerWidth * pixelRatio),
      1 / (window.innerHeight * pixelRatio)
    );

    // Render with composer instead of renderer
    this.composer.render(delta);
  }

  updateParticles(delta) {
    const time = this.time;

    // Sea foam
    if (this.particles.seaFoam) {
      const data = this.particles.seaFoamData;
      data.time += delta;
      data.material.uniforms.time.value = data.time;
      data.material.uniforms.cameraPos.value.copy(this.camera.position);

      // Update ages
      const ages = data.geometry.attributes.age.array;
      const lifetimes = data.geometry.attributes.lifetime.array;
      const positions = data.geometry.attributes.position.array;
      const velocities = data.geometry.attributes.velocity.array;

      for (let i = 0; i < ages.length; i++) {
        ages[i] += delta;
        if (ages[i] > lifetimes[i]) {
          // Respawn
          ages[i] = 0;
          positions[i * 3] = (Math.random() - 0.5) * 200;
          positions[i * 3 + 1] = Math.random() * 2 + 0.5;
          positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
          velocities[i * 3] = (Math.random() - 0.5) * 0.1;
          velocities[i * 3 + 1] = Math.random() * 0.5 + 0.1;
          velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
        } else {
          // Update position
          positions[i * 3] += velocities[i * 3] * delta;
          positions[i * 3 + 1] += velocities[i * 3 + 1] * delta;
          positions[i * 3 + 2] += velocities[i * 3 + 2] * delta;
        }
      }

      data.geometry.attributes.age.needsUpdate = true;
      data.geometry.attributes.position.needsUpdate = true;
    }

    // Bioluminescence
    if (this.particles.bioluminescence) {
      this.particles.bioluminescenceData.material.uniforms.time.value = time;
    }

    // Birds (boids)
    if (this.particles.birds) {
      this.updateBirds();
    }

    // Dust
    if (this.particles.dust) {
      const positions = this.particles.dust.geometry.attributes.position.array;
      const velocities = this.particles.dust.geometry.attributes.velocity.array;

      for (let i = 0; i < positions.length / 3; i++) {
        positions[i * 3] += velocities[i * 3] * delta;
        positions[i * 3 + 1] += velocities[i * 3 + 1] * delta;
        positions[i * 3 + 2] += velocities[i * 3 + 2] * delta;

        // Wrap around
        if (positions[i * 3] > 100) positions[i * 3] = -100;
        if (positions[i * 3] < -100) positions[i * 3] = 100;
        if (positions[i * 3 + 2] > 100) positions[i * 3 + 2] = -100;
        if (positions[i * 3 + 2] < -100) positions[i * 3 + 2] = 100;
      }

      this.particles.dust.geometry.attributes.position.needsUpdate = true;
    }

    // Water droplets on lens
    this.updateWaterDroplets();
  }

  updateBirds() {
    const data = this.particles.birdsData;
    const positions = data.positions;
    const velocities = data.velocities;
    const count = data.count;

    // Boids algorithm
    const separationDist = 5;
    const alignmentDist = 20;
    const cohesionDist = 30;
    const maxSpeed = 5;

    for (let i = 0; i < count; i++) {
      const separation = new THREE.Vector3();
      const alignment = new THREE.Vector3();
      const cohesion = new THREE.Vector3();
      let sepCount = 0, aliCount = 0, cohCount = 0;

      const pos = new THREE.Vector3(
        positions[i * 3],
        positions[i * 3 + 1],
        positions[i * 3 + 2]
      );
      const vel = new THREE.Vector3(
        velocities[i * 3],
        velocities[i * 3 + 1],
        velocities[i * 3 + 2]
      );

      for (let j = 0; j < count; j++) {
        if (i === j) continue;

        const otherPos = new THREE.Vector3(
          positions[j * 3],
          positions[j * 3 + 1],
          positions[j * 3 + 2]
        );
        const otherVel = new THREE.Vector3(
          velocities[j * 3],
          velocities[j * 3 + 1],
          velocities[j * 3 + 2]
        );

        const dist = pos.distanceTo(otherPos);

        // Separation
        if (dist < separationDist && dist > 0) {
          const diff = pos.clone().sub(otherPos).normalize().divideScalar(dist);
          separation.add(diff);
          sepCount++;
        }

        // Alignment
        if (dist < alignmentDist) {
          alignment.add(otherVel);
          aliCount++;
        }

        // Cohesion
        if (dist < cohesionDist) {
          cohesion.add(otherPos);
          cohCount++;
        }
      }

      // Apply forces
      if (sepCount > 0) separation.divideScalar(sepCount).multiplyScalar(1.5);
      if (aliCount > 0) alignment.divideScalar(aliCount).sub(vel).multiplyScalar(1.0);
      if (cohCount > 0) cohesion.divideScalar(cohCount).sub(pos).multiplyScalar(0.5);

      const accel = new THREE.Vector3()
        .add(separation)
        .add(alignment)
        .add(cohesion);

      // Boundaries
      const boundary = 150;
      if (pos.x > boundary) accel.x -= 0.5;
      if (pos.x < -boundary) accel.x += 0.5;
      if (pos.y > 80) accel.y -= 0.5;
      if (pos.y < 10) accel.y += 0.5;
      if (pos.z > boundary) accel.z -= 0.5;
      if (pos.z < -boundary) accel.z += 0.5;

      // Apply acceleration
      velocities[i * 3] += accel.x * 0.016;
      velocities[i * 3 + 1] += accel.y * 0.016;
      velocities[i * 3 + 2] += accel.z * 0.016;

      // Limit speed
      const speed = Math.sqrt(
        velocities[i * 3] ** 2 +
        velocities[i * 3 + 1] ** 2 +
        velocities[i * 3 + 2] ** 2
      );
      if (speed > maxSpeed) {
        const factor = maxSpeed / speed;
        velocities[i * 3] *= factor;
        velocities[i * 3 + 1] *= factor;
        velocities[i * 3 + 2] *= factor;
      }

      // Update position
      positions[i * 3] += velocities[i * 3] * 0.016;
      positions[i * 3 + 1] += velocities[i * 3 + 1] * 0.016;
      positions[i * 3 + 2] += velocities[i * 3 + 2] * 0.016;

      // Update instanced mesh
      const dummy = new THREE.Object3D();
      dummy.position.set(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
      dummy.lookAt(
        positions[i * 3] + velocities[i * 3],
        positions[i * 3 + 1] + velocities[i * 3 + 1],
        positions[i * 3 + 2] + velocities[i * 3 + 2]
      );
      dummy.rotation.x = -Math.PI / 2;
      dummy.scale.setScalar(0.5);
      dummy.updateMatrix();
      this.particles.birds.setMatrixAt(i, dummy.matrix);
    }

    this.particles.birds.instanceMatrix.needsUpdate = true;
  }

  updateWaterDroplets() {
    // Update lens droplets
    this.particles.waterDroplets.forEach(droplet => {
      droplet.y += droplet.speed;
      if (droplet.y > 1.1) {
        droplet.x = Math.random();
        droplet.y = -0.1;
        droplet.radius = Math.random() * 0.02 + 0.005;
        droplet.speed = Math.random() * 0.001 + 0.0005;
      }
    });
  }

  updateWaterSimulation(delta) {
    if (!this.waterSimulation) return;

    const sim = this.waterSimulation;
    sim.time += delta;

    if (this.renderer.capabilities.isWebGL2 && sim.waveMaterial) {
      // Update wave simulation
      sim.waveMaterial.uniforms.time.value = sim.time;
      sim.waveMaterial.uniforms.delta.value = delta;

      // Ping-pong render targets
      this.renderer.setRenderTarget(sim.heightMap);
      this.renderer.render(new THREE.Scene(), new THREE.OrthographicCamera());
      // (In practice, would render a full-screen quad with waveMaterial)

      // Swap ping-pong
      const temp = sim.heightMap;
      sim.heightMap = sim.heightMapPrev;
      sim.heightMapPrev = temp;

      // Update normal map
      sim.normalMaterial.uniforms.heightMap.value = sim.heightMap.texture;
      this.renderer.setRenderTarget(sim.normalMap);
      // Render normal map

      this.renderer.setRenderTarget(null);

      // Update water material
      sim.waterMaterial.uniforms.heightMap.value = sim.heightMap.texture;
      sim.waterMaterial.uniforms.normalMap.value = sim.normalMap.texture;
      sim.waterMaterial.uniforms.time.value = sim.time;
    }
  }

  updateAtmosphere(delta) {
    if (!this.atmosphere) return;

    // Clouds
    if (this.atmosphere.clouds) {
      this.atmosphere.clouds.forEach(cloud => {
        cloud.material.uniforms.time.value += delta * cloud.speed;
      });
    }

    // Fog color transition
    if (this.scene.fog) {
      // Interpolate fog color based on time of day
      const hour = new Date().getHours();
      const isNight = hour < 6 || hour > 20;
      const targetColor = isNight ? new THREE.Color(0x000814) : new THREE.Color(0x061324);
      this.scene.fog.color.lerp(targetColor, delta * 0.1);
    }
  }

  updateSunFlare() {
    if (!this.sunFlare || !this.flareElements) return;

    // Get sun position in screen space
    const sunWorldPos = new THREE.Vector3(0, 100, 0); // Sun position
    const sunScreenPos = sunWorldPos.clone().project(this.camera);

    // Update main flare
    this.sunFlare.position.copy(sunWorldPos);
    this.sunFlare.material.opacity = Math.max(0, sunScreenPos.z < 1 ? 1 - sunScreenPos.z : 0);

    // Update flare elements
    this.flareElements.forEach((element, i) => {
      const pos = new THREE.Vector3(
        sunScreenPos.x * (1 + element.distance),
        sunScreenPos.y * (1 + element.distance),
        sunScreenPos.z
      ).unproject(this.camera);

      element.sprite.position.copy(pos);
      element.sprite.material.opacity = Math.max(0, 1 - sunScreenPos.z) * element.baseScale;
      element.sprite.scale.setScalar(30 * element.baseScale * (1 + Math.sin(this.time + i) * 0.1));
    });
  }

  updateStarField() {
    if (this.starField) {
      this.starField.material.uniforms.time.value = this.time;
    }
  }

  onBrandChange(brand) {
    if (brand === 'despedidas') {
      // Night mode
      this.scene.fog.color.set(0x000814);
      this.scene.background = new THREE.Color(0x000814);
      if (this.starField) this.starField.visible = true;
      if (this.sunFlare) this.sunFlare.visible = false;

      // Adjust post-processing for night
      if (this.effects.bloom) {
        this.effects.bloom.strength = 1.2;
        this.effects.bloom.threshold = 0.7;
      }
      if (this.effects.colorGrading) {
        this.effects.colorGrading.uniforms.exposure.value = 0.8;
        this.effects.colorGrading.uniforms.temperature.value = -0.1;
      }
    } else {
      // Day mode
      this.scene.fog.color.set(0x061324);
      this.scene.background = new THREE.Color(0x061324);
      if (this.starField) this.starField.visible = false;
      if (this.sunFlare) this.sunFlare.visible = true;

      if (this.effects.bloom) {
        this.effects.bloom.strength = 0.8;
        this.effects.bloom.threshold = 0.85;
      }
      if (this.effects.colorGrading) {
        this.effects.colorGrading.uniforms.exposure.value = 1.0;
        this.effects.colorGrading.uniforms.temperature.value = 0.05;
      }
    }
  }

  setQuality(quality) {
    this.quality = quality;

    const settings = {
      low: {
        particleCounts: { foam: 500, bio: 100, birds: 20, dust: 200 },
        postProcessing: { bloom: false, ssao: false, dof: false, godRays: false },
        waterSim: false,
        clouds: 2,
      },
      medium: {
        particleCounts: { foam: 1000, bio: 250, birds: 35, dust: 500 },
        postProcessing: { bloom: true, ssao: false, dof: false, godRays: true },
        waterSim: true,
        clouds: 3,
      },
      high: {
        particleCounts: { foam: 2000, bio: 500, birds: 50, dust: 1000 },
        postProcessing: { bloom: true, ssao: true, dof: true, godRays: true },
        waterSim: true,
        clouds: 5,
      },
      ultra: {
        particleCounts: { foam: 4000, bio: 1000, birds: 80, dust: 2000 },
        postProcessing: { bloom: true, ssao: true, dof: true, godRays: true },
        waterSim: true,
        clouds: 5,
      },
    };

    const s = settings[quality] || settings.medium;

    // Adjust particle counts
    this.adjustParticleCounts(s.particleCounts);

    // Toggle post-processing
    this.togglePostProcessing(s.postProcessing);

    // Water simulation
    if (this.waterSimulation) {
      this.waterSimulation.enabled = s.waterSim;
    }

    // Clouds
    this.setCloudLayers(s.clouds);
  }

  adjustParticleCounts(counts) {
    // Implementation would recreate particle systems with new counts
    console.log('[AdvancedEffects] Adjusting particle counts:', counts);
  }

  togglePostProcessing(settings) {
    if (this.effects.bloom) this.effects.bloom.enabled = settings.bloom;
    if (this.effects.godRays) this.effects.godRays.enabled = settings.godRays;
    if (this.effects.dof) this.effects.dof.enabled = settings.dof;
  }

  setCloudLayers(count) {
    if (this.atmosphere?.clouds) {
      this.atmosphere.clouds.forEach((cloud, i) => {
        cloud.mesh.visible = i < count;
      });
    }
  }

  onResize() {
    if (this.composer) {
      this.composer.setSize(window.innerWidth, window.innerHeight);
    }

    if (this.effects.fxaa) {
      const pixelRatio = this.renderer.getPixelRatio();
      this.effects.fxaa.material.uniforms['resolution'].value.set(
        1 / (window.innerWidth * pixelRatio),
        1 / (window.innerHeight * pixelRatio)
      );
    }

    if (this.effects.godRays) {
      this.effects.godRays.setSize(window.innerWidth, window.innerHeight);
    }
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  destroy() {
    this.pause();

    // Dispose geometries, materials, textures
    Object.values(this.particles).forEach(p => {
      if (p.geometry) p.geometry.dispose();
      if (p.material) p.material.dispose();
    });

    if (this.composer) {
      this.composer.passes.forEach(pass => {
        if (pass.material) pass.material.dispose();
        if (pass.renderTarget) pass.renderTarget.dispose();
      });
    }

    if (this.waterSimulation) {
      Object.values(this.waterSimulation).forEach(v => {
        if (v?.dispose) v.dispose();
        if (v?.texture) v.texture.dispose();
      });
    }

    this.scene.remove(this.sunFlare);
    this.flareElements.forEach(e => this.scene.remove(e.sprite));

    this.isInitialized = false;
  }
}

// Auto-initialize
document.addEventListener('DOMContentLoaded', () => {
  // AdvancedEffects initializes when Hero3D is ready
  const checkHero = setInterval(() => {
    if (window.Bluesail?.getState?.()?.components?.has('hero3D')) {
      clearInterval(checkHero);
      window.AdvancedEffectsInstance = new AdvancedEffects(window.Bluesail.getState());
    }
  }, 500);
});
