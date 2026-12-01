import {
  Alert,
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
  Box,
} from '@mui/material';
import { Close } from '@mui/icons-material';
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
  const foraDeAlcanceGlobal =
    proximas.length > 0 &&
    !proximidadeEstacaoAtual &&
    Boolean(maisProxima?.fora_de_alcance);

  return (
    <Drawer
      anchor={isMobile ? 'bottom' : 'right'}
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: isMobile ? '100%' : 420,
            maxHeight: isMobile ? '84dvh' : '100dvh',
            borderTopLeftRadius: isMobile ? 20 : 0,
            borderTopRightRadius: isMobile ? 20 : 0,
            pt: isMobile ? 1.25 : 9,
            px: 2.5,
            pb: 3,
          },
        },
      }}
    >
      {isMobile && (
        <Box
          sx={{
            width: 36,
            height: 4,
            borderRadius: 99,
            bgcolor: 'divider',
            mx: 'auto',
            mb: 1.25,
            flexShrink: 0,
          }}
        />
      )}

      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}
      >
        <Box sx={{ minWidth: 0 }}>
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
        </Box>
        <IconButton onClick={onClose} size="small" aria-label="Fechar painel" sx={{ flexShrink: 0 }}>
          <Close />
        </IconButton>
      </Stack>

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
          {todasEstacoes.length > 0 && (
            <FormControl fullWidth size="small">
              <InputLabel>Estação</InputLabel>
              <Select
                label="Estação"
                value={estacaoAtual?.id ?? ''}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  const encontrada = todasEstacoes.find((item) => item.estacao.id === id);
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
                {(Object.keys(VISUAL_STATUS_ESTACAO) as StatusEstacao[]).map((status) => {
                  const cfg = VISUAL_STATUS_ESTACAO[status];
                  return (
                    <Button
                      key={status}
                      variant="outlined"
                      fullWidth
                      disabled={enviandoReporte}
                      startIcon={<StatusIcon iconKey={cfg.iconKey} color={cfg.color} />}
                      onClick={() => onEnviarEstacao(status)}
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
              Selecione uma estação acima ou toque no mapa para visualizar detalhes e enviar reportes.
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
                  const encontrada = todasEstacoes.find((item) => item.estacao.id === id);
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
              return (
                <Button
                  key={status}
                  variant="outlined"
                  fullWidth
                  disabled={enviandoReporte || !sentidoTremEfetivo || !estacaoAtual}
                  startIcon={<StatusIcon iconKey={cfg.iconKey} color={cfg.color} />}
                  onClick={() => onEnviarTrem(status)}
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
              return (
                <Button
                  key={status}
                  variant="outlined"
                  fullWidth
                  disabled={enviandoReporte || !linhaAtual}
                  startIcon={<StatusIcon iconKey={cfg.iconKey} color={cfg.color} />}
                  onClick={() => onEnviarLinha(status)}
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
    </Drawer>
  );
}
