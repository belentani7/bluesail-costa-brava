// PerformanceMonitor - Display WebGL performance metrics
// BELENTANI project

import { useStore } from './store';

export const PerformanceMonitor = () => {
  const { performance } = useStore();
  
  return null; // Can be expanded to show FPS, draw calls, etc.
};