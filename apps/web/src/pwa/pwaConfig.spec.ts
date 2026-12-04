import { describe, expect, it } from 'vitest';
import { criarOpcoesPwa } from './pwaConfig';

function testarUrlPattern(pattern: unknown, urlStr: string): boolean {
  if (typeof pattern !== 'function') return false;
  return Boolean(
    pattern({
      url: new URL(urlStr),
      request: new Request(urlStr),
      sameOrigin: false,
    }),
  );
}

describe('criarOpcoesPwa — Manifest e Estratégias Workbox', () => {
  const opcoes = criarOpcoesPwa();

  it('inclui apenas os logos oficiais e os ícones PWA no includeAssets', () => {
    expect(opcoes.includeAssets).toEqual([
      'sinaleiro-logo.svg',
      'sinaleiro-logo.png',
      'pwa-192x192.png',
      'pwa-512x512.png',
      'pwa-maskable-512x512.png',
    ]);
  });

  it('define o Web App Manifest standalone em pt-BR com ícones 192, 512 e maskable', () => {
    const manifest = opcoes.manifest;
    expect(manifest).toBeDefined();
    if (!manifest || typeof manifest === 'boolean') return;

    expect(manifest.name).toBe('Sinaleiro — Metrô do Recife em Tempo Real');
    expect(manifest.short_name).toBe('Sinaleiro');
    expect(manifest.lang).toBe('pt-BR');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.theme_color).toBe('#0f172a');
    expect(manifest.background_color).toBe('#0f172a');

    const icones = manifest.icons ?? [];
    expect(icones).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: '/sinaleiro-logo.svg',
          sizes: 'any',
          type: 'image/svg+xml',
        }),
        expect.objectContaining({
          src: '/pwa-192x192.png',
          sizes: '192x192',
          type: 'image/png',
        }),
        expect.objectContaining({
          src: '/pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png',
        }),
        expect.objectContaining({
          src: '/pwa-maskable-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        }),
      ]),
    );
  });

  it('protege rotas de API contra navigateFallback do SPA', () => {
    const denylist = opcoes.workbox?.navigateFallbackDenylist ?? [];
    expect(denylist.some((rx) => rx.test('/v1/mapa'))).toBe(true);
    expect(denylist.some((rx) => rx.test('/api/v1/mapa'))).toBe(true);
  });

  it('configura CacheFirst para tiles do OpenStreetMap (30 dias)', () => {
    const regras = opcoes.workbox?.runtimeCaching ?? [];
    const regraTiles = regras.find((r) =>
      testarUrlPattern(
        r.urlPattern,
        'https://tile.openstreetmap.org/14/6604/8558.png',
      ),
    );

    expect(regraTiles).toBeDefined();
    expect(regraTiles?.handler).toBe('CacheFirst');
    expect(regraTiles?.options?.expiration?.maxEntries).toBeGreaterThanOrEqual(300);
    expect(regraTiles?.options?.expiration?.maxAgeSeconds).toBe(30 * 24 * 60 * 60);
    expect(regraTiles?.options?.cacheableResponse?.statuses).toEqual([0, 200]);
  });

  it('configura NetworkFirst para dados do mapa/estações e exclui o stream SSE', () => {
    const regras = opcoes.workbox?.runtimeCaching ?? [];
    const buscarRegra = (urlStr: string) =>
      regras.find((r) => testarUrlPattern(r.urlPattern, urlStr));

    const regraMapa = buscarRegra('http://localhost:3000/v1/mapa');
    const regraEstacoes = buscarRegra('http://localhost:3000/v1/estacoes');
    const regraLinhas = buscarRegra('http://localhost:3000/v1/linhas');
    const regraStreamSse = buscarRegra('http://localhost:3000/v1/mapa/stream');

    expect(regraMapa?.handler).toBe('NetworkFirst');
    expect(regraEstacoes?.handler).toBe('NetworkFirst');
    expect(regraLinhas?.handler).toBe('NetworkFirst');
    expect(regraMapa?.options?.networkTimeoutSeconds).toBeLessThanOrEqual(5);
    expect(regraMapa?.options?.cacheableResponse?.statuses).toEqual([0, 200]);

    // Stream SSE nunca deve ser interceptado pelo Service Worker
    expect(regraStreamSse).toBeUndefined();
  });
});
