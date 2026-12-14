// PerformanceMonitor - Display WebGL performance metrics
// BELENTANI project

import { useStore } from '../../store';
import type { THREE } from 'three';

export const PerformanceMonitor = () => {
  const { performance: perf } = useStore();
  
  // Try to get Three.js type info
  const THREE = globalThis as any;
  
  return null; // Can be expanded to show FPS, draw calls, etc.
};