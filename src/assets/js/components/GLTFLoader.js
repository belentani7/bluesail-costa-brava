/* ==========================================================================
   Bluesail Costa Brava — GLTF Loader Component
   Loads catamaran GLTF model with fallback to procedural geometry
   Dynamic imports for code-splitting
   ========================================================================== */

let THREE = null;
let ThreeGLTFLoader = null;

async function loadThreeExtras() {
  if (!THREE) {
    const module = await import('three');
    THREE = module;
  }
  if (!ThreeGLTFLoader) {
    const module = await import('three/examples/jsm/loaders/GLTFLoader.js');
    ThreeGLTFLoader = module.GLTFLoader;
  }
  return { THREE, ThreeGLTFLoader };
}

export class GLTFLoader {
  constructor(appState) {
    this.appState = appState;
    this.model = null;
    this.mixer = null;
    this.animations = [];
    this.loaded = false;
  }

  async loadModel(scene, url) {
    // Dynamic import for code-splitting
    await loadThreeExtras();
    const loader = new ThreeGLTFLoader();

    try {
      const gltf = await new Promise((resolve, reject) => {
        loader.load(
          url,
          resolve,
          (xhr) => {
            const percent = (xhr.loaded / xhr.total * 100).toFixed(0);
            console.log(`[GLTFLoader] Loading model: ${percent}%`);
          },
          reject
        );
      });

      this.model = gltf.scene;
      this.model.name = 'CatamaranSensation';

      // Scale and position
      this.model.scale.set(1, 1, 1);
      this.model.position.set(0, 0, 0);

      // Enable shadows
      this.model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          
          // Enhance materials for PBR
          if (child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach(mat => {
              if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
                mat.metalness = mat.metalness || 0.3;
                mat.roughness = mat.roughness || 0.7;
              }
            });
          }
        }
      });

      // Setup animations if any
      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(this.model);
        this.animations = gltf.animations.map(clip => this.mixer.clipAction(clip));
        this.animations.forEach(action => action.play());
      }

      scene.add(this.model);
      this.loaded = true;

      console.log('[GLTFLoader] Model loaded successfully');
      return true;

    } catch (error) {
      console.error('[GLTFLoader] Failed to load model:', error);
      return false;
    }
  }

  update(delta) {
    if (this.mixer) {
      this.mixer.update(delta);
    }
  }

  getModel() {
    return this.model;
  }

  isLoaded() {
    return this.loaded;
  }

  dispose() {
    if (this.model) {
      this.model.traverse((child) => {
        if (child.isMesh) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material?.dispose();
          }
        }
      });
      this.model.removeFromParent();
    }
    if (this.mixer) {
      this.mixer.uncacheRoot(this.model);
    }
    this.model = null;
    this.mixer = null;
    this.animations = [];
    this.loaded = false;
  }
}

/* ==========================================================================
   Procedural Fallback Generator
   Creates a catamaran procedurally if GLTF fails
   ========================================================================== */

