import {
  Alert,
  Box,
  Button,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import type { EstacaoMapa } from '../../api/mapa';
import {
  StatusEstacao,
  TipoConfirmacao,
  type Reporte,
} from '../../api/types';
import {
  getVisualEstacao,
  VISUAL_STATUS_ESTACAO,
} from '../../constants/statusVisual';
import { ListaReportesAtivos } from '../ListaReportesAtivos';
import { StatusIcon } from '../StatusIcon';

interface AbaReporteEstacaoProps {
  estacaoAtual: EstacaoMapa | null;
  reportesAtivos: Reporte[];
  loadingReportes: boolean;
  enviandoReporte: boolean;
  usuarioAtualId?: string;
  votandoId: string | null;
  agoraMs: number;
  onSolicitarConfirmacao: (
    tituloAlvo: string,
    rotuloStatus: string,
    acaoConfirmada: () => void,
  ) => void;
  onEnviarEstacao: (status: StatusEstacao) => void;
  onConfirmarReporte: (reporteId: string, tipo: TipoConfirmacao) => void;
}

export function AbaReporteEstacao({
  estacaoAtual,
  reportesAtivos,
  loadingReportes,
  enviandoReporte,
  usuarioAtualId,
  votandoId,
  agoraMs,
  onSolicitarConfirmacao,
  onEnviarEstacao,
  onConfirmarReporte,
}: AbaReporteEstacaoProps) {
  const visualEstacaoAtual = estacaoAtual
    ? getVisualEstacao(estacaoAtual.status_efetivo)
    : null;

  if (!estacaoAtual || !visualEstacaoAtual) {
    return (
      <Alert severity="info">
        Toque em uma estação no mapa para visualizar detalhes e enviar reportes.
      </Alert>
    );
  }

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          px: 1.5,
          py: 1.25,
          borderRadius: 2,
          bgcolor: 'grey.100',
          borderLeft: '4px solid',
          borderColor: visualEstacaoAtual.color,
        }}
      >
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            display: 'block',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: 0.4,
            fontSize: 10.5,
          }}
        >
          Situação atual da estação
        </Typography>
        <Stack direction="row" sx={{ alignItems: 'center', mt: 0.25 }} spacing={1}>
          <StatusIcon
            iconKey={visualEstacaoAtual.iconKey}
            color={visualEstacaoAtual.color}
          />
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {visualEstacaoAtual.label}
          </Typography>
        </Stack>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block', mt: 0.5 }}
        >
          Confiança agregada: {estacaoAtual.confianca_efetiva ?? 0}%
        </Typography>
      </Box>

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
              onClick={() =>
                onSolicitarConfirmacao(estacaoAtual.nome, cfg.label, () =>
                  onEnviarEstacao(status),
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
    </Stack>
  );
}
