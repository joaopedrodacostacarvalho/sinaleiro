import { memo } from 'react';
import {
  Alert,
  Box,
  Button,
  Stack,
  Typography,
} from '@mui/material';
import type { EstacaoMapa } from '../../api/mapa';
import { StatusEstacao } from '../../api/types';
import {
  getVisualEstacao,
  VISUAL_STATUS_ESTACAO,
} from '../../constants/statusVisual';
import { StatusIcon } from '../StatusIcon';
import {
  getCondicaoButtonSx,
  getStatusCardSx,
  statusCardOverlineSx,
} from './drawerReporte.styles';

const STATUS_ESTACAO_LISTA = Object.keys(
  VISUAL_STATUS_ESTACAO,
) as StatusEstacao[];

interface AbaReporteEstacaoProps {
  estacaoAtual: EstacaoMapa | null;
  enviandoReporte: boolean;
  onSolicitarConfirmacao: (
    tituloAlvo: string,
    rotuloStatus: string,
    acaoConfirmada: () => void,
  ) => void;
  onEnviarEstacao: (status: StatusEstacao) => void;
}

export const AbaReporteEstacao = memo(function AbaReporteEstacao({
  estacaoAtual,
  enviandoReporte,
  onSolicitarConfirmacao,
  onEnviarEstacao,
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
      <Box sx={getStatusCardSx(visualEstacaoAtual.color)}>
        <Typography variant="caption" color="text.secondary" sx={statusCardOverlineSx}>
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
        {STATUS_ESTACAO_LISTA.map((status) => {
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
              sx={getCondicaoButtonSx(cfg)}
            >
              {cfg.label}
            </Button>
          );
        })}
      </Stack>
    </Stack>
  );
});
