import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import glsl from 'vite-plugin-glsl';
import compression from 'vite-plugin-compression';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuración de rendimiento BELENTANI
const PERFORMANCE_BUDGETS = {
  // Budgets en KB (gzipped)
  initialJS: 400,
  totalJS: 2000,
  css: 80,
  fonts: 150,
  images: 400,
  geometry: 1024,  // GLB
  textures: 2048,  // KTX2
  audio: 0,        // Carga diferida
};

// Extensiones KTX2 para import directo
const KTX2_EXTENSIONS = ['.ktx2', '.ktx'];

// Extensiones GLB para import directo
const GLB_EXTENSIONS = ['.glb', '.gltf'];

// Shader extensions
const SHADER_EXTENSIONS = ['.glsl', '.vert', '.frag', '.vs', '.fs', '.wgsl'];

export default defineConfig(({ mode, command }) => {
  const isProduction = mode === 'production';
  const isDev = command === 'serve';

  return {
    // Root y paths
    root: __dirname,
    base: './',  // Relative paths para offline-first
    publicDir: 'public',
    cacheDir: 'node_modules/.vite',

    // Resolve
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@components': path.resolve(__dirname, 'src/components'),
        '@hooks': path.resolve(__dirname, 'src/hooks'),
        '@utils': path.resolve(__dirname, 'src/utils'),
        '@shaders': path.resolve(__dirname, 'src/shaders'),
        '@audio': path.resolve(__dirname, 'src/audio'),
        '@webgl': path.resolve(__dirname, 'src/webgl'),
        '@store': path.resolve(__dirname, 'src/store'),
        '@types': path.resolve(__dirname, 'src/types'),
        'three': path.resolve(__dirname, 'vendor/three.module.js'),  // Offline-first
      },
      extensions: ['.ts', '.tsx', '.js', '.jsx', '.json', '.glsl', '.wgsl'],
    },

    // Plugins
    plugins: [
      react({
        include: ['**/*.tsx', '**/*.jsx'],
        jsxRuntime: 'automatic',
        babel: {
          plugins: [
            ['@babel/plugin-transform-react-constant-elements'],
            ['@babel/plugin-transform-react-inline-elements'],
          ],
        },
      }),

      // GLSL/WGSL shaders como módulos ES
      glsl({
        include: SHADER_EXTENSIONS.map(ext => `**/*${ext}`),
        defaultExtension: 'glsl',
        warnDuplicates: true,
        compress: isProduction,
      }),

      // Compresión Brotli + Gzip para producción
      isProduction && compression({
        algorithm: 'brotliCompress',
        ext: '.br',
        threshold: 1024,
        deleteOriginFile: false,
      }),

      isProduction && compression({
        algorithm: 'gzip',
        ext: '.gz',
        threshold: 1024,
        deleteOriginFile: false,
      }),
    ].filter(Boolean),

    // CSS
    css: {
      modules: {
        localsConvention: 'camelCaseOnly',
        generateScopedName: isProduction ? '[hash:base64:8]' : '[name]__[local]__[hash:base64:5]',
      },
      postcss: {
        plugins: [
          require('postcss-preset-env')({
            stage: 3,
            features: {
              'nesting-rules': true,
              'custom-properties': true,
              'color-function': true,
              'media-query-ranges': true,
            },
          }),
          require('cssnano')({
            preset: 'advanced',
          }),
        ],
      },
    },

    // Build optimizado
    build: {
      target: 'es2022',
      minify: 'esbuild',
      cssCodeSplit: true,
      sourcemap: isProduction ? 'hidden' : true,
      reportCompressedSize: true,
      chunkSizeWarningLimit: 500,
      rollupOptions: {
        // External: three.js vendorizado
        external: ['three'],
        output: {
          // Manual chunks para caching óptimo
          manualChunks: {
            'vendor-three': ['three'],
            'vendor-gsap': ['gsap'],
            'vendor-react': ['react', 'react-dom', 'react/jsx-runtime'],
            'vendor-r3f': ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing'],
            'vendor-store': ['zustand'],
          },
          // Naming para cache busting
          chunkFileNames: 'assets/js/[name]-[hash].js',
          entryFileNames: 'assets/js/[name]-[hash].js',
          assetFileNames: (assetInfo) => {
            const name = assetInfo.name || '';
            if (GLB_EXTENSIONS.some(ext => name.endsWith(ext))) return 'assets/geometry/[name]-[hash][extname]';
            if (KTX2_EXTENSIONS.some(ext => name.endsWith(ext))) return 'assets/textures/[name]-[hash][extname]';
            if (SHADER_EXTENSIONS.some(ext => name.endsWith(ext))) return 'assets/shaders/[name]-[hash][extname]';
            if (/\.(woff2?|ttf|eot)$/.test(name)) return 'assets/fonts/[name]-[hash][extname]';
            if (/\.(png|jpe?g|webp|avif|svg)$/.test(name)) return 'assets/images/[name]-[hash][extname]';
            if (/\.css$/.test(name)) return 'assets/css/[name]-[hash][extname]';
            return 'assets/[name]-[hash][extname]';
          },
        },
        // Tree-shaking agresivo
        treeshake: {
          moduleSideEffects: 'no-external',
          propertyReadSideEffects: false,
          unknownGlobalSideEffects: false,
        },
      },
      // Chunking optimizado para Three.js
      commonjsOptions: {
        include: [],
      },
    },

    // Dev server
    server: {
      port: 3000,
      host: true,
      open: false,
      cors: true,
      headers: {
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Resource-Policy': 'cross-origin',
      },
      fs: {
        strict: true,
        allow: ['..'],
      },
    },

    // Preview server (build preview)
    preview: {
      port: 4173,
      host: true,
      headers: {
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Opener-Policy': 'same-origin',
      },
    },

    // Optimize deps
    optimizeDeps: {
      include: [
        'three',
        'gsap',
        'zustand',
        '@react-three/fiber',
        '@react-three/drei',
        '@react-three/postprocessing',
      ],
      exclude: ['@belentani/*'],
      esbuildOptions: {
        target: 'es2022',
        supported: {
          'top-level-await': true,
        },
      },
    },

    // Experimentales
    experimental: {
      renderBuiltUrl(filename, { hostType }) {
        if (hostType === 'js') return { relative: true };
        return { relative: true };
      },
    },

    // Worker
    worker: {
      format: 'es',
      plugins: [glsl()],
    },

    // Define para build-time constants
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '0.1.0'),
      __APP_NAME__: JSON.stringify('bluesail-costa-brava'),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      __IS_DEV__: JSON.stringify(isDev),
      __IS_PROD__: JSON.stringify(isProduction),
      // Three.js version para feature detection
      __THREE_VERSION__: JSON.stringify('0.187.0'),
      // Performance budgets para runtime checks
      __PERF_BUDGETS__: JSON.stringify(PERFORMANCE_BUDGETS),
    },
  };
});