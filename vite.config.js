/* ==========================================================================
   Bluesail Costa Brava - Vite Configuration
   Production-optimized with PWA, code splitting, performance monitoring
   ========================================================================== */

import { defineConfig } from 'vite';
import { resolve } from 'path';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';
import compression from 'vite-plugin-compression';

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';

  return {
    root: './src',
    publicDir: '../public',
    build: {
      outDir: '../dist',
      emptyOutDir: true,
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: isProd,
          drop_debugger: isProd,
          pure_funcs: isProd ? ['console.log', 'console.debug', 'console.info'] : [],
          passes: 2,
        },
        mangle: {
          safari10: true,
        },
        format: {
          comments: false,
        },
      },
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'src/index.html'),
        },
        output: {
          entryFileNames: 'assets/js/[name]-[hash].js',
          chunkFileNames: 'assets/js/[name]-[hash].js',
          assetFileNames: (assetInfo) => {
            const info = assetInfo.name.split('.');
            const ext = info[info.length - 1];
            if (/\.(css)$/.test(assetInfo.name)) {
              return `assets/css/[name]-[hash].${ext}`;
            }
            if (/\.(png|jpe?g|gif|svg|webp|avif)$/.test(assetInfo.name)) {
              return `assets/img/[name]-[hash].${ext}`;
            }
            if (/\.(woff2?|eot|ttf|otf)$/.test(assetInfo.name)) {
              return `assets/fonts/[name]-[hash].${ext}`;
            }
            return `assets/[name]-[hash].${ext}`;
          },
          // Manual chunk splitting for optimal caching
          manualChunks: (id) => {
            // Three.js core - loaded lazily
            if (id.includes('node_modules/three')) {
              if (id.includes('/examples/jsm/')) {
                return 'vendor-three-addons';
              }
              return 'vendor-three-core';
            }
            // GSAP - only loaded when animations needed
            if (id.includes('node_modules/gsap')) {
              return 'vendor-gsap';
            }
            // IDB - small, can stay in vendor
            if (id.includes('node_modules/idb')) {
              return 'vendor-utils';
            }
          },
        },
        // Externalize large libraries that load from CDN
        external: [],
      },
      cssCodeSplit: true,
      cssMinify: true,
      sourcemap: isProd ? 'hidden' : true,
      reportCompressedSize: true,
      // Performance budgets
      chunkSizeWarningLimit: 100, // KB
      modulePreload: {
        polyfill: true,
      },
    },
    server: {
      port: 3000,
      open: true,
      headers: {
        'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://wa.me https://maps.google.com https://api.fareharbor.com https://api.helisocode.com; frame-src 'self' https://fareharbor.com https://helisocode.com;",
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self), payment=()',
      },
    },
    optimizeDeps: {
      include: ['three', 'gsap', 'idb'],
      exclude: [],
    },
    plugins: [
      // PWA Support
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icons/icon.svg', 'icons/icon-192x192.png'],
        manifest: {
          name: 'Bluesail Costa Brava',
          short_name: 'Bluesail',
          description: 'Catamaran tours, private charters & VIP boat parties on Costa Brava',
          theme_color: '#0E7490',
          background_color: '#F8F6F1',
          display: 'standalone',
          orientation: 'portrait-primary',
          scope: '/',
          start_url: '/',
          icons: [
            {
              src: '/icons/icon-72x72.png',
              sizes: '72x72',
              type: 'image/png',
              purpose: 'maskable any',
            },
            {
              src: '/icons/icon-96x96.png',
              sizes: '96x96',
              type: 'image/png',
              purpose: 'maskable any',
            },
            {
              src: '/icons/icon-128x128.png',
              sizes: '128x128',
              type: 'image/png',
              purpose: 'maskable any',
            },
            {
              src: '/icons/icon-144x144.png',
              sizes: '144x144',
              type: 'image/png',
              purpose: 'maskable any',
            },
            {
              src: '/icons/icon-152x152.png',
              sizes: '152x152',
              type: 'image/png',
              purpose: 'maskable any',
            },
            {
              src: '/icons/icon-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable any',
            },
            {
              src: '/icons/icon-384x384.png',
              sizes: '384x384',
              type: 'image/png',
              purpose: 'maskable any',
            },
            {
              src: '/icons/icon-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable any',
            },
          ],
          categories: ['travel', 'entertainment', 'lifestyle'],
          screenshots: [],
          shortcuts: [
            {
              name: 'Book Catamaran Tour',
              short_name: 'Book Tour',
              description: 'Book a shared catamaran tour',
              url: '/#configurator',
              icons: [{ src: '/icons/shortcut-book-96x96.png', sizes: '96x96' }],
            },
            {
              name: 'VIP Charter',
              short_name: 'VIP',
              description: 'Private charter booking',
              url: '/#configurator?brand=despedidas',
              icons: [{ src: '/icons/shortcut-vip-96x96.png', sizes: '96x96' }],
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,json,txt}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/maps\.google\.com\/.*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'maps-cache',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                networkTimeoutSeconds: 10,
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/wa\.me\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/api\.(fareharbor|helisocode)\.com\/.*/i,
              handler: 'NetworkOnly',
            },
          ],
          // Skip waiting for immediate activation
          skipWaiting: true,
          clientsClaim: true,
        },
      }),

      // Gzip/Brotli compression
      compression({
        algorithm: 'gzip',
        ext: '.gz',
        threshold: 1024,
        deleteOriginFile: false,
      }),
      compression({
        algorithm: 'brotliCompress',
        ext: '.br',
        threshold: 1024,
        deleteOriginFile: false,
      }),

      // Bundle analyzer (run with ANALYZE=true)
      isProd && process.env.ANALYZE && visualizer({
        filename: '../dist/stats.html',
        open: false,
        gzipSize: true,
        brotliSize: true,
      }),
    ],
    // Experimental features for performance
    experimental: {
      renderBuiltUrl: (filename) => `/${filename}`,
    },
    // CSS optimization
    css: {
      devSourcemap: true,
      postcss: {
        plugins: [],
      },
    },
    // Define globals for feature flags
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '2.0.0'),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      __DEV__: !isProd,
    },
  };
});
