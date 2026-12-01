import { useState } from 'react';
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Popover,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { AccessTime, NearMe, Refresh } from '@mui/icons-material';
import type { User } from 'firebase/auth';
import type { PerfilPassageiro } from '../api/mapa';
import type { EstacaoProxima, Reporte, TipoConfirmacao } from '../api/types';
import { ResumoReportesProximos } from './ResumoReportesProximos';

interface SinaleiroAppBarProps {
  user: User | null;
  perfil: PerfilPassageiro | null;
  sseConectado: boolean;
  isMobile: boolean;
  proximas: EstacaoProxima[];
  reportesProximos: Reporte[];
  loadingReportesProximos: boolean;
  erroReportesProximos: string | null;
  votandoId: string | null;
  agoraMs: number;
  onAbrirReportesProximos: () => void;
  onConfirmarReporte: (reporteId: string, tipo: TipoConfirmacao) => void;
  onSelecionarEstacaoProxima: (estacaoId: number, linhaId: number) => void;
  onRefresh: () => void;
  onSignOut: () => Promise<void>;
}

export function SinaleiroAppBar({
  user,
  perfil,
  sseConectado,
  isMobile,
  proximas,
  reportesProximos,
  loadingReportesProximos,
  erroReportesProximos,
  votandoId,
  agoraMs,
  onAbrirReportesProximos,
  onConfirmarReporte,
  onSelecionarEstacaoProxima,
  onRefresh,
  onSignOut,
}: SinaleiroAppBarProps) {
  const theme = useTheme();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [horarioAnchor, setHorarioAnchor] = useState<HTMLElement | null>(null);
  const [proximosAnchor, setProximosAnchor] = useState<HTMLElement | null>(null);

  const reputacaoAtual = perfil?.usuario.reputacao ?? 0;
  const pesoVotoAtual = perfil?.peso ?? 1;

  const urlValida =
    user?.photoURL &&
      (user.photoURL.startsWith('http://') || user.photoURL.startsWith('https://'))
      ? user.photoURL
      : undefined;

  const [avatarUrlComFalha, setAvatarUrlComFalha] = useState<string | null>(null);
  const avatarFalhou = Boolean(urlValida && avatarUrlComFalha === urlValida);

  const avatarUrlSegura = avatarFalhou ? undefined : urlValida;
  const inicialFallback =
    perfil?.usuario.nome?.trim()?.[0]?.toUpperCase() ??
    user?.displayName?.trim()?.[0]?.toUpperCase() ??
    user?.email?.trim()?.[0]?.toUpperCase() ??
    'P';

  return (
    <AppBar
      position="fixed"
      color="default"
      elevation={2}
      sx={{ zIndex: theme.zIndex.drawer + 1 }}
    >
      <Toolbar
        disableGutters
        sx={{
          px: { xs: 1, sm: 2 },
          gap: { xs: 0.5, sm: 1 },
          minHeight: { xs: 56, sm: 64 },
        }}
      >
        <Box
          component="img"
          src="/sinaleiro-logo.png"
          alt="Sinaleiro"
          sx={{
            width: { xs: 26, sm: 30 },
            height: { xs: 26, sm: 30 },
            objectFit: 'contain',
            flexShrink: 0,
          }}
        />
        <Typography
          variant="h6"
          sx={{
            fontWeight: 800,
            letterSpacing: -0.5,
            fontSize: { xs: '1.02rem', sm: '1.25rem' },
            flexShrink: 0,
          }}
        >
          Sinaleiro
        </Typography>

        <Box sx={{ flexGrow: 1, minWidth: 2 }} />

        <Tooltip
          title={
            sseConectado
              ? 'Conectado em tempo real (SSE ativo)'
              : 'Atualização periódica ativa (reconectando SSE...)'
          }
        >
          <Chip
            size="small"
            variant="outlined"
            color={sseConectado ? 'success' : 'default'}
            label={
              isMobile
                ? sseConectado
                  ? 'Ao vivo'
                  : 'Offline'
                : sseConectado
                  ? 'Conectado'
                  : 'Conectando...'
            }
            sx={{
              height: 24,
              flexShrink: 0,
              '& .MuiChip-label': {
                px: { xs: 0.75, sm: 1.25 },
                fontSize: { xs: 10.5, sm: 12 },
              },
            }}
          />
        </Tooltip>

        {perfil && (
          <Tooltip title={`Reputação ${reputacaoAtual} · Peso do seu voto: ${pesoVotoAtual}x`}>
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label={
                isMobile
                  ? `${reputacaoAtual}pt · ${pesoVotoAtual}x`
                  : `Reputação ${reputacaoAtual} · ${pesoVotoAtual}x`
              }
              sx={{
                height: 24,
                flexShrink: 0,
                '& .MuiChip-label': {
                  px: { xs: 0.75, sm: 1.25 },
                  fontSize: { xs: 10.5, sm: 12 },
                },
              }}
            />
          </Tooltip>
        )}

        <Tooltip title="Reportes nas estações próximas">
          <IconButton
            onClick={(e) => {
              setProximosAnchor(e.currentTarget);
              onAbrirReportesProximos();
            }}
            size="small"
            aria-label="Reportes nas estações próximas"
            sx={{ p: { xs: 0.4, sm: 0.75 }, flexShrink: 0 }}
          >
            <NearMe fontSize="small" />
          </IconButton>
        </Tooltip>

        <Tooltip title="Horários de operação (dez/2026)">
          <IconButton
            onClick={(e) => setHorarioAnchor(e.currentTarget)}
            size="small"
            aria-label="Horários de operação do Metrorec"
            sx={{ p: { xs: 0.4, sm: 0.75 }, flexShrink: 0 }}
          >
            <AccessTime fontSize="small" />
          </IconButton>
        </Tooltip>

        <Tooltip title="Atualizar mapa">
          <IconButton
            onClick={onRefresh}
            size="small"
            aria-label="Atualizar mapa"
            sx={{ p: { xs: 0.4, sm: 0.75 }, flexShrink: 0 }}
          >
            <Refresh fontSize="small" />
          </IconButton>
        </Tooltip>

        <IconButton
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          size="small"
          aria-label="Menu do passageiro"
          sx={{ p: 0.25, flexShrink: 0, mr: { xs: 0.25, sm: 0 } }}
        >
          <Avatar
            src={avatarUrlSegura}
            alt={perfil?.usuario.nome ?? user?.displayName ?? 'Passageiro'}
            onError={() => setAvatarUrlComFalha(urlValida ?? null)}
            slotProps={{
              img: {
                referrerPolicy: 'no-referrer',
              },
            }}
            sx={{
              width: { xs: 28, sm: 30 },
              height: { xs: 28, sm: 30 },
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {inicialFallback}
          </Avatar>
        </IconButton>

        <ResumoReportesProximos
          open={Boolean(proximosAnchor)}
          anchorEl={proximosAnchor}
          proximas={proximas}
          reportes={reportesProximos}
          loading={loadingReportesProximos}
          error={erroReportesProximos}
          usuarioAtualId={perfil?.usuario.id}
          votandoId={votandoId}
          agoraMs={agoraMs}
          onClose={() => setProximosAnchor(null)}
          onConfirmar={onConfirmarReporte}
          onSelecionarEstacao={onSelecionarEstacaoProxima}
        />

        <Popover
          open={Boolean(horarioAnchor)}
          anchorEl={horarioAnchor}
          onClose={() => setHorarioAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          slotProps={{
            paper: {
              sx: { p: 2, maxWidth: 340, borderRadius: 2.5, mt: 1 },
            },
          }}
        >
          <Stack spacing={1.25}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
              Grade Horária · Dezembro de 2026
            </Typography>

            <Box>
              <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                🔴🟠 Linha Centro (Camaragibe e Jaboatão)
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                5h às 22h (segunda a sábado; e domingos 6, 13, 20 e 27 de dezembro).
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                🔵 Linha Sul
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                5h às 22h (segunda a sábado; e domingos 6, 13, 20 e 27 de dezembro).
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                🟢 Linha Diesel / VLT
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Segunda a sexta das 5h às 20h · Sábados das 5h às 15h.
              </Typography>
            </Box>

            <Alert severity="info" sx={{ py: 0.25, px: 1 }}>
              <Typography variant="caption" component="div" sx={{ lineHeight: 1.35 }}>
                O fechamento às 22h nas linhas Centro e Sul ocorre devido às obras de substituição de telhados (como em Afogados e Joana Bezerra). Consulte os canais oficiais da CBTU/Metrô Recife para eventuais atualizações.
              </Typography>
            </Alert>
          </Stack>
        </Popover>

        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={() => setMenuAnchor(null)}
        >
          <MenuItem disabled>{perfil?.usuario.nome ?? user?.email}</MenuItem>
          <MenuItem disabled>
            Reputação: {reputacaoAtual} (peso {pesoVotoAtual}x)
          </MenuItem>
          <Divider />
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              void onSignOut();
            }}
          >
            Sair
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
