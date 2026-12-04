import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { LinhaMapa } from '../api/mapa';
import { StatusEstacao, StatusLinha } from '../api/types';

const mocks = vi.hoisted(() => ({
  markerRenderCount: 0,
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: ReactNode }) => (
    <div data-testid="map-container">{children}</div>
  ),
  TileLayer: () => null,
  Polyline: () => null,
  CircleMarker: () => null,
  Popup: () => null,
  Tooltip: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  useMap: () => ({
    getCenter: () => ({ lat: -8.0631, lng: -34.8711 }),
    getZoom: () => 12,
    flyTo: vi.fn(),
  }),
  Marker: ({
    children,
    eventHandlers,
  }: {
    children?: ReactNode;
    eventHandlers?: { click?: () => void };
  }) => {
    mocks.markerRenderCount += 1;
    return (
      <button type="button" onClick={() => eventHandlers?.click?.()}>
        {children}
      </button>
    );
  },
}));

import { MapaMetrorec } from './MapaMetrorec';

const LINHAS_MOCK: LinhaMapa[] = [
  {
    id: 2,
    nome: 'Linha Centro - Jaboatão',
    cor: '#f97316',
    status_efetivo: StatusLinha.NORMAL,
    sentidos: ['RECIFE', 'JABOATAO'],
    estacoes: [
      {
        id: 18,
        nome: 'Engenho Velho',
        latitude: -8.108018,
        longitude: -35.005161,
        linha_id: 2,
        status_efetivo: StatusEstacao.NORMAL,
      },
      {
        id: 19,
        nome: 'Jaboatão',
        latitude: -8.111132,
        longitude: -35.015257,
        linha_id: 2,
        status_efetivo: StatusEstacao.NORMAL,
      },
    ],
    trens: [],
  },
];

describe('MapaMetrorec — isolamento de re-renderização dos marcadores', () => {
  it('re-renderiza apenas as estações afetadas ao alterar estacaoSelecionadaId', () => {
    const onSelectEstacao = vi.fn();
    const onSelectTrem = vi.fn();
    mocks.markerRenderCount = 0;

    const { rerender } = render(
      <MapaMetrorec
        linhas={LINHAS_MOCK}
        linhaFiltroId={null}
        estacaoSelecionadaId={null}
        userCoords={null}
        centroFoco={null}
        onSelectEstacao={onSelectEstacao}
        onSelectTrem={onSelectTrem}
      />,
    );

    expect(mocks.markerRenderCount).toBe(2);

    fireEvent.click(screen.getByRole('button', { name: /jaboatão/i }));
    expect(onSelectEstacao).toHaveBeenCalledTimes(1);

    mocks.markerRenderCount = 0;

    rerender(
      <MapaMetrorec
        linhas={LINHAS_MOCK}
        linhaFiltroId={null}
        estacaoSelecionadaId={19}
        userCoords={null}
        centroFoco={[-8.111132, -35.015257]}
        focoTrigger={1}
        onSelectEstacao={onSelectEstacao}
        onSelectTrem={onSelectTrem}
      />,
    );

    expect(mocks.markerRenderCount).toBe(1);
  });
});
