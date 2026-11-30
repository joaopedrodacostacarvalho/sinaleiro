import type { EstacaoMapa, LinhaMapa, TremMapa } from '../../api/mapa';
import type { EstacaoProxima } from '../../api/types';

export const COORDS_ESTACAO_JABOATAO = {
  lat: -8.1114,
  lng: -35.0156,
} as const;

export const MOCK_ESTACAO_JABOATAO: EstacaoMapa = {
  id: 19,
  nome: 'Jaboatão',
  latitude: COORDS_ESTACAO_JABOATAO.lat,
  longitude: COORDS_ESTACAO_JABOATAO.lng,
  linha_id: 2,
  ordem: 14,
  sentidos_disponiveis: ['RECIFE', 'JABOATAO'],
  status_efetivo: 'NORMAL',
  confianca_efetiva: 0,
};

export const MOCK_ESTACAO_JABOATAO_PROXIMA: EstacaoProxima = {
  estacao: {
    id: MOCK_ESTACAO_JABOATAO.id,
    nome: MOCK_ESTACAO_JABOATAO.nome,
    latitude: MOCK_ESTACAO_JABOATAO.latitude,
    longitude: MOCK_ESTACAO_JABOATAO.longitude,
    linha_id: MOCK_ESTACAO_JABOATAO.linha_id,
  },
  distancia_metros: 12,
  na_estacao: false,
  fora_de_alcance: false
};

export const MOCK_TREM_JABOATAO: TremMapa = {
  id: '00000000-0000-4000-8000-000000000101',
  linha_id: 2,
  sentido: 'RECIFE',
  id_vagao: 'TUE-04',
  status_efetivo: 'LOTADO',
  latitude: COORDS_ESTACAO_JABOATAO.lat,
  longitude: COORDS_ESTACAO_JABOATAO.lng,
  estacao_atual_id: MOCK_ESTACAO_JABOATAO.id,
  ultimo_avistamento_em: new Date().toISOString(),
  confianca_efetiva: 30,
};

export const MOCK_LINHA_RAMAL_JABOATAO: LinhaMapa = {
  id: 2,
  nome: 'Linha Centro - Ramal Jaboatão',
  cor: '#f97316',
  status_efetivo: 'NORMAL',
  confianca_efetiva: 0,
  sentidos: ['RECIFE', 'JABOATAO'],
  estacoes: [MOCK_ESTACAO_JABOATAO],
  trens: [MOCK_TREM_JABOATAO],
};

/**
 * Helper para mockar `navigator.geolocation` em testes Vitest/Jest
 */
export function mockGeolocationJaboatao() {
  const position: GeolocationPosition = {
    coords: {
      latitude: COORDS_ESTACAO_JABOATAO.lat,
      longitude: COORDS_ESTACAO_JABOATAO.lng,
      accuracy: 15,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON() {
        return this;
      },
    },
    timestamp: Date.now(),
    toJSON() {
      return this;
    },
  };

  Object.defineProperty(globalThis.navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (success: PositionCallback) => success(position),
      watchPosition: (success: PositionCallback) => {
        success(position);
        return 1;
      },
      clearWatch: () => { },
    },
  });

  return position;
}
