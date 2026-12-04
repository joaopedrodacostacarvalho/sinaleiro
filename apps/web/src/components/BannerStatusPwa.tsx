import { Alert, Button, Stack } from '@mui/material';
import { CloudOff, SystemUpdateAlt } from '@mui/icons-material';
import { formatarHorarioSincronizacao } from '../pwa/mapaOfflineCache';

export interface BannerStatusPwaProps {
  online: boolean;
  usandoCacheOffline: boolean;
  ultimaSincronizacaoEm: string | null;
  atualizacaoDisponivel: boolean;
  onAtualizar: () => void;
}

export function BannerStatusPwa({
  online,
  usandoCacheOffline,
  ultimaSincronizacaoEm,
  atualizacaoDisponivel,
  onAtualizar,
}: BannerStatusPwaProps) {
  if (online && !atualizacaoDisponivel) {
    return null;
  }

  const horarioFormatado = formatarHorarioSincronizacao(ultimaSincronizacaoEm);

  return (
    <Stack
      spacing={1}
      sx={{
        position: 'fixed',
        top: { xs: 108, sm: 120 },
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1150,
        width: 'calc(100vw - 24px)',
        maxWidth: 560,
        pointerEvents: 'none',
      }}
    >
      {!online && (
        <Alert
          severity="warning"
          icon={<CloudOff fontSize="small" />}
          sx={{
            pointerEvents: 'auto',
            boxShadow: 4,
            fontWeight: 600,
            py: 0.25,
          }}
        >
          Sem conexão com a internet.
          {horarioFormatado
            ? ` Última sincronização às ${horarioFormatado}.`
            : usandoCacheOffline
              ? ' Exibindo último mapa salvo.'
              : ''}
        </Alert>
      )}

      {atualizacaoDisponivel && (
        <Alert
          severity="info"
          icon={<SystemUpdateAlt fontSize="small" />}
          action={
            <Button
              color="inherit"
              size="small"
              variant="outlined"
              onClick={onAtualizar}
              sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}
            >
              Atualizar
            </Button>
          }
          sx={{
            pointerEvents: 'auto',
            boxShadow: 4,
            fontWeight: 600,
            py: 0.25,
          }}
        >
          Nova versão do Sinaleiro disponível.
        </Alert>
      )}
    </Stack>
  );
}
