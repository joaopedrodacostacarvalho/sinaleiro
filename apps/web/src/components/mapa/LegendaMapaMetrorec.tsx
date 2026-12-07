import { useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Paper,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { ExpandLess, ExpandMore, InfoOutlined } from '@mui/icons-material';
import { StatusEstacao } from '../../api/types';
import { VISUAL_STATUS_ESTACAO } from '../../constants/statusVisual';
import { BADGE_STATUS_ESTACAO, VISUAL_STATUS_LINHA } from './metrorecMapaConfig';

const LEGENDA_LINHAS = [
  { nome: 'Centro · Camaragibe', cor: '#dc2626' },
  { nome: 'Centro · Jaboatão', cor: '#f97316' },
  { nome: 'Linha Sul', cor: '#2563eb' },
  { nome: 'VLT · Cabo / Curado', cor: '#059669' },
];

const LEGENDA_CONDICAO_LINHA = [
  VISUAL_STATUS_LINHA.NORMAL,
  VISUAL_STATUS_LINHA.ATENCAO,
  VISUAL_STATUS_LINHA.VIA_SINGELA,
  VISUAL_STATUS_LINHA.PARALISADA,
];

const LEGENDA_STATUS: StatusEstacao[] = [
  StatusEstacao.NORMAL,
  StatusEstacao.ATENCAO,
  StatusEstacao.LOTADA,
  StatusEstacao.PARALISADA,
  StatusEstacao.FECHADA,
];

export function LegendaMapaMetrorec() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
  const [expandidaMobile, setExpandidaMobile] = useState(false);
  const mostrarCompleta = !isMobile || expandidaMobile;

  return (
    <Paper
      elevation={3}
      sx={{
        position: 'absolute',
        left: 12,
        bottom: { xs: 24, md: 20 },
        zIndex: 1000,
        px: 1.5,
        py: mostrarCompleta ? 1 : 0.5,
        borderRadius: 2.5,
        bgcolor: 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(6px)',
        maxWidth: { xs: 245, sm: 270 },
      }}
    >
      {isMobile ? (
        <Button
          size="small"
          onClick={() => setExpandidaMobile((prev) => !prev)}
          startIcon={<InfoOutlined sx={{ fontSize: 16 }} />}
          endIcon={expandidaMobile ? <ExpandMore /> : <ExpandLess />}
          sx={{
            p: 0,
            minWidth: 0,
            fontSize: 11.5,
            fontWeight: 800,
            color: 'text.primary',
          }}
        >
          Legenda
        </Button>
      ) : (
        <Typography
          variant="caption"
          sx={{ fontWeight: 800, display: 'block', mb: 0.5, color: 'text.primary' }}
        >
          Linhas do Metrorec
        </Typography>
      )}

      {mostrarCompleta && (
        <>
          {isMobile && (
            <Typography
              variant="caption"
              sx={{ fontWeight: 800, display: 'block', mt: 0.5, mb: 0.4, color: 'text.primary' }}
            >
              Linhas do Metrorec
            </Typography>
          )}

          <Stack spacing={0.4} sx={{ mb: 0.75 }}>
            {LEGENDA_LINHAS.map((item) => (
              <Stack key={item.nome} direction="row" sx={{ alignItems: 'center' }} spacing={1}>
                <Box
                  sx={{
                    width: 16,
                    height: 4,
                    borderRadius: 1,
                    bgcolor: item.cor,
                    flexShrink: 0,
                  }}
                />
                <Typography variant="caption" sx={{ fontSize: 11, lineHeight: 1.2 }}>
                  {item.nome}
                </Typography>
              </Stack>
            ))}
          </Stack>

          <Divider sx={{ my: 0.6 }} />

          <Typography
            variant="caption"
            sx={{ fontWeight: 800, display: 'block', mb: 0.45, color: 'text.primary' }}
          >
            Condição das Linhas
          </Typography>

          <Stack spacing={0.45} sx={{ mb: 0.75 }}>
            {LEGENDA_CONDICAO_LINHA.map((cond) => (
              <Stack key={cond.chave} direction="row" sx={{ alignItems: 'center' }} spacing={1}>
                <Box
                  sx={{
                    width: 24,
                    height: 10,
                    borderRadius: 1,
                    bgcolor: cond.temAlerta ? `${cond.corHalo}33` : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Box
                    sx={{
                      width: 20,
                      height: 0,
                      borderTop:
                        cond.chave === 'NORMAL'
                          ? '3px solid #475569'
                          : cond.chave === 'ATENCAO'
                            ? '3px dashed #b45309'
                            : cond.chave === 'VIA_SINGELA'
                              ? '3px dashed #7c3aed'
                              : '3px dotted #b91c1c',
                    }}
                  />
                </Box>
                <Typography variant="caption" sx={{ fontSize: 10.5, lineHeight: 1.2 }}>
                  {cond.label}
                </Typography>
              </Stack>
            ))}
          </Stack>

          <Divider sx={{ my: 0.6 }} />

          <Typography
            variant="caption"
            sx={{ fontWeight: 800, display: 'block', mb: 0.5, color: 'text.primary' }}
          >
            Status (Estações e Trens)
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 0.5,
            }}
          >
            {LEGENDA_STATUS.map((st) => {
              const cfg = VISUAL_STATUS_ESTACAO[st];
              const badge = BADGE_STATUS_ESTACAO[st] ?? BADGE_STATUS_ESTACAO.NORMAL;
              return (
                <Stack key={st} direction="row" sx={{ alignItems: 'center' }} spacing={0.6}>
                  <Box
                    component="span"
                    sx={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      bgcolor: badge.bg,
                      color: badge.fg,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 8.5,
                      fontWeight: 900,
                      lineHeight: 1,
                      flexShrink: 0,
                    }}
                  >
                    {badge.simbolo}
                  </Box>
                  <Typography variant="caption" sx={{ fontSize: 10.5, lineHeight: 1.2 }}>
                    {cfg.shortLabel}
                  </Typography>
                </Stack>
              );
            })}
          </Box>

          <Divider sx={{ my: 0.6 }} />

          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Box
              sx={{
                px: 0.6,
                py: 0.2,
                borderRadius: 1,
                bgcolor: '#0f172a',
                border: '1.5px solid #ea580c',
                color: '#ffffff',
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: 0.2,
                flexShrink: 0,
              }}
            >
              #26 →REC · ↗
            </Box>
            <Typography variant="caption" sx={{ fontSize: 10, color: 'text.secondary', lineHeight: 1.2 }}>
              Prefixo, destino, condição e tempo do trem
            </Typography>
          </Stack>
        </>
      )}
    </Paper>
  );
}