export async function createProceduralCatamaran() {
  // The procedural hull needs Three.js even when no GLB is requested,
  // so make sure the module is loaded before building the geometry.
  await loadThreeExtras();
  const group = new THREE.Group();
  group.name = 'CatamaranProcedural';

  // Materials
  const hullMaterial = new THREE.MeshStandardMaterial({
    color: 0x1a1a2e,
    metalness: 0.3,
    roughness: 0.7
  });

  const deckMaterial = new THREE.MeshStandardMaterial({
    color: 0x0f2942,
    metalness: 0.2,
    roughness: 0.8
  });

  const accentMaterial = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    metalness: 0.1,
    roughness: 0.9,
    transparent: true,
    opacity: 0.6
  });

  const brassMaterial = new THREE.MeshStandardMaterial({
    color: 0xb8935a,
    metalness: 0.8,
    roughness: 0.2
  });

  // Twin hulls (catamaran)
  const hullGeometry = new THREE.CapsuleGeometry(1.5, 20, 8, 16);
  
  const hullLeft = new THREE.Mesh(hullGeometry, hullMaterial);
  hullLeft.position.set(-6, 0.5, 0);
  hullLeft.rotation.z = Math.PI / 2;
  hullLeft.castShadow = true;
  hullLeft.receiveShadow = true;
  group.add(hullLeft);

  const hullRight = new THREE.Mesh(hullGeometry, hullMaterial);
  hullRight.position.set(6, 0.5, 0);
  hullRight.rotation.z = Math.PI / 2;
  hullRight.castShadow = true;
  hullRight.receiveShadow = true;
  group.add(hullRight);

  // Bridge deck
  const deckGeometry = new THREE.BoxGeometry(18, 2, 8);
  const deck = new THREE.Mesh(deckGeometry, deckMaterial);
  deck.position.set(0, 3.5, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Mast
  const mastGeometry = new THREE.CylinderGeometry(0.2, 0.3, 25, 8);
  const mastMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2a3e });
  const mast = new THREE.Mesh(mastGeometry, mastMaterial);
  mast.position.set(0, 16, -2);
  mast.castShadow = true;
  group.add(mast);

  // Boom
  const boomGeometry = new THREE.CylinderGeometry(0.1, 0.15, 12, 6);
  const boom = new THREE.Mesh(boomGeometry, mastMaterial);
  boom.position.set(0, 4, 2);
  boom.rotation.z = Math.PI / 2;
  boom.castShadow = true;
  group.add(boom);

  // Sails (main + jib)
  const sailMaterial = new THREE.MeshStandardMaterial({
    color: 0xf8f6f1,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95
  });

  // Mainsail
  const mainSailGeometry = new THREE.PlaneGeometry(14, 18);
  const mainSail = new THREE.Mesh(mainSailGeometry, sailMaterial);
  mainSail.position.set(0, 11, -2);
  mainSail.rotation.y = Math.PI / 2;
  group.add(mainSail);

  // Jib
  const jibGeometry = new THREE.PlaneGeometry(8, 12);
  const jib = new THREE.Mesh(jibGeometry, sailMaterial);
  jib.position.set(0, 8, -10);
  jib.rotation.y = Math.PI / 2;
  group.add(jib);

  // Bow nets (trampolines)
  const netGeometry = new THREE.PlaneGeometry(10, 8);
  const netFront = new THREE.Mesh(netGeometry, accentMaterial);
  netFront.position.set(0, 2.5, -12);
  netFront.rotation.x = -Math.PI / 2;
  group.add(netFront);

  const netBack = new THREE.Mesh(netGeometry, accentMaterial);
  netBack.position.set(0, 2.5, 10);
  netBack.rotation.x = -Math.PI / 2;
  group.add(netBack);

  // Stern slide
  const slideGeometry = new THREE.BoxGeometry(4, 1, 6);
  const slideMaterial = new THREE.MeshStandardMaterial({ color: 0xe11d48 });
  const slide = new THREE.Mesh(slideGeometry, slideMaterial);
  slide.position.set(0, 2, 13);
  slide.castShadow = true;
  group.add(slide);

  // Railings
  const railingMaterial = new THREE.MeshStandardMaterial({
    color: 0x38BDF8,
    metalness: 0.5,
    roughness: 0.3
  });

  // Forward railing
  const railingGeometry = new THREE.TorusGeometry(0.08, 0.04, 8, 32);
  const railing = new THREE.Mesh(railingGeometry, railingMaterial);
  railing.position.set(0, 4.5, -11);
  railing.rotation.x = Math.PI / 2;
  group.add(railing);

  // Aft railing
  const railing2 = railing.clone();
  railing2.position.set(0, 4.5, 11);
  group.add(railing2);

  // Brass fittings (cleats, winches)
  const cleatGeometry = new THREE.BoxGeometry(0.5, 0.3, 1.5);
  const cleatPositions = [
    [-5.5, 3, -10], [5.5, 3, -10],  // Bow cleats
    [-5.5, 3, 10], [5.5, 3, 10],    // Stern cleats
    [0, 3.5, -5], [0, 3.5, 5]       // Mid cleats
  ];
  
  cleatPositions.forEach(pos => {
    const cleat = new THREE.Mesh(cleatGeometry, brassMaterial);
    cleat.position.set(...pos);
    group.add(cleat);
  });

  // Winches
  const winchGeometry = new THREE.CylinderGeometry(0.6, 0.6, 0.8, 16);
  const winchPositions = [
    [-4, 4, -5], [4, 4, -5],
    [-4, 4, 5], [4, 4, 5]
  ];
  
  winchPositions.forEach(pos => {
    const winch = new THREE.Mesh(winchGeometry, brassMaterial);
    winch.position.set(...pos);
    group.add(winch);
  });

  // Navigation lights
  const portLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.8 })
  );
  portLight.position.set(-7, 3, -12);
  group.add(portLight);

  const starboardLight = portLight.clone();
  starboardLight.material = new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.8 });
  starboardLight.position.set(7, 3, -12);
  group.add(starboardLight);

  const sternLight = portLight.clone();
  sternLight.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  sternLight.position.set(0, 3, 13);
  group.add(sternLight);

  // Masthead light
  const mastheadLight = portLight.clone();
  mastheadLight.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
  mastheadLight.position.set(0, 28, -2);
  group.add(mastheadLight);

  return group;
}
