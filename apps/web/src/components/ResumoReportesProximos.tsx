import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  Popover,
  Stack,
  Typography,
} from '@mui/material';
import {
  Close,
  NearMe,
  ThumbDownAltOutlined,
  ThumbUpAltOutlined,
} from '@mui/icons-material';
import {
  TipoConfirmacao,
  TipoReporte,
  type EstacaoProxima,
  type Reporte,
} from '../api/types';
import {
  getVisualEstacao,
  getVisualLinha,
  getVisualTrem,
} from '../constants/statusVisual';
import { formatarTempoRestante } from '../utils/metrorecFormatters';
import { StatusIcon } from './StatusIcon';

export interface ResumoReportesProximosProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  proximas: EstacaoProxima[];
  reportes: Reporte[];
  loading: boolean;
  error: string | null;
  usuarioAtualId?: string;
  votandoId: string | null;
  agoraMs: number;
  onClose: () => void;
  onConfirmar: (reporteId: string, tipo: TipoConfirmacao) => void;
  onSelecionarEstacao: (estacaoId: number, linhaId: number) => void;
}

function resolverVisualReporte(reporte: Reporte) {
  if (reporte.tipo === TipoReporte.ESTACAO) {
    return getVisualEstacao(reporte.status_estacao);
  }
  if (reporte.tipo === TipoReporte.TREM) {
    return getVisualTrem(reporte.status_trem);
  }
  return getVisualLinha(reporte.status_linha);
}

export function ResumoReportesProximos({
  open,
  anchorEl,
  proximas,
  reportes,
  loading,
  error,
  usuarioAtualId,
  votandoId,
  agoraMs,
  onClose,
  onConfirmar,
  onSelecionarEstacao,
}: ResumoReportesProximosProps) {
  const idsProximas = new Set(proximas.map((p) => p.estacao.id));
  const reportesProximos = reportes.filter(
    (r) => r.ativo && r.estacao_id !== null && idsProximas.has(r.estacao_id),
  );

  const gruposPorEstacao = proximas
    .map((item) => ({
      proxima: item,
      itens: reportesProximos.filter((r) => r.estacao_id === item.estacao.id),
    }))
    .filter((grupo) => grupo.itens.length > 0);

  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      slotProps={{
        paper: {
          sx: {
            width: { xs: 'calc(100vw - 24px)', sm: 380 },
            maxHeight: '72dvh',
            p: 2,
            borderRadius: 3,
          },
        },
      }}
    >
      <Stack spacing={1.5}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <NearMe fontSize="small" color="primary" />
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Reportes nas estações próximas
            </Typography>
          </Stack>
          <IconButton
            size="small"
            aria-label="Fechar resumo de reportes próximos"
            onClick={onClose}
          >
            <Close fontSize="small" />
          </IconButton>
        </Stack>

        <Divider />

        {loading && (
          <Box sx={{ py: 3, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress size={28} aria-label="Carregando reportes próximos" />
          </Box>
        )}

        {!loading && error && (
          <Alert severity="error" role="alert">
            {error}
          </Alert>
        )}

        {!loading && !error && gruposPorEstacao.length === 0 && (
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Nenhum reporte ativo nas estações próximas no momento.
            </Typography>
          </Paper>
        )}

        {!loading && !error && gruposPorEstacao.length > 0 && (
          <Stack spacing={1.5} sx={{ overflowY: 'auto', pr: 0.5 }}>
            {gruposPorEstacao.map(({ proxima, itens }) => (
              <Paper
                key={proxima.estacao.id}
                variant="outlined"
                sx={{ p: 1.5, borderRadius: 2 }}
              >
                <Stack
                  direction="row"
                  sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}
                >
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => {
                      onSelecionarEstacao(proxima.estacao.id, proxima.estacao.linha_id);
                      onClose();
                    }}
                    sx={{ fontWeight: 700, p: 0, minWidth: 0, textAlign: 'left' }}
                  >
                    {proxima.estacao.nome}
                  </Button>
                  <Chip
                    size="small"
                    label={
                      proxima.na_estacao
                        ? 'Na estação'
                        : `${Math.round(proxima.distancia_metros)} m`
                    }
                    color={proxima.na_estacao ? 'success' : 'default'}
                    variant="outlined"
                  />
                </Stack>

                <Stack spacing={1}>
                  {itens.map((rep) => {
                    const visual = resolverVisualReporte(rep);
                    const ehAutor =
                      Boolean(usuarioAtualId) && rep.usuario_id === usuarioAtualId;
                    const desabilitado = votandoId === rep.id || ehAutor;

                    return (
                      <Box
                        key={rep.id}
                        sx={{
                          p: 1,
                          borderRadius: 1.5,
                          bgcolor: visual.bgColor,
                          border: `1px solid ${visual.borderColor}`,
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}
                        >
                          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }} >
                            <StatusIcon
                              iconKey={visual.iconKey}
                              color={visual.color}
                              fontSize="small"
                            />
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {visual.label}
                            </Typography>
                          </Stack>
                          <Typography variant="caption" color="text.secondary">
                            {formatarTempoRestante(rep.data_hora_expiracao, agoraMs)}
                          </Typography>
                        </Stack>

                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ justifyContent: "flex-end", mt: 1 }}
                        >
                          <Button
                            size="small"
                            variant="outlined"
                            disabled={desabilitado}
                            startIcon={<ThumbUpAltOutlined fontSize="inherit" />}
                            onClick={() => onConfirmar(rep.id, TipoConfirmacao.CONFIRMAR)}
                          >
                            Confirmar
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            disabled={desabilitado}
                            startIcon={<ThumbDownAltOutlined fontSize="inherit" />}
                            onClick={() => onConfirmar(rep.id, TipoConfirmacao.DISCORDAR)}
                          >
                            Discordar
                          </Button>
                        </Stack>
                      </Box>
                    );
                  })}
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Stack>
    </Popover>
  );
}
