import { useEffect, useState } from 'react';
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { Refresh } from '@mui/icons-material';
import type { User } from 'firebase/auth';
import type { PerfilPassageiro } from '../api/mapa';

interface SinaleiroAppBarProps {
  user: User | null;
  perfil: PerfilPassageiro | null;
  sseConectado: boolean;
  isMobile: boolean;
  onRefresh: () => void;
  onSignOut: () => Promise<void>;
}

export function SinaleiroAppBar({
  user,
  perfil,
  sseConectado,
  isMobile,
  onRefresh,
  onSignOut,
}: SinaleiroAppBarProps) {
  const theme = useTheme();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [avatarFalhou, setAvatarFalhou] = useState(false);

  const reputacaoAtual = perfil?.usuario.reputacao ?? 0;
  const pesoVotoAtual = perfil?.peso ?? 1;

  const urlValida =
    user?.photoURL &&
      (user.photoURL.startsWith('http://') || user.photoURL.startsWith('https://'))
      ? user.photoURL
      : undefined;

  useEffect(() => {
    setAvatarFalhou(false);
  }, [urlValida]);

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
              '& .MuiChip-label': { px: { xs: 0.75, sm: 1.25 }, fontSize: { xs: 10.5, sm: 12 } },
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
                '& .MuiChip-label': { px: { xs: 0.75, sm: 1.25 }, fontSize: { xs: 10.5, sm: 12 } },
              }}
            />
          </Tooltip>
        )}

        <Tooltip title="Atualizar mapa">
          <IconButton
            onClick={onRefresh}
            size="small"
            sx={{ p: { xs: 0.4, sm: 0.75 }, flexShrink: 0 }}
          >
            <Refresh fontSize="small" />
          </IconButton>
        </Tooltip>

        <IconButton
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          size="small"
          sx={{ p: 0.25, flexShrink: 0, mr: { xs: 0.25, sm: 0 } }}
        >
          <Avatar
            src={avatarUrlSegura}
            alt={perfil?.usuario.nome ?? user?.displayName ?? 'Passageiro'}
            onError={() => setAvatarFalhou(true)}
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
