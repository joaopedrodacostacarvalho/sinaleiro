import { useEffect, useState } from 'react';
import L from 'leaflet';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import {
  Box,
  Button,
  Divider,
  Paper,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type { EstacaoMapa, LinhaMapa, TremMapa } from '../api/mapa';
import { StatusEstacao } from '../api/types';
import {
  getVisualEstacao,
  getVisualTrem,
  VISUAL_STATUS_ESTACAO,
} from '../constants/statusVisual';
import { ExpandLess, ExpandMore, InfoOutlined } from '@mui/icons-material';

const CENTRO_RECIFE: [number, number] = [-8.0631, -34.8711];

const ESTACOES_TRONCO_CENTRO = new Set([
  'Recife',
  'Joana Bezerra',
  'Afogados',
  'Ipiranga',
  'Mangueira',
  'Santa Luzia',
  'Edgar Werneck',
  'Barro',
  'Tejipió',
  'Coqueiral',
]);

const ESTACOES_INTEGRACAO_SUL = new Set(['Recife', 'Joana Bezerra']);

const SIGLAS_ESTACOES: Record<string, string> = {
  Recife: 'REC',
  Joana: 'JOA',
  'Joana Bezerra': 'JOA',
  Afogados: 'AFG',
  Ipiranga: 'IPG',
  Mangueira: 'MNG',
  'Santa Luzia': 'STL',
  Werneck: 'WRK',
  'Edgar Werneck': 'WRK',
  Barro: 'BAR',
  Tejipió: 'TEJ',
  Coqueiral: 'COQ',
  'Alto do Céu': 'ALC',
  Curado: 'CUR',
  Rodoviária: 'ROD',
  Cosme: 'CSM',
  'Cosme e Damião': 'CSM',
  Camaragibe: 'CAM',
  Cavaleiro: 'CAV',
  Floriano: 'FLR',
  'Engenho Velho': 'ENG',
  Jaboatão: 'JAB',
  Imbiribeira: 'IMB',
  'Largo da Paz': 'LGP',
  'Antônio Falcão': 'ATF',
  Shopping: 'SHP',
  Tancredo: 'TNC',
  'Tancredo Neves': 'TNC',
  Aeroporto: 'AER',
  'Porta Larga': 'PTL',
  'Monte dos Guararapes': 'MTG',
  Prazeres: 'PRZ',
  'Cajueiro Seco': 'CAJ',
  Cabo: 'CAB',
};

const LABEL_SENTIDO_CURTO: Record<string, string> = {
  RECIFE: 'Recife',
  CAMARAGIBE: 'Camaragibe',
  JABOATAO: 'Jaboatão',
  CAJUEIRO_SECO: 'Cajueiro Seco',
  CABO: 'Cabo',
  SOTAVE: 'Sotave',
};

function resolverCorLinha(linha: LinhaMapa): string {
  if (linha.cor && linha.cor.startsWith('#')) return linha.cor;
  const lower = linha.nome.toLowerCase();
  if (lower.includes('jaboatão') || lower.includes('jaboatao')) return '#f97316';
  if (lower.includes('camaragibe') || lower.includes('centro')) return '#dc2626';
  if (lower.includes('sul')) return '#2563eb';
  if (lower.includes('cabo')) return '#059669';
  if (lower.includes('curado')) return '#0d9488';
  return '#2563eb';
}

function getInfoBaldeacao(nome: string): { secundaria: string; destino: string } | null {
  const norm = nome.trim().toLowerCase();
  if (norm === 'recife' || norm.includes('joana bezerra')) {
    return { secundaria: '#2563eb', destino: 'Integração Centro / Sul' };
  }
  if (norm.includes('coqueiral')) {
    return { secundaria: '#f97316', destino: 'Bifurcação Camaragibe / Jaboatão' };
  }
  if (norm === 'curado') {
    return { secundaria: '#0d9488', destino: 'Integração Centro / VLT Curado' };
  }
  if (norm.includes('cajueiro seco')) {
    return { secundaria: '#059669', destino: 'Integração Sul / VLT Cabo' };
  }
  return null;
}

function obterSiglaEstacao(nome: string): string {
  if (SIGLAS_ESTACOES[nome]) return SIGLAS_ESTACOES[nome];
  const limpa = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z\s]/g, '')
    .trim();
  const palavras = limpa.split(/\s+/);
  if (palavras.length >= 3) {
    return (palavras[0][0] + palavras[1][0] + palavras[2][0]).toUpperCase();
  }
  return limpa.slice(0, 3).toUpperCase() || 'EST';
}

