import {
  Button,
  Chip,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { ThumbDownAltOutlined, ThumbUpAltOutlined } from '@mui/icons-material';
import { TipoConfirmacao, type Reporte } from '../api/types';
import {
  getVisualEstacao,
  getVisualLinha,
  getVisualTrem,
} from '../constants/statusVisual';
import { formatarTempoRestante } from '../utils/metrorecFormatters';
import { StatusIcon } from './StatusIcon';

interface ListaReportesAtivosProps {
  tipo: 'ESTACAO' | 'TREM' | 'LINHA';
  reportes: Reporte[];
  loading: boolean;
  usuarioAtualId?: string;
  votandoId: string | null;
  agoraMs: number;
  mensagemVazio: string;
  onConfirmar: (reporteId: string, tipo: TipoConfirmacao) => void;
}

export function ListaReportesAtivos({
  tipo,
  reportes,
  loading,
  usuarioAtualId,
  votandoId,
  agoraMs,
  mensagemVazio,
  onConfirmar,
}: ListaReportesAtivosProps) {
  if (loading) {
    return <LinearProgress />;
  }

  if (reportes.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        {mensagemVazio}
      </Typography>
    );
  }

  return (
    <Stack spacing={1.2}>
      {reportes.map((rep) => {
        const obj = rep as unknown as Record<string, unknown>;
        const statusBruto =
          tipo === 'ESTACAO'
            ? (rep.status_estacao ?? obj.statusEstacao ?? obj.status)
            : tipo === 'TREM'
              ? (rep.status_trem ?? obj.statusTrem ?? obj.status)
              : (rep.status_linha ?? obj.statusLinha ?? obj.status);

        const cfg =
          tipo === 'ESTACAO'
            ? getVisualEstacao(statusBruto)
            : tipo === 'TREM'
              ? getVisualTrem(statusBruto)
              : getVisualLinha(statusBruto);

        const ehMeuReporte = Boolean(
          usuarioAtualId && rep.usuario_id === usuarioAtualId,
        );

        return (
          <Paper key={rep.id} variant="outlined" sx={{ p: 1.5 }}>
            <Stack
              direction="row"
              sx={{
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 1,
              }}
            >
              <Stack direction="row" sx={{ alignItems: 'center' }} spacing={0.8}>
                <StatusIcon iconKey={cfg.iconKey} color={cfg.color} />
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {cfg.label}
                </Typography>
              </Stack>
              <Chip
                size="small"
                label={`Confiança ${rep.confianca}%`}
                color={rep.confianca >= 50 ? 'success' : 'default'}
              />
            </Stack>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: 'block', mb: ehMeuReporte ? 0 : 1 }}
            >
              {formatarTempoRestante(rep.data_hora_expiracao, agoraMs)}
            </Typography>

            {ehMeuReporte ? (
              <Typography
                variant="caption"
                sx={{
                  display: 'inline-block',
                  mt: 0.75,
                  px: 1,
                  py: 0.25,
                  borderRadius: 1,
                  bgcolor: 'action.hover',
                  color: 'text.secondary',
                  fontWeight: 600,
                }}
              >
                Seu reporte · aguardando validação de outros passageiros
              </Typography>
            ) : (
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  variant="contained"
                  color="success"
                  startIcon={<ThumbUpAltOutlined />}
                  disabled={votandoId === rep.id}
                  onClick={() => onConfirmar(rep.id, TipoConfirmacao.CONFIRMAR)}
                >
                  Confirmar
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  startIcon={<ThumbDownAltOutlined />}
                  disabled={votandoId === rep.id}
                  onClick={() => onConfirmar(rep.id, TipoConfirmacao.DISCORDAR)}
                >
                  Discordar
                </Button>
              </Stack>
            )}
          </Paper>
        );
      })}
    </Stack>
  );
}
