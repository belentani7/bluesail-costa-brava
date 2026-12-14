// ExperienceGenesis - Genesis experience
// BELENTANI project

import { useStore } from '../store';
import { PerformanceMonitor } from '../components/webgl/PerformanceMonitor';

export const ExperienceGenesis = () => {
  const { performance } = useStore();
  
  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#0a0a0f'
    }}>
      <h1 style={{ color: '#00d4aa', fontFamily: 'sans-serif' }}>
        Genesis Experience
      </h1>
      <PerformanceMonitor />
    </div>
  );
};