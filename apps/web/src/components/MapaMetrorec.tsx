import { useEffect } from 'react';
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
  ESTACOES_INTEGRACAO_SUL,
  ESTACOES_TRONCO_CENTRO,
  extrairSubtrechoViaSingela,
  formatarTempoRelativoTrem,
  getInfoBaldeacao,
  isCoordValida,
  LABEL_SENTIDO_CURTO,
  ordenarEstacoesTrilho,
  resolverCorLinha,
  resolverVisualStatusLinha,
} from './mapa/metrorecMapaConfig';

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

          // Estações completas da linha (incluindo tronco compartilhado) para localizar trechos De/Para
          const estacoesParaTrecho = (() => {
            const mapaIds = new Map<number, EstacaoMapa>();
            for (const e of estacoesOrdenadas) mapaIds.set(e.id, e);
            if (lower.includes('jaboatão') || lower.includes('jaboatao')) {
              for (const e of todasEstacoes) {
                if (ESTACOES_TRONCO_CENTRO.has(e.nome) && isCoordValida(e.latitude, e.longitude)) {
                  mapaIds.set(e.id, e);
                }
              }
            }
            if (lower.includes('sul')) {
              for (const e of todasEstacoes) {
                if (ESTACOES_INTEGRACAO_SUL.has(e.nome) && isCoordValida(e.latitude, e.longitude)) {
                  mapaIds.set(e.id, e);
                }
              }
            }
            return ordenarEstacoesTrilho(Array.from(mapaIds.values()), linha.nome);
          })();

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

          return (
            <div key={linha.id}>
              {pontosLinha.length > 1 && (
                <>
                  {/* Base branca de contraste para a linha inteira */}
                  <Polyline
                    positions={pontosLinha}
                    pathOptions={{ color: '#ffffff', weight: 9, opacity: 0.95 }}
                  />

                  {/* Halo de alerta: apenas no subtrecho De->Para quando houver trecho de via singela, ou na linha inteira */}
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

                  {/* Linha principal: contínua no trecho normal quando via singela tem subtrecho específico */}
                  <Polyline
                    positions={pontosLinha}
                    pathOptions={{
                      color: corTrilho,
                      weight: 5,
                      opacity: visualLinha.chave === 'PARALISADA' ? 0.72 : 0.95,
                      dashArray: subtrechoViaSingela ? undefined : visualLinha.dashArray,
                    }}
                  >
                    <Tooltip sticky direction="top">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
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
                  </Polyline>

                  {/* Sobreposição tracejada exclusiva no trecho De -> Para em via singela */}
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
                      <Tooltip sticky direction="top">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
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
                    </Polyline>
                  )}

                  {pontoMedioAlerta && (
                    <Marker
                      position={pontoMedioAlerta}
                      zIndexOffset={520}
                      interactive={false}
                      icon={criarIconeAlertaLinha(linha.nome, corTrilho, visualLinha)}
                    />
                  )}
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
                  const posicao = calcularPosicaoTremNoTrilho(
                    trem,
                    estacoesParaTrecho,
                    todasEstacoes,
                  );
                  if (!posicao) return null;
                  const estacaoOrigem =
                    trem.estacao_atual_id != null
                      ? (todasEstacoes.find((e) => e.id === trem.estacao_atual_id) ?? null)
                      : null;
                  return { trem, posicao, estacaoOrigem };
                })
                .filter((item): item is NonNullable<typeof item> => item !== null)
                .map(({ trem, posicao, estacaoOrigem }) => {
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

                  return (
                    <Marker
                      key={trem.id}
                      position={posicao}
                      zIndexOffset={650}
                      icon={criarIconeTrem(
                        trem,
                        trem.id === tremSelecionadoId,
                        estacaoOrigem?.nome,
                      )}
                      eventHandlers={{
                        click: () => onSelectTrem(trem, linha),
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -56]}>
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
                            Metrô {trem.id_vagao ? `Nº ${trem.id_vagao}` : ''} → {sentidoLabel}
                          </strong>{' '}
                          · {visualTrem.shortLabel}
                          {estacaoOrigem ? ` (${estacaoOrigem.nome} · ${tempoRelativo})` : ` (${tempoRelativo})`}
                        </span>
                      </Tooltip>
                    </Marker>
                  );
                })}
            </div>
          );
        })}
      </MapContainer>

      <LegendaMapaMetrorec />
    </Box>
  );
}
