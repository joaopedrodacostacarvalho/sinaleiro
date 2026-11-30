import {
  Box,
  Chip,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { DirectionsSubwayFilled } from '@mui/icons-material';
import type { LinhaMapa } from '../api/mapa';
import { getVisualLinha } from '../constants/statusVisual';
import { formatarNomeLinhaCurto, resolverCorLinha } from '../utils/metrorecFormatters';

interface FiltroLinhasBarProps {
  linhas: LinhaMapa[];
  linhaFiltroId: number | null;
  isMobile: boolean;
  onSelectLinha: (linhaId: number | null) => void;
}

export function FiltroLinhasBar({
  linhas,
  linhaFiltroId,
  isMobile,
  onSelectLinha,
}: FiltroLinhasBarProps) {
  if (isMobile) {
    return (
      <Paper
        elevation={3}
        sx={{
          position: 'fixed',
          top: 64,
          left: 12,
          right: 12,
          zIndex: 1000,
          px: 1.5,
          py: 0.5,
          borderRadius: 99,
          bgcolor: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(6px)',
        }}
      >
        <Select
          fullWidth
          size="small"
          variant="standard"
          disableUnderline
          value={linhaFiltroId ?? 'TODAS'}
          onChange={(e) => {
            const val = e.target.value;
            onSelectLinha(val === 'TODAS' ? null : Number(val));
          }}
          sx={{ fontWeight: 700, fontSize: 13 }}
        >
          <MenuItem value="TODAS">
            <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
              <DirectionsSubwayFilled fontSize="small" color="primary" />
              <span>Todas as linhas ({linhas.length})</span>
            </Stack>
          </MenuItem>
          {linhas.map((linha) => {
            const visualLinha = getVisualLinha(linha.status_efetivo);
            const corTrilho = resolverCorLinha(linha);
            return (
              <MenuItem key={linha.id} value={linha.id}>
                <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      bgcolor: corTrilho,
                      boxShadow: `0 0 0 2px ${visualLinha.color}`,
                      flexShrink: 0,
                    }}
                  />
                  <span>{formatarNomeLinhaCurto(linha.nome)}</span>
                  <Typography variant="caption" color="text.secondary">
                    ({visualLinha.shortLabel})
                  </Typography>
                </Stack>
              </MenuItem>
            );
          })}
        </Select>
      </Paper>
    );
  }

  return (
    <Paper
      elevation={3}
      sx={{
        position: 'fixed',
        top: 72,
        left: 16,
        right: 16,
        zIndex: 1000,
        px: 1.5,
        py: 0.75,
        borderRadius: 99,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        width: 'fit-content',
        maxWidth: 'calc(100vw - 32px)',
        mx: 'auto',
        bgcolor: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(6px)',
      }}
    >
      <Chip
        size="small"
        icon={<DirectionsSubwayFilled />}
        label="Todas"
        color={linhaFiltroId === null ? 'primary' : 'default'}
        variant={linhaFiltroId === null ? 'filled' : 'outlined'}
        onClick={() => onSelectLinha(null)}
        sx={{ fontWeight: 700 }}
      />

      {linhas.map((linha) => {
        const visualLinha = getVisualLinha(linha.status_efetivo);
        const selecionada = linhaFiltroId === linha.id;
        const corLinha = resolverCorLinha(linha);

        return (
          <Chip
            key={linha.id}
            size="small"
            icon={
              <Box
                component="span"
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: selecionada ? '#ffffff' : visualLinha.color,
                  ml: 1,
                }}
              />
            }
            label={formatarNomeLinhaCurto(linha.nome)}
            onClick={() => onSelectLinha(selecionada ? null : linha.id)}
            sx={{
              fontWeight: 700,
              borderWidth: 2,
              borderStyle: 'solid',
              borderColor: corLinha,
              bgcolor: selecionada ? corLinha : '#ffffff',
              color: selecionada ? '#ffffff' : '#111827',
              '&:hover': { opacity: 0.92 },
            }}
          />
        );
      })}
    </Paper>
  );
}
