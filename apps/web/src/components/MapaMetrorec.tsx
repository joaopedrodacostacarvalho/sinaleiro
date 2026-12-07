import { Fragment, memo, useEffect, useMemo, useRef } from 'react';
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
import { Box } from '@mui/material';
import type { EstacaoMapa, LinhaMapa, TremMapa } from '../api/mapa';
import { getVisualEstacao, getVisualTrem } from '../constants/statusVisual';
import { LegendaMapaMetrorec } from './mapa/LegendaMapaMetrorec';
import {
  calcularPontoMedioTrilho,
  calcularPosicaoTremNoTrilho,
  CENTRO_RECIFE,
  criarIconeAlertaLinha,
  criarIconeEstacao,
  criarIconeTrem,
  extrairSubtrechoViaSingela,
  formatarTempoRelativoTrem,
  getInfoBaldeacao,
  isCoordValida,
  LABEL_SENTIDO_CURTO,
  ordenarEstacoesTrilho,
  pertenceAoPercursoLinha,
  resolverCorLinha,
  resolverVisualStatusLinha,
} from './mapa/metrorecMapaConfig';

type DivIconInstance = ReturnType<typeof criarIconeEstacao>;
const cacheIcones = new Map<string, DivIconInstance>();

function obterIconeCacheado(
  chave: string,
  factory: () => DivIconInstance,
): DivIconInstance {
  const existente = cacheIcones.get(chave);
  if (existente) return existente;

  const criado = factory();
  if (cacheIcones.size > 300) {
    cacheIcones.clear();
  }
  cacheIcones.set(chave, criado);
  return criado;
}

const isDispositivoTouch =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

const PATH_BASE_BRANCA = { color: '#ffffff', weight: 9, opacity: 0.95 };
const PATH_USER_COORDS = {
  color: '#2563eb',
  fillColor: '#3b82f6',
  fillOpacity: 0.9,
  weight: 3,
};

function ControladorCamera({
  centro,
  focoTrigger = 0,
}: {
  centro: [number, number] | null;
  focoTrigger?: number;
}) {
  const map = useMap();
  const ultimoDestinoRef = useRef<string | null>(null);

  useEffect(() => {
    if (!centro || !isCoordValida(centro[0], centro[1])) return;

    const chave = `${centro[0].toFixed(6)},${centro[1].toFixed(6)}|${focoTrigger}`;
    if (ultimoDestinoRef.current === chave) return;
    ultimoDestinoRef.current = chave;

    const atual = map.getCenter();
    const jaNoAlvo =
      Math.abs(atual.lat - centro[0]) < 0.0001 &&
      Math.abs(atual.lng - centro[1]) < 0.0001 &&
      map.getZoom() === 14;

    if (jaNoAlvo) return;

    const rafId = requestAnimationFrame(() => {
      map.flyTo(centro, 14, { duration: 0.35, easeLinearity: 0.5 });
    });

    return () => cancelAnimationFrame(rafId);
  }, [centro, focoTrigger, map]);

  return null;
}

interface MarcadorEstacaoProps {
  estacao: EstacaoMapa;
  linha: LinhaMapa;
  corTrilho: string;
  selecionada: boolean;
  onSelectEstacao: (estacao: EstacaoMapa, linha: LinhaMapa) => void;
}

const MarcadorEstacaoMemo = memo(function MarcadorEstacaoMemo({
  estacao,
  linha,
  corTrilho,
  selecionada,
  onSelectEstacao,
}: MarcadorEstacaoProps) {
  const visual = getVisualEstacao(estacao.status_efetivo);
  const baldeacao = getInfoBaldeacao(estacao.nome);
  const chaveIconeEstacao = `est:${estacao.id}:${corTrilho}:${visual.color}:${selecionada ? 1 : 0}`;

  const eventHandlers = useMemo(
    () => ({
      click: () => onSelectEstacao(estacao, linha),
    }),
    [estacao, linha, onSelectEstacao],
  );

  return (
    <Marker
      position={[Number(estacao.latitude), Number(estacao.longitude)]}
      icon={obterIconeCacheado(chaveIconeEstacao, () =>
        criarIconeEstacao(estacao, corTrilho, selecionada),
      )}
      eventHandlers={eventHandlers}
    >
      {!isDispositivoTouch && (
        <Tooltip direction="top" offset={[0, -10]}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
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
      )}
    </Marker>
  );
});

