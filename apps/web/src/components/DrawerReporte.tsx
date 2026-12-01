import { useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  Drawer,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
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
} from '../api/types';
import {
  getVisualEstacao,
  getVisualLinha,
  getVisualTrem,
  VISUAL_STATUS_ESTACAO,
  VISUAL_STATUS_LINHA,
  VISUAL_STATUS_TREM,
} from '../constants/statusVisual';
import { verificarHorarioLinha } from '../utils/horarioMetrorec';
import {
  formatarLabelSentido,
  formatarNomeLinhaCurto,
  resolverLinhaIdParaSentido,
} from '../utils/metrorecFormatters';
import {
  DialogoConfirmacaoReporte,
  type ConfirmacaoReportePendente,
} from './DialogoConfirmacaoReporte';
import { ListaReportesAtivos } from './ListaReportesAtivos';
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
  onEnviarLinha: (status: StatusLinha) => void;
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
  const [confirmacao, setConfirmacao] = useState<ConfirmacaoReportePendente | null>(null);
  const inicioArrasteY = useRef<number | null>(null);
  const deltaArrasteY = useRef<number>(0);

  const visualEstacaoAtual = estacaoAtual
    ? getVisualEstacao(estacaoAtual.status_efetivo)
    : null;
  const visualLinhaAtual = linhaAtual
    ? getVisualLinha(linhaAtual.status_efetivo)
    : null;
  const visualTremAtual = tremAlvo
    ? getVisualTrem(tremAlvo.status_efetivo)
    : null;
  const horarioLinha = linhaAtual
    ? verificarHorarioLinha(linhaAtual.nome, new Date(agoraMs))
    : null;
  const proximidadeEstacaoAtual = estacaoAtual
    ? proximas.find((p) => p.estacao.id === estacaoAtual.id) ?? null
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
    abaAtiva === 'ESTACAO' && Boolean(estacaoAtual) && estacoesNaLinhaAtual.length > 1;

  function fecharDrawer() {
    setMinimizado(false);
    setConfirmacao(null);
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

              <Stack direction="row" sx={{ alignItems: "center" }} spacing={0.5}>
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

                <Typography variant="h6" noWrap sx={{ fontWeight: 700, lineHeight: 1.25 }}>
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

                {isMobile && minimizado && abaAtiva === 'ESTACAO' && visualEstacaoAtual && (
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
                    <Typography variant="caption" sx={{ fontWeight: 700, lineHeight: 1 }}>
                      {visualEstacaoAtual.label}
                    </Typography>
                  </Box>
                )}
              </Stack>
            </Box>

            <Stack
              direction="row"
              spacing={0.5}
              sx={{ alignItems: "center", flexShrink: 0 }}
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
              <IconButton onClick={fecharDrawer} size="small" aria-label="Fechar painel">
                <Close />
              </IconButton>
            </Stack>
          </Stack>
        </Box>

        {!(minimizado && isMobile) && (
          <Box sx={{ overflowY: 'auto' }}>
            <Tabs
              value={abaAtiva}
              onChange={(_, val: AbaReporte) => onChangeAba(val)}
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
                <Typography variant="caption" component="div" sx={{ fontWeight: 700 }}>
                  {horarioLinha.aberta
                    ? 'Grade oficial em operação'
                    : 'Fora do horário comercial'}
                </Typography>
                <Typography variant="caption" component="div">
                  {horarioLinha.resumoHorario}.
                  {horarioLinha.avisoEspecial ? ` ${horarioLinha.avisoEspecial}` : ''}
                </Typography>
              </Alert>
            )}

            {proximidadeEstacaoAtual?.na_estacao && (
              <Alert severity="success" sx={{ mb: 2, py: 0.25 }}>
                Você está na estação ({proximidadeEstacaoAtual.distancia_metros} m) · peso máximo de localização.
              </Alert>
            )}

            {(proximidadeEstacaoAtual?.fora_de_alcance || foraDeAlcanceGlobal) && (
              <Alert severity="warning" sx={{ mb: 2, py: 0.25 }}>
                Você está a mais de 1,5 km desta estação! Seu reporte será criado com confiança reduzida até ser confirmado por alguém no local.
              </Alert>
            )}

            {/* ABA ESTAÇÃO */}
            {abaAtiva === 'ESTACAO' && (
              <Stack spacing={2}>
                {estacaoAtual && visualEstacaoAtual ? (
                  <>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 1.5,
                        bgcolor: visualEstacaoAtual.bgColor,
                        borderColor: visualEstacaoAtual.borderColor,
                      }}
                    >
                      <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
                        <StatusIcon
                          iconKey={visualEstacaoAtual.iconKey}
                          color={visualEstacaoAtual.color}
                        />
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          Status atual: {visualEstacaoAtual.label}
                        </Typography>
                      </Stack>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: 'block', mt: 0.5 }}
                      >
                        Confiança agregada: {estacaoAtual.confianca_efetiva ?? 0}%
                      </Typography>
                    </Paper>

                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Atualizar situação da estação
                    </Typography>

                    <Stack spacing={1}>
                      {(Object.keys(VISUAL_STATUS_ESTACAO) as StatusEstacao[]).map(
                        (status) => {
                          const cfg = VISUAL_STATUS_ESTACAO[status];
                          return (
                            <Button
                              key={status}
                              variant="outlined"
                              fullWidth
                              disabled={enviandoReporte}
                              startIcon={
                                <StatusIcon iconKey={cfg.iconKey} color={cfg.color} />
                              }
                              onClick={() =>
                                solicitarConfirmacao(
                                  estacaoAtual.nome,
                                  cfg.label,
                                  () => onEnviarEstacao(status),
                                )
                              }
                              sx={{
                                justifyContent: 'flex-start',
                                py: 1.2,
                                borderColor: cfg.borderColor,
                                color: '#111827',
                                fontWeight: 600,
                                '&:hover': {
                                  bgcolor: cfg.bgColor,
                                  borderColor: cfg.color,
                                },
                              }}
                            >
                              {cfg.label}
                            </Button>
                          );
                        },
                      )}
                    </Stack>

                    <Divider />

                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Reportes ativos (valide com seu voto)
                    </Typography>

                    <ListaReportesAtivos
                      tipo="ESTACAO"
                      reportes={reportesAtivos}
                      loading={loadingReportes}
                      usuarioAtualId={usuarioAtualId}
                      votandoId={votandoId}
                      agoraMs={agoraMs}
                      mensagemVazio="Nenhum reporte recente para esta estação."
                      onConfirmar={onConfirmarReporte}
                    />
                  </>
                ) : (
                  <Alert severity="info">
                    Toque em uma estação no mapa para visualizar detalhes e enviar reportes.
                  </Alert>
                )}
              </Stack>
            )}

            {/* ABA TREM */}
            {abaAtiva === 'TREM' && (
              <Stack spacing={2}>
                {todasEstacoes.length > 0 && (
                  <FormControl fullWidth size="small">
                    <InputLabel>Estação do avistamento</InputLabel>
                    <Select
                      label="Estação do avistamento"
                      value={estacaoAtual?.id ?? ''}
                      onChange={(e) => {
                        const id = Number(e.target.value);
                        const encontrada = todasEstacoes.find(
                          (item) => item.estacao.id === id,
                        );
                        if (encontrada) {
                          onSelectEstacaoContexto(encontrada.estacao, encontrada.linha);
                        }
                      }}
                    >
                      {todasEstacoes.map(({ estacao, linha }) => (
                        <MenuItem key={estacao.id} value={estacao.id}>
                          {estacao.nome} ({formatarNomeLinhaCurto(linha.nome)})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}

                <FormControl fullWidth size="small">
                  <InputLabel>Linha</InputLabel>
                  <Select
                    label="Linha"
                    value={linhaAtual?.id ?? ''}
                    onChange={(e) => onChangeLinhaId(Number(e.target.value))}
                  >
                    {linhas.map((l) => (
                      <MenuItem key={l.id} value={l.id}>
                        {formatarNomeLinhaCurto(l.nome)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth size="small">
                  <InputLabel>Sentido / Destino</InputLabel>
                  <Select
                    label="Sentido / Destino"
                    value={sentidoTremEfetivo}
                    onChange={(e) => {
                      const novoSentido = e.target.value;
                      onChangeSentidoTrem(novoSentido);
                      const novaLinhaId = resolverLinhaIdParaSentido(
                        novoSentido,
                        linhas,
                        linhaAtual?.id ?? null,
                      );
                      if (novaLinhaId != null) {
                        onChangeLinhaId(novaLinhaId);
                      }
                    }}
                  >
                    {sentidosDisponiveis.map((sentido) => (
                      <MenuItem key={sentido} value={sentido}>
                        Sentido {formatarLabelSentido(sentido)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <TextField
                  size="small"
                  label="Prefixo / Vagão (opcional)"
                  placeholder="Ex.: TUE-04"
                  value={idVagao}
                  onChange={(e) => onChangeIdVagao(e.target.value)}
                  helperText={
                    reputacaoAtual < 10
                      ? 'Reputação < 10: seu reporte será associado a um trem já ativo nesta linha/sentido.'
                      : 'Reputação ≥ 10: você pode registrar um trem inédito ou atualizar um existente.'
                  }
                />

                {tremAlvo && visualTremAtual && (
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 1.5,
                      bgcolor: visualTremAtual.bgColor,
                      borderColor: visualTremAtual.borderColor,
                    }}
                  >
                    <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
                      <StatusIcon
                        iconKey={visualTremAtual.iconKey}
                        color={visualTremAtual.color}
                      />
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        Trem ativo {tremAlvo.id_vagao ? `(${tremAlvo.id_vagao})` : ''}:{' '}
                        {visualTremAtual.label}
                      </Typography>
                    </Stack>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'block', mt: 0.5 }}
                    >
                      Sentido {formatarLabelSentido(tremAlvo.sentido)}
                    </Typography>
                  </Paper>
                )}

                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Condição do trem
                </Typography>

                <Stack spacing={1}>
                  {(Object.keys(VISUAL_STATUS_TREM) as StatusTrem[]).map((status) => {
                    const cfg = VISUAL_STATUS_TREM[status];
                    const prefixoTrem = idVagao.trim() || tremAlvo?.id_vagao || '';
                    const alvoLabel = [
                      prefixoTrem ? `Trem ${prefixoTrem}` : 'Trem',
                      sentidoTremEfetivo
                        ? `sentido ${formatarLabelSentido(sentidoTremEfetivo)}`
                        : '',
                      estacaoAtual ? `em ${estacaoAtual.nome}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ');

                    return (
                      <Button
                        key={status}
                        variant="outlined"
                        fullWidth
                        disabled={enviandoReporte || !sentidoTremEfetivo || !estacaoAtual}
                        startIcon={<StatusIcon iconKey={cfg.iconKey} color={cfg.color} />}
                        onClick={() =>
                          solicitarConfirmacao(alvoLabel, cfg.label, () =>
                            onEnviarTrem(status),
                          )
                        }
                        sx={{
                          justifyContent: 'flex-start',
                          py: 1.1,
                          borderColor: cfg.borderColor,
                          color: '#111827',
                          fontWeight: 600,
                          '&:hover': { bgcolor: cfg.bgColor, borderColor: cfg.color },
                        }}
                      >
                        {cfg.label}
                      </Button>
                    );
                  })}
                </Stack>

                <Divider />

                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Reportes ativos deste trem (valide com seu voto)
                </Typography>

                <ListaReportesAtivos
                  tipo="TREM"
                  reportes={reportesAtivos}
                  loading={loadingReportes}
                  usuarioAtualId={usuarioAtualId}
                  votandoId={votandoId}
                  agoraMs={agoraMs}
                  mensagemVazio="Nenhum reporte ativo para este trem no momento."
                  onConfirmar={onConfirmarReporte}
                />
              </Stack>
            )}

            {/* ABA LINHA */}
            {abaAtiva === 'LINHA' && (
              <Stack spacing={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Linha</InputLabel>
                  <Select
                    label="Linha"
                    value={linhaAtual?.id ?? ''}
                    onChange={(e) => onChangeLinhaId(Number(e.target.value))}
                  >
                    {linhas.map((l) => (
                      <MenuItem key={l.id} value={l.id}>
                        {formatarNomeLinhaCurto(l.nome)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {linhaAtual && visualLinhaAtual && (
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 1.5,
                      bgcolor: visualLinhaAtual.bgColor,
                      borderColor: visualLinhaAtual.borderColor,
                    }}
                  >
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <StatusIcon
                        iconKey={visualLinhaAtual.iconKey}
                        color={visualLinhaAtual.color}
                      />
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        Estado atual: {visualLinhaAtual.label}
                      </Typography>
                    </Stack>
                  </Paper>
                )}

                <Stack spacing={1}>
                  {(Object.keys(VISUAL_STATUS_LINHA) as StatusLinha[]).map((status) => {
                    const cfg = VISUAL_STATUS_LINHA[status];
                    const nomeLinha = linhaAtual
                      ? formatarNomeLinhaCurto(linhaAtual.nome)
                      : 'Linha';
                    return (
                      <Button
                        key={status}
                        variant="outlined"
                        fullWidth
                        disabled={enviandoReporte || !linhaAtual}
                        startIcon={<StatusIcon iconKey={cfg.iconKey} color={cfg.color} />}
                        onClick={() =>
                          solicitarConfirmacao(nomeLinha, cfg.label, () =>
                            onEnviarLinha(status),
                          )
                        }
                        sx={{
                          justifyContent: 'flex-start',
                          py: 1.2,
                          borderColor: cfg.borderColor,
                          color: '#111827',
                          fontWeight: 600,
                          '&:hover': { bgcolor: cfg.bgColor, borderColor: cfg.color },
                        }}
                      >
                        {cfg.label}
                      </Button>
                    );
                  })}
                </Stack>

                <Divider />

                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Reportes ativos na linha (valide com seu voto)
                </Typography>

                <ListaReportesAtivos
                  tipo="LINHA"
                  reportes={reportesAtivos}
                  loading={loadingReportes}
                  usuarioAtualId={usuarioAtualId}
                  votandoId={votandoId}
                  agoraMs={agoraMs}
                  mensagemVazio="Nenhum reporte recente para esta linha."
                  onConfirmar={onConfirmarReporte}
                />
              </Stack>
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
