import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds and are available for PWA precaching.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        writeBundle(): void {
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          name: 'LightWalker Studio',
          short_name: 'LightWalker',
          description:
            'Interactive Fotona LightWalker dental laser software simulator with live TeGI tissue-effect visualization and teaching slide export.',
          theme_color: '#0f172a',
          background_color: '#0f172a',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/icons/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//, /^\/__\//],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
          globPatterns: [
            '**/*.{js,css,html,woff2}',
            'icons/*.png',
            'assets/gui/*.png',
            'src/assets/images/*.jpg',
            'assets/aistudio/fotona_logo_713e480c.png',
            'assets/aistudio/fotona-logo-hq__1__9895fd8f.jpeg',
            'assets/aistudio/icon_laser_*.png',
            'assets/aistudio/icon_hard_tissue_07179b33.png',
            'assets/aistudio/icon_soft_tissue_perio_3f2e97d6.png',
            'assets/aistudio/icon_oral_surgery_6e607463.png',
            'assets/aistudio/icon_aesthetic_00eee344.png',
            'assets/aistudio/icon_pbm_pain_management_cbb54c5e.png',
            'assets/aistudio/icon_expert_baf32f20.png',
            'assets/aistudio/icon_favourites_ca5f4ab1.png',
            'assets/aistudio/icon_r_sweeps_*.png',
            'assets/aistudio/lwfullR_9c1d74e4.txt',
            'assets/aistudio/lwmemcfg03_44fd7893.txt',
            'assets/aistudio/lwmemcfg01_8b1f03ae.txt',
            'assets/aistudio/lwfull_abcc60b4.txt',
            'assets/aistudio/lwrswp_f03989b3.txt',
          ],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-stylesheets',
                cacheableResponse: {
                  statuses: [0, 200],
                },
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                cacheableResponse: {
                  statuses: [0, 200],
                },
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
              },
            },
            {
              urlPattern: /\/(?:src\/)?assets\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'lightwalker-local-assets',
                cacheableResponse: {
                  statuses: [0, 200],
                },
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
              },
            },
            {
              urlPattern:
                /^https:\/\/(?:www\.googleapis\.com|accounts\.google\.com|firestore\.googleapis\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com)\/.*/i,
              handler: 'NetworkOnly',
            },
          ],
        },
        devOptions: {
          enabled: true,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
