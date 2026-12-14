// App.tsx — Root Component Estándar BELENTANI
// Personalizar: bluesail-costa-brava, genesis,traicion,omega

import { Suspense, lazy, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { HotkeysProvider } from 'react-hotkeys-hook';
import { useStore } from './store';
import { PerformanceMonitor } from './components/webgl/PerformanceMonitor';
import { ErrorFallback } from './components/common/ErrorFallback';
import { LoadingScreen } from './components/common/LoadingScreen';
import { Toaster } from './components/ui/Toaster';
import { useReducedMotion } from './hooks/useReducedMotion';

// Lazy load experiencias pesadas
const ExperienceGenesis = lazy(() => import('./experiences/genesis').then(m => ({ default: m.ExperienceGenesis })));
const ExperienceTraicion = lazy(() => import('./experiences/traicion').then(m => ({ default: m.ExperienceTraicion })));
const ExperienceOmega = lazy(() => import('./experiences/omega').then(m => ({ default: m.ExperienceOmega })));

const EXPERIENCES = {
  genesis: ExperienceGenesis,
  traicion: ExperienceTraicion,
  omega: ExperienceOmega,
} as const;

type ExperienceKey = keyof typeof EXPERIENCES;

interface ExperienceSelectorProps {
  experience: ExperienceKey;
}

const ExperienceSelector = ({ experience }: ExperienceSelectorProps) => {
  const ExperienceComponent = EXPERIENCES[experience];
  if (!ExperienceComponent) {
    return <ErrorFallback message={`Experiencia "${experience}" no encontrada`} />;
  }
  return (
    <Suspense fallback={<LoadingScreen text={`Cargando ${experience}...`} />}>
      <ExperienceComponent />
    </Suspense>
  );
};

// Canvas wrapper con configuración BELENTANI
const WebGLCanvas = ({ experience }: ExperienceSelectorProps) => {
  const reducedMotion = useReducedMotion();
  const { setRenderer, setCamera, performance: perfStore } = useStore();
  const frameRef = useRef(0);

  return (
    <Canvas
      gl={{
        antialias: !reducedMotion,
        alpha: true,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
        stencil: false,
        depth: true,
        logarithmicDepthBuffer: true,
        // WebGPU context attributes (r187+)
        // @ts-expect-error - experimental WebGPU
        gpuContext: true,
        // @ts-expect-error - experimental WebGPU
        gpuDevice: navigator.gpu?.requestDevice?.(),
      }}
      camera={{ position: [0, 0, 5], fov: 60, near: 0.1, far: 1000 }}
      onCreated={({ gl, camera }) => {
        setRenderer(gl);
        setCamera(camera);
        // Configurar renderer optimizado
        gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        gl.setSize(window.innerWidth, window.innerHeight);
        gl.physicallyCorrectLights = true;
        gl.outputColorSpace = 'srgb-linear';
        gl.toneMapping = 'ACESFilmic';
        gl.toneMappingExposure = 1.0;
        gl.shadowMap.enabled = false; // Activar solo si necesario
        gl.shadowMap.type = 'PCFSoftShadowMap';
        gl.info.autoReset = false; // Manual reset para monitoring
      }}
      onPointerMissed={(e) => e.stopPropagation()}
    >
      <ExperienceSelector experience={experience} />
      <PerformanceMonitor />
    </Canvas>
  );
};

export default function App() {
  const { experience, setExperience, ui, performance } = useStore();
  const reducedMotion = useReducedMotion();

  // Keyboard shortcuts para cambiar experiencias
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const experiences: ExperienceKey[] = ['genesis', 'traicion', 'omega'];
      const currentIndex = experiences.indexOf(experience);
      if (e.key === 'ArrowRight') {
        setExperience(experiences[(currentIndex + 1) % experiences.length]);
      } else if (e.key === 'ArrowLeft') {
        setExperience(experiences[(currentIndex - 1 + experiences.length) % experiences.length]);
      } else if (e.key >= '1' && e.key <= '3') {
        setExperience(experiences[parseInt(e.key) - 1]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [experience, setExperience]);

  return (
    <HotkeysProvider>
      <div id="app" className="app" style={{ height: '100vh', width: '100vw', overflow: 'hidden' }}>
        {/* WebGL Canvas - Full screen */}
        <WebGLCanvas experience={experience} />

        {/* UI Overlay */}
        <div className="ui-overlay" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 10 }}>
          <div style={{ pointerEvents: 'auto', padding: '1rem' }}>
            {/* Experience Switcher */}
            <div className="experience-switcher" style={{
              position: 'fixed', bottom: '1rem', left: '50%', transform: 'translateX(-50%)',
              display: 'flex', gap: '0.5rem', zIndex: 20
            }}>
              {(['genesis', 'traicion', 'omega'] as ExperienceKey[]).map((exp) => (
                <button
                  key={exp}
                  onClick={() => setExperience(exp)}
                  disabled={experience === exp}
                  style={{
                    padding: '0.5rem 1rem', borderRadius: '9999px', border: 'none',
                    background: experience === exp ? '#00d4aa' : 'rgba(255,255,255,0.1)',
                    color: experience === exp ? '#0a0a0f' : '#fff',
                    fontSize: '0.875rem', fontWeight: 600, cursor: experience === exp ? 'default' : 'pointer',
                    backdropFilter: 'blur(8px)', transition: 'all 0.2s ease',
                    pointerEvents: 'auto'
                  }}
                >
                  {exp.charAt(0).toUpperCase() + exp.slice(1)}
                </button>
              ))}
            </div>

            {/* Performance HUD (dev only) */}
            {import.meta.env.DEV && performance.showHUD && (
              <PerformanceHUD />
            )}
          </div>
        </div>

        {/* Toaster global */}
        <Toaster />
      </div>
    </HotkeysProvider>
  );
}

// Performance HUD component
function PerformanceHUD() {
  const { performance } = useStore();
  const reducedMotion = useReducedMotion();

  if (reducedMotion) return null;

  return (
    <div style={{
      position: 'fixed', top: '1rem', right: '1rem', zIndex: 100,
      background: 'rgba(10,10,15,0.9)', border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: '8px', padding: '0.75rem 1rem', fontFamily: 'monospace',
      fontSize: '0.75rem', color: '#00d4aa', pointerEvents: 'auto',
      backdropFilter: 'blur(8px)', minWidth: '200px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
        <span>FPS</span>
        <span style={{ color: performance.fps >= 55 ? '#00d4aa' : performance.fps >= 30 ? '#ffaa00' : '#ff4444' }}>
          {performance.fps.toFixed(1)}
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
        <span>Frame</span>
        <span>{performance.frameTime.toFixed(2)} ms</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
        <span>Draw Calls</span>
        <span>{performance.drawCalls}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
        <span>Triangles</span>
        <span>{(performance.triangles / 1000).toFixed(1)}k</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
        <span>GPU Mem</span>
        <span>{(performance.gpuMemory / 1024 / 1024).toFixed(1)} MB</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>Audio</span>
        <span>{performance.audioLatency.toFixed(1)} ms</span>
      </div>
    </div>
  );
}