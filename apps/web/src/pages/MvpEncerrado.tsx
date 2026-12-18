import { useEffect } from 'react';
import {
  Box,
  Chip,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  FavoriteRounded,
  ScheduleRounded,
} from '@mui/icons-material';

export function MvpEncerrado() {
  useEffect(() => {
    document.title = 'Sinaleiro — Obrigado por participar';
  }, []);

  return (
    <Box
      component="main"
      sx={{
        height: '100dvh',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        px: { xs: 1.5, sm: 3 },
        py: { xs: 2, sm: 6 },
        boxSizing: 'border-box',
        WebkitOverflowScrolling: 'touch',
        background:
          'radial-gradient(circle at top, #1e293b 0%, #0f172a 55%, #020617 100%)',
      }}
    >
      <Paper
        elevation={8}
        sx={{
          width: '100%',
          maxWidth: 560,
          flexShrink: 0,
          m: 'auto',
          borderRadius: { xs: 3, sm: 4 },
          p: { xs: 2, sm: 4.5 },
          boxSizing: 'border-box',
          bgcolor: '#ffffff',
          border: '1px solid rgba(15, 23, 42, 0.08)',
        }}
      >
        <Stack spacing={{ xs: 1.75, sm: 3 }}>
          {/* Topo centralizado com logo e status */}
          <Stack
            spacing={{ xs: 1, sm: 1.5 }}
            sx={{ alignItems: 'center', textAlign: 'center' }}
          >
            <Box
              component="img"
              src="/sinaleiro-logo.png"
              alt="Logo do Sinaleiro"
              sx={{
                display: 'block',
                height: { xs: 44, sm: 68 },
                width: 'auto',
                maxWidth: '100%',
                objectFit: 'contain',
              }}
            />

            <Chip
              icon={<ScheduleRounded sx={{ fontSize: 16 }} />}
              label="MVP encerrado por hora"
              size="small"
              sx={{
                bgcolor: '#f1f5f9',
                color: '#334155',
                fontWeight: 600,
                border: '1px solid #e2e8f0',
              }}
            />
          </Stack>

          {/* Mensagem principal */}
          <Stack spacing={{ xs: 1.25, sm: 1.75 }}>
            <Typography
              component="h1"
              variant="h4"
              sx={{
                fontWeight: 800,
                color: '#0f172a',
                fontSize: { xs: '1.25rem', sm: '2rem' },
                lineHeight: 1.2,
                letterSpacing: -0.5,
                textAlign: 'center',
                textWrap: 'balance',
              }}
            >
              Muito obrigado por embarcar com a gente
            </Typography>

            <Typography
              variant="body1"
              sx={{
                color: '#334155',
                fontSize: { xs: '0.875rem', sm: '1rem' },
                lineHeight: { xs: 1.45, sm: 1.65 },
              }}
            >
              O período de testes do MVP do <strong>Sinaleiro</strong> foi
              encerrado por enquanto. Queremos agradecer de coração a cada
              pessoa que abriu o mapa, consultou o status das linhas, enviou
              reportes, confirmou alertas e compartilhou sua opinião ao longo
              dessa jornada.
            </Typography>

            <Typography
              variant="body1"
              sx={{
                color: '#475569',
                fontSize: { xs: '0.875rem', sm: '1rem' },
                lineHeight: { xs: 1.45, sm: 1.65 },
              }}
            >
              Cada acesso e cada retorno nos ajudaram a validar a proposta e a
              entender o que realmente faz diferença na rotina de quem utiliza o
              Metrorec. Agora, vamos pausar o aplicativo temporariamente para
              analisar com cuidado tudo o que aprendemos e planejar os próximos
              passos.
            </Typography>
          </Stack>

          {/* Destaques de encerramento */}
          <Stack
            spacing={{ xs: 1, sm: 1.5 }}
            sx={{
              p: { xs: 1.5, sm: 2 },
              borderRadius: { xs: 2, sm: 3 },
              bgcolor: '#f8fafc',
              border: '1px solid #e2e8f0',
            }}
          >
            <Stack direction="row" spacing={{ xs: 1, sm: 1.5 }} sx={{ alignItems: 'flex-start' }}>
              <ScheduleRounded
                fontSize="small"
                sx={{ color: '#0f172a', mt: 0.25, flexShrink: 0 }}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 700,
                    color: '#0f172a',
                    fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                    lineHeight: { xs: 1.35, sm: 1.57 },
                  }}
                >
                  Acesso pausado temporariamente
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: '#475569',
                    fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                    lineHeight: { xs: 1.4, sm: 1.43 },
                  }}
                >
                  O mapa colaborativo e o envio de novos reportes ficam
                  indisponíveis por enquanto. Nenhuma ação é necessária da sua
                  parte.
                </Typography>
              </Box>
            </Stack>

            <Divider flexItem />

            <Stack direction="row" spacing={{ xs: 1, sm: 1.5 }} sx={{ alignItems: 'flex-start' }}>
              <FavoriteRounded
                fontSize="small"
                sx={{ color: '#be123c', mt: 0.25, flexShrink: 0 }}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 700,
                    color: '#0f172a',
                    fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                    lineHeight: { xs: 1.35, sm: 1.57 },
                  }}
                >
                  Sua contribuição fez a diferença
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: '#475569',
                    fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                    lineHeight: { xs: 1.4, sm: 1.43 },
                  }}
                >
                  Todas as avaliações e sugestões recebidas seguem guiando as
                  próximas evoluções do projeto.
                </Typography>
              </Box>
            </Stack>
          </Stack>

          {/* Fechamento cordial */}
          <Stack spacing={{ xs: 0.75, sm: 1 }}>
            <Typography
              variant="body2"
              sx={{
                color: '#334155',
                fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                lineHeight: { xs: 1.45, sm: 1.6 },
              }}
            >
              Obrigado novamente pela confiança, pela paciência e pelo tempo
              dedicado. Desejamos ótimos trajetos e esperamos nos ver de volta
              em breve.
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: '#64748b', pt: 0.5, fontWeight: 500 }}
            >
              Equipe Sinaleiro · 2026
            </Typography>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}
