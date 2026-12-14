// Type declarations for BELENTANI project
// This file provides global type augmentations

import type { ReactNode } from 'react';

// Three.js type augmentations
declare module 'three' {
  export { Texture, Material, Mesh, Group, Camera, Scene, WebGLRenderer, WebGPURenderer };
  export * from 'three';
}

// React Query types
declare module '@tanstack/react-query' {
  export { QueryClient, QueryClientProvider, useQuery, useMutation, useQueryClient };
}

// React Query DevTools types
declare module '@tanstack/react-query-devtools' {
  export { ReactQueryDevtools };
}

// BELENTANI experience key type
export type { ExperienceKey };

// Global type for experience key
declare global {
  interface ImportMetaEnv {
    DEV: boolean;
    PROD: boolean;
    VITE_APP_NAME: string;
    [key: string]: string | boolean | undefined;
  }

  interface ImportMeta {
    env: ImportMetaEnv;
  }
}