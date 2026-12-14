// Tipos que @types/three 0.187 ya no exporta desde el indice principal.
// WebGPURenderer existe en el runtime de three (modulo three/webgpu).

import 'three';

declare module 'three' {
  export class WebGPURenderer extends WebGLRenderer {
    constructor(parameters?: Record<string, unknown>);
  }
}