function isCoordValida(lat: unknown, lng: unknown): boolean {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return Number.isFinite(nLat) && Number.isFinite(nLng) && (nLat !== 0 || nLng !== 0);
}

function ordenarEstacoesTrilho(estacoes: EstacaoMapa[], nomeLinha: string): EstacaoMapa[] {
  const temOrdem = estacoes.some((e) => typeof e.ordem === 'number' && e.ordem > 0);
  if (temOrdem) {
    return [...estacoes].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  }

  const lower = nomeLinha.toLowerCase();
  const isNorteSul = lower.includes('sul') || lower.includes('cabo');
  return [...estacoes].sort((a, b) =>
    isNorteSul
      ? Number(b.latitude) - Number(a.latitude)
      : Number(b.longitude) - Number(a.longitude),
  );
}

const SIGLAS_SENTIDO_TREM: Record<string, string> = {
  RECIFE: 'REC',
  CAMARAGIBE: 'CAM',
  JABOATAO: 'JAB',
  CAJUEIRO_SECO: 'CAJ',
  CABO: 'CAB',
  SOTAVE: 'SOT',
};

const BADGE_STATUS_ESTACAO: Record<
  string,
  { simbolo: string; textoCurto: string; bg: string; fg: string; mostrarEtiqueta: boolean }
> = {
  NORMAL: {
    simbolo: '✓',
    textoCurto: 'NORMAL',
    bg: '#15803d',
    fg: '#ffffff',
    mostrarEtiqueta: false,
  },
  ATENCAO: {
    simbolo: '!',
    textoCurto: 'ATENÇÃO',
    bg: '#b45309',
    fg: '#ffffff',
    mostrarEtiqueta: true,
  },
  LOTADA: {
    simbolo: '≡',
    textoCurto: 'LOTADA',
    bg: '#c2410c',
    fg: '#ffffff',
    mostrarEtiqueta: true,
  },
  PARALISADA: {
    simbolo: '‖',
    textoCurto: 'PARADA',
    bg: '#b91c1c',
    fg: '#ffffff',
    mostrarEtiqueta: true,
  },
  FECHADA: {
    simbolo: '✕',
    textoCurto: 'FECHADA',
    bg: '#334155',
    fg: '#ffffff',
    mostrarEtiqueta: true,
  },
};

const BADGE_STATUS_TREM: Record<
  string,
  { simbolo: string; textoCurto: string; bg: string; fg: string }
> = {
  NORMAL: {
    simbolo: '✓',
    textoCurto: 'NORMAL',
    bg: '#15803d',
    fg: '#ffffff',
  },
  ATENCAO: {
    simbolo: '!',
    textoCurto: 'LENTO',
    bg: '#b45309',
    fg: '#ffffff',
  },
  LOTADO: {
    simbolo: '≡',
    textoCurto: 'LOTADO',
    bg: '#c2410c',
    fg: '#ffffff',
  },
  PARADO: {
    simbolo: '‖',
    textoCurto: 'PARADO',
    bg: '#b91c1c',
    fg: '#ffffff',
  },
  AVARIA: {
    simbolo: '✕',
    textoCurto: 'AVARIA',
    bg: '#7f1d1d',
    fg: '#ffffff',
  },
};

