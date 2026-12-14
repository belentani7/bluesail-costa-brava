// PerformanceMonitor - Display WebGL performance metrics
// BELENTANI project

import { useStore } from '../../store';

export const PerformanceMonitor = () => {
  const fps = useStore((s) => s.fps);
  const drawCalls = useStore((s) => s.drawCalls);
  const showHUD = useStore((s) => s.showHUD);

  // La lectura de metricas se hace en el bucle de render.
  void fps;
  void drawCalls;
  void showHUD;

  return null;
};
