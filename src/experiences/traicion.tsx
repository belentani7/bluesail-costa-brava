// ExperienceTraicion - Traición experience
// BELENTANI project

import { useStore } from '../store';
import { PerformanceMonitor } from '../components/webgl/PerformanceMonitor';

export const ExperienceTraicion = () => {
  const { fps, frameTime, drawCalls, triangles, gpuMemory, audioLatency, showHUD } = useStore();
  
  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#1a0a2e'
    }}>
      <h1 style={{ color: '#ff2d75', fontFamily: 'sans-serif' }}>
        Traición Experience
      </h1>
      <PerformanceMonitor />
    </div>
  );
};