interface MarcadorTremProps {
  trem: TremMapa;
  linha: LinhaMapa;
  posicao: [number, number];
  estacaoOrigem: EstacaoMapa | null;
  selecionado: boolean;
  onSelectTrem: (trem: TremMapa, linha: LinhaMapa) => void;
}

const MarcadorTremMemo = memo(function MarcadorTremMemo({
  trem,
  linha,
  posicao,
  estacaoOrigem,
  selecionado,
  onSelectTrem,
}: MarcadorTremProps) {
  const visualTrem = getVisualTrem(trem.status_efetivo);
  const sentidoLabel =
    LABEL_SENTIDO_CURTO[trem.sentido?.toUpperCase()] ?? trem.sentido;
  const statusObj =
    trem.status_efetivo && typeof trem.status_efetivo === 'object'
      ? (trem.status_efetivo as { atualizado_em?: string })
      : null;
  const tempoRelativo = formatarTempoRelativoTrem(
    trem.ultimo_avistamento_em ?? statusObj?.atualizado_em,
  );
  const chaveIconeTrem = `trem:${trem.id}:${visualTrem.color}:${trem.sentido}:${trem.id_vagao ?? ''}:${estacaoOrigem?.nome ?? ''}:${selecionado ? 1 : 0}`;

  const eventHandlers = useMemo(
    () => ({
      click: () => onSelectTrem(trem, linha),
    }),
    [linha, onSelectTrem, trem],
  );

  return (
    <Marker
      position={posicao}
      zIndexOffset={650}
      icon={obterIconeCacheado(chaveIconeTrem, () =>
        criarIconeTrem(trem, selecionado, estacaoOrigem?.nome),
      )}
      eventHandlers={eventHandlers}
    >
      {!isDispositivoTouch && (
        <Tooltip direction="top" offset={[0, -56]}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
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
              Metrô {trem.id_vagao ? `Nº ${trem.id_vagao}` : ''} → {sentidoLabel}
            </strong>{' '}
            · {visualTrem.shortLabel}
            {estacaoOrigem
              ? ` (${estacaoOrigem.nome} · ${tempoRelativo})`
              : ` (${tempoRelativo})`}
          </span>
        </Tooltip>
      )}
    </Marker>
  );
});

interface MapaMetrorecProps {
  linhas: LinhaMapa[];
  linhaFiltroId: number | null;
  estacaoSelecionadaId: number | null;
  tremSelecionadoId?: string | null;
  userCoords: { lat: number; lng: number } | null;
  centroFoco: [number, number] | null;
  focoTrigger?: number;
  onSelectEstacao: (estacao: EstacaoMapa, linha: LinhaMapa) => void;
  onSelectTrem: (trem: TremMapa, linha: LinhaMapa) => void;
}

