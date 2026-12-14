// ExperienceOmega - Omega experience
// BELENTANI project

import { useStore } from '../store';
import { PerformanceMonitor } from '../components/webgl/PerformanceMonitor';

export const ExperienceOmega = () => {
  const { fps, frameTime, drawCalls, triangles, gpuMemory, audioLatency, showHUD } = useStore();
  
  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#0f0f1f'
    }}>
      <h1 style={{ color: '#00ffcc', fontFamily: 'sans-serif' }}>
        Omega Experience
      </h1>
      <PerformanceMonitor />
    </div>
  );
};