function criarIconeEstacao(
  estacao: EstacaoMapa,
  corLinha: string,
  selecionada: boolean,
): L.DivIcon {
  const statusKey = String(estacao.status_efetivo ?? 'NORMAL').toUpperCase();
  const badge = BADGE_STATUS_ESTACAO[statusKey] ?? BADGE_STATUS_ESTACAO.NORMAL;
  const sigla = obterSiglaEstacao(estacao.nome);
  const baldeacao = getInfoBaldeacao(estacao.nome);
  const escala = selecionada ? 'scale(1.12)' : 'scale(1)';

  const borda = selecionada ? '2.5px solid #0f172a' : '2px solid #ffffff';
  const sombraAnel = baldeacao
    ? `0 0 0 2.5px ${baldeacao.secundaria}, 0 3px 8px rgba(15, 23, 42, 0.45)`
    : '0 2px 6px rgba(15, 23, 42, 0.35)';
  const fundoBadge = baldeacao
    ? `linear-gradient(135deg, ${corLinha} 52%, ${baldeacao.secundaria} 52%)`
    : corLinha;

  const alturaTotal = badge.mostrarEtiqueta ? 42 : 26;

  return L.divIcon({
    className: 'sinaleiro-station-marker',
    iconSize: [58, alturaTotal],
    iconAnchor: [29, 13],
    html: `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        transform: ${escala};
        transition: transform 0.15s ease;
        font-family: system-ui, -apple-system, sans-serif;
      ">
        <div style="
          position: relative;
          width: 48px;
          height: 24px;
          border-radius: 9999px;
          background: ${fundoBadge};
          border: ${borda};
          box-shadow: ${sombraAnel};
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          font-size: 10.5px;
          font-weight: 800;
          letter-spacing: 0.4px;
        ">
          ${sigla}
          <span style="
            position: absolute;
            top: -5px;
            right: -5px;
            width: 15px;
            height: 15px;
            border-radius: 9999px;
            background: ${badge.bg};
            color: ${badge.fg};
            border: 1.5px solid #ffffff;
            box-shadow: 0 1px 3px rgba(0,0,0,0.45);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 9px;
            font-weight: 900;
            line-height: 1;
          ">${badge.simbolo}</span>
        </div>
        ${badge.mostrarEtiqueta
        ? `<span style="
                margin-top: 2px;
                padding: 1px 5px;
                border-radius: 4px;
                background: ${badge.bg};
                color: ${badge.fg};
                border: 1px solid #ffffff;
                font-size: 8.5px;
                font-weight: 800;
                letter-spacing: 0.3px;
                line-height: 1.15;
                white-space: nowrap;
                box-shadow: 0 1px 4px rgba(15, 23, 42, 0.45);
              ">${badge.textoCurto}</span>`
        : ''
      }
      </div>
    `,
  });
}

function criarIconeTrem(trem: TremMapa, selecionado: boolean): L.DivIcon {
  const statusKey = String(trem.status_efetivo ?? 'NORMAL').toUpperCase();
  const badge = BADGE_STATUS_TREM[statusKey] ?? BADGE_STATUS_TREM.NORMAL;
  const sentidoKey = String(trem.sentido ?? '').toUpperCase();
  const siglaDestino = SIGLAS_SENTIDO_TREM[sentidoKey] ?? sentidoKey.slice(0, 3);
  const escala = selecionado ? 'scale(1.12)' : 'scale(1)';

  return L.divIcon({
    className: 'sinaleiro-train-marker',
    iconSize: [96, 36],
    // Flutua limpo acima do marcador da estação com ponteiro apontando para baixo
    iconAnchor: [48, 52],
    html: `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        transform: ${escala};
        transition: transform 0.15s ease;
        font-family: system-ui, -apple-system, sans-serif;
      ">
        <div style="
          display: inline-flex;
          align-items: center;
          gap: 4px;
          height: 26px;
          padding: 0 7px;
          border-radius: 8px;
          background: #0f172a;
          border: 2px solid ${badge.bg};
          color: #ffffff;
          box-shadow: 0 4px 10px rgba(15, 23, 42, 0.55);
          white-space: nowrap;
        ">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0;">
            <path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h2l2-2h4l2 2h2v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-7H6V6h5v4zm5.5 7c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-7h-5V6h5v4z"/>
          </svg>
          <span style="
            font-size: 9.5px;
            font-weight: 800;
            color: #e2e8f0;
            letter-spacing: 0.2px;
          ">→${siglaDestino}</span>
          <span style="
            padding: 1px 4px;
            border-radius: 4px;
            background: ${badge.bg};
            color: ${badge.fg};
            font-size: 8.5px;
            font-weight: 900;
            letter-spacing: 0.3px;
            line-height: 1.2;
          ">${badge.simbolo} ${badge.textoCurto}</span>
        </div>
        <div style="
          width: 0;
          height: 0;
          border-left: 5px solid transparent;
          border-right: 5px solid transparent;
          border-top: 6px solid ${badge.bg};
          margin-top: -1px;
        "></div>
      </div>
    `,
  });
}

function ControladorCamera({ centro }: { centro: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (centro && isCoordValida(centro[0], centro[1])) {
      map.flyTo(centro, 14, { duration: 0.8 });
    }
  }, [centro, map]);
  return null;
}

interface MapaMetrorecProps {
  linhas: LinhaMapa[];
  linhaFiltroId: number | null;
  estacaoSelecionadaId: number | null;
  tremSelecionadoId?: string | null;
  userCoords: { lat: number; lng: number } | null;
  centroFoco: [number, number] | null;
  onSelectEstacao: (estacao: EstacaoMapa, linha: LinhaMapa) => void;
  onSelectTrem: (trem: TremMapa, linha: LinhaMapa) => void;
}

export function MapaMetrorec({
  linhas,
  linhaFiltroId,
  estacaoSelecionadaId,
  tremSelecionadoId = null,
  userCoords,
  centroFoco,
  onSelectEstacao,
  onSelectTrem,
}: MapaMetrorecProps) {
  const linhasVisiveis = (
    linhaFiltroId ? linhas.filter((l) => l.id === linhaFiltroId) : linhas
  ).filter(Boolean);

  const todasEstacoes = linhas.flatMap((l) => l.estacoes ?? []);
  const estacaoJoanaBezerra = todasEstacoes.find((e) =>
    e.nome.toLowerCase().includes('joana bezerra'),
  );
  const estacaoCoqueiral = todasEstacoes.find((e) =>
    e.nome.toLowerCase().includes('coqueiral'),
  );
  const estacaoCurado = todasEstacoes.find((e) => e.nome.trim().toLowerCase() === 'curado');
  const estacaoCajueiroSeco = todasEstacoes.find((e) =>
    e.nome.toLowerCase().includes('cajueiro seco'),
  );

  // Estações compartilhadas exibidas apenas quando uma linha secundária está filtrada isoladamente
  const estacoesCompartilhadasFiltro: EstacaoMapa[] = (() => {
    if (!linhaFiltroId || linhasVisiveis.length !== 1) return [];
    const linhaFiltrada = linhasVisiveis[0];
    const lower = linhaFiltrada.nome.toLowerCase();
    const idsJaNaLinha = new Set((linhaFiltrada.estacoes ?? []).map((e) => e.id));

    if (lower.includes('jaboatão') || lower.includes('jaboatao')) {
      return todasEstacoes.filter(
        (e) => ESTACOES_TRONCO_CENTRO.has(e.nome) && !idsJaNaLinha.has(e.id),
      );
    }
    if (lower.includes('sul')) {
      return todasEstacoes.filter(
        (e) => ESTACOES_INTEGRACAO_SUL.has(e.nome) && !idsJaNaLinha.has(e.id),
      );
    }
    if (lower.includes('cabo') && estacaoCajueiroSeco && !idsJaNaLinha.has(estacaoCajueiroSeco.id)) {
      return [estacaoCajueiroSeco];
    }
    if (lower.includes('curado') && estacaoCurado && !idsJaNaLinha.has(estacaoCurado.id)) {
      return [estacaoCurado];
    }
    return [];
  })();

  const legendaLinhas = [
    { nome: 'Centro · Camaragibe', cor: '#dc2626' },
    { nome: 'Centro · Jaboatão', cor: '#f97316' },
    { nome: 'Linha Sul', cor: '#2563eb' },
    { nome: 'VLT · Cabo / Curado', cor: '#059669' },
  ];

  const legendaStatus: StatusEstacao[] = [
    StatusEstacao.NORMAL,
    StatusEstacao.ATENCAO,
    StatusEstacao.LOTADA,
    StatusEstacao.PARALISADA,
    StatusEstacao.FECHADA,
  ];

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [legendaExpandidaMobile, setLegendaExpandidaMobile] = useState(false);
  const mostrarLegendaCompleta = !isMobile || legendaExpandidaMobile;

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100%' }}>
      <MapContainer
        center={CENTRO_RECIFE}
        zoom={12}
        style={{ width: '100%', height: '100%' }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ControladorCamera centro={centroFoco} />

        {userCoords && isCoordValida(userCoords.lat, userCoords.lng) && (
          <CircleMarker
            center={[userCoords.lat, userCoords.lng]}
            radius={8}
            pathOptions={{
              color: '#2563eb',
              fillColor: '#3b82f6',
              fillOpacity: 0.9,
              weight: 3,
            }}
          >
            <Popup>Sua localização atual</Popup>
          </CircleMarker>
        )}

        {linhasVisiveis.map((linha) => {
          const estacoesBase = [...(linha.estacoes ?? []), ...estacoesCompartilhadasFiltro].filter(
            (e) => isCoordValida(e.latitude, e.longitude),
          );
          const estacoesOrdenadas = ordenarEstacoesTrilho(estacoesBase, linha.nome);

          const pontosLinha: [number, number][] = estacoesOrdenadas.map((e) => [
            Number(e.latitude),
            Number(e.longitude),
          ]);

          const lower = linha.nome.toLowerCase();

          // Liga Linha Sul diretamente a Joana Bezerra quando exibindo todas as linhas
          if (
            lower.includes('sul') &&
            estacaoJoanaBezerra &&
            isCoordValida(estacaoJoanaBezerra.latitude, estacaoJoanaBezerra.longitude) &&
            !estacoesOrdenadas.some((e) => e.id === estacaoJoanaBezerra.id)
          ) {
            pontosLinha.unshift([
              Number(estacaoJoanaBezerra.latitude),
              Number(estacaoJoanaBezerra.longitude),
            ]);
          }

          // Conecta Ramal Jaboatão em Coqueiral quando exibindo todas as linhas
          if (
            (lower.includes('jaboatão') || lower.includes('jaboatao')) &&
            estacaoCoqueiral &&
            isCoordValida(estacaoCoqueiral.latitude, estacaoCoqueiral.longitude) &&
            !estacoesOrdenadas.some((e) => e.id === estacaoCoqueiral.id)
          ) {
            pontosLinha.unshift([
              Number(estacaoCoqueiral.latitude),
              Number(estacaoCoqueiral.longitude),
            ]);
          }

          // Conecta VLT Curado na estação Curado
          if (
            lower.includes('curado') &&
            estacaoCurado &&
            isCoordValida(estacaoCurado.latitude, estacaoCurado.longitude) &&
            !estacoesOrdenadas.some((e) => e.id === estacaoCurado.id)
          ) {
            pontosLinha.unshift([
              Number(estacaoCurado.latitude),
              Number(estacaoCurado.longitude),
            ]);
          }

          // Conecta VLT Cabo na estação Cajueiro Seco
          if (
            lower.includes('cabo') &&
            estacaoCajueiroSeco &&
            isCoordValida(estacaoCajueiroSeco.latitude, estacaoCajueiroSeco.longitude) &&
            !estacoesOrdenadas.some((e) => e.id === estacaoCajueiroSeco.id)
          ) {
            pontosLinha.unshift([
              Number(estacaoCajueiroSeco.latitude),
              Number(estacaoCajueiroSeco.longitude),
            ]);
          }

          const corTrilho = resolverCorLinha(linha);

          return (
            <div key={linha.id}>
              {pontosLinha.length > 1 && (
                <>
                  <Polyline
                    positions={pontosLinha}
                    pathOptions={{ color: '#ffffff', weight: 9, opacity: 0.95 }}
                  />
                  <Polyline
                    positions={pontosLinha}
                    pathOptions={{ color: corTrilho, weight: 5, opacity: 0.95 }}
                  />
                </>
              )}

              {estacoesOrdenadas.map((estacao) => {
                const visual = getVisualEstacao(estacao.status_efetivo);
                const baldeacao = getInfoBaldeacao(estacao.nome);
                return (
                  <Marker
                    key={`${linha.id}-${estacao.id}`}
                    position={[Number(estacao.latitude), Number(estacao.longitude)]}
                    icon={criarIconeEstacao(
                      estacao,
                      corTrilho,
                      estacao.id === estacaoSelecionadaId,
                    )}
                    eventHandlers={{
                      click: () => onSelectEstacao(estacao, linha),
                    }}
                  >
                    <Tooltip direction="top" offset={[0, -10]}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: visual.color,
                            display: 'inline-block',
                          }}
                        />
                        <strong>{estacao.nome}</strong>
                        {baldeacao ? ` (${baldeacao.destino})` : ''} · {visual.shortLabel}
                      </span>
                    </Tooltip>
                  </Marker>
                );
              })}

              {(linha.trens ?? [])
                .map((trem) => {
                  if (isCoordValida(trem.latitude, trem.longitude)) {
                    return trem;
                  }
                  if (trem.estacao_atual_id != null) {
                    const estacaoRef = todasEstacoes.find(
                      (e) => e.id === trem.estacao_atual_id,
                    );
                    if (
                      estacaoRef &&
                      isCoordValida(estacaoRef.latitude, estacaoRef.longitude)
                    ) {
                      return {
                        ...trem,
                        latitude: estacaoRef.latitude,
                        longitude: estacaoRef.longitude,
                      };
                    }
                  }
                  return null;
                })
                .filter((t): t is TremMapa => t !== null)
                .map((trem) => {
                  const visualTrem = getVisualTrem(trem.status_efetivo);
                  const sentidoLabel =
                    LABEL_SENTIDO_CURTO[trem.sentido?.toUpperCase()] ?? trem.sentido;

                  return (
                    <Marker
                      key={trem.id}
                      position={[Number(trem.latitude), Number(trem.longitude)]}
                      zIndexOffset={650}
                      icon={criarIconeTrem(trem, trem.id === tremSelecionadoId)}
                      eventHandlers={{
                        click: () => onSelectTrem(trem, linha),
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -52]}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: visualTrem.color,
                              display: 'inline-block',
                            }}
                          />
                          <strong>
                            Trem {trem.id_vagao ? `(${trem.id_vagao})` : ''} → {sentidoLabel}
                          </strong>{' '}
                          · {visualTrem.shortLabel}
                        </span>
                      </Tooltip>
                    </Marker>
                  );
                })}
            </div>
          );
        })}
      </MapContainer>

      {/* Legenda flutuante compacta e colapsável no mobile */}
      <Paper
        elevation={3}
        sx={{
          position: 'absolute',
          left: 12,
          bottom: { xs: 84, sm: 20 },
          zIndex: 1000,
          px: 1.5,
          py: mostrarLegendaCompleta ? 1 : 0.5,
          borderRadius: 2.5,
          bgcolor: 'rgba(255, 255, 255, 0.94)',
          backdropFilter: 'blur(6px)',
          maxWidth: { xs: 230, sm: 255 },
        }}
      >
        {isMobile ? (
          <Button
            size="small"
            onClick={() => setLegendaExpandidaMobile((prev) => !prev)}
            startIcon={<InfoOutlined sx={{ fontSize: 16 }} />}
            endIcon={legendaExpandidaMobile ? <ExpandMore /> : <ExpandLess />}
            sx={{
              p: 0,
              minWidth: 0,
              fontSize: 11.5,
              fontWeight: 800,
              color: 'text.primary',
            }}
          >
            Legenda
          </Button>
        ) : (
          <Typography
            variant="caption"
            sx={{ fontWeight: 800, display: 'block', mb: 0.5, color: 'text.primary' }}
          >
            Linhas do Metrorec
          </Typography>
        )}

        {mostrarLegendaCompleta && (
          <>
            {isMobile && (
              <Typography
                variant="caption"
                sx={{ fontWeight: 800, display: 'block', mt: 0.5, mb: 0.4, color: 'text.primary' }}
              >
                Linhas do Metrorec
              </Typography>
            )}

            <Stack spacing={0.4} sx={{ mb: 0.75 }}>
              {legendaLinhas.map((item) => (
                <Stack key={item.nome} direction="row" sx={{ alignItems: 'center' }} spacing={1}>
                  <Box
                    sx={{
                      width: 14,
                      height: 4,
                      borderRadius: 1,
                      bgcolor: item.cor,
                      flexShrink: 0,
                    }}
                  />
                  <Typography variant="caption" sx={{ fontSize: 11, lineHeight: 1.2 }}>
                    {item.nome}
                  </Typography>
                </Stack>
              ))}
            </Stack>

            <Divider sx={{ my: 0.6 }} />

            <Typography
              variant="caption"
              sx={{ fontWeight: 800, display: 'block', mb: 0.5, color: 'text.primary' }}
            >
              Status (Estações e Trens)
            </Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 0.5,
              }}
            >
              {legendaStatus.map((st) => {
                const cfg = VISUAL_STATUS_ESTACAO[st];
                const badge = BADGE_STATUS_ESTACAO[st] ?? BADGE_STATUS_ESTACAO.NORMAL;
                return (
                  <Stack key={st} direction="row" sx={{ alignItems: 'center' }} spacing={0.6}>
                    <Box
                      component="span"
                      sx={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        bgcolor: badge.bg,
                        color: badge.fg,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 8.5,
                        fontWeight: 900,
                        lineHeight: 1,
                        flexShrink: 0,
                      }}
                    >
                      {badge.simbolo}
                    </Box>
                    <Typography variant="caption" sx={{ fontSize: 10.5, lineHeight: 1.2 }}>
                      {cfg.shortLabel}
                    </Typography>
                  </Stack>
                );
              })}
            </Box>

            <Divider sx={{ my: 0.6 }} />

            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  px: 0.6,
                  py: 0.2,
                  borderRadius: 1,
                  bgcolor: '#0f172a',
                  color: '#ffffff',
                  fontSize: 9.5,
                  fontWeight: 800,
                  letterSpacing: 0.2,
                  flexShrink: 0,
                }}
              >
                Trem →REC
              </Box>
              <Typography variant="caption" sx={{ fontSize: 10, color: 'text.secondary', lineHeight: 1.2 }}>
                Sentido e condição do trem ativo
              </Typography>
            </Stack>
          </>
        )}
      </Paper>
    </Box>
  );
}
