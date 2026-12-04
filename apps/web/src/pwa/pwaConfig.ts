import type { VitePWAOptions } from 'vite-plugin-pwa';

const TRINTA_DIAS_SEGUNDOS = 30 * 24 * 60 * 60;
const UM_DIA_SEGUNDOS = 24 * 60 * 60;

export function criarOpcoesPwa(): Partial<VitePWAOptions> {
  return {
    registerType: 'prompt',
    includeAssets: [
      'sinaleiro-logo.svg',
      'sinaleiro-logo.png',
      'pwa-192x192.png',
      'pwa-512x512.png',
      'pwa-maskable-512x512.png',
    ],
    manifest: {
      name: 'Sinaleiro — Metrô do Recife em Tempo Real',
      short_name: 'Sinaleiro',
      description:
        'Monitoramento colaborativo em tempo real das estações, linhas e trens do Metrô do Recife (Metrorec).',
      lang: 'pt-BR',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      theme_color: '#0f172a',
      background_color: '#0f172a',
      icons: [
        {
          src: '/sinaleiro-logo.svg',
          sizes: 'any',
          type: 'image/svg+xml',
          purpose: 'any',
        },
        {
          src: '/pwa-192x192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: '/pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: '/pwa-maskable-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      cleanupOutdatedCaches: true,
      navigateFallback: '/index.html',
      navigateFallbackDenylist: [
        /^\/(?:api\/)?v1\//,
        /^\/(?:api\/)?health/,
        /^\/(?:api\/)?docs/,
      ],
      runtimeCaching: [
        {
          urlPattern: ({ url }) =>
            url.hostname.endsWith('tile.openstreetmap.org'),
          handler: 'CacheFirst',
          options: {
            cacheName: 'osm-tiles-cache',
            expiration: {
              maxEntries: 500,
              maxAgeSeconds: TRINTA_DIAS_SEGUNDOS,
            },
            cacheableResponse: {
              statuses: [0, 200],
            },
          },
        },
        {
          urlPattern: ({ url, request }) => {
            if (request.method !== 'GET') return false;
            if (url.pathname.endsWith('/mapa/stream')) return false;
            return /^\/(?:api\/)?v1\/(?:mapa|estacoes|linhas|reportes|trens)(?:\/|$)/.test(
              url.pathname,
            );
          },
          handler: 'NetworkFirst',
          options: {
            cacheName: 'sinaleiro-api-cache',
            networkTimeoutSeconds: 4,
            expiration: {
              maxEntries: 60,
              maxAgeSeconds: UM_DIA_SEGUNDOS,
            },
            cacheableResponse: {
              statuses: [0, 200],
            },
          },
        },
      ],
    },
  };
}
