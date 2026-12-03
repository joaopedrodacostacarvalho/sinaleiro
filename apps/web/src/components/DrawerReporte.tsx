import { useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  Alert,
  Box,
  Collapse,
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
  InfoOutlined,
} from '@mui/icons-material';
import type { EstacaoMapa, LinhaMapa, TremMapa } from '../api/mapa';
import {
  StatusEstacao,
  StatusLinha,
  StatusTrem,
  type EstacaoProxima,
  type TrechoViaSingela,
} from '../api/types';
import { verificarHorarioLinha } from '../utils/horarioMetrorec';
import { formatarNomeLinhaCurto } from '../utils/metrorecFormatters';
import {
  DialogoConfirmacaoReporte,
  type ConfirmacaoReportePendente,
} from './DialogoConfirmacaoReporte';
import { AbaReporteEstacao } from './drawer-reporte/AbaReporteEstacao';
import { AbaReporteLinha } from './drawer-reporte/AbaReporteLinha';
import { AbaReporteTrem } from './drawer-reporte/AbaReporteTrem';

export type AbaReporte = 'ESTACAO' | 'TREM' | 'LINHA';

const ORDEM_ABAS: AbaReporte[] = ['ESTACAO', 'TREM', 'LINHA'];
const LIMIAR_FECHAR_VERTICAL_PX = 56;
const LIMIAR_SWIPE_HORIZONTAL_PX = 56;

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
  enviandoReporte: boolean;
  agoraMs: number;
  onClose: () => void;
  onChangeAba: (aba: AbaReporte) => void;
  onSelectEstacaoContexto: (estacao: EstacaoMapa, linha: LinhaMapa) => void;
  onChangeLinhaId: (linhaId: number) => void;
  onChangeSentidoTrem: (sentido: string) => void;
  onChangeIdVagao: (vagao: string) => void;
  onEnviarEstacao: (status: StatusEstacao) => void;
  onEnviarTrem: (statuses: StatusTrem[]) => void;
  onEnviarLinha: (status: StatusLinha, trecho?: TrechoViaSingela) => void;
}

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
  enviandoReporte,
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
}: DrawerReporteProps) {
  const [confirmacao, setConfirmacao] =
    useState<ConfirmacaoReportePendente | null>(null);
  const [detalhesHorarioAberto, setDetalhesHorarioAberto] = useState(false);
  const [arrasteFecharY, setArrasteFecharY] = useState(0);
  const [selecionandoViaSingela, setSelecionandoViaSingela] = useState(false);
  const [estacaoDeId, setEstacaoDeId] = useState<number | ''>('');
  const [estacaoParaId, setEstacaoParaId] = useState<number | ''>('');

  const inicioArrasteVerticalY = useRef<number | null>(null);
  const inicioSwipeHorizontal = useRef<{
    x: number;
    y: number;
    ignorar: boolean;
  } | null>(null);

  const horarioLinha = linhaAtual
    ? verificarHorarioLinha(linhaAtual.nome, new Date(agoraMs))
    : null;

  const estiloFaixaHorario = useMemo(() => {
    if (!horarioLinha) return null;
    if (!horarioLinha.aberta) {
      return {
        bgcolor: '#fef2f2',
        borderColor: '#fecaca',
        color: '#991b1b',
        titulo: 'Fora do horário comercial',
      };
    }
    if (horarioLinha.avisoEspecial) {
      return {
        bgcolor: '#fffbeb',
        borderColor: '#fde68a',
        color: '#92400e',
        titulo: 'Grade oficial em operação · horário reduzido',
      };
    }
    return {
      bgcolor: '#f0fdf4',
      borderColor: '#bbf7d0',
      color: '#166534',
      titulo: 'Grade oficial em operação',
    };
  }, [horarioLinha]);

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

  function mudarAba(novaAba: AbaReporte) {
    limparViaSingela();
    onChangeAba(novaAba);
  }

  function fecharDrawer() {
    setArrasteFecharY(0);
    setConfirmacao(null);
    limparViaSingela();
    onClose();
  }

  function handlePointerDownBarra(e: PointerEvent<HTMLDivElement>) {
    if (!isMobile) return;
    inicioArrasteVerticalY.current = e.clientY;
    setArrasteFecharY(0);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function handlePointerMoveBarra(e: PointerEvent<HTMLDivElement>) {
    if (!isMobile || inicioArrasteVerticalY.current === null) return;
    const deltaY = Math.max(0, e.clientY - inicioArrasteVerticalY.current);
    setArrasteFecharY(deltaY);
  }

  function handlePointerUpBarra(e: PointerEvent<HTMLDivElement>) {
    if (!isMobile) return;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const deveFechar =
      inicioArrasteVerticalY.current !== null &&
      e.clientY - inicioArrasteVerticalY.current >= LIMIAR_FECHAR_VERTICAL_PX;

    inicioArrasteVerticalY.current = null;
    setArrasteFecharY(0);
    if (deveFechar) {
      fecharDrawer();
    }
  }

  function handlePointerDownSwipe(e: PointerEvent<HTMLDivElement>) {
    const alvo = e.target as HTMLElement | null;
    const ignorar = Boolean(
      alvo?.closest('input, textarea, [role="slider"]'),
    );
    inicioSwipeHorizontal.current = {
      x: e.clientX,
      y: e.clientY,
      ignorar,
    };
  }

  function handlePointerUpSwipe(e: PointerEvent<HTMLDivElement>) {
    const inicio = inicioSwipeHorizontal.current;
    inicioSwipeHorizontal.current = null;
    if (!inicio || inicio.ignorar) return;

    const deltaX = e.clientX - inicio.x;
    const deltaY = e.clientY - inicio.y;

    if (
      Math.abs(deltaX) < LIMIAR_SWIPE_HORIZONTAL_PX ||
      Math.abs(deltaX) <= Math.abs(deltaY) * 1.3
    ) {
      return;
    }

    const idxAtual = ORDEM_ABAS.indexOf(abaAtiva);
    if (idxAtual === -1) return;

    // Arrastar para a esquerda (deltaX < 0) puxa a próxima aba (Estação -> Trem -> Linha)
    // Arrastar para a direita (deltaX > 0) volta para a aba anterior (Linha -> Trem -> Estação)
    if (deltaX < 0 && idxAtual < ORDEM_ABAS.length - 1) {
      mudarAba(ORDEM_ABAS[idxAtual + 1]);
    } else if (deltaX > 0 && idxAtual > 0) {
      mudarAba(ORDEM_ABAS[idxAtual - 1]);
    }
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
        disableScrollLock
        slotProps={{
          paper: {
            onPointerDown: handlePointerDownSwipe,
            onPointerUp: handlePointerUpSwipe,
            sx: {
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              width: isMobile ? '100%' : 420,
              maxHeight: isMobile ? '84dvh' : '100dvh',
              borderTopLeftRadius: isMobile ? 20 : 0,
              borderTopRightRadius: isMobile ? 20 : 0,
              pt: isMobile ? 1 : 9,
              px: 2.5,
              pb: isMobile ? 1.5 : 3,
              transform:
                isMobile && arrasteFecharY > 0
                  ? `translateY(${arrasteFecharY}px) !important`
                  : undefined,
              transition:
                arrasteFecharY > 0 ? 'none !important' : undefined,
            },
          },
        }}
      >
        <Box sx={{ flexShrink: 0 }}>
          <Box
            data-testid="barra-gesto-reporte"
            onPointerDown={handlePointerDownBarra}
            onPointerMove={handlePointerMoveBarra}
            onPointerUp={handlePointerUpBarra}
            sx={{
              touchAction: isMobile ? 'none' : 'auto',
              cursor: isMobile ? 'grab' : 'default',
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
                  mb: 0.75,
                }}
              />
            )}

            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1,
                mb: 0.5,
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
                </Stack>
              </Box>

              <IconButton
                onClick={fecharDrawer}
                size="small"
                aria-label="Fechar painel"
                sx={{ flexShrink: 0 }}
              >
                <Close />
              </IconButton>
            </Stack>
          </Box>

          <Tabs
            value={abaAtiva}
            onChange={(_, val: AbaReporte) => mudarAba(val)}
            variant="fullWidth"
            sx={{ mb: 1.25, minHeight: 40 }}
          >
            <Tab value="ESTACAO" label="Estação" sx={{ minHeight: 40, py: 0.75 }} />
            <Tab value="TREM" label="Trem" sx={{ minHeight: 40, py: 0.75 }} />
            <Tab value="LINHA" label="Linha" sx={{ minHeight: 40, py: 0.75 }} />
          </Tabs>
        </Box>

        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.25 }}>
          {horarioLinha && estiloFaixaHorario && (
            <Box
              role="status"
              sx={{
                mb: 1.5,
                px: 1.25,
                py: 0.65,
                borderRadius: 2,
                border: '1px solid',
                bgcolor: estiloFaixaHorario.bgcolor,
                borderColor: estiloFaixaHorario.borderColor,
                color: estiloFaixaHorario.color,
              }}
            >
              <Stack
                direction="row"
                sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
              >
                <Typography variant="caption" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                  {estiloFaixaHorario.titulo}
                </Typography>
                <IconButton
                  size="small"
                  aria-label="Detalhes do horário"
                  aria-expanded={detalhesHorarioAberto}
                  onClick={() => setDetalhesHorarioAberto((prev) => !prev)}
                  sx={{ p: 0.25, color: 'inherit' }}
                >
                  <InfoOutlined fontSize="small" />
                </IconButton>
              </Stack>

              <Collapse in={detalhesHorarioAberto}>
                <Typography
                  variant="caption"
                  component="div"
                  sx={{ mt: 0.5, lineHeight: 1.35 }}
                >
                  {horarioLinha.resumoHorario}.
                  {horarioLinha.avisoEspecial
                    ? ` ${horarioLinha.avisoEspecial}`
                    : ''}
                </Typography>
              </Collapse>
            </Box>
          )}

          {proximidadeEstacaoAtual?.na_estacao && (
            <Alert severity="success" sx={{ mb: 1.5, py: 0.25 }}>
              Você está na estação ({proximidadeEstacaoAtual.distancia_metros}{' '}
              m) · peso máximo de localização.
            </Alert>
          )}

          {(proximidadeEstacaoAtual?.fora_de_alcance ||
            foraDeAlcanceGlobal) && (
              <Alert severity="warning" sx={{ mb: 1.5, py: 0.25 }}>
                Você está a mais de 1,5 km desta estação! Seu reporte será
                criado com confiança reduzida até ser confirmado por alguém no
                local.
              </Alert>
            )}

          {abaAtiva === 'ESTACAO' && (
            <AbaReporteEstacao
              estacaoAtual={estacaoAtual}
              enviandoReporte={enviandoReporte}
              onSolicitarConfirmacao={solicitarConfirmacao}
              onEnviarEstacao={onEnviarEstacao}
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
              enviandoReporte={enviandoReporte}
              onSelectEstacaoContexto={onSelectEstacaoContexto}
              onChangeLinhaId={onChangeLinhaId}
              onChangeSentidoTrem={onChangeSentidoTrem}
              onChangeIdVagao={onChangeIdVagao}
              onSolicitarConfirmacao={solicitarConfirmacao}
              onEnviarTrem={onEnviarTrem}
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
              enviandoReporte={enviandoReporte}
              onChangeLinhaId={onChangeLinhaId}
              onToggleViaSingela={() =>
                setSelecionandoViaSingela((prev) => !prev)
              }
              onLimparViaSingela={limparViaSingela}
              onChangeEstacaoDeId={setEstacaoDeId}
              onChangeEstacaoParaId={setEstacaoParaId}
              onSolicitarConfirmacao={solicitarConfirmacao}
              onEnviarLinha={onEnviarLinha}
            />
          )}
        </Box>
      </Drawer>

      <DialogoConfirmacaoReporte
        pendente={confirmacao}
        enviando={enviandoReporte}
        onCancelar={() => setConfirmacao(null)}
      />
    </>
  );
}