export const MapaMetrorec = memo(function MapaMetrorec({
  linhas,
  linhaFiltroId,
  estacaoSelecionadaId,
  tremSelecionadoId = null,
  userCoords,
  centroFoco,
  focoTrigger = 0,
  onSelectEstacao,
  onSelectTrem,
}: MapaMetrorecProps) {
  const linhasPreparadas = useMemo(() => {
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
    const estacaoCurado = todasEstacoes.find(
      (e) => e.nome.trim().toLowerCase() === 'curado',
    );
    const estacaoCajueiroSeco = todasEstacoes.find((e) =>
      e.nome.toLowerCase().includes('cajueiro seco'),
    );

    const estacoesCompartilhadasFiltro: EstacaoMapa[] = (() => {
      if (!linhaFiltroId || linhasVisiveis.length !== 1) return [];
      const linhaFiltrada = linhasVisiveis[0];
      const idsJaNaLinha = new Set(
        (linhaFiltrada.estacoes ?? []).map((e) => e.id),
      );

      return todasEstacoes.filter(
        (e) =>
          !idsJaNaLinha.has(e.id) &&
          pertenceAoPercursoLinha(e, linhaFiltrada.nome),
      );
    })();

    return linhasVisiveis.map((linha) => {
      const estacoesBase = [
        ...(linha.estacoes ?? []),
        ...estacoesCompartilhadasFiltro,
      ].filter((e) => isCoordValida(e.latitude, e.longitude));
      const estacoesOrdenadas = ordenarEstacoesTrilho(estacoesBase, linha.nome);

      const pontosLinha: [number, number][] = estacoesOrdenadas.map((e) => [
        Number(e.latitude),
        Number(e.longitude),
      ]);

      const lower = linha.nome.toLowerCase();

      const estacoesParaTrecho = (() => {
        const mapaIds = new Map<number, EstacaoMapa>();
        for (const e of estacoesOrdenadas) mapaIds.set(e.id, e);
        for (const e of todasEstacoes) {
          if (
            isCoordValida(e.latitude, e.longitude) &&
            pertenceAoPercursoLinha(e, linha.nome)
          ) {
            mapaIds.set(e.id, e);
          }
        }
        return ordenarEstacoesTrilho(Array.from(mapaIds.values()), linha.nome);
      })();

      if (
        lower.includes('sul') &&
        estacaoJoanaBezerra &&
        isCoordValida(
          estacaoJoanaBezerra.latitude,
          estacaoJoanaBezerra.longitude,
        ) &&
        !estacoesOrdenadas.some((e) => e.id === estacaoJoanaBezerra.id)
      ) {
        pontosLinha.unshift([
          Number(estacaoJoanaBezerra.latitude),
          Number(estacaoJoanaBezerra.longitude),
        ]);
      }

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

      if (
        lower.includes('curado') &&
        estacaoCajueiroSeco &&
        isCoordValida(
          estacaoCajueiroSeco.latitude,
          estacaoCajueiroSeco.longitude,
        ) &&
        !estacoesOrdenadas.some((e) => e.id === estacaoCajueiroSeco.id)
      ) {
        pontosLinha.push([
          Number(estacaoCajueiroSeco.latitude),
          Number(estacaoCajueiroSeco.longitude),
        ]);
      }

      if (
        lower.includes('cabo') &&
        estacaoCajueiroSeco &&
        isCoordValida(
          estacaoCajueiroSeco.latitude,
          estacaoCajueiroSeco.longitude,
        ) &&
        !estacoesOrdenadas.some((e) => e.id === estacaoCajueiroSeco.id)
      ) {
        pontosLinha.unshift([
          Number(estacaoCajueiroSeco.latitude),
          Number(estacaoCajueiroSeco.longitude),
        ]);
      }

      const corTrilho = resolverCorLinha(linha);
      const visualLinha = resolverVisualStatusLinha(linha.status_efetivo);

      const subtrechoViaSingela =
        visualLinha.chave === 'VIA_SINGELA'
          ? extrairSubtrechoViaSingela(
            estacoesParaTrecho,
            linha.trecho_via_singela,
          )
          : null;

      const pontosAlerta = subtrechoViaSingela?.pontos ?? pontosLinha;
      const pontoMedioAlerta = visualLinha.temAlerta
        ? calcularPontoMedioTrilho(pontosAlerta)
        : null;

      const descricaoTrechoTooltip = subtrechoViaSingela
        ? ` (De ${subtrechoViaSingela.estacaoDe.nome} para ${subtrechoViaSingela.estacaoPara.nome})`
        : '';

      const trensPreparados = (linha.trens ?? [])
        .map((trem) => {
          const posicao = calcularPosicaoTremNoTrilho(
            trem,
            estacoesParaTrecho,
            todasEstacoes,
          );
          if (!posicao) return null;
          const estacaoOrigem =
            trem.estacao_atual_id != null
              ? (todasEstacoes.find((e) => e.id === trem.estacao_atual_id) ??
                null)
              : null;
          return { trem, posicao, estacaoOrigem };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      return {
        linha,
        estacoesOrdenadas,
        pontosLinha,
        corTrilho,
        visualLinha,
        subtrechoViaSingela,
        pontosAlerta,
        pontoMedioAlerta,
        descricaoTrechoTooltip,
        trensPreparados,
      };
    });
  }, [linhas, linhaFiltroId]);

  const estacoesRenderizadas = useMemo(() => {
    const porId = new Map<
      number,
      { estacao: EstacaoMapa; linha: LinhaMapa; corTrilho: string }
    >();

    for (const item of linhasPreparadas) {
      for (const estacao of item.estacoesOrdenadas) {
        if (!porId.has(estacao.id)) {
          porId.set(estacao.id, {
            estacao,
            linha: item.linha,
            corTrilho: item.corTrilho,
          });
        }
      }
    }

    return Array.from(porId.values());
  }, [linhasPreparadas]);

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        bgcolor: '#e2e8f0',
      }}
    >
      <MapContainer
        center={CENTRO_RECIFE}
        zoom={12}
        style={{ width: '100%', height: '100%' }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          updateWhenIdle
          keepBuffer={2}
        />

        <ControladorCamera centro={centroFoco} focoTrigger={focoTrigger} />

        {userCoords && isCoordValida(userCoords.lat, userCoords.lng) && (
          <CircleMarker
            center={[userCoords.lat, userCoords.lng]}
            radius={8}
            pathOptions={PATH_USER_COORDS}
          >
            <Popup>Sua localização atual</Popup>
          </CircleMarker>
        )}

        {linhasPreparadas.map(
          ({
            linha,
            pontosLinha,
            corTrilho,
            visualLinha,
            subtrechoViaSingela,
            pontosAlerta,
            pontoMedioAlerta,
            descricaoTrechoTooltip,
            trensPreparados,
          }) => (
            <Fragment key={linha.id}>
              {pontosLinha.length > 1 && (
                <>
                  <Polyline
                    positions={pontosLinha}
                    pathOptions={PATH_BASE_BRANCA}
                  />

                  {visualLinha.temAlerta && (
                    <Polyline
                      positions={pontosAlerta}
                      pathOptions={{
                        color: visualLinha.corHalo,
                        weight: 14,
                        opacity: visualLinha.opacidadeHalo,
                      }}
                    />
                  )}

                  <Polyline
                    positions={pontosLinha}
                    pathOptions={{
                      color: corTrilho,
                      weight: 5,
                      opacity: visualLinha.chave === 'PARALISADA' ? 0.72 : 0.95,
                      dashArray: subtrechoViaSingela
                        ? undefined
                        : visualLinha.dashArray,
                    }}
                  >
                    {!isDispositivoTouch && (
                      <Tooltip sticky direction="top">
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: visualLinha.badgeBg,
                              display: 'inline-block',
                            }}
                          />
                          <strong>{linha.nome}</strong> · {visualLinha.label}
                          {descricaoTrechoTooltip}
                        </span>
                      </Tooltip>
                    )}
                  </Polyline>

                  {subtrechoViaSingela && (
                    <Polyline
                      positions={subtrechoViaSingela.pontos}
                      pathOptions={{
                        color: '#ffffff',
                        weight: 5,
                        opacity: 0.95,
                        dashArray: visualLinha.dashArray,
                      }}
                    >
                      {!isDispositivoTouch && (
                        <Tooltip sticky direction="top">
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                            }}
                          >
                            <span
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                background: visualLinha.badgeBg,
                                display: 'inline-block',
                              }}
                            />
                            <strong>{linha.nome}</strong> · Via singela
                            {descricaoTrechoTooltip}
                          </span>
                        </Tooltip>
                      )}
                    </Polyline>
                  )}

                  {pontoMedioAlerta && (
                    <Marker
                      position={pontoMedioAlerta}
                      zIndexOffset={520}
                      interactive={false}
                      icon={obterIconeCacheado(
                        `alerta:${linha.id}:${corTrilho}:${visualLinha.chave}`,
                        () =>
                          criarIconeAlertaLinha(
                            linha.nome,
                            corTrilho,
                            visualLinha,
                          ),
                      )}
                    />
                  )}
                </>
              )}

              {trensPreparados.map(({ trem, posicao, estacaoOrigem }) => (
                <MarcadorTremMemo
                  key={trem.id}
                  trem={trem}
                  linha={linha}
                  posicao={posicao}
                  estacaoOrigem={estacaoOrigem}
                  selecionado={trem.id === tremSelecionadoId}
                  onSelectTrem={onSelectTrem}
                />
              ))}
            </Fragment>
          ),
        )}

        {estacoesRenderizadas.map(({ estacao, linha, corTrilho }) => (
          <MarcadorEstacaoMemo
            key={estacao.id}
            estacao={estacao}
            linha={linha}
            corTrilho={corTrilho}
            selecionada={estacao.id === estacaoSelecionadaId}
            onSelectEstacao={onSelectEstacao}
          />
        ))}
      </MapContainer>

      {linhas.length === 0 && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 900,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'rgba(241, 245, 249, 0.88)',
            pointerEvents: 'none',
            px: 3,
          }}
        >
          <Box
            sx={{
              px: 2.5,
              py: 1.5,
              borderRadius: 2.5,
              bgcolor: '#ffffff',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.12)',
              color: '#334155',
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            Carregando mapa e estações do Metrorec...
          </Box>
        </Box>
      )}

      <LegendaMapaMetrorec />
    </Box>
  );
});
