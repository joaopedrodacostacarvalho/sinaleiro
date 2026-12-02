import { useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  Alert,
  Box,
  Drawer,
  IconButton,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import {
  ChevronLeft,
  ChevronRight,
  Close,
  ExpandLess,
  Remove,
} from '@mui/icons-material';
import type { EstacaoMapa, LinhaMapa, TremMapa } from '../api/mapa';
import {
  StatusEstacao,
  StatusLinha,
  StatusTrem,
  TipoConfirmacao,
  type EstacaoProxima,
  type Reporte,
  type TrechoViaSingela,
} from '../api/types';
import { getVisualEstacao } from '../constants/statusVisual';
import { verificarHorarioLinha } from '../utils/horarioMetrorec';
import { formatarNomeLinhaCurto } from '../utils/metrorecFormatters';
import {
  DialogoConfirmacaoReporte,
  type ConfirmacaoReportePendente,
} from './DialogoConfirmacaoReporte';
import { AbaReporteEstacao } from './drawer-reporte/AbaReporteEstacao';
import { AbaReporteLinha } from './drawer-reporte/AbaReporteLinha';
import { AbaReporteTrem } from './drawer-reporte/AbaReporteTrem';
import { StatusIcon } from './StatusIcon';

export type AbaReporte = 'ESTACAO' | 'TREM' | 'LINHA';

interface DrawerReporteProps {
  open: boolean;
  isMobile: boolean;
  abaAtiva: AbaReporte;
  linhas: LinhaMapa[];
  todasEstacoes: Array<{ estacao: EstacaoMapa; linha: LinhaMapa }>;
  estacaoAtual: EstacaoMapa | null;
  proximas: EstacaoProxima[];
  linhaAtual: LinhaMapa | null;
  tremAlvo: TremMapa | null;
  sentidosDisponiveis: string[];
  sentidoTremEfetivo: string;
  idVagao: string;
  reputacaoAtual: number;
  usuarioAtualId?: string;
  reportesAtivos: Reporte[];
  loadingReportes: boolean;
  enviandoReporte: boolean;
  votandoId: string | null;
  agoraMs: number;
  onClose: () => void;
  onChangeAba: (aba: AbaReporte) => void;
  onSelectEstacaoContexto: (estacao: EstacaoMapa, linha: LinhaMapa) => void;
  onChangeLinhaId: (linhaId: number) => void;
  onChangeSentidoTrem: (sentido: string) => void;
  onChangeIdVagao: (vagao: string) => void;
  onEnviarEstacao: (status: StatusEstacao) => void;
  onEnviarTrem: (status: StatusTrem) => void;
  onEnviarLinha: (status: StatusLinha, trecho?: TrechoViaSingela) => void;
  onConfirmarReporte: (reporteId: string, tipo: TipoConfirmacao) => void;
}

const LIMIAR_ARRASTE_MINIMIZAR_PX = 48;

export function DrawerReporte({
  open,
  isMobile,
  abaAtiva,
  linhas,
  todasEstacoes,
  estacaoAtual,
  proximas,
  linhaAtual,
  tremAlvo,
  sentidosDisponiveis,
  sentidoTremEfetivo,
  idVagao,
  reputacaoAtual,
  usuarioAtualId,
  reportesAtivos,
  loadingReportes,
  enviandoReporte,
  votandoId,
  agoraMs,
  onClose,
  onChangeAba,
  onSelectEstacaoContexto,
  onChangeLinhaId,
  onChangeSentidoTrem,
  onChangeIdVagao,
  onEnviarEstacao,
  onEnviarTrem,
  onEnviarLinha,
  onConfirmarReporte,
}: DrawerReporteProps) {
  const [minimizado, setMinimizado] = useState(false);
  const [confirmacao, setConfirmacao] =
    useState<ConfirmacaoReportePendente | null>(null);
  const [selecionandoViaSingela, setSelecionandoViaSingela] = useState(false);
  const [estacaoDeId, setEstacaoDeId] = useState<number | ''>('');
  const [estacaoParaId, setEstacaoParaId] = useState<number | ''>('');
  const inicioArrasteY = useRef<number | null>(null);
  const deltaArrasteY = useRef<number>(0);

  const visualEstacaoAtual = estacaoAtual
    ? getVisualEstacao(estacaoAtual.status_efetivo)
    : null;
  const horarioLinha = linhaAtual
    ? verificarHorarioLinha(linhaAtual.nome, new Date(agoraMs))
    : null;
  const proximidadeEstacaoAtual = estacaoAtual
    ? (proximas.find((p) => p.estacao.id === estacaoAtual.id) ?? null)
    : null;
  const maisProxima = proximas[0] ?? null;
  const algumaProximaForaDeAlcance = proximas.some((p) => p.fora_de_alcance);
  const foraDeAlcanceGlobal =
    proximas.length > 0 &&
    !proximidadeEstacaoAtual &&
    (Boolean(maisProxima?.fora_de_alcance) || algumaProximaForaDeAlcance);

  const estacoesNaLinhaAtual = useMemo(() => {
    if (!estacaoAtual) return [];
    const mesmaLinha = todasEstacoes.filter(
      (item) => item.linha.id === estacaoAtual.linha_id,
    );
    return mesmaLinha.length > 0 ? mesmaLinha : todasEstacoes;
  }, [estacaoAtual, todasEstacoes]);

  const indiceEstacaoAtual = useMemo(() => {
    if (!estacaoAtual) return -1;
    return estacoesNaLinhaAtual.findIndex(
      (item) => item.estacao.id === estacaoAtual.id,
    );
  }, [estacaoAtual, estacoesNaLinhaAtual]);

  const estacaoAnterior =
    indiceEstacaoAtual > 0 ? estacoesNaLinhaAtual[indiceEstacaoAtual - 1] : null;
  const estacaoProxima =
    indiceEstacaoAtual >= 0 && indiceEstacaoAtual < estacoesNaLinhaAtual.length - 1
      ? estacoesNaLinhaAtual[indiceEstacaoAtual + 1]
      : null;

  const exibirNavegacaoEstacaoNoTitulo =
    abaAtiva === 'ESTACAO' &&
    Boolean(estacaoAtual) &&
    estacoesNaLinhaAtual.length > 1;

  function limparViaSingela() {
    setSelecionandoViaSingela(false);
    setEstacaoDeId('');
    setEstacaoParaId('');
  }

  function fecharDrawer() {
    setMinimizado(false);
    setConfirmacao(null);
    limparViaSingela();
    onClose();
  }

  function handlePointerDownBarra(e: PointerEvent<HTMLDivElement>) {
    if (!isMobile) return;
    inicioArrasteY.current = e.clientY;
    deltaArrasteY.current = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function handlePointerMoveBarra(e: PointerEvent<HTMLDivElement>) {
    if (!isMobile || inicioArrasteY.current === null) return;
    deltaArrasteY.current = e.clientY - inicioArrasteY.current;
  }

  function handlePointerUpBarra(e: PointerEvent<HTMLDivElement>) {
    if (!isMobile) return;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (
      inicioArrasteY.current !== null &&
      deltaArrasteY.current >= LIMIAR_ARRASTE_MINIMIZAR_PX
    ) {
      setMinimizado(true);
    }
    inicioArrasteY.current = null;
    deltaArrasteY.current = 0;
  }

  function solicitarConfirmacao(
    tituloAlvo: string,
    rotuloStatus: string,
    acaoConfirmada: () => void,
  ) {
    setConfirmacao({
      tituloAlvo,
      rotuloStatus,
      onConfirmar: () => {
        setConfirmacao(null);
        acaoConfirmada();
      },
    });
  }

  return (
    <>
      <Drawer
        anchor={isMobile ? 'bottom' : 'right'}
        open={open}
        onClose={fecharDrawer}
        hideBackdrop={isMobile && minimizado}
        disableEnforceFocus={isMobile && minimizado}
        sx={isMobile && minimizado ? { pointerEvents: 'none' } : undefined}
        slotProps={{
          paper: {
            sx: {
              pointerEvents: 'auto',
              width: isMobile ? '100%' : 420,
              maxHeight: isMobile ? (minimizado ? 'auto' : '84dvh') : '100dvh',
              borderTopLeftRadius: isMobile ? 20 : 0,
              borderTopRightRadius: isMobile ? 20 : 0,
              pt: isMobile ? 1 : 9,
              px: 2.5,
              pb: isMobile ? (minimizado ? 1.25 : 2) : 3,
            },
          },
        }}
      >
        <Box
          data-testid="barra-gesto-reporte"
          onPointerDown={handlePointerDownBarra}
          onPointerMove={handlePointerMoveBarra}
          onPointerUp={handlePointerUpBarra}
          onClick={() => {
            if (isMobile && minimizado) {
              setMinimizado(false);
            }
          }}
          sx={{
            touchAction: isMobile ? 'none' : 'auto',
            cursor: isMobile ? (minimizado ? 'pointer' : 'grab') : 'default',
            userSelect: 'none',
          }}
        >
          {isMobile && (
            <Box
              aria-hidden="true"
              sx={{
                width: 36,
                height: 4,
                borderRadius: 99,
                bgcolor: 'divider',
                mx: 'auto',
                mb: 1,
                flexShrink: 0,
              }}
            />
          )}

          <Stack
            direction="row"
            sx={{
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              mb: isMobile && minimizado ? 0 : 1,
            }}
          >
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography
                variant="overline"
                color="text.secondary"
                sx={{ display: 'block', lineHeight: 1.2 }}
              >
                {abaAtiva === 'LINHA'
                  ? 'Reportar situação da linha'
                  : linhaAtual
                    ? formatarNomeLinhaCurto(linhaAtual.nome)
                    : 'Metrorec'}
              </Typography>

              <Stack direction="row" sx={{ alignItems: 'center' }} spacing={0.5}>
                {exibirNavegacaoEstacaoNoTitulo && (
                  <IconButton
                    size="small"
                    aria-label={
                      estacaoAnterior
                        ? `Estação anterior: ${estacaoAnterior.estacao.nome}`
                        : 'Estação anterior'
                    }
                    disabled={!estacaoAnterior}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (estacaoAnterior) {
                        onSelectEstacaoContexto(
                          estacaoAnterior.estacao,
                          estacaoAnterior.linha,
                        );
                      }
                    }}
                    sx={{ ml: -0.75, flexShrink: 0 }}
                  >
                    <ChevronLeft fontSize="small" />
                  </IconButton>
                )}

                <Typography
                  variant="h6"
                  noWrap
                  sx={{ fontWeight: 700, lineHeight: 1.25 }}
                >
                  {abaAtiva === 'ESTACAO' && estacaoAtual
                    ? estacaoAtual.nome
                    : abaAtiva === 'TREM'
                      ? estacaoAtual
                        ? `Trem · ${estacaoAtual.nome}`
                        : `Trens · ${linhaAtual ? formatarNomeLinhaCurto(linhaAtual.nome) : ''}`
                      : linhaAtual
                        ? formatarNomeLinhaCurto(linhaAtual.nome)
                        : 'Linha'}
                </Typography>

                {exibirNavegacaoEstacaoNoTitulo && (
                  <IconButton
                    size="small"
                    aria-label={
                      estacaoProxima
                        ? `Próxima estação: ${estacaoProxima.estacao.nome}`
                        : 'Próxima estação'
                    }
                    disabled={!estacaoProxima}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (estacaoProxima) {
                        onSelectEstacaoContexto(
                          estacaoProxima.estacao,
                          estacaoProxima.linha,
                        );
                      }
                    }}
                    sx={{ flexShrink: 0 }}
                  >
                    <ChevronRight fontSize="small" />
                  </IconButton>
                )}

                {isMobile &&
                  minimizado &&
                  abaAtiva === 'ESTACAO' &&
                  visualEstacaoAtual && (
                    <Box
                      sx={{
                        ml: 0.5,
                        px: 1,
                        py: 0.25,
                        borderRadius: 99,
                        bgcolor: visualEstacaoAtual.bgColor,
                        border: 1,
                        borderColor: visualEstacaoAtual.borderColor,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.5,
                        flexShrink: 0,
                      }}
                    >
                      <StatusIcon
                        iconKey={visualEstacaoAtual.iconKey}
                        color={visualEstacaoAtual.color}
                        fontSize="inherit"
                      />
                      <Typography
                        variant="caption"
                        sx={{ fontWeight: 700, lineHeight: 1 }}
                      >
                        {visualEstacaoAtual.label}
                      </Typography>
                    </Box>
                  )}
              </Stack>
            </Box>

            <Stack
              direction="row"
              spacing={0.5}
              sx={{ alignItems: 'center', flexShrink: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              {isMobile && (
                <IconButton
                  onClick={() => setMinimizado((prev) => !prev)}
                  size="small"
                  aria-label={
                    minimizado
                      ? 'Expandir janela de reporte'
                      : 'Minimizar janela de reporte'
                  }
                >
                  {minimizado ? (
                    <ExpandLess fontSize="small" />
                  ) : (
                    <Remove fontSize="small" />
                  )}
                </IconButton>
              )}
              <IconButton
                onClick={fecharDrawer}
                size="small"
                aria-label="Fechar painel"
              >
                <Close />
              </IconButton>
            </Stack>
          </Stack>
        </Box>

        {!(minimizado && isMobile) && (
          <Box sx={{ overflowY: 'auto' }}>
            <Tabs
              value={abaAtiva}
              onChange={(_, val: AbaReporte) => {
                limparViaSingela();
                onChangeAba(val);
              }}
              variant="fullWidth"
              sx={{ mb: 2 }}
            >
              <Tab value="ESTACAO" label="Estação" />
              <Tab value="TREM" label="Trem" />
              <Tab value="LINHA" label="Linha" />
            </Tabs>

            {horarioLinha && (
              <Alert
                severity={horarioLinha.aberta ? 'info' : 'warning'}
                sx={{ mb: 2, py: 0.5 }}
              >
                <Typography
                  variant="caption"
                  component="div"
                  sx={{ fontWeight: 700 }}
                >
                  {horarioLinha.aberta
                    ? 'Grade oficial em operação'
                    : 'Fora do horário comercial'}
                </Typography>
                <Typography variant="caption" component="div">
                  {horarioLinha.resumoHorario}.
                  {horarioLinha.avisoEspecial
                    ? ` ${horarioLinha.avisoEspecial}`
                    : ''}
                </Typography>
              </Alert>
            )}

            {proximidadeEstacaoAtual?.na_estacao && (
              <Alert severity="success" sx={{ mb: 2, py: 0.25 }}>
                Você está na estação ({proximidadeEstacaoAtual.distancia_metros}{' '}
                m) · peso máximo de localização.
              </Alert>
            )}

            {(proximidadeEstacaoAtual?.fora_de_alcance ||
              foraDeAlcanceGlobal) && (
                <Alert severity="warning" sx={{ mb: 2, py: 0.25 }}>
                  Você está a mais de 1,5 km desta estação! Seu reporte será
                  criado com confiança reduzida até ser confirmado por alguém no
                  local.
                </Alert>
              )}

            {abaAtiva === 'ESTACAO' && (
              <AbaReporteEstacao
                estacaoAtual={estacaoAtual}
                reportesAtivos={reportesAtivos}
                loadingReportes={loadingReportes}
                enviandoReporte={enviandoReporte}
                usuarioAtualId={usuarioAtualId}
                votandoId={votandoId}
                agoraMs={agoraMs}
                onSolicitarConfirmacao={solicitarConfirmacao}
                onEnviarEstacao={onEnviarEstacao}
                onConfirmarReporte={onConfirmarReporte}
              />
            )}

            {abaAtiva === 'TREM' && (
              <AbaReporteTrem
                linhas={linhas}
                todasEstacoes={todasEstacoes}
                estacaoAtual={estacaoAtual}
                linhaAtual={linhaAtual}
                tremAlvo={tremAlvo}
                sentidosDisponiveis={sentidosDisponiveis}
                sentidoTremEfetivo={sentidoTremEfetivo}
                idVagao={idVagao}
                reputacaoAtual={reputacaoAtual}
                reportesAtivos={reportesAtivos}
                loadingReportes={loadingReportes}
                enviandoReporte={enviandoReporte}
                usuarioAtualId={usuarioAtualId}
                votandoId={votandoId}
                agoraMs={agoraMs}
                onSelectEstacaoContexto={onSelectEstacaoContexto}
                onChangeLinhaId={onChangeLinhaId}
                onChangeSentidoTrem={onChangeSentidoTrem}
                onChangeIdVagao={onChangeIdVagao}
                onSolicitarConfirmacao={solicitarConfirmacao}
                onEnviarTrem={onEnviarTrem}
                onConfirmarReporte={onConfirmarReporte}
              />
            )}

            {abaAtiva === 'LINHA' && (
              <AbaReporteLinha
                linhas={linhas}
                todasEstacoes={todasEstacoes}
                linhaAtual={linhaAtual}
                selecionandoViaSingela={selecionandoViaSingela}
                estacaoDeId={estacaoDeId}
                estacaoParaId={estacaoParaId}
                reportesAtivos={reportesAtivos}
                loadingReportes={loadingReportes}
                enviandoReporte={enviandoReporte}
                usuarioAtualId={usuarioAtualId}
                votandoId={votandoId}
                agoraMs={agoraMs}
                onChangeLinhaId={onChangeLinhaId}
                onToggleViaSingela={() =>
                  setSelecionandoViaSingela((prev) => !prev)
                }
                onLimparViaSingela={limparViaSingela}
                onChangeEstacaoDeId={setEstacaoDeId}
                onChangeEstacaoParaId={setEstacaoParaId}
                onSolicitarConfirmacao={solicitarConfirmacao}
                onEnviarLinha={onEnviarLinha}
                onConfirmarReporte={onConfirmarReporte}
              />
            )}
          </Box>
        )}
      </Drawer>

      <DialogoConfirmacaoReporte
        pendente={confirmacao}
        enviando={enviandoReporte}
        onCancelar={() => setConfirmacao(null)}
      />
    </>
  );
